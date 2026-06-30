import { describe, expect, it } from "vitest";

import {
  mapCommit,
  mapCommitComment,
  summarizeAuthors,
} from "../src/server/githubMappers";

const linkedAuthor = {
  login: "octocat",
  avatar_url: "https://avatars.githubusercontent.com/u/583231?v=4",
  html_url: "https://github.com/octocat",
  url: "https://api.github.com/users/octocat",
};

describe("github mappers", () => {
  it("maps commit rows with author details, first-line title, and comment count", () => {
    const result = mapCommit({
      sha: "abc123",
      html_url: "https://github.com/acme/repo/commit/abc123",
      author: linkedAuthor,
      committer: null,
      commit: {
        message: "Add commit explorer\n\nLong body is not part of the title",
        comment_count: 3,
        author: {
          name: "Mona Lisa",
          email: "mona@example.com",
          date: "2026-06-30T10:00:00Z",
        },
        committer: {
          name: "Hub Bot",
          email: "hub@example.com",
          date: "2026-06-30T10:05:00Z",
        },
      },
    });

    expect(result).toEqual({
      sha: "abc123",
      title: "Add commit explorer",
      message: "Add commit explorer\n\nLong body is not part of the title",
      commentCount: 3,
      htmlUrl: "https://github.com/acme/repo/commit/abc123",
      author: {
        name: "Mona Lisa",
        email: "mona@example.com",
        date: "2026-06-30T10:00:00Z",
        username: "octocat",
        avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
        htmlUrl: "https://github.com/octocat",
        apiUrl: "https://api.github.com/users/octocat",
      },
      committer: {
        name: "Hub Bot",
        email: "hub@example.com",
        date: "2026-06-30T10:05:00Z",
        username: null,
        avatarUrl: null,
        htmlUrl: null,
        apiUrl: null,
      },
    });
  });

  it("summarizes unique authors and counts authored commits", () => {
    const commits = [
      mapCommit({
        sha: "one",
        html_url: "https://github.com/acme/repo/commit/one",
        author: linkedAuthor,
        committer: null,
        commit: {
          message: "First",
          comment_count: 0,
          author: { name: "Mona", email: "mona@example.com", date: "2026-06-29T00:00:00Z" },
          committer: { name: "Mona", email: "mona@example.com", date: "2026-06-29T00:00:00Z" },
        },
      }),
      mapCommit({
        sha: "two",
        html_url: "https://github.com/acme/repo/commit/two",
        author: linkedAuthor,
        committer: null,
        commit: {
          message: "Second",
          comment_count: 0,
          author: { name: "Mona", email: "mona@example.com", date: "2026-06-30T00:00:00Z" },
          committer: { name: "Mona", email: "mona@example.com", date: "2026-06-30T00:00:00Z" },
        },
      }),
      mapCommit({
        sha: "three",
        html_url: "https://github.com/acme/repo/commit/three",
        author: null,
        committer: null,
        commit: {
          message: "Third",
          comment_count: 0,
          author: { name: "Unlinked Dev", email: "dev@example.com", date: "2026-06-30T00:00:00Z" },
          committer: { name: "Unlinked Dev", email: "dev@example.com", date: "2026-06-30T00:00:00Z" },
        },
      }),
    ];

    expect(summarizeAuthors(commits)).toEqual([
      {
        username: "octocat",
        name: "Mona",
        email: "mona@example.com",
        avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
        htmlUrl: "https://github.com/octocat",
        apiUrl: "https://api.github.com/users/octocat",
        commitCount: 2,
      },
      {
        username: null,
        name: "Unlinked Dev",
        email: "dev@example.com",
        avatarUrl: null,
        htmlUrl: null,
        apiUrl: null,
        commitCount: 1,
      },
    ]);
  });

  it("maps commit comments with commit sha, commenter details, body, and html url", () => {
    expect(
      mapCommitComment({
        id: 42,
        commit_id: "abc123",
        body: "Looks good to me",
        html_url: "https://github.com/acme/repo/commit/abc123#commitcomment-42",
        created_at: "2026-06-30T11:00:00Z",
        updated_at: "2026-06-30T11:05:00Z",
        user: linkedAuthor,
      }),
    ).toEqual({
      id: 42,
      commitSha: "abc123",
      body: "Looks good to me",
      htmlUrl: "https://github.com/acme/repo/commit/abc123#commitcomment-42",
      createdAt: "2026-06-30T11:00:00Z",
      updatedAt: "2026-06-30T11:05:00Z",
      commenter: {
        username: "octocat",
        avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
        htmlUrl: "https://github.com/octocat",
        apiUrl: "https://api.github.com/users/octocat",
      },
    });
  });
});
