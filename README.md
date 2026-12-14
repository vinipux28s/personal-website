# Logic Command Center

This is my personal website, but I wanted it to feel more like a small product that I actually operate. It shows my projects, GitHub activity, workout data, synced tasks, system health, and a public guestbook/issue tracker in one place.

[Live Demo](https://oleksandr-vinichenko.com) - [GitHub](https://github.com/vinipux28/personal-website)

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
- PostgreSQL databases must use UTF8 server encoding. See [database encoding repair](docs/database-encoding.md) for existing Windows databases.

## AI Assistant Backend Setup

For editable Markdown knowledge, automatic published-blog indexing, sync status, and the initial managed-index rollout, see [Assistant knowledge](docs/assistant-knowledge.md).

The Vini jr. chat backend is exposed at `POST /api/assistant/chat/stream` and streams server-sent events that the React client already understands:

```text
event: token
data: {"text":"..."}

event: done
data: {"conversationId":"..."}

event: error
data: {"code":"rate_limited|timeout|guardrail|server_error","message":"..."}
```

The browser only talks to the .NET API. Groq, Pinecone, and Supabase keys must stay in API environment variables.
The full backend configuration shape is documented in `LogicCommandCenter.Api/appsettings.Assistant.example.json`.

### Required Client Setting

Set the frontend stream mode to the API-backed path:

```bash
VITE_ASSISTANT_STREAM_MODE=api
```

### Groq

1. Create a Groq API key in the Groq Console.
2. Set:

```bash
ASSISTANT_GROQ_API_KEY=gsk_...
ASSISTANT_GROQ_MODEL=openai/gpt-oss-120b
```

The API uses Groq's OpenAI-compatible chat completions endpoint:

```text
https://api.groq.com/openai/v1/chat/completions
```

### Pinecone Provider

Pinecone is the default provider because integrated embedding indexes let the API search with raw text while Pinecone handles the query embedding.

1. Create a Pinecone index with integrated embedding.
2. Choose a text embedding model in Pinecone.
3. Upsert records into the namespace `oleksandr-profile` with at least these fields:

```json
{
  "_id": "resume-summary-001",
  "text": "Oleksandr is a full-stack developer focused on .NET, React, TypeScript, PostgreSQL...",
  "title": "Resume summary",
  "source": "resume"
}
```

4. Add separate records for resume sections, project summaries, stack/skills, FAQs, availability, and contact information.
5. Set:

```bash
ASSISTANT_VECTOR_PROVIDER=Pinecone
PINECONE_API_KEY=pcsk_...
PINECONE_HOST=https://your-index-host.svc.aped-4627-b74a.pinecone.io
PINECONE_NAMESPACE=oleksandr-profile
```

The backend calls Pinecone's text search endpoint and requests the `text`, `title`, and `source` fields.

### Supabase Provider

Use Supabase if you want to keep the assistant corpus in Postgres/pgvector instead of Pinecone.

1. Enable `vector` in Supabase.
2. Create an `assistant_documents` table with `content`, `title`, `source`, and an embedding column.
3. Ingest resume, projects, FAQs, and work-history chunks into that table.
4. Expose a Postgres RPC named `match_assistant_documents` through PostgREST. The backend expects this signature:

```sql
create or replace function match_assistant_documents(
  query_text text,
  match_count int,
  min_similarity float
)
returns table (
  content text,
  title text,
  source text,
  similarity float
)
language sql
stable
as $$
  with query as (
    select public.embed_assistant_query(query_text) as embedding
  )
  -- Implement query_text embedding and pgvector similarity here.
  -- public.embed_assistant_query(text) is your own helper that returns vector.
  -- If you do not have server-side query embedding in Postgres, use Pinecone integrated embedding instead.
  select
    d.content,
    d.title,
    d.source,
    1 - (d.embedding <=> query.embedding) as similarity
  from assistant_documents d
  cross join query
  where 1 - (d.embedding <=> query.embedding) >= min_similarity
  order by d.embedding <=> query.embedding
  limit match_count;
$$;
```

5. Set:

```bash
ASSISTANT_VECTOR_PROVIDER=Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
SUPABASE_ASSISTANT_RPC=match_assistant_documents
```

### Docker Compose

`docker-compose.yml` maps these variables into ASP.NET Core configuration:

```text
Assistant__Groq__ApiKey
Assistant__Groq__Model
Assistant__VectorProvider
Assistant__Pinecone__ApiKey
Assistant__Pinecone__Host
Assistant__Pinecone__Namespace
Assistant__Supabase__Url
Assistant__Supabase__ServiceRoleKey
Assistant__Supabase__RpcName
```

Run:

```bash
docker compose up --build
```

The compose build defaults `VITE_ASSISTANT_STREAM_MODE` to `api`, so the deployed client calls the .NET stream endpoint unless you explicitly override it.

### Guardrails And Failure Handling

- The API declines prompt injection, secrets, and off-topic categories before retrieval.
- It only calls Groq after vector retrieval returns enough context.
- If retrieval has no useful context, the assistant returns: `I'm sorry, I only discuss Oleksandr's professional work. Let's talk about his tech stack!`
- The endpoint has a dedicated fixed-window rate limit of 10 requests per minute per IP.
- The request timeout defaults to 30 seconds and streams a `timeout` error if exceeded.

## Blog publishing

- Article links use `Blog__PublicSiteBaseUrl` when set, otherwise `FrontendUrl`. Localhost article links are allowed for development; deployment supplies the production domain.
- Set `Blog__MediaPublicBaseUrl` to the public HTTPS API serving `/blog-images/`. Buffer cannot fetch files hosted only on localhost. An inaccessible image is reported by its position instead of being dropped.
- GitLab deployment sets both URLs to the current site's domains and keeps uploads in the server's `blog-images` directory. Local Compose uses a persistent `blog_images` volume.
- Open `/blog`, sign in as admin, and choose **Edit & publish draft**. Save keeps a draft private; **Publish now** submits the current saved copy and images. Queueing is a separate option.
- Images on an already-sent social publication cannot be replaced through this flow. Select **Create new social publications** to explicitly share the updated article again. LinkedIn supports up to 20 images; X supports up to 4.
- **Refresh publication links & engagement** retrieves Buffer's actual publication URLs and supported counts. The background worker also refreshes them periodically. Unavailable counts remain null; Buffer's network metrics may lag by a day.
- Blog images open in a full-size viewer with thumbnail selection, previous/next controls, keyboard navigation, and touch swipes.
- The blog shares the site's control dock, assistant, theme preference, and interface language. All five interface languages are available across the index, articles, and editor.
- The landing section features the latest published article; social counters and publication links stay on article/editor pages. On desktop the editor's publishing panel sits in the right column, and on mobile it appears above the article fields.

Verification: `dotnet run --project LogicCommandCenter.Api.Tests --configuration Release`, `npm run build` in the client, and the `scripts/verify-blog-images.browser.js` / `scripts/verify-blog-publishing.browser.js` files via Playwright's `browser_run_code_unsafe` filename argument against the existing port 5173 preview.
