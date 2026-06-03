# Logic Command Center

Full-stack personal operating system and portfolio that turns a personal site into a live dashboard for work, learning, fitness, and public feedback.

[Live Demo](https://oleksandr-vinichenko.xyz) - [GitHub](https://github.com/vinipux28/personal-website)

## Project Card

Project name:
Logic Command Center

One-line pitch:
A public personal website that doubles as a real-time command center for portfolio content, GitHub activity, workout data, task sync, GitHub-style visitor feedback, and self-hosted observability.

Problem:
Most portfolio sites are static and low-signal. This project solves that by turning a portfolio into a living product that shows current work, operational health, activity streams, and structured feedback in one place.

Role:
Solo full-stack engineer

Status:
Live

Dates:
December 2025 - Present

Stack:
Frontend: React 19, TypeScript, Vite, Tailwind CSS, Motion, Embla, Leaflet, Recharts, Primer UI
Backend: ASP.NET Core, SignalR, Server-Sent Events, JWT auth, OAuth
Database: PostgreSQL, Entity Framework Core
Infra: Docker, Docker Compose, GitHub Actions, Nginx
AI/tools: GitHub API, Notion API, Hevy API, EmailJS
Observability: self-hosted Umami analytics, Beszel host/container monitoring, GoAccess log analytics

Core features:
- Real-time system dashboard for GitHub, workouts, and task metrics
- GitHub-style issue tracker and guestbook with labels, assignees, reactions, replies, and timeline events
- Live notifications over SSE plus SignalR-powered bidirectional updates
- OAuth login with GitHub and Google plus JWT-based session handling
- Self-hosted Umami user activity tracking across all of my projects, with Beszel and GoAccess connected for operational visibility
- Interactive portfolio sections including map, projects, achievements, and downloadable CV
- Manual sync pipeline with cooldowns, cached snapshots, and background workers

Technical depth:
- Built a hybrid real-time architecture using both SignalR and SSE for different delivery patterns
- Implemented background sync workers for GitHub, Hevy, and Notion with deduplication, caching, and manual-trigger orchestration
- Designed a GitHub-inspired issue system on top of a custom relational model with nested replies, reactions, labels, projects, and timeline history
- Connected every project to self-hosted Umami for user activity analytics, then added self-hosted Beszel and GoAccess for host, container, and access-log observability
- Added rate-limited sync triggers, startup migrations, OAuth flows, and environment-driven container deployment

Scale/signals:
- 170 tracked files in the repo
- ~21.5k lines across `*.cs`, `*.ts`, and `*.tsx`
- 58 frontend source files and 40 C# backend files
- 3 Dockerized services: client, API, PostgreSQL
- 3 background sync workers and 2 real-time hubs
- 3 self-hosted observability surfaces: Umami, Beszel, and GoAccess
- Public production deployment responding on `https://oleksandr-vinichenko.xyz`

My contribution:
Based on the repository, this looks like an end-to-end solo build: frontend UI, backend API, database model, auth, real-time transport, external integrations, Docker setup, and CI/CD. No team-specific ownership split is visible in the repo.

Architecture summary:
The frontend is a Vite/React SPA served separately from an ASP.NET Core API. The API persists relational data in PostgreSQL, exposes REST endpoints for app features, uses SignalR hubs for live client updates, and streams system events over SSE for notification-style delivery. Background workers poll GitHub and Hevy on intervals, Notion sync populates task data, and all external results are normalized into a shared dashboard cache so the UI can read fast cached snapshots instead of triggering expensive live fetches.

Screenshots:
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

Demo URL:
https://oleksandr-vinichenko.xyz

GitHub URL:
https://github.com/vinipux28/personal-website

Case study URL:
Not available yet

Highlight metrics:
- ~21.5k lines of app source
- 3 external data integrations
- 2 real-time transports in one product

Tags:
React, TypeScript, .NET, ASP.NET Core, PostgreSQL, SignalR, SSE, OAuth, Docker, GitHub Actions, Notion API, Hevy API, Umami, Beszel, GoAccess

Lessons learned:
- Mixing SSE and SignalR works well when each transport has a narrow responsibility instead of forcing one abstraction everywhere.
- A cache-first backend makes dashboards feel instant and protects external APIs from unnecessary burst traffic.
- Recreating a familiar workflow like GitHub Issues inside a portfolio is a strong way to demonstrate product thinking, not just visual polish.

Media available:
- Public live demo
- Logo/icon: `LogicCommandCenter.Client/public/icon.png`
- Profile and CV assets in `LogicCommandCenter.Client/public/`
- Portfolio screenshots: `portfolio_screenshot.png` through `portfolio_screenshot5.png`
- Observability screenshots: `portfolio_pic1.png`, `portfolio_pic2.png`, `portfolio_pic3.png`

## Why It Stands Out

This is stronger than a normal portfolio because it behaves like an operated product. It combines product design, frontend execution, backend systems, authentication, real-time messaging, background processing, external API integration, and deployment discipline in one cohesive application.

The most impressive part is the ambition of the scope relative to the format: a personal website that includes a live operational dashboard and a GitHub-like collaboration surface instead of static cards and screenshots.

## Architecture

```text
React SPA
  -> REST API for reads/writes
  -> SignalR hubs for live state updates
  -> SSE stream for dashboard notifications

ASP.NET Core API
  -> PostgreSQL via EF Core
  -> Background workers for GitHub, Hevy, Notion sync
  -> Dashboard cache for low-latency reads
  -> OAuth + JWT auth for user identity
```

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

## Selected Engineering Notes

- The API applies EF Core migrations on startup.
- Manual sync requests return immediately and complete asynchronously in background workers.
- The dashboard reads cached state instead of blocking on third-party APIs.
- The feedback system models issues, replies, reactions, assignees, labels, and timeline events as first-class backend data.

## Current Gaps

- Live analytics and server dashboards are self-hosted and operational, but raw usage exports are not committed to the repo.
- Some public assets in `public/` are personal certificates rather than product media, so a cleaner media pack would improve presentation.
