import { NextRequest, NextResponse } from "next/server";

import {
  grantPaidAccess,
  revokePaidAccessByCustomerId,
  revokePaidAccessByEmail,
  revokePaidAccessBySubscriptionId,
} from "@/lib/db";
import {
  parseStripeWebhookEvent,
  verifyStripeWebhookSignature,
} from "@/lib/lemonsqueezy";

function asString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (typeof value === "number") {
    return String(value);
  }

  return null;
}

function extractEmail(object: Record<string, unknown>): string | null {
  const customerEmail = asString(object.customer_email);
  if (customerEmail) {
    return customerEmail;
  }

  const customerDetails = object.customer_details as
    | Record<string, unknown>
    | undefined;

  return customerDetails ? asString(customerDetails.email) : null;
}

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "STRIPE_WEBHOOK_SECRET is not configured." },
      { status: 500 }
    );
  }

  const payload = await request.text();
  const signatureHeader = request.headers.get("stripe-signature");

  const isValid = verifyStripeWebhookSignature({
    payload,
    signatureHeader,
    secret: webhookSecret,
  });

  if (!isValid) {
    return NextResponse.json(
      { error: "Invalid Stripe webhook signature." },
      { status: 400 }
    );
  }

  const event = parseStripeWebhookEvent(payload);
  const object = event.data.object;

  const email = extractEmail(object);
  const customerId = asString(object.customer);
  const subscriptionId = asString(object.subscription);

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "invoice.paid":
      if (email) {
        grantPaidAccess({
          email,
          customerId,
          subscriptionId,
          sourceEventId: event.id,
        });
      }
      break;

    case "customer.subscription.deleted":
      if (subscriptionId) {
        revokePaidAccessBySubscriptionId(subscriptionId);
      } else if (customerId) {
        revokePaidAccessByCustomerId(customerId);
      } else if (email) {
        revokePaidAccessByEmail(email);
      }
      break;

    case "invoice.payment_failed":
      if (customerId) {
        revokePaidAccessByCustomerId(customerId);
      } else if (email) {
        revokePaidAccessByEmail(email);
      }
      break;

    default:
      break;
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
