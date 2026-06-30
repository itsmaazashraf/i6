import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { ZodError } from "zod";

import { getCommitComments, getCommits, GitHubApiError, parseRepoParams } from "./githubClient";
import { summarizeAuthors } from "./githubMappers";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use(express.static("dist/client"));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/repos/:owner/:repo/commits", async (req, res, next) => {
    try {
      const commits = await getCommits(parseRepoParams(req.params));
      res.json(commits);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/repos/:owner/:repo/authors", async (req, res, next) => {
    try {
      const commits = await getCommits(parseRepoParams(req.params));
      res.json(summarizeAuthors(commits));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/repos/:owner/:repo/comments", async (req, res, next) => {
    try {
      const comments = await getCommitComments(parseRepoParams(req.params));
      res.json(comments);
    } catch (error) {
      next(error);
    }
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof ZodError) {
      res.status(400).json({ error: "Invalid repository owner or name." });
      return;
    }

    if (error instanceof GitHubApiError) {
      res.status(error.status).json({ error: error.message });
      return;
    }

    console.error(error);
    res.status(500).json({ error: "Unexpected server error." });
  });

  return app;
}
