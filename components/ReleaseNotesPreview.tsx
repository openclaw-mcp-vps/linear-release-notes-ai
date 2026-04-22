"use client";

import { format } from "date-fns";
import { Copy, Loader2, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { GeneratedReleaseNotes, ReleaseIssue } from "@/lib/types";

interface ReleaseNotesPreviewProps {
  selectedIssues: ReleaseIssue[];
}

export function ReleaseNotesPreview({ selectedIssues }: ReleaseNotesPreviewProps) {
  const [releaseTitle, setReleaseTitle] = useState<string>(
    `Release Notes - ${format(new Date(), "MMMM d, yyyy")}`
  );
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [result, setResult] = useState<GeneratedReleaseNotes | null>(null);

  const groupedAreaCount = useMemo(
    () => new Set(selectedIssues.map((issue) => issue.area)).size,
    [selectedIssues]
  );

  const handleGenerate = async () => {
    if (selectedIssues.length === 0) {
      setError("Select at least one issue before generating release notes.");
      return;
    }

    setIsGenerating(true);
    setError("");

    const response = await fetch("/api/generate-notes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        releaseTitle,
        issues: selectedIssues,
      }),
    });

    const payload = (await response.json()) as
      | GeneratedReleaseNotes
      | { error?: string };

    if (!response.ok) {
      const errorPayload = payload as { error?: string };
      setResult(null);
      setError(errorPayload.error ?? "Could not generate release notes.");
      setIsGenerating(false);
      return;
    }

    setResult(payload as GeneratedReleaseNotes);
    setIsGenerating(false);
  };

  const handleCopy = async () => {
    if (!result?.markdown) {
      return;
    }

    await navigator.clipboard.writeText(result.markdown);
    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 1500);
  };

  return (
    <Card className="border-white/15 bg-[#101a2a]/90">
      <CardHeader className="space-y-2">
        <CardTitle className="text-white">2. Generate Polished Changelog</CardTitle>
        <CardDescription className="text-slate-300">
          One click transforms raw issue titles into customer-facing release notes.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="rounded-lg border border-white/10 bg-slate-900/40 px-3 py-2 text-sm text-slate-300">
          {selectedIssues.length} issues selected across {groupedAreaCount} feature areas
        </div>

        <label className="block space-y-2">
          <span className="text-sm text-slate-300">Release title</span>
          <Input
            value={releaseTitle}
            onChange={(event) => setReleaseTitle(event.target.value)}
            className="border-white/15 bg-slate-900/60"
          />
        </label>

        <button
          type="button"
          onClick={() => {
            void handleGenerate();
          }}
          disabled={isGenerating || selectedIssues.length === 0}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-teal-300 px-4 text-sm font-semibold text-slate-900 transition hover:bg-teal-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isGenerating ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="size-4" />
              Generate Changelog
            </>
          )}
        </button>

        {error ? (
          <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        ) : null}

        {result ? (
          <div className="space-y-4 rounded-lg border border-white/10 bg-slate-900/50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-white">{result.releaseTitle}</h3>
                <p className="text-sm text-slate-300">{result.intro}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  void handleCopy();
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-800"
              >
                <Copy className="size-4" />
                {copied ? "Copied" : "Copy Markdown"}
              </button>
            </div>

            <div className="space-y-4">
              {result.sections.map((section) => (
                <div key={section.area} className="space-y-2">
                  <h4 className="text-sm font-semibold uppercase tracking-wide text-teal-300">
                    {section.area}
                  </h4>
                  <p className="text-sm text-slate-200">{section.summary}</p>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
                    {section.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-200">Markdown output</p>
              <Textarea
                value={result.markdown}
                readOnly
                className="min-h-56 border-white/10 bg-[#0d1117] font-mono text-xs text-slate-200"
              />
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
