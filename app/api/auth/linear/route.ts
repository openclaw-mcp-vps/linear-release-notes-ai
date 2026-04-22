import crypto from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import {
  cookieOptions,
  createPaidCookieValue,
  createSessionCookieValue,
  OAUTH_STATE_COOKIE_NAME,
  PAID_COOKIE_NAME,
  readPaidCookieValue,
  readSessionCookieValue,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { getLinearUser, hasActiveAccessForEmail, upsertLinearUser } from "@/lib/db";
import {
  exchangeCodeForAccessToken,
  fetchLinearViewer,
  getLinearOauthUrl,
} from "@/lib/linear";

const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;
const OAUTH_STATE_MAX_AGE_SECONDS = 60 * 10;

function getRedirectUri(request: NextRequest): string {
  return (
    process.env.LINEAR_REDIRECT_URI ??
    `${request.nextUrl.origin}/api/auth/linear`
  );
}

function clearSessionCookies(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", cookieOptions(0));
  response.cookies.set(PAID_COOKIE_NAME, "", cookieOptions(0));
}

function syncPaidCookie(response: NextResponse, email: string, hasAccess: boolean): void {
  if (hasAccess) {
    response.cookies.set(
      PAID_COOKIE_NAME,
      createPaidCookieValue(email),
      cookieOptions(THIRTY_DAYS_SECONDS)
    );
    return;
  }

  response.cookies.set(PAID_COOKIE_NAME, "", cookieOptions(0));
}

function buildSessionResponse(request: NextRequest): NextResponse {
  const session = readSessionCookieValue(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    const response = NextResponse.json(
      {
        authenticated: false,
        hasAccess: false,
      },
      { status: 200 }
    );

    clearSessionCookies(response);
    return response;
  }

  const paidCookieEmail = readPaidCookieValue(request.cookies.get(PAID_COOKIE_NAME)?.value);
  const hasAccessInDb = hasActiveAccessForEmail(session.email);
  const hasAccess = paidCookieEmail === session.email.toLowerCase() || hasAccessInDb;

  const response = NextResponse.json(
    {
      authenticated: true,
      hasAccess,
      user: {
        name: session.name,
        email: session.email,
      },
    },
    { status: 200 }
  );

  syncPaidCookie(response, session.email, hasAccess);

  return response;
}

function buildSyncAccessResponse(request: NextRequest): NextResponse {
  const session = readSessionCookieValue(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  const redirectTo = request.nextUrl.searchParams.get("redirect");

  if (!session) {
    if (redirectTo) {
      const response = NextResponse.redirect(new URL(redirectTo, request.url));
      clearSessionCookies(response);
      return response;
    }

    return NextResponse.json(
      {
        authenticated: false,
        hasAccess: false,
      },
      { status: 401 }
    );
  }

  const hasAccess = hasActiveAccessForEmail(session.email);

  if (redirectTo) {
    const response = NextResponse.redirect(new URL(redirectTo, request.url));
    syncPaidCookie(response, session.email, hasAccess);
    return response;
  }

  const response = NextResponse.json(
    {
      authenticated: true,
      hasAccess,
      email: session.email,
    },
    { status: 200 }
  );

  syncPaidCookie(response, session.email, hasAccess);
  return response;
}

export async function GET(request: NextRequest) {
  const action = request.nextUrl.searchParams.get("action");

  if (action === "session") {
    return buildSessionResponse(request);
  }

  if (action === "sync-access") {
    return buildSyncAccessResponse(request);
  }

  if (action === "logout") {
    const response = NextResponse.redirect(new URL("/", request.url));
    clearSessionCookies(response);
    response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", cookieOptions(0));
    return response;
  }

  const authorizationCode = request.nextUrl.searchParams.get("code");

  if (!authorizationCode) {
    if (!process.env.LINEAR_CLIENT_ID || !process.env.LINEAR_CLIENT_SECRET) {
      return NextResponse.json(
        {
          error:
            "LINEAR_CLIENT_ID and LINEAR_CLIENT_SECRET must be configured before connecting Linear.",
        },
        { status: 500 }
      );
    }

    const state = crypto.randomBytes(24).toString("hex");
    const redirectUri = getRedirectUri(request);

    const response = NextResponse.redirect(
      getLinearOauthUrl({
        state,
        redirectUri,
      })
    );

    response.cookies.set(
      OAUTH_STATE_COOKIE_NAME,
      state,
      cookieOptions(OAUTH_STATE_MAX_AGE_SECONDS)
    );

    return response;
  }

  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;
  const incomingState = request.nextUrl.searchParams.get("state");

  if (!expectedState || !incomingState || expectedState !== incomingState) {
    return NextResponse.redirect(new URL("/?error=linear_state_mismatch", request.url));
  }

  try {
    const redirectUri = getRedirectUri(request);
    const token = await exchangeCodeForAccessToken({
      code: authorizationCode,
      redirectUri,
    });

    const viewer = await fetchLinearViewer(token.accessToken);

    upsertLinearUser({
      linearUserId: viewer.id,
      name: viewer.name,
      email: viewer.email,
      accessToken: token.accessToken,
      refreshToken: token.refreshToken,
      accessTokenExpiresAt:
        typeof token.expiresIn === "number"
          ? new Date(Date.now() + token.expiresIn * 1000).toISOString()
          : null,
    });

    const response = NextResponse.redirect(new URL("/dashboard", request.url));

    response.cookies.set(
      SESSION_COOKIE_NAME,
      createSessionCookieValue({
        linearUserId: viewer.id,
        name: viewer.name,
        email: viewer.email,
        issuedAt: new Date().toISOString(),
      }),
      cookieOptions(THIRTY_DAYS_SECONDS)
    );

    syncPaidCookie(response, viewer.email, hasActiveAccessForEmail(viewer.email));
    response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", cookieOptions(0));

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.redirect(
      new URL(`/dashboard?error=${encodeURIComponent(message)}`, request.url)
    );
  }
}

export async function DELETE(request: NextRequest) {
  const response = NextResponse.json({ ok: true }, { status: 200 });
  clearSessionCookies(response);
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", cookieOptions(0));

  const session = readSessionCookieValue(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (session) {
    const user = getLinearUser(session.linearUserId);
    if (!user) {
      clearSessionCookies(response);
    }
  }

  return response;
}
