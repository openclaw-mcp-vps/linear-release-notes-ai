"use client";

import Link from "next/link";
import { AlertCircle, Loader2, LogOut, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { IssueSelector } from "@/components/IssueSelector";
import { PricingCard } from "@/components/PricingCard";
import { ReleaseNotesPreview } from "@/components/ReleaseNotesPreview";
import type { ReleaseIssue } from "@/lib/types";

interface SessionApiResponse {
  authenticated: boolean;
  hasAccess: boolean;
  user?: {
    name: string;
    email: string;
  };
}

export default function DashboardPage() {
  const [authState, setAuthState] = useState<SessionApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [selectedIssues, setSelectedIssues] = useState<ReleaseIssue[]>([]);

  const syncAccessHref = useMemo(
    () => "/api/auth/linear?action=sync-access&redirect=/dashboard",
    []
  );

  useEffect(() => {
    const loadSession = async () => {
      setIsLoading(true);

      const response = await fetch("/api/auth/linear?action=session", {
        cache: "no-store",
      });

      const payload = (await response.json()) as
        | SessionApiResponse
        | { error?: string };

      if (!response.ok) {
        const errorPayload = payload as { error?: string };
        setError(errorPayload.error ?? "Could not verify session.");
        setAuthState({ authenticated: false, hasAccess: false });
        setIsLoading(false);
        return;
      }

      setAuthState(payload as SessionApiResponse);
      setIsLoading(false);
    };

    void loadSession();
  }, []);

  if (isLoading) {
    return (
      <main className="mx-auto flex min-h-[70vh] w-full max-w-5xl items-center justify-center px-5 sm:px-8">
        <div className="inline-flex items-center gap-2 text-slate-300">
          <Loader2 className="size-4 animate-spin" />
          Loading dashboard...
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-20 pt-8 sm:px-8">
      <header className="mb-6 rounded-2xl border border-white/10 bg-[#101827]/80 p-4 backdrop-blur sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.16em] text-teal-300">
              Linear Release Notes AI Dashboard
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">
              Generate your next changelog in minutes.
            </h1>
            {authState?.user ? (
              <p className="mt-1 text-sm text-slate-300">
                Signed in as {authState.user.name} ({authState.user.email})
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-lg border border-white/15 px-3 text-sm text-slate-200 transition hover:bg-white/5"
            >
              Back to Site
            </Link>
            <a
              href="/api/auth/linear?action=logout"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 px-3 text-sm text-slate-200 transition hover:bg-white/5"
            >
              <LogOut className="size-4" />
              Disconnect
            </a>
          </div>
        </div>
      </header>

      {error ? (
        <div className="mb-4 rounded-lg border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <div className="inline-flex items-center gap-2">
            <AlertCircle className="size-4" />
            {error}
          </div>
        </div>
      ) : null}

      {!authState?.authenticated ? (
        <section className="rounded-2xl border border-white/10 bg-[#101827]/80 p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-white">Connect Linear to continue</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
            The generator needs your Linear OAuth session to read completed issues from cycles and date windows.
          </p>
          <a
            href="/api/auth/linear"
            className="mt-5 inline-flex h-11 items-center rounded-lg bg-teal-300 px-4 text-sm font-semibold text-slate-900 transition hover:bg-teal-200"
          >
            Connect Linear
          </a>
        </section>
      ) : null}

      {authState?.authenticated && !authState.hasAccess ? (
        <section className="space-y-5">
          <div className="rounded-2xl border border-yellow-400/35 bg-yellow-500/10 p-4 text-sm text-yellow-100">
            <p className="inline-flex items-center gap-2 font-semibold">
              <ShieldCheck className="size-4" />
              Pro access required
            </p>
            <p className="mt-2 text-yellow-100/90">
              The release-note generator is behind the paid plan. Complete checkout, then sync access to unlock generation.
            </p>
            <a
              href={syncAccessHref}
              className="mt-3 inline-flex h-10 items-center rounded-lg border border-yellow-200/40 px-3 text-sm font-medium text-yellow-50 transition hover:bg-yellow-200/10"
            >
              I already paid, unlock access
            </a>
          </div>

          <PricingCard compact />
        </section>
      ) : null}

      {authState?.authenticated && authState.hasAccess ? (
        <section className="grid gap-6 xl:grid-cols-2">
          <IssueSelector onSelectionChange={setSelectedIssues} />
          <ReleaseNotesPreview selectedIssues={selectedIssues} />
        </section>
      ) : null}
    </main>
  );
}
