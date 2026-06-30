import { afterEach, describe, expect, it, vi } from "vitest";

import { getCommits } from "../src/server/githubClient";

const originalFetch = globalThis.fetch;

function githubResponse(body: unknown, link: string | null = null) {
  return {
    ok: true,
    json: async () => body,
    headers: {
      get: (name: string) => (name.toLowerCase() === "link" ? link : null),
    },
  } as Response;
}

function commit(sha: string) {
  return {
    sha,
    html_url: `https://github.com/acme/repo/commit/${sha}`,
    author: null,
    committer: null,
    commit: {
      message: `Commit ${sha}`,
      comment_count: 0,
      author: { name: "Dev", email: "dev@example.com", date: "2026-06-30T00:00:00Z" },
      committer: { name: "Dev", email: "dev@example.com", date: "2026-06-30T00:00:00Z" },
    },
  };
}

describe("github client", () => {
  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("follows GitHub pagination links for commits", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        githubResponse(
          [commit("one")],
          '<https://api.github.com/repos/acme/repo/commits?per_page=100&page=2>; rel="next"',
        ),
      )
      .mockResolvedValueOnce(githubResponse([commit("two")]));
    globalThis.fetch = fetchMock;

    const commits = await getCommits({ owner: "acme", repo: "repo" });

    expect(commits.map((row) => row.sha)).toEqual(["one", "two"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://api.github.com/repos/acme/repo/commits?per_page=100&page=2",
      expect.any(Object),
    );
  });
});
