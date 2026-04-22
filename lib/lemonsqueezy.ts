import crypto from "node:crypto";

export interface StripeWebhookEvent {
  id: string;
  type: string;
  data: {
    object: Record<string, unknown>;
  };
}

function parseStripeSignatureHeader(
  signatureHeader: string
): { timestamp: string; signatures: string[] } | null {
  const segments = signatureHeader.split(",").map((part) => part.trim());
  let timestamp = "";
  const signatures: string[] = [];

  for (const segment of segments) {
    const [key, value] = segment.split("=");
    if (!key || !value) {
      continue;
    }

    if (key === "t") {
      timestamp = value;
    }

    if (key === "v1") {
      signatures.push(value);
    }
  }

  if (!timestamp || signatures.length === 0) {
    return null;
  }

  return { timestamp, signatures };
}

export function verifyStripeWebhookSignature(params: {
  payload: string;
  signatureHeader: string | null;
  secret: string;
  toleranceSeconds?: number;
}): boolean {
  if (!params.signatureHeader) {
    return false;
  }

  const parsed = parseStripeSignatureHeader(params.signatureHeader);
  if (!parsed) {
    return false;
  }

  const tolerance = params.toleranceSeconds ?? 300;
  const currentTimestamp = Math.floor(Date.now() / 1000);
  const webhookTimestamp = Number(parsed.timestamp);

  if (
    Number.isNaN(webhookTimestamp) ||
    Math.abs(currentTimestamp - webhookTimestamp) > tolerance
  ) {
    return false;
  }

  const signedPayload = `${parsed.timestamp}.${params.payload}`;
  const expectedSignature = crypto
    .createHmac("sha256", params.secret)
    .update(signedPayload, "utf8")
    .digest("hex");

  for (const incomingSignature of parsed.signatures) {
    const incomingBuffer = Buffer.from(incomingSignature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      incomingBuffer.length === expectedBuffer.length &&
      crypto.timingSafeEqual(incomingBuffer, expectedBuffer)
    ) {
      return true;
    }
  }

  return false;
}

export function parseStripeWebhookEvent(payload: string): StripeWebhookEvent {
  return JSON.parse(payload) as StripeWebhookEvent;
}
