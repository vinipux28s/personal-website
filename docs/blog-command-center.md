# Blog Command Center

Phase 1 blog engine for `oleksandr-vinichenko.xyz`.

## Routes

| Path | Access |
|------|--------|
| `/blog` | Public index (search + tag filter) |
| `/blog/{slug}` | Public reader + reactions/comments |
| `/blog/admin` | Admin markdown editor |
| `/blog/admin/{id}` | Edit existing post |

## API

OpenAPI document: `GET /openapi/v1.json` (Development).

| Method | Path | Auth |
|--------|------|------|
| GET | `/api/blog/posts` | Public (`includeDrafts` admin) |
| GET | `/api/blog/posts/by-slug/{slug}` | Public / admin drafts |
| POST/PUT/DELETE | `/api/blog/posts` | Admin |
| POST | `/api/blog/posts/{id}/repurpose` | Admin (Groq) |
| POST | `/api/blog/posts/{id}/publish` | Admin (+ Buffer / DEV.to) |
| POST | `/api/blog/posts/{postId}/comments` | User |
| POST | `/api/blog/reactions` | User |
| GET | `/api/blog/reactions/users` | Public |

## Secrets

Copy `LogicCommandCenter.Api/appsettings.Blog.example.json` into your local secrets / env:

- `Blog__Buffer__AccessToken`
- `Blog__Buffer__LinkedInProfileId`
- `Blog__Buffer__XProfileId`
- `Blog__DevTo__ApiKey` (optional)

Also mirrored in `.env.example` for Docker Compose.
