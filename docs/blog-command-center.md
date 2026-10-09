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
| PUT | `/api/blog/posts/{id}/pin` | Admin; body `{ "isPinned": true }` (or `false` to unpin) |
| POST | `/api/blog/posts/{id}/repurpose` | Admin (Groq) |
| POST | `/api/blog/posts/{id}/publish` | Admin (+ Buffer / DEV.to) |
| POST | `/api/blog/posts/{postId}/comments` | User |
| POST | `/api/blog/reactions` | User |
| GET | `/api/blog/reactions/users` | Public |

Blog posts use a structured `imageUrls` array separate from markdown. The first URL is image 1, the second URL is image 2, and so on. Admin image upload stores files under `/blog-images/*` and returns direct URLs. Buffer dispatch sends those URLs as ordered image `assets`; Buffer only accepts public, direct HTTPS media URLs, so configure `Blog__MediaPublicBaseUrl` to the deployed HTTPS API/media origin before dispatching image posts.

Admins can pin or unpin posts from the blog list. Published pins appear first and take priority in the featured slot; pinning a draft does not make it public. The `BlogPostPinning` migration adds persisted pin state and leaves existing posts unpinned. Article gallery previews and Markdown images have height limits, with full-size gallery browsing available in the image viewer. Social engagement appears beside the native reactions above the comments.

To verify pin persistence and migration behavior, set `TEST_BLOG_DATABASE_CONNECTION` to a local PostgreSQL connection and run `dotnet run --project LogicCommandCenter.Api.Tests --configuration Release -- --blog-pinning-postgres`. The check creates and removes its own schema. Browser checks live in `LogicCommandCenter.Client/scripts/verify-blog-layout.browser.js` and use mocked APIs.

## Secrets

Copy `LogicCommandCenter.Api/appsettings.Blog.example.json` into your local secrets / env:

- `Blog__Buffer__AccessToken`
- `Blog__Buffer__LinkedInChannelId`
- `Blog__Buffer__XChannelId`
- `Blog__MediaPublicBaseUrl` (public HTTPS API/media origin used for uploaded Buffer assets)
- `Blog__DevTo__ApiKey` (optional)

Also mirrored in `.env.example` for Docker Compose.
