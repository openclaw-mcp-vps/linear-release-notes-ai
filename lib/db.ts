import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

export interface StoredLinearUser {
  linearUserId: string;
  name: string;
  email: string;
  accessToken: string;
  refreshToken: string | null;
  accessTokenExpiresAt: string | null;
  updatedAt: string;
}

interface AccessRecord {
  email: string;
  active: boolean;
  customerId: string | null;
  subscriptionId: string | null;
  grantedAt: string;
  updatedAt: string;
  sourceEventId: string;
}

interface StoreData {
  users: Record<string, StoredLinearUser>;
  accessByEmail: Record<string, AccessRecord>;
  emailByCustomerId: Record<string, string>;
  emailBySubscriptionId: Record<string, string>;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function defaultStore(): StoreData {
  return {
    users: {},
    accessByEmail: {},
    emailByCustomerId: {},
    emailBySubscriptionId: {},
  };
}

function ensureStoreFile(): void {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!existsSync(DATA_FILE)) {
    writeFileSync(DATA_FILE, JSON.stringify(defaultStore(), null, 2), "utf8");
  }
}

function readStore(): StoreData {
  ensureStoreFile();

  const raw = readFileSync(DATA_FILE, "utf8");

  try {
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      users: parsed.users ?? {},
      accessByEmail: parsed.accessByEmail ?? {},
      emailByCustomerId: parsed.emailByCustomerId ?? {},
      emailBySubscriptionId: parsed.emailBySubscriptionId ?? {},
    };
  } catch {
    return defaultStore();
  }
}

function writeStore(data: StoreData): void {
  ensureStoreFile();
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

function mutateStore(mutator: (store: StoreData) => void): void {
  const store = readStore();
  mutator(store);
  writeStore(store);
}

export function upsertLinearUser(user: Omit<StoredLinearUser, "updatedAt">): void {
  const normalizedEmail = normalizeEmail(user.email);

  mutateStore((store) => {
    store.users[user.linearUserId] = {
      ...user,
      email: normalizedEmail,
      updatedAt: new Date().toISOString(),
    };
  });
}

export function getLinearUser(linearUserId: string): StoredLinearUser | null {
  const store = readStore();
  return store.users[linearUserId] ?? null;
}

export function hasActiveAccessForEmail(email: string): boolean {
  const normalizedEmail = normalizeEmail(email);
  const store = readStore();
  return store.accessByEmail[normalizedEmail]?.active === true;
}

export function grantPaidAccess(input: {
  email: string;
  sourceEventId: string;
  customerId?: string | null;
  subscriptionId?: string | null;
}): void {
  const normalizedEmail = normalizeEmail(input.email);
  const now = new Date().toISOString();

  mutateStore((store) => {
    const existing = store.accessByEmail[normalizedEmail];

    store.accessByEmail[normalizedEmail] = {
      email: normalizedEmail,
      active: true,
      customerId: input.customerId ?? existing?.customerId ?? null,
      subscriptionId: input.subscriptionId ?? existing?.subscriptionId ?? null,
      grantedAt: existing?.grantedAt ?? now,
      updatedAt: now,
      sourceEventId: input.sourceEventId,
    };

    if (input.customerId) {
      store.emailByCustomerId[input.customerId] = normalizedEmail;
    }

    if (input.subscriptionId) {
      store.emailBySubscriptionId[input.subscriptionId] = normalizedEmail;
    }
  });
}

export function revokePaidAccessByCustomerId(customerId: string): void {
  mutateStore((store) => {
    const email = store.emailByCustomerId[customerId];
    if (!email || !store.accessByEmail[email]) {
      return;
    }

    store.accessByEmail[email].active = false;
    store.accessByEmail[email].updatedAt = new Date().toISOString();
  });
}

export function revokePaidAccessBySubscriptionId(subscriptionId: string): void {
  mutateStore((store) => {
    const email = store.emailBySubscriptionId[subscriptionId];
    if (!email || !store.accessByEmail[email]) {
      return;
    }

    store.accessByEmail[email].active = false;
    store.accessByEmail[email].updatedAt = new Date().toISOString();
  });
}

export function revokePaidAccessByEmail(email: string): void {
  const normalizedEmail = normalizeEmail(email);

  mutateStore((store) => {
    if (!store.accessByEmail[normalizedEmail]) {
      return;
    }

    store.accessByEmail[normalizedEmail].active = false;
    store.accessByEmail[normalizedEmail].updatedAt = new Date().toISOString();
  });
}
