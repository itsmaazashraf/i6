import type { AuthorSummary, CommitComment, CommitRow, Person } from "../shared/types";

type GitHubUser = {
  login?: string;
  avatar_url?: string;
  html_url?: string;
  url?: string;
} | null;

type GitPerson = {
  name?: string | null;
  email?: string | null;
  date?: string | null;
} | null;

export type GitHubCommit = {
  sha: string;
  html_url: string;
  author: GitHubUser;
  committer: GitHubUser;
  commit: {
    message: string;
    comment_count?: number;
    author: GitPerson;
    committer: GitPerson;
  };
};

export type GitHubCommitComment = {
  id: number;
  commit_id: string;
  body: string;
  html_url: string;
  created_at: string;
  updated_at: string;
  user: GitHubUser;
};

function mapPerson(gitPerson: GitPerson, user: GitHubUser): Person {
  return {
    name: gitPerson?.name ?? null,
    email: gitPerson?.email ?? null,
    date: gitPerson?.date ?? null,
    username: user?.login ?? null,
    avatarUrl: user?.avatar_url ?? null,
    htmlUrl: user?.html_url ?? null,
    apiUrl: user?.url ?? null,
  };
}

function authorKey(author: CommitRow["author"]): string {
  return author.username ? `user:${author.username}` : `email:${author.email ?? author.name ?? "unknown"}`;
}

export function mapCommit(commit: GitHubCommit): CommitRow {
  const title = commit.commit.message.split(/\r?\n/, 1)[0]?.trim() || "(no commit title)";

  return {
    sha: commit.sha,
    title,
    message: commit.commit.message,
    commentCount: commit.commit.comment_count ?? 0,
    htmlUrl: commit.html_url,
    author: mapPerson(commit.commit.author, commit.author),
    committer: mapPerson(commit.commit.committer, commit.committer),
  };
}

export function summarizeAuthors(commits: CommitRow[]): AuthorSummary[] {
  const summaries = new Map<string, AuthorSummary>();

  for (const commit of commits) {
    const key = authorKey(commit.author);
    const existing = summaries.get(key);

    if (existing) {
      existing.commitCount += 1;
      continue;
    }

    summaries.set(key, {
      username: commit.author.username,
      name: commit.author.name,
      email: commit.author.email,
      avatarUrl: commit.author.avatarUrl,
      htmlUrl: commit.author.htmlUrl,
      apiUrl: commit.author.apiUrl,
      commitCount: 1,
    });
  }

  return [...summaries.values()].sort((a, b) => {
    if (b.commitCount !== a.commitCount) return b.commitCount - a.commitCount;
    return (a.username ?? a.name ?? a.email ?? "").localeCompare(b.username ?? b.name ?? b.email ?? "");
  });
}

export function mapCommitComment(comment: GitHubCommitComment): CommitComment {
  return {
    id: comment.id,
    commitSha: comment.commit_id,
    body: comment.body,
    htmlUrl: comment.html_url,
    createdAt: comment.created_at,
    updatedAt: comment.updated_at,
    commenter: {
      username: comment.user?.login ?? null,
      avatarUrl: comment.user?.avatar_url ?? null,
      htmlUrl: comment.user?.html_url ?? null,
      apiUrl: comment.user?.url ?? null,
    },
  };
}
