export type Person = {
  name: string | null;
  email: string | null;
  date: string | null;
  username: string | null;
  avatarUrl: string | null;
  htmlUrl: string | null;
  apiUrl: string | null;
};

export type CommitRow = {
  sha: string;
  title: string;
  message: string;
  commentCount: number;
  htmlUrl: string;
  author: Person;
  committer: Person;
};

export type AuthorSummary = {
  username: string | null;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  htmlUrl: string | null;
  apiUrl: string | null;
  commitCount: number;
};

export type CommitComment = {
  id: number;
  commitSha: string;
  body: string;
  htmlUrl: string;
  createdAt: string;
  updatedAt: string;
  commenter: {
    username: string | null;
    avatarUrl: string | null;
    htmlUrl: string | null;
    apiUrl: string | null;
  };
};
