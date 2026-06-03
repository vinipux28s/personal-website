# Logic Command Center

This is my personal website, but I wanted it to feel more like a small product that I actually operate. It shows my projects, GitHub activity, workout data, synced tasks, system health, and a public guestbook/issue tracker in one place.

[Live Demo](https://oleksandr-vinichenko.xyz) - [GitHub](https://github.com/vinipux28/personal-website)

## What It Does

- Shows a live dashboard for GitHub, workouts, tasks, and system status
- Displays my projects, achievements, map, profile, and CV
- Includes a GitHub-style public feedback area with issues, labels, replies, reactions, and timeline events
- Uses SignalR and SSE for real-time updates and notifications
- Syncs data from GitHub, Hevy, and Notion in the background
- Tracks activity for all of my projects with self-hosted Umami
- Uses self-hosted Beszel and GoAccess for server, container, and traffic monitoring

## Stack

Frontend:
React 19, TypeScript, Vite, Tailwind CSS, Motion, Embla, Leaflet, Recharts, Primer UI

Backend:
ASP.NET Core, SignalR, Server-Sent Events, JWT auth, OAuth

Database:
PostgreSQL, Entity Framework Core

Infra:
Docker, Docker Compose, GitHub Actions, Nginx

Integrations:
GitHub API, Notion API, Hevy API, EmailJS

Observability:
self-hosted Umami, Beszel, GoAccess

## Why I Built It

Most portfolio sites are static. I wanted mine to be useful to me after shipping it, not just something people look at once. That is why the site has a real dashboard, background workers, auth, public feedback, and monitoring around it.

The portfolio is also connected to the same kind of tooling I use for my other projects. Umami tracks user activity across my projects, Beszel monitors the host and containers, and GoAccess gives me access-log analytics. Everything here is self-hosted.

## Architecture

```text
React SPA
  -> REST API for reads and writes
  -> SignalR hubs for live state updates
  -> SSE stream for dashboard notifications

ASP.NET Core API
  -> PostgreSQL via EF Core
  -> Background workers for GitHub, Hevy, and Notion sync
  -> Dashboard cache for fast reads
  -> OAuth + JWT auth for user identity
```

The frontend is a Vite/React app served separately from the ASP.NET Core API. The API stores app data in PostgreSQL, exposes REST endpoints, sends live updates through SignalR, and streams notification-style events with SSE.

The background workers poll GitHub and Hevy on intervals, while Notion sync fills the task data. External API results are normalized into a dashboard cache so the UI can read quickly instead of making every screen wait on third-party services.

## Project Details

- Solo full-stack build
- Live since December 2025
- About 21.5k lines across C#, TypeScript, and TSX
- 170 tracked files
- 58 frontend source files and 40 backend C# files
- 3 Dockerized services: client, API, PostgreSQL
- 3 background sync workers
- 2 real-time transports: SignalR and SSE
- 3 self-hosted observability tools: Umami, Beszel, GoAccess

## Screenshots

Portfolio UI:

- `LogicCommandCenter.Client/public/portfolio_screenshot.png`
- `LogicCommandCenter.Client/public/portfolio_screenshot2.png`
- `LogicCommandCenter.Client/public/portfolio_screenshot3.png`
- `LogicCommandCenter.Client/public/portfolio_screenshot4.png`
- `LogicCommandCenter.Client/public/portfolio_screenshot5.png`

Self-hosted observability:

- `LogicCommandCenter.Client/public/portfolio_pic1.png` - Umami portfolio analytics
- `LogicCommandCenter.Client/public/portfolio_pic2.png` - Beszel host and container monitoring
- `LogicCommandCenter.Client/public/portfolio_pic3.png` - GoAccess traffic analytics

## Repository Layout

```text
LogicCommandCenter.Client/   React frontend
LogicCommandCenter.Api/      ASP.NET Core API
.github/workflows/           CI/CD pipelines
docker-compose.yml           Local multi-service orchestration
```

## Local Development

### Prerequisites

- Node.js 20+
- .NET 8 SDK
- Docker Desktop

### Environment

Copy `.env.example` to `.env` and provide values for:

- PostgreSQL credentials
- Hevy API token
- Notion API token and database ID
- At least one GitHub username/token pair
- Optional EmailJS variables for the contact flow

### Run With Docker

```bash
docker compose up --build
```

Frontend: `http://localhost:3000`

API: `http://localhost:8080`

### Run Services Separately

```bash
# API
cd LogicCommandCenter.Api
dotnet run

# Client
cd LogicCommandCenter.Client
npm install
npm run dev
```

## Engineering Notes

- I use SignalR for bidirectional live updates and SSE for lightweight notification streams.
- Manual sync requests return immediately and finish in background workers.
- The dashboard reads cached snapshots instead of blocking on every external API call.
- The feedback system models issues, replies, reactions, assignees, labels, and timeline events as real backend data.
- The API applies EF Core migrations on startup.
