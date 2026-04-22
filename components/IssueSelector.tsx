"use client";

import { format, subDays } from "date-fns";
import { CalendarRange, ListFilter, Loader2, RefreshCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { LinearCycleOption, ReleaseIssue } from "@/lib/types";

interface IssueSelectorProps {
  onSelectionChange: (issues: ReleaseIssue[]) => void;
}

interface IssuesApiResponse {
  issues: ReleaseIssue[];
  cycles: LinearCycleOption[];
}

export function IssueSelector({ onSelectionChange }: IssueSelectorProps) {
  const [mode, setMode] = useState<"cycle" | "range">("cycle");
  const [cycleId, setCycleId] = useState<string>("");
  const [fromDate, setFromDate] = useState<string>(
    format(subDays(new Date(), 14), "yyyy-MM-dd")
  );
  const [toDate, setToDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));

  const [issues, setIssues] = useState<ReleaseIssue[]>([]);
  const [cycles, setCycles] = useState<LinearCycleOption[]>([]);
  const [selectedIssueIds, setSelectedIssueIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const selectedIssues = useMemo(
    () => issues.filter((issue) => selectedIssueIds.includes(issue.id)),
    [issues, selectedIssueIds]
  );

  useEffect(() => {
    onSelectionChange(selectedIssues);
  }, [onSelectionChange, selectedIssues]);

  const loadIssues = useCallback(async () => {
    setIsLoading(true);
    setError("");

    const query = new URLSearchParams();

    if (mode === "cycle" && cycleId) {
      query.set("cycleId", cycleId);
    }

    if (mode === "range") {
      query.set("from", fromDate);
      query.set("to", toDate);
    }

    const response = await fetch(`/api/linear/issues?${query.toString()}`, {
      cache: "no-store",
    });

    const payload = (await response.json()) as
      | IssuesApiResponse
      | { error?: string };

    if (!response.ok) {
      const errorPayload = payload as { error?: string };
      setError(errorPayload.error ?? "Could not load completed issues.");
      setIssues([]);
      setSelectedIssueIds([]);
      setIsLoading(false);
      return;
    }

    const typedPayload = payload as IssuesApiResponse;
    setIssues(typedPayload.issues);
    setCycles(typedPayload.cycles);

    if (!cycleId && typedPayload.cycles.length > 0) {
      setCycleId(typedPayload.cycles[0].id);
    }

    setSelectedIssueIds(typedPayload.issues.map((issue) => issue.id));
    setIsLoading(false);
  }, [cycleId, fromDate, mode, toDate]);

  useEffect(() => {
    void loadIssues();
  }, [loadIssues]);

  const toggleSelection = (issueId: string) => {
    setSelectedIssueIds((current) => {
      if (current.includes(issueId)) {
        return current.filter((id) => id !== issueId);
      }

      return [...current, issueId];
    });
  };

  return (
    <Card className="border-white/15 bg-[#101a2a]/90">
      <CardHeader className="space-y-2">
        <CardTitle className="text-white">1. Choose Completed Work</CardTitle>
        <CardDescription className="text-slate-300">
          Pull completed issues by sprint cycle or by custom date range.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
              mode === "cycle"
                ? "bg-teal-300 text-slate-900"
                : "bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
            onClick={() => setMode("cycle")}
          >
            <ListFilter className="size-4" />
            Sprint Cycle
          </button>

          <button
            type="button"
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
              mode === "range"
                ? "bg-teal-300 text-slate-900"
                : "bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
            onClick={() => setMode("range")}
          >
            <CalendarRange className="size-4" />
            Date Range
          </button>

          <button
            type="button"
            className="ml-auto inline-flex items-center gap-2 rounded-lg border border-white/15 bg-slate-900/60 px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-800"
            onClick={() => {
              void loadIssues();
            }}
            disabled={isLoading}
          >
            {isLoading ? <Loader2 className="size-4 animate-spin" /> : <RefreshCcw className="size-4" />}
            Refresh
          </button>
        </div>

        {mode === "cycle" ? (
          <label className="block space-y-2">
            <span className="text-sm text-slate-300">Sprint cycle</span>
            <select
              className="h-10 w-full rounded-lg border border-white/15 bg-slate-900/60 px-3 text-sm text-slate-100 outline-none focus:ring-2 focus:ring-teal-300/40"
              value={cycleId}
              onChange={(event) => setCycleId(event.target.value)}
            >
              <option value="">All recent cycles</option>
              {cycles.map((cycle) => (
                <option key={cycle.id} value={cycle.id}>
                  {cycle.name} ({cycle.teamName})
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm text-slate-300">From</span>
              <Input
                type="date"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                className="border-white/15 bg-slate-900/60"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm text-slate-300">To</span>
              <Input
                type="date"
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
                className="border-white/15 bg-slate-900/60"
              />
            </label>
          </div>
        )}

        {error ? (
          <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between text-sm text-slate-300">
          <p>
            {selectedIssueIds.length} selected of {issues.length}
          </p>
          <button
            type="button"
            onClick={() => setSelectedIssueIds(issues.map((issue) => issue.id))}
            className="text-teal-300 hover:text-teal-200"
          >
            Select all
          </button>
        </div>

        <div className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
          {issues.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-slate-900/50 p-4 text-sm text-slate-400">
              No completed issues matched this filter.
            </div>
          ) : (
            issues.map((issue) => {
              const isChecked = selectedIssueIds.includes(issue.id);

              return (
                <label
                  key={issue.id}
                  className={`block cursor-pointer rounded-lg border p-3 transition ${
                    isChecked
                      ? "border-teal-300/70 bg-teal-300/10"
                      : "border-white/10 bg-slate-900/40 hover:border-white/25"
                  }`}
                >
                  <div className="flex gap-3">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSelection(issue.id)}
                      className="mt-1 size-4 rounded border-white/20 bg-slate-950"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-100">
                        {issue.identifier}: {issue.title}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="bg-slate-700/60 text-slate-100">
                          {issue.area}
                        </Badge>
                        <span className="text-xs text-slate-400">{issue.teamName}</span>
                        {issue.cycleName ? (
                          <span className="text-xs text-slate-400">{issue.cycleName}</span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </label>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
