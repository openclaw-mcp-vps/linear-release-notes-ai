import { format } from "date-fns";
import OpenAI from "openai";

import type {
  GeneratedReleaseNotes,
  ReleaseIssue,
  ReleaseNoteSection,
} from "@/lib/types";

function polishIssueTitle(title: string): string {
  const stripped = title
    .replace(/^(feat|fix|chore|refactor|perf|docs|test)\s*[:\-]\s*/i, "")
    .replace(/^\[[^\]]+\]\s*/, "")
    .trim();

  if (!stripped) {
    return "Improved the product experience.";
  }

  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}

function buildMarkdown(notes: Omit<GeneratedReleaseNotes, "markdown">): string {
  const lines: string[] = [];

  lines.push(`# ${notes.releaseTitle}`);
  lines.push("");
  lines.push(notes.intro);
  lines.push("");

  for (const section of notes.sections) {
    lines.push(`## ${section.area}`);
    lines.push(section.summary);
    lines.push("");

    for (const highlight of section.highlights) {
      lines.push(`- ${highlight}`);
    }

    lines.push("");
  }

  return lines.join("\n").trim();
}

function fallbackNotes(params: {
  issues: ReleaseIssue[];
  releaseTitle?: string;
}): GeneratedReleaseNotes {
  const grouped = new Map<string, string[]>();

  for (const issue of params.issues) {
    const area = issue.area || "Platform";
    const current = grouped.get(area) ?? [];
    current.push(polishIssueTitle(issue.title));
    grouped.set(area, current);
  }

  const sections: ReleaseNoteSection[] = Array.from(grouped.entries()).map(
    ([area, highlights]) => ({
      area,
      summary: `Delivered ${highlights.length} update${
        highlights.length === 1 ? "" : "s"
      } in ${area.toLowerCase()}.`,
      highlights,
    })
  );

  const releaseTitle =
    params.releaseTitle?.trim() ||
    `Release Notes - ${format(new Date(), "MMMM d, yyyy")}`;

  const notesWithoutMarkdown = {
    releaseTitle,
    generatedAt: new Date().toISOString(),
    intro: `This release includes ${params.issues.length} completed changes across ${sections.length} feature area${
      sections.length === 1 ? "" : "s"
    } from Linear.`,
    sections,
  };

  return {
    ...notesWithoutMarkdown,
    markdown: buildMarkdown(notesWithoutMarkdown),
  };
}

function normalizeSections(input: unknown): ReleaseNoteSection[] {
  if (!Array.isArray(input)) {
    return [];
  }

  return input
    .map((section) => {
      const raw = section as Record<string, unknown>;
      const area = typeof raw.area === "string" ? raw.area.trim() : "";
      const summary = typeof raw.summary === "string" ? raw.summary.trim() : "";
      const highlights = Array.isArray(raw.highlights)
        ? raw.highlights
            .map((item) => (typeof item === "string" ? item.trim() : ""))
            .filter(Boolean)
        : [];

      if (!area || !summary || highlights.length === 0) {
        return null;
      }

      return {
        area,
        summary,
        highlights,
      };
    })
    .filter((section): section is ReleaseNoteSection => section !== null);
}

function parseCompletionContent(content: string): {
  releaseTitle?: string;
  intro?: string;
  sections?: unknown;
} | null {
  try {
    return JSON.parse(content) as {
      releaseTitle?: string;
      intro?: string;
      sections?: unknown;
    };
  } catch {
    return null;
  }
}

export async function generateReleaseNotes(params: {
  issues: ReleaseIssue[];
  releaseTitle?: string;
}): Promise<GeneratedReleaseNotes> {
  if (params.issues.length === 0) {
    throw new Error("At least one issue is required to generate release notes.");
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return fallbackNotes(params);
  }

  const client = new OpenAI({ apiKey });

  const issuePayload = params.issues.map((issue) => ({
    id: issue.identifier,
    title: issue.title,
    area: issue.area,
    team: issue.teamName,
    project: issue.projectName,
  }));

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You write concise product-facing release notes. Rewrite engineering issue titles into clear customer-value language and group related work by feature area.",
      },
      {
        role: "user",
        content: JSON.stringify({
          releaseTitle:
            params.releaseTitle ||
            `Release Notes - ${format(new Date(), "MMMM d, yyyy")}`,
          instructions:
            "Return strict JSON with keys: releaseTitle (string), intro (string), sections (array). Each section object must include area (string), summary (string), highlights (array of strings). Highlights must be polished, specific, and avoid Jira/Linear jargon.",
          issues: issuePayload,
        }),
      },
    ],
  });

  const rawContent = completion.choices[0]?.message?.content;
  if (!rawContent) {
    return fallbackNotes(params);
  }

  const parsed = parseCompletionContent(rawContent);
  if (!parsed) {
    return fallbackNotes(params);
  }

  const sections = normalizeSections(parsed.sections);
  if (sections.length === 0) {
    return fallbackNotes(params);
  }

  const notesWithoutMarkdown = {
    releaseTitle:
      typeof parsed.releaseTitle === "string" && parsed.releaseTitle.trim()
        ? parsed.releaseTitle.trim()
        : params.releaseTitle ||
          `Release Notes - ${format(new Date(), "MMMM d, yyyy")}`,
    generatedAt: new Date().toISOString(),
    intro:
      typeof parsed.intro === "string" && parsed.intro.trim()
        ? parsed.intro.trim()
        : `This release includes ${params.issues.length} completed changes across ${sections.length} feature areas.`,
    sections,
  };

  return {
    ...notesWithoutMarkdown,
    markdown: buildMarkdown(notesWithoutMarkdown),
  };
}
