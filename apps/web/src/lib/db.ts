import Dexie, { type Table } from "dexie";

export interface StoredCredential {
  id: string;
  userId: string;
  name: string;
  email: string;
  verified: boolean;
  token?: string;
  updatedAt: string;
}

class PortalDexieDb extends Dexie {
  credentials!: Table<StoredCredential, string>;

  constructor() {
    super("portal-db");
    this.version(1).stores({
      credentials: "id, userId, email, updatedAt",
    });
  }
}

let dbInstance: PortalDexieDb | null = null;

function getDb(): PortalDexieDb | null {
  if (typeof window === "undefined") return null;
  if (!dbInstance) {
    dbInstance = new PortalDexieDb();
  }
  return dbInstance;
}

export async function saveCredentialsToDb(
  cred: Omit<StoredCredential, "id" | "updatedAt">,
): Promise<void> {
  const db = getDb();
  if (!db) return;
  const now = new Date().toISOString();
  await db.credentials.put({
    id: "current",
    userId: cred.userId,
    name: cred.name,
    email: cred.email,
    verified: cred.verified,
    token: cred.token,
    updatedAt: now,
  });
  await db.credentials.put({
    id: "last_email",
    userId: "",
    name: "",
    email: cred.email,
    verified: cred.verified,
    updatedAt: now,
  });
}

export async function getCredentialsFromDb(): Promise<StoredCredential | null> {
  const db = getDb();
  if (!db) return null;
  const record = await db.credentials.get("current");
  return record ?? null;
}

export async function getLastEmailFromDb(): Promise<string | null> {
  const db = getDb();
  if (!db) return null;
  const current = await db.credentials.get("current");
  if (current?.email) return current.email;
  const last = await db.credentials.get("last_email");
  return last?.email || null;
}

export async function clearCredentialsFromDb(): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.credentials.delete("current");
}
