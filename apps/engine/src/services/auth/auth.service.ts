import crypto from "node:crypto";
import { ApiError } from "@repo/shared";
import {
  UserModel,
  connectMongoIfConfigured,
  type UserDocument,
} from "../../models/user.model.js";

export interface PublicAuthUser {
  userId: string;
  clerkId?: string;
  name: string;
  email: string;
  verified: boolean;
  createdAt?: string;
  updatedAt?: string;
}

function generateHashedUserId(): string {
  return `u-${crypto.randomBytes(32).toString("hex")}`;
}

function defaultNameFromEmail(email: string): string {
  const local = email.split("@")[0] || "Portal User";
  return local.slice(0, 60);
}

function toPublicUser(doc: {
  userId: string;
  clerkId?: string;
  name: string;
  email: string;
  verified: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}): PublicAuthUser {
  return {
    userId: doc.userId,
    clerkId: doc.clerkId,
    name: doc.name,
    email: doc.email,
    verified: Boolean(doc.verified),
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : doc.createdAt,
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : doc.updatedAt,
  };
}

class AuthService {
  private readonly memoryUsersByEmail = new Map<string, UserDocument>();

  private findMemoryByUserId(userId: string): UserDocument | null {
    for (const user of this.memoryUsersByEmail.values()) {
      if (user.userId === userId) return user;
    }
    return null;
  }

  private findMemoryByClerkId(clerkId: string): UserDocument | null {
    for (const user of this.memoryUsersByEmail.values()) {
      if (user.clerkId === clerkId) return user;
    }
    return null;
  }

  /**
   * Idempotently create or update a Portal backend user from a verified Clerk identity.
   */
  public async syncClerkUser(input: {
    clerkId: string;
    email: string;
    name?: string;
  }): Promise<PublicAuthUser> {
    const clerkId = input.clerkId.trim();
    const normalizedEmail = input.email.trim().toLowerCase();
    const resolvedName =
      input.name?.trim() || defaultNameFromEmail(normalizedEmail);

    const useMongo = await connectMongoIfConfigured();
    if (useMongo) {
      let existing = await UserModel.findOne({
        $or: [{ clerkId }, { email: normalizedEmail }],
      });
      if (!existing) {
        existing = await UserModel.create({
          userId: generateHashedUserId(),
          clerkId,
          name: resolvedName,
          email: normalizedEmail,
          verified: true,
        });
      } else {
        let dirty = false;
        if (existing.clerkId !== clerkId) {
          existing.clerkId = clerkId;
          dirty = true;
        }
        if (existing.email !== normalizedEmail) {
          existing.email = normalizedEmail;
          dirty = true;
        }
        if (input.name?.trim() && existing.name !== input.name.trim()) {
          existing.name = input.name.trim();
          dirty = true;
        }
        if (!existing.verified) {
          existing.verified = true;
          dirty = true;
        }
        if (dirty) {
          await existing.save();
        }
      }
      return toPublicUser(existing);
    }

    const existing =
      this.findMemoryByClerkId(clerkId) ??
      this.memoryUsersByEmail.get(normalizedEmail) ??
      null;
    const now = new Date();
    if (!existing) {
      const doc: UserDocument = {
        userId: generateHashedUserId(),
        clerkId,
        name: resolvedName,
        email: normalizedEmail,
        verified: true,
        createdAt: now,
        updatedAt: now,
      };
      this.memoryUsersByEmail.set(normalizedEmail, doc);
      return toPublicUser(doc);
    }

    if (existing.email !== normalizedEmail) {
      this.memoryUsersByEmail.delete(existing.email);
      existing.email = normalizedEmail;
      this.memoryUsersByEmail.set(normalizedEmail, existing);
    }
    existing.clerkId = clerkId;
    if (input.name?.trim()) existing.name = input.name.trim();
    existing.verified = true;
    existing.updatedAt = now;
    return toPublicUser(existing);
  }

  public async register(input: {
    name?: string;
    email: string;
    clerkId?: string;
  }): Promise<PublicAuthUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const resolvedName =
      input.name?.trim() || defaultNameFromEmail(normalizedEmail);

    if (input.clerkId?.trim()) {
      return this.syncClerkUser({
        clerkId: input.clerkId,
        email: normalizedEmail,
        name: resolvedName,
      });
    }

    const useMongo = await connectMongoIfConfigured();
    if (useMongo) {
      const existing = await UserModel.findOne({ email: normalizedEmail });
      if (existing) {
        throw new ApiError(409, "An account with this email already exists");
      }
      const created = await UserModel.create({
        userId: generateHashedUserId(),
        name: resolvedName,
        email: normalizedEmail,
        verified: true,
      });
      return toPublicUser(created);
    }

    if (this.memoryUsersByEmail.has(normalizedEmail)) {
      throw new ApiError(409, "An account with this email already exists");
    }
    const now = new Date();
    const doc: UserDocument = {
      userId: generateHashedUserId(),
      name: resolvedName,
      email: normalizedEmail,
      verified: true,
      createdAt: now,
      updatedAt: now,
    };
    this.memoryUsersByEmail.set(normalizedEmail, doc);
    return toPublicUser(doc);
  }

  public async listUsers(): Promise<PublicAuthUser[]> {
    const useMongo = await connectMongoIfConfigured();
    if (useMongo) {
      const docs = await UserModel.find().sort({ createdAt: -1 }).limit(100);
      return docs.map(toPublicUser);
    }
    return Array.from(this.memoryUsersByEmail.values()).map(toPublicUser);
  }

  public async getUserByUserId(userId: string): Promise<PublicAuthUser | null> {
    const useMongo = await connectMongoIfConfigured();
    if (useMongo) {
      const doc = await UserModel.findOne({ userId });
      return doc ? toPublicUser(doc) : null;
    }
    const mem = this.findMemoryByUserId(userId);
    return mem ? toPublicUser(mem) : null;
  }

  public async updateUser(
    userId: string,
    updates: { name?: string; email?: string },
  ): Promise<PublicAuthUser | null> {
    const useMongo = await connectMongoIfConfigured();
    if (useMongo) {
      const doc = await UserModel.findOne({ userId });
      if (!doc) return null;
      if (updates.name?.trim()) doc.name = updates.name.trim();
      if (updates.email?.trim()) doc.email = updates.email.trim().toLowerCase();
      await doc.save();
      return toPublicUser(doc);
    }

    const mem = this.findMemoryByUserId(userId);
    if (!mem) return null;
    if (updates.name?.trim()) mem.name = updates.name.trim();
    if (updates.email?.trim()) {
      const nextEmail = updates.email.trim().toLowerCase();
      if (nextEmail !== mem.email) {
        this.memoryUsersByEmail.delete(mem.email);
        mem.email = nextEmail;
        this.memoryUsersByEmail.set(nextEmail, mem);
      }
    }
    mem.updatedAt = new Date();
    return toPublicUser(mem);
  }

  public async deleteUser(userId: string): Promise<boolean> {
    const useMongo = await connectMongoIfConfigured();
    if (useMongo) {
      const res = await UserModel.deleteOne({ userId });
      return (res.deletedCount ?? 0) > 0;
    }
    const mem = this.findMemoryByUserId(userId);
    if (!mem) return false;
    this.memoryUsersByEmail.delete(mem.email);
    return true;
  }
}

export const authService = new AuthService();
