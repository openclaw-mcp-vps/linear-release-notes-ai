import { endOfDay, isAfter, isBefore, parseISO, startOfDay } from "date-fns";

import type { LinearCycleOption, ReleaseIssue } from "@/lib/types";

const LINEAR_API_URL = "https://api.linear.app/graphql";
const LINEAR_AUTH_URL = "https://linear.app/oauth/authorize";
const LINEAR_TOKEN_URL = "https://api.linear.app/oauth/token";
const ISSUE_PAGE_SIZE = 100;
const ISSUE_PAGE_LIMIT = 8;

interface LinearGraphQLError {
  message: string;
}

interface LinearGraphQLResponse<T> {
  data?: T;
  errors?: LinearGraphQLError[];
}

interface LinearViewerData {
  viewer: {
    id: string;
    name: string;
    email: string;
  };
}

interface LinearIssueNode {
  id: string;
  identifier: string;
  title: string;
  description: string | null;
  url: string;
  completedAt: string | null;
  state: {
    type: string;
    name: string;
  } | null;
  team: {
    name: string;
  } | null;
  project: {
    name: string;
  } | null;
  cycle: {
    id: string;
    name: string;
    startsAt: string | null;
    endsAt: string | null;
    team: {
      name: string;
    } | null;
  } | null;
  labels: {
    nodes: Array<{
      name: string;
    }>;
  };
}

interface IssuesConnectionData {
  issues: {
    pageInfo: {
      hasNextPage: boolean;
      endCursor: string | null;
    };
    nodes: LinearIssueNode[];
  };
}

export interface LinearTokenResponse {
  accessToken: string;
  refreshToken: string | null;
  expiresIn: number | null;
}

export function getLinearOauthUrl(params: {
  state: string;
  redirectUri: string;
}): string {
  const query = new URLSearchParams({
    client_id: process.env.LINEAR_CLIENT_ID ?? "",
    redirect_uri: params.redirectUri,
    response_type: "code",
    scope: "read",
    state: params.state,
  });

  return `${LINEAR_AUTH_URL}?${query.toString()}`;
}

