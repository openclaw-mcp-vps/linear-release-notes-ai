export interface LinearCycleOption {
  id: string;
  name: string;
  teamName: string;
  startsAt: string | null;
  endsAt: string | null;
  isCurrent: boolean;
}

export interface ReleaseIssue {
  id: string;
  identifier: string;
  title: string;
  description: string | null;
  completedAt: string;
  url: string;
  teamName: string;
  projectName: string | null;
  cycleName: string | null;
  cycleId: string | null;
  cycleStartsAt: string | null;
  cycleEndsAt: string | null;
  labels: string[];
  area: string;
}

export interface ReleaseNoteSection {
  area: string;
  summary: string;
  highlights: string[];
}

export interface GeneratedReleaseNotes {
  releaseTitle: string;
  generatedAt: string;
  intro: string;
  sections: ReleaseNoteSection[];
  markdown: string;
}
