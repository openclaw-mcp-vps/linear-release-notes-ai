import { NextRequest, NextResponse } from "next/server";

import {
  cookieOptions,
  createPaidCookieValue,
  PAID_COOKIE_NAME,
  readPaidCookieValue,
  readSessionCookieValue,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { getLinearUser, hasActiveAccessForEmail } from "@/lib/db";
import { fetchCompletedIssues } from "@/lib/linear";

const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;

function normalizeDate(raw: string | null): string | undefined {
  if (!raw) {
    return undefined;
  }

  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return undefined;
  }

  return trimmed;
}

export async function GET(request: NextRequest) {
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

  const user = getLinearUser(session.linearUserId);
  if (!user) {
    return NextResponse.json(
      { error: "Linear session expired. Reconnect your account." },
      { status: 401 }
    );
  }

  const cycleId = request.nextUrl.searchParams.get("cycleId");
  const from = normalizeDate(request.nextUrl.searchParams.get("from"));
  const to = normalizeDate(request.nextUrl.searchParams.get("to"));

  try {
    const payload = await fetchCompletedIssues({
      accessToken: user.accessToken,
      cycleId,
      from,
      to,
    });

    const response = NextResponse.json(payload, { status: 200 });
    response.cookies.set(
      PAID_COOKIE_NAME,
      createPaidCookieValue(session.email),
      cookieOptions(THIRTY_DAYS_SECONDS)
    );

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    return NextResponse.json(
      {
        error: `Unable to fetch Linear issues: ${message}`,
      },
      { status: 500 }
    );
  }
}
