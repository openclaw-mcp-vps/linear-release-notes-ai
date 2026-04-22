import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import {
  PAID_COOKIE_NAME,
  readPaidCookieValue,
  readSessionCookieValue,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { hasActiveAccessForEmail } from "@/lib/db";
import { generateReleaseNotes } from "@/lib/openai";

const issueSchema = z.object({
  id: z.string().min(1),
  identifier: z.string().min(1),
  title: z.string().min(1),
  description: z.string().nullable(),
  completedAt: z.string().min(1),
  url: z.string().url(),
  teamName: z.string().min(1),
  projectName: z.string().nullable(),
  cycleName: z.string().nullable(),
  cycleId: z.string().nullable(),
  cycleStartsAt: z.string().nullable(),
  cycleEndsAt: z.string().nullable(),
  labels: z.array(z.string()),
  area: z.string().min(1),
});

const payloadSchema = z.object({
  releaseTitle: z.string().trim().max(120).optional(),
  issues: z.array(issueSchema).min(1),
});

export async function POST(request: NextRequest) {
  const session = readSessionCookieValue(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const paidCookieEmail = readPaidCookieValue(request.cookies.get(PAID_COOKIE_NAME)?.value);
  const hasPaidAccess =
    paidCookieEmail === session.email.toLowerCase() ||
    hasActiveAccessForEmail(session.email);

  if (!hasPaidAccess) {
    return NextResponse.json(
      { error: "Active subscription required." },
      { status: 402 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = payloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const notes = await generateReleaseNotes({
      issues: parsed.data.issues,
      releaseTitle: parsed.data.releaseTitle,
    });

    return NextResponse.json(notes, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to generate release notes: ${message}` },
      { status: 500 }
    );
  }
}
