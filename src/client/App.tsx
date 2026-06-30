import { ExternalLink, GitCommitHorizontal, MessageSquare, Search } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";

import type { AuthorSummary, CommitComment, CommitRow } from "../shared/types";

const initialRepo = "octocat/Spoon-Knife";

type LoadState = "idle" | "loading" | "ready" | "error";

function authorLabel(author: CommitRow["author"] | AuthorSummary): string {
  return author.username ?? author.name ?? author.email ?? "Unknown author";
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

function parseRepo(value: string) {
  const [owner, repo, ...rest] = value.trim().replace(/^https:\/\/github\.com\//, "").split("/");
  if (!owner || !repo || rest.length > 0) {
    throw new Error("Use the format owner/repository.");
  }

  return { owner, repo };
}

export function App() {
  const [repoInput, setRepoInput] = useState(initialRepo);
  const [activeRepo, setActiveRepo] = useState(initialRepo);
  const [selectedAuthor, setSelectedAuthor] = useState("all");
  const [commits, setCommits] = useState<CommitRow[]>([]);
  const [authors, setAuthors] = useState<AuthorSummary[]>([]);
  const [comments, setComments] = useState<CommitComment[]>([]);
  const [expandedSha, setExpandedSha] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRepo() {
      setState("loading");
      setError(null);
      setExpandedSha(null);

      try {
        const { owner, repo } = parseRepo(activeRepo);
        const base = `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
        const [nextCommits, nextAuthors, nextComments] = await Promise.all([
          fetchJson<CommitRow[]>(`${base}/commits`),
          fetchJson<AuthorSummary[]>(`${base}/authors`),
          fetchJson<CommitComment[]>(`${base}/comments`),
        ]);

        if (!controller.signal.aborted) {
          setCommits(nextCommits);
          setAuthors(nextAuthors);
          setComments(nextComments);
          setSelectedAuthor("all");
          setState("ready");
        }
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setState("error");
          setError(loadError instanceof Error ? loadError.message : "Failed to load repository data.");
        }
      }
    }

    loadRepo();

    return () => controller.abort();
  }, [activeRepo]);

  const filteredCommits = useMemo(() => {
    if (selectedAuthor === "all") return commits;
    return commits.filter((commit) => (commit.author.username ?? commit.author.email ?? commit.author.name) === selectedAuthor);
  }, [commits, selectedAuthor]);

  const commentsBySha = useMemo(() => {
    return comments.reduce<Record<string, CommitComment[]>>((acc, comment) => {
      acc[comment.commitSha] = [...(acc[comment.commitSha] ?? []), comment];
      return acc;
    }, {});
  }, [comments]);

  function submitRepo(event: FormEvent) {
    event.preventDefault();
    try {
      const { owner, repo } = parseRepo(repoInput);
      setActiveRepo(`${owner}/${repo}`);
    } catch (repoError) {
      setState("error");
      setError(repoError instanceof Error ? repoError.message : "Invalid repository.");
    }
  }

  return (
    <main className="app-shell">
      <section className="toolbar">
        <div className="brand">
          <GitCommitHorizontal aria-hidden="true" />
          <div>
            <h1>GitHub Commit Explorer</h1>
            <p>{activeRepo}</p>
          </div>
        </div>

        <form className="repo-form" onSubmit={submitRepo}>
          <label htmlFor="repo">Repository</label>
          <div className="repo-controls">
            <input
              id="repo"
              value={repoInput}
              onChange={(event) => setRepoInput(event.target.value)}
              placeholder="owner/repository"
            />
            <button type="submit" aria-label="Load repository">
              <Search size={18} />
              <span>Load</span>
            </button>
          </div>
        </form>

        <label className="author-filter">
          Author
          <select value={selectedAuthor} onChange={(event) => setSelectedAuthor(event.target.value)}>
            <option value="all">All authors</option>
            {authors.map((author) => {
              const value = author.username ?? author.email ?? author.name ?? "unknown";
              return (
                <option key={value} value={value}>
                  {authorLabel(author)} ({author.commitCount})
                </option>
              );
            })}
          </select>
        </label>
      </section>

      {state === "error" && <div className="status error">{error}</div>}
      {state === "loading" && <div className="status">Loading commits, authors, and comments...</div>}

      <section className="summary-grid" aria-label="Repository summary">
        <div>
          <span>{commits.length}</span>
          <p>Commits</p>
        </div>
        <div>
          <span>{authors.length}</span>
          <p>Authors</p>
        </div>
        <div>
          <span>{comments.length}</span>
          <p>Comments</p>
        </div>
      </section>

      <section className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Author</th>
              <th>Commit title</th>
              <th>Comments</th>
              <th>SHA</th>
            </tr>
          </thead>
          <tbody>
            {filteredCommits.map((commit) => {
              const rowComments = commentsBySha[commit.sha] ?? [];
              const isExpanded = expandedSha === commit.sha;

              return (
                <FragmentRow
                  key={commit.sha}
                  commit={commit}
                  comments={rowComments}
                  isExpanded={isExpanded}
                  onToggle={() => setExpandedSha(isExpanded ? null : commit.sha)}
                />
              );
            })}
          </tbody>
        </table>
      </section>
    </main>
  );
}

function FragmentRow({
  commit,
  comments,
  isExpanded,
  onToggle,
}: {
  commit: CommitRow;
  comments: CommitComment[];
  isExpanded: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr>
        <td>
          <div className="author-cell">
            {commit.author.avatarUrl ? <img src={commit.author.avatarUrl} alt="" /> : <span className="avatar-fallback" />}
            <span>{authorLabel(commit.author)}</span>
          </div>
        </td>
        <td>
          <a href={commit.htmlUrl} target="_blank" rel="noreferrer">
            {commit.title}
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </td>
        <td>
          {commit.commentCount > 0 || comments.length > 0 ? (
            <button className="comment-button" type="button" onClick={onToggle}>
              <MessageSquare size={16} />
              <span>{comments.length || commit.commentCount}</span>
            </button>
          ) : (
            <span className="muted">0</span>
          )}
        </td>
        <td>
          <code>{commit.sha.slice(0, 7)}</code>
        </td>
      </tr>
      {isExpanded && (
        <tr className="comment-row">
          <td colSpan={4}>
            {comments.length > 0 ? (
              <div className="comments-panel">
                {comments.map((comment) => (
                  <article key={comment.id} className="comment">
                    <div className="comment-meta">
                      {comment.commenter.avatarUrl ? <img src={comment.commenter.avatarUrl} alt="" /> : <span className="avatar-fallback" />}
                      <a href={comment.commenter.htmlUrl ?? comment.htmlUrl} target="_blank" rel="noreferrer">
                        {comment.commenter.username ?? "Unknown commenter"}
                      </a>
                      <a className="comment-link" href={comment.htmlUrl} target="_blank" rel="noreferrer">
                        View
                      </a>
                    </div>
                    <p>{comment.body}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="muted">GitHub reports comments for this commit, but none were returned on the repository comments endpoint.</p>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
