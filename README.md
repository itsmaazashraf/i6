# GitHub Commit Explorer

Full-stack TypeScript technical test implementation using Node.js, Express, React, Vite, and Docker.

## Features

- `GET /api/repos/:owner/:repo/commits` returns commits with author and committer details, commit title, commit URL, and comment count.
- `GET /api/repos/:owner/:repo/authors` returns unique commit authors with profile details and authored commit counts.
- `GET /api/repos/:owner/:repo/comments` returns repository commit comments with commit SHA, commenter details, body, and comment URL.
- React UI lets a user enter `owner/repository`, filter commits by author, and preview comments for commits.

## Run Locally

Environment variables are optional. Copy `.env.example` if you want to configure them:

```bash
cp .env.example .env
```

```bash
npm install
npm run dev
```

The client runs on `http://localhost:5173` and proxies API requests to `http://localhost:3000`.

## Environment Variables

No environment variable is required for normal public repository testing.

- `GITHUB_TOKEN` is optional and increases GitHub REST API rate limits. Without it, the app still works for public repositories but uses GitHub's lower unauthenticated limit.
- `PORT` is optional and controls the Express server port. It defaults to `3000`.

Example:

```bash
GITHUB_TOKEN=your_token_here
PORT=3000
```

## Run With Docker

Docker Compose reads `GITHUB_TOKEN` from your shell or `.env` file if present.

```bash
docker compose up --build
```

Then open `http://localhost:3000`.

## Code Structure

- `src/server` contains the Express app, GitHub API client, and response mappers.
- `src/client` contains the React UI and styling.
- `src/shared` contains TypeScript types shared by the server and client.
- `tests` contains Vitest coverage for the GitHub response mapping behavior.

## Libraries And Frameworks

- TypeScript for static typing.
- Express for the API server.
- Zod for repository parameter validation.
- React and Vite for the frontend.
- Vitest for tests.
- Docker and Docker Compose for containerized execution.

## AI Tooling

This implementation was created with Codex assistance. The workflow used the supplied PDF requirements, test-first mapper coverage, implementation of the API and UI, and local verification through tests and build commands.
