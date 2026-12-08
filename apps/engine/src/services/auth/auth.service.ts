import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { ApiError } from "@repo/shared";
import { envConfig } from "../../config/env.config.js";
import {
  UserModel,
  connectMongoIfConfigured,
  type UserDocument,
} from "../../models/user.model.js";
import { mailerService } from "../mail/mailer.service.js";

export interface PublicAuthUser {
  userId: string;
  name: string;
  email: string;
  verified: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface JwtPayload {
  userId: string;
  name: string;
  email: string;
}

const BCRYPT_ROUNDS = 10;
const OTP_TTL_MS = 10 * 60 * 1000;

function getAuthSecret(): string {
  return (
    envConfig.PORTAL_AUTH_SECRET ||
    envConfig.MONGODB_URI ||
    "portal-dev-auth-secret-change-in-prod"
  );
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
  name: string;
  email: string;
  verified: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}): PublicAuthUser {
  return {
    userId: doc.userId,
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

  public async sendVerification(email: string): Promise<{
    email: string;
    expiresInSeconds: number;
    deliveredViaSmtp: boolean;
  }> {
    const normalizedEmail = email.trim().toLowerCase();
    const code = String(crypto.randomInt(100000, 999999));
    const otpHash = await bcrypt.hash(code, BCRYPT_ROUNDS);
    const otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);

    const useMongo = await connectMongoIfConfigured();
    if (useMongo) {
      let existing = await UserModel.findOne({ email: normalizedEmail });
      if (!existing) {
        existing = await UserModel.create({
          userId: generateHashedUserId(),
          name: defaultNameFromEmail(normalizedEmail),
          email: normalizedEmail,
          verified: false,
          otpHash,
          otpExpiresAt,
        });
      } else {
        existing.otpHash = otpHash;
        existing.otpExpiresAt = otpExpiresAt;
        await existing.save();
      }
    } else {
      const existing = this.memoryUsersByEmail.get(normalizedEmail);
      const now = new Date();
      if (!existing) {
        this.memoryUsersByEmail.set(normalizedEmail, {
          userId: generateHashedUserId(),
          name: defaultNameFromEmail(normalizedEmail),
          email: normalizedEmail,
          verified: false,
          otpHash,
          otpExpiresAt,
          createdAt: now,
          updatedAt: now,
        });
      } else {
        existing.otpHash = otpHash;
        existing.otpExpiresAt = otpExpiresAt;
        existing.updatedAt = now;
      }
    }

    const mailResult = await mailerService.sendVerificationCode(
      normalizedEmail,
      code,
    );

    return {
      email: normalizedEmail,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      deliveredViaSmtp: mailResult.deliveredViaSmtp,
    };
  }

  public async verifyEmail(input: {
    email: string;
    code: string;
    password?: string;
    name?: string;
  }): Promise<PublicAuthUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const useMongo = await connectMongoIfConfigured();

    if (useMongo) {
      const user = await UserModel.findOne({ email: normalizedEmail });
      if (!user || !user.otpHash || !user.otpExpiresAt) {
        throw new ApiError(400, "No pending verification found for this email");
      }
      if (user.otpExpiresAt.getTime() < Date.now()) {
        throw new ApiError(400, "Verification code has expired");
      }
      const match = await bcrypt.compare(input.code.trim(), user.otpHash);
      if (!match) {
        throw new ApiError(400, "Invalid verification code");
      }

      user.verified = true;
      user.otpHash = undefined;
      user.otpExpiresAt = undefined;
      if (input.name?.trim()) user.name = input.name.trim();
      if (input.password) {
        user.passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
      }
      await user.save();
      return toPublicUser(user);
    }

    const memUser = this.memoryUsersByEmail.get(normalizedEmail);
    if (!memUser || !memUser.otpHash || !memUser.otpExpiresAt) {
      throw new ApiError(400, "No pending verification found for this email");
    }
    if (memUser.otpExpiresAt.getTime() < Date.now()) {
      throw new ApiError(400, "Verification code has expired");
    }
    const match = await bcrypt.compare(input.code.trim(), memUser.otpHash);
    if (!match) {
      throw new ApiError(400, "Invalid verification code");
    }

    memUser.verified = true;
    memUser.otpHash = undefined;
    memUser.otpExpiresAt = undefined;
    if (input.name?.trim()) memUser.name = input.name.trim();
    if (input.password) {
      memUser.passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    }
    memUser.updatedAt = new Date();
    return toPublicUser(memUser);
  }

  public async register(input: {
    name?: string;
    email: string;
    password?: string;
  }): Promise<PublicAuthUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const passwordHash = input.password
      ? await bcrypt.hash(input.password, BCRYPT_ROUNDS)
      : undefined;
    const displayName = input.name?.trim() || defaultNameFromEmail(normalizedEmail);
    const userId = generateHashedUserId();

    const useMongo = await connectMongoIfConfigured();
    if (useMongo) {
      const existing = await UserModel.findOne({ email: normalizedEmail });
      if (existing) {
        if (!input.password) {
          if (input.name?.trim() && existing.name !== input.name.trim()) {
            existing.name = input.name.trim();
            await existing.save();
          }
          return toPublicUser(existing);
        }
        throw new ApiError(409, "An account with this email already exists");
      }
      const created = await UserModel.create({
        userId,
        name: displayName,
        email: normalizedEmail,
        ...(passwordHash ? { passwordHash } : {}),
        verified: true,
      });
      return toPublicUser(created);
    }

    const existingMem = this.memoryUsersByEmail.get(normalizedEmail);
    if (existingMem) {
      if (!input.password) {
        return toPublicUser(existingMem);
      }
      throw new ApiError(409, "An account with this email already exists");
    }
    const now = new Date();
    const doc: UserDocument = {
      userId,
      name: displayName,
      email: normalizedEmail,
      ...(passwordHash ? { passwordHash } : {}),
      verified: true,
      createdAt: now,
      updatedAt: now,
    };
    this.memoryUsersByEmail.set(normalizedEmail, doc);
    return toPublicUser(doc);
  }

  public async login(input: {
    email: string;
    password: string;
  }): Promise<PublicAuthUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const useMongo = await connectMongoIfConfigured();

    const user = useMongo
      ? await UserModel.findOne({ email: normalizedEmail })
      : (this.memoryUsersByEmail.get(normalizedEmail) ?? null);

    if (!user || !user.passwordHash) {
      throw new ApiError(401, "Invalid email or password");
    }
    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw new ApiError(401, "Invalid email or password");
    }

    return toPublicUser(user);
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
    updates: { name?: string; email?: string; password?: string },
  ): Promise<PublicAuthUser | null> {
    const useMongo = await connectMongoIfConfigured();
    if (useMongo) {
      const doc = await UserModel.findOne({ userId });
      if (!doc) return null;
      if (updates.name?.trim()) doc.name = updates.name.trim();
      if (updates.email?.trim()) doc.email = updates.email.trim().toLowerCase();
      if (updates.password) {
        doc.passwordHash = await bcrypt.hash(updates.password, BCRYPT_ROUNDS);
      }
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
    if (updates.password) {
      mem.passwordHash = await bcrypt.hash(updates.password, BCRYPT_ROUNDS);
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

  public signToken(user: PublicAuthUser): string {
    const payload: JwtPayload = {
      userId: user.userId,
      name: user.name,
      email: user.email,
    };
    return jwt.sign(payload, getAuthSecret(), { expiresIn: "7d" });
  }

  public verifyToken(token: string | undefined): JwtPayload | null {
    if (!token) return null;
    try {
      const decoded = jwt.verify(token, getAuthSecret()) as JwtPayload;
      if (!decoded?.userId || !decoded?.email) return null;
      return decoded;
    } catch {
      return null;
    }
  }
}

export const authService = new AuthService();