export async function exchangeCodeForAccessToken(params: {
  code: string;
  redirectUri: string;
}): Promise<LinearTokenResponse> {
  const clientId = process.env.LINEAR_CLIENT_ID;
  const clientSecret = process.env.LINEAR_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("LINEAR_CLIENT_ID and LINEAR_CLIENT_SECRET are required.");
  }

  const response = await fetch(LINEAR_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      code: params.code,
      redirect_uri: params.redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Linear token exchange failed (${response.status}): ${body}`);
  }

  const payload = (await response.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token ?? null,
    expiresIn: payload.expires_in ?? null,
  };
}

async function linearGraphql<T>(params: {
  accessToken: string;
  query: string;
  variables?: Record<string, unknown>;
}): Promise<T> {
  const response = await fetch(LINEAR_API_URL, {
    method: "POST",
    headers: {
      Authorization: params.accessToken.startsWith("Bearer ")
        ? params.accessToken
        : `Bearer ${params.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: params.query,
      variables: params.variables ?? {},
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Linear request failed (${response.status}).`);
  }

  const payload = (await response.json()) as LinearGraphQLResponse<T>;

  if (payload.errors && payload.errors.length > 0) {
    throw new Error(payload.errors.map((error) => error.message).join("; "));
  }

  if (!payload.data) {
    throw new Error("Linear API returned no data.");
  }

  return payload.data;
}

export async function fetchLinearViewer(accessToken: string): Promise<{
  id: string;
  name: string;
  email: string;
}> {
  const data = await linearGraphql<LinearViewerData>({
    accessToken,
    query: `
      query Viewer {
        viewer {
          id
          name
          email
        }
      }
    `,
  });

  return data.viewer;
}

function inferArea(issue: LinearIssueNode): string {
  if (issue.project?.name) {
    return issue.project.name;
  }

  const labelFromCatalog = issue.labels.nodes.find((label) =>
    /(auth|onboarding|billing|notifications|search|analytics|api|editor|mobile|performance|integrations)/i.test(
      label.name
    )
  );

  if (labelFromCatalog) {
    return labelFromCatalog.name;
  }

  return issue.team?.name ?? "Platform";
}

function normalizeIssue(issue: LinearIssueNode): ReleaseIssue | null {
  if (!issue.completedAt || issue.state?.type !== "completed") {
    return null;
  }

  return {
    id: issue.id,
    identifier: issue.identifier,
    title: issue.title,
    description: issue.description,
    url: issue.url,
    completedAt: issue.completedAt,
    teamName: issue.team?.name ?? "Unknown Team",
    projectName: issue.project?.name ?? null,
    cycleName: issue.cycle?.name ?? null,
    cycleId: issue.cycle?.id ?? null,
    cycleStartsAt: issue.cycle?.startsAt ?? null,
    cycleEndsAt: issue.cycle?.endsAt ?? null,
    labels: issue.labels.nodes.map((label) => label.name),
    area: inferArea(issue),
  };
}

function buildCycleOptions(issues: ReleaseIssue[]): LinearCycleOption[] {
  const cycleMap = new Map<string, LinearCycleOption>();
  const now = new Date();

  for (const issue of issues) {
    if (!issue.cycleId || !issue.cycleName) {
      continue;
    }

    if (!cycleMap.has(issue.cycleId)) {
      cycleMap.set(issue.cycleId, {
        id: issue.cycleId,
        name: issue.cycleName,
        teamName: issue.teamName,
        startsAt: null,
        endsAt: null,
        isCurrent: false,
      });
    }
  }

  const options = Array.from(cycleMap.values());

  for (const option of options) {
    const related = issues.find((issue) => issue.cycleId === option.id);
    if (!related) {
      continue;
    }

    const startsAt = related.cycleStartsAt
      ? startOfDay(parseISO(related.cycleStartsAt))
      : null;
    const endsAt = related.cycleEndsAt
      ? endOfDay(parseISO(related.cycleEndsAt))
      : null;

    option.startsAt = startsAt ? startsAt.toISOString() : null;
    option.endsAt = endsAt ? endsAt.toISOString() : null;

    if (startsAt && endsAt && !isBefore(now, startsAt) && !isAfter(now, endsAt)) {
      option.isCurrent = true;
    }
  }

  return options;
}

function withinDateRange(issue: ReleaseIssue, from?: string, to?: string): boolean {
  const completedAt = parseISO(issue.completedAt);

  if (from) {
    const fromDate = startOfDay(parseISO(from));
    if (isBefore(completedAt, fromDate)) {
      return false;
    }
  }

  if (to) {
    const toDate = endOfDay(parseISO(to));
    if (isAfter(completedAt, toDate)) {
      return false;
    }
  }

  return true;
}

export async function fetchCompletedIssues(params: {
  accessToken: string;
  cycleId?: string | null;
  from?: string | null;
  to?: string | null;
}): Promise<{ issues: ReleaseIssue[]; cycles: LinearCycleOption[] }> {
  const allIssues: LinearIssueNode[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < ISSUE_PAGE_LIMIT; page += 1) {
    const pageData: IssuesConnectionData = await linearGraphql<IssuesConnectionData>({
      accessToken: params.accessToken,
      query: `
        query IssuesPage($first: Int!, $after: String) {
          issues(first: $first, after: $after, orderBy: updatedAt) {
            pageInfo {
              hasNextPage
              endCursor
            }
            nodes {
              id
              identifier
              title
              description
              url
              completedAt
              state {
                type
                name
              }
              team {
                name
              }
              project {
                name
              }
              cycle {
                id
                name
                startsAt
                endsAt
                team {
                  name
                }
              }
              labels {
                nodes {
                  name
                }
              }
            }
          }
        }
      `,
      variables: {
        first: ISSUE_PAGE_SIZE,
        after: cursor,
      },
    });

    allIssues.push(...pageData.issues.nodes);

    if (!pageData.issues.pageInfo.hasNextPage || !pageData.issues.pageInfo.endCursor) {
      break;
    }

    cursor = pageData.issues.pageInfo.endCursor;
  }

  const normalized = allIssues
    .map((issue) => normalizeIssue(issue))
    .filter((issue): issue is ReleaseIssue => issue !== null)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  const filtered = normalized.filter((issue) => {
    if (params.cycleId && issue.cycleId !== params.cycleId) {
      return false;
    }

    return withinDateRange(issue, params.from ?? undefined, params.to ?? undefined);
  });

  return {
    issues: filtered,
    cycles: buildCycleOptions(normalized),
  };
}
