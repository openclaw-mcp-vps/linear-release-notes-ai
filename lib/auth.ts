import crypto from "node:crypto";

export const SESSION_COOKIE_NAME = "lrna_session";
export const PAID_COOKIE_NAME = "lrna_paid";
export const OAUTH_STATE_COOKIE_NAME = "lrna_linear_oauth_state";

export interface SessionPayload {
  linearUserId: string;
  email: string;
  name: string;
  issuedAt: string;
}

function getSigningSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.LINEAR_CLIENT_SECRET ||
    "local-dev-signing-secret-change-this"
  );
}

function sign(input: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(input)
    .digest("base64url");
}

function encodeSigned(payload: string): string {
  const encoded = Buffer.from(payload, "utf8").toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

function decodeSigned(rawValue: string): string | null {
  const parts = rawValue.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [encoded, incomingSignature] = parts;
  const expectedSignature = sign(encoded);

  const incoming = Buffer.from(incomingSignature);
  const expected = Buffer.from(expectedSignature);
  if (incoming.length !== expected.length) {
    return null;
  }

  if (!crypto.timingSafeEqual(incoming, expected)) {
    return null;
  }

  try {
    return Buffer.from(encoded, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

export function createSessionCookieValue(payload: SessionPayload): string {
  return encodeSigned(JSON.stringify(payload));
}

export function readSessionCookieValue(rawValue: string | null | undefined): SessionPayload | null {
  if (!rawValue) {
    return null;
  }

  const decoded = decodeSigned(rawValue);
  if (!decoded) {
    return null;
  }

  try {
    const parsed = JSON.parse(decoded) as SessionPayload;
    if (!parsed.email || !parsed.linearUserId || !parsed.name) {
      return null;
    }

    return {
      linearUserId: parsed.linearUserId,
      email: parsed.email,
      name: parsed.name,
      issuedAt: parsed.issuedAt,
    };
  } catch {
    return null;
  }
}

export function createPaidCookieValue(email: string): string {
  return encodeSigned(email.trim().toLowerCase());
}

export function readPaidCookieValue(rawValue: string | null | undefined): string | null {
  if (!rawValue) {
    return null;
  }

  const decoded = decodeSigned(rawValue);
  return decoded ? decoded.toLowerCase() : null;
}

export function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
