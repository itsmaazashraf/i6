import { z } from "zod";

import { mapCommit, mapCommitComment, type GitHubCommit, type GitHubCommitComment } from "./githubMappers";

const repoParamsSchema = z.object({
  owner: z.string().min(1).max(100).regex(/^[A-Za-z0-9_.-]+$/),
  repo: z.string().min(1).max(100).regex(/^[A-Za-z0-9_.-]+$/),
});

type RepoParams = z.infer<typeof repoParamsSchema>;

export class GitHubApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "GitHubApiError";
  }
}

export function parseRepoParams(params: unknown): RepoParams {
  return repoParamsSchema.parse(params);
}

function nextPagePath(linkHeader: string | null): string | null {
  if (!linkHeader) return null;

  const nextLink = linkHeader
    .split(",")
    .map((part) => part.trim())
    .find((part) => part.includes('rel="next"'));

  if (!nextLink) return null;

  const match = nextLink.match(/<([^>]+)>/);
  if (!match) return null;

  const url = new URL(match[1]);
  return `${url.pathname}${url.search}`;
}

async function fetchGitHubPages<T>(path: string): Promise<T[]> {
  const allItems: T[] = [];
  let nextPath: string | null = path;

  while (nextPath) {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "github-commit-explorer",
      "X-GitHub-Api-Version": "2022-11-28",
    };

    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const response = await fetch(`https://api.github.com${nextPath}`, { headers });

    if (!response.ok) {
      let detail = response.statusText;
      try {
        const body = (await response.json()) as { message?: string };
        detail = body.message ?? detail;
      } catch {
        // GitHub occasionally returns non-JSON bodies for proxy/rate-limit failures.
      }

      throw new GitHubApiError(detail, response.status);
    }

    const items = (await response.json()) as T[];
    allItems.push(...items);
    nextPath = nextPagePath(response.headers.get("link"));
  }

  return allItems;
}

export async function getCommits(params: RepoParams) {
  const { owner, repo } = parseRepoParams(params);
  const commits = await fetchGitHubPages<GitHubCommit>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?per_page=100`,
  );

  return commits.map(mapCommit);
}

export async function getCommitComments(params: RepoParams) {
  const { owner, repo } = parseRepoParams(params);
  const comments = await fetchGitHubPages<GitHubCommitComment>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/comments?per_page=100`,
  );

  return comments.map(mapCommitComment);
}
