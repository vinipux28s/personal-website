# Oleksandr Vinichenko

[Portfolio](https://oleksandr-vinichenko.com/en/) · [Résumé](https://oleksandr-vinichenko.com/cv.pdf) · [Engineering notes](https://oleksandr-vinichenko.com/blog) · [GitLab](https://gitlab.com/vinipux28)

I build full-stack software and real-time, local-first tools. This repository contains my portfolio, blog and the API behind Vini jr. The homepage ships as five localized HTML documents. Work history, featured projects, selected awards, email and résumé links are available on the first response.

## Selected work

| Project | Engineering focus | Try it | Code |
| --- | --- | --- | --- |
| Motion | Offline editing, Yjs documents and local persistence | [Guest workspace](https://motion.oleksandr-vinichenko.com/?guest=1) | [GitLab](https://gitlab.com/vinipux28/motion) |
| AUTOCAR #009 | Camera geometry, OpenCV lane tracking and recovery | [Case study](https://autonomous-car.oleksandr-vinichenko.com/) | [GitLab](https://gitlab.com/vinipux28/autonomous-car) |
| Synthi IDE | Monaco, WebRTC and Rust hot reload at Vectant | [Project gallery](https://oleksandr-vinichenko.com/en/?project=synthi) | Private company project |
| DotLink | ASP.NET Core, React and SignalR | [Local feed demo](https://oleksandr-vinichenko.com/demo/dotlink) | [GitLab](https://gitlab.com/vinipux28/dotlink) |
| Atomity Frontend Challenge | Explore sample inventory costs by category, product and metric | [Demo](https://atomity-technical-task.vercel.app/) | [GitLab](https://gitlab.com/vinipux28/atomity-technical-task) |

## Architecture

```mermaid
flowchart LR
  Browser -->|HTML, PDF and versioned assets| Nginx
  Nginx --> React[React + Vite]
  React -->|Blog and chat| API[ASP.NET Core]
  API --> PostgreSQL
  API -->|Knowledge and streamed answers| Providers[Search and language model]
  Worker[Background workers] -->|Public development snapshot| API
  Worker -->|Batched queries| GitLab
```

- **Rendering.** [The build](LogicCommandCenter.Client/scripts/build-ssg.mjs) renders one React tree for each language. Critical CSS and a small preference script run before paint. Hydration reuses the markup and loads optional features such as the interactive map, chat and gallery on request. [Rendering details](docs/react-hydration.md).
- **Content.** [Work history](LogicCommandCenter.Client/src/i18n/data/background.ts), [projects](LogicCommandCenter.Client/src/components/features/projects/projects-data.ts) and [awards](LogicCommandCenter.Client/src/components/features/dashboard/achievement-data.ts) use stable identifiers. [The client guide](LogicCommandCenter.Client/README.md) covers the five printable résumés and browser checks.
- **Publishing.** ASP.NET Core on .NET 10 and EF Core persist posts and media metadata in PostgreSQL. A migration adds the [AUTOCAR article](https://oleksandr-vinichenko.com/blog/autocar-opencv-second-lap) once. A matching slug or subsequent editorial changes take precedence. Social publishing is a separate admin action.
- **Assistant.** The server handles common recruiter questions using a small set of approved facts. Other questions use the [knowledge index](docs/assistant-knowledge.md) and streamed responses. The server and client validate [navigation actions](docs/assistant-ui-actions.md).
- **Development activity.** The API caches provider snapshots independently of the homepage. GitLab event pagination follows the server's next-page signal. One authenticated listing checks both project and repository visibility for personal projects. Anonymous GraphQL batches verify shared projects, issue visibility and pipeline data. A rate limit stops further requests until the reset time. Verified pushes remain available if optional lookups are limited. If no activity can be verified, the last successful snapshot stays in use. Bulk pushes without per-commit evidence remain marked partial.

## Running locally

For client-only work, follow the [client instructions](LogicCommandCenter.Client/README.md). For the full stack use Docker Compose with a local PostgreSQL 16 database.

1. Copy `.env.example` to `.env` if you have no existing configuration. Set local PostgreSQL credentials, a unique `Jwt__Key` and OAuth configuration. Use local or test credentials for integrations.
2. Keep tokens in server configuration. Any `VITE_*` setting is public in the bundle. `GitLab__Token` needs read access only for development activity. The homepage works without provider tokens.
3. Run `docker compose up --build`. The client listens at [localhost:3000](http://localhost:3000) and the API at [localhost:8080](http://localhost:8080/api/systemstatus/health).

Run backend checks from the repository root with the .NET 10 SDK.

```sh
dotnet build LogicCommandCenter.sln
dotnet run --project LogicCommandCenter.Api.Tests
dotnet run --project LogicCommandCenter.Api.Tests -- --development-metrics
dotnet run --project LogicCommandCenter.Api -- --validate-assistant-knowledge
```

The database suites use `TEST_BLOG_DATABASE_CONNECTION` pointing to an isolated test database. Run `--assistant-knowledge-postgres`, `--blog-pinning-postgres`, `--blog-views-postgres` or `--buffer-publish-postgres` one at a time with the test project. The fixtures can replace test tables and data.

## Delivery

GitLab CI verifies the client and API, builds Docker images and deploys a password-protected preview per feature branch. The portfolio and Motion guest branches have paired previews. Production links use the public Motion host. The optional spelling alias `oleksandr-vinchenko.com` has a permanent redirect in Nginx. It needs domain ownership, DNS, a TLS certificate and routing to that virtual host at the edge before it can receive traffic.

## AI Assistant Backend Setup

For editable Markdown knowledge, automatic published-blog indexing, sync status, and the initial managed-index rollout, see [Assistant knowledge](docs/assistant-knowledge.md).

The React client receives server-sent events from `POST /api/assistant/chat/stream`.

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

Use this setting for the API stream.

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
- Standalone questions on pronunciation, compensation, location and availability can be answered without a vector query. Mixed questions and attachments use the contextual path.
- The assistant avoids guessing personal details when evidence is missing.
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
- The blog shares the site's header controls, assistant, theme preference, and interface language. All five interface languages are available across the index, articles, and editor.
- The index features a pinned or recent article once. Visitors see the search and tag filters at 15 published posts. View counts stay in admin tools. On desktop the editor's publishing panel sits in the right column, and on mobile it appears above the article fields.
