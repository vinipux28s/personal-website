# Editing chatbot knowledge

Edit the Markdown files in `LogicCommandCenter.Api/Knowledge/` locally or through GitLab. Each file starts with a `# Title` heading followed by nonempty content. Filenames identify entries: renaming a file removes the old entry and creates a new one. The initial twelve files preserve the text exported from the original Pinecone profile index.

Commit and deploy to update manually maintained knowledge. These files ship inside the API image; no credentials belong in them. All their content is intended for public chatbot answers. The API publishes the files as deployment content, not as public static downloads.

Published blog posts require no extra step. Every 15 seconds, the worker checks their titles, excerpts, tags, slugs, and complete Markdown bodies. Drafts, comments, private social drafts, and deleted posts are excluded. Pinning, social metrics, and other unrelated metadata do not force reindexing.

## Synchronization

The managed namespace has the form `<prefix>-<deployment>-<identity hash>-managed`. `Assistant__Pinecone__Namespace` supplies the prefix. `Assistant__Knowledge__DeploymentId` identifies the deployment: GitLab supplies `production` or `preview/<branch>`, and local Docker supplies `local`. Without an explicit ID, development uses `local`; other environments use the configured frontend host, falling back to `local` when no URL is configured.

The identity hash includes the full prefix and deployment ID, public frontend host, ASP.NET environment, and PostgreSQL host, port, database, and search path. Different databases and deployments cannot overwrite or clean up each other's records, even when they share a Pinecone index and environment-file credentials. Including the public host also separates production installations that use the same internal Docker database hostname. Password rotation does not change the namespace. Labels are shortened for readability, but the hash uses the full identity. Replicas with the same configuration share a namespace and advisory lock.

Every API indexes all published posts from **its own configured PostgreSQL database**. Existing posts are included on the first reconciliation. Local runs never import production articles unless explicitly connected to that database; their namespace remains separate from production. Moving to a different deployment ID or database creates a fresh managed namespace and journal, which the worker backfills automatically. Historical namespaces are preserved and are not searched by the new deployment.

PostgreSQL stores source revisions, every record ID that may have been written, pending cleanup, failure counts, and retry times. The worker journals IDs before remote writes, replaces chunks using revision-specific IDs, and removes obsolete revisions after upserting the replacement. A database advisory lock prevents overlapping workers for the same namespace. Retries start at 15 seconds and back off to 15 minutes. A new content revision resets its backoff.

New requests validate every retrieved chunk against the current source, revision, and content. Updated, deleted, unpublished, and unknown records cannot enter the prompt while the provider catches up. Content may be briefly unavailable during indexing. Answers already displayed or streaming cannot be recalled. Invalid knowledge files pause reconciliation and fail retrieval rather than allowing old files to be used.

`GET /api/assistant/knowledge/status` requires the existing authenticated admin session. It reports the deployment ID, resolved namespace, whether the worker and managed retrieval are enabled, whether Pinecone credentials are configured, published article count, source titles, pending counts, failed sources, retry times, and last successful writes. Pending compares the live sources with the journal, so changes appear before the next worker cycle. Successful writes may still need a short time to become searchable in Pinecone. Startup logs name the namespace; failures include exception details without Pinecone response bodies or indexed content.

## First deployment and rollback

Managed retrieval and synchronization are enabled by default in GitLab deployments. The deploy job overrides knowledge flags inherited from `APP_ENV_FILE`, supplies a deployment ID, and requires Pinecone host/key when synchronization is enabled. New namespaces become available after the background worker backfills them; retrieval fails closed while that happens. To stage a cutover while retaining the legacy profile index:

1. Set the GitLab variable `ASSISTANT_USE_MANAGED_INDEX=false` and keep `ASSISTANT_KNOWLEDGE_SYNC_ENABLED=true`. Deploy a new image built from the feature commit. The chatbot continues reading `Assistant__Pinecone__Namespace` while the background worker backfills the separate managed namespace. For a manual deployment, use the corresponding `Assistant__Knowledge__UseManagedIndex` and `Assistant__Knowledge__Enabled` environment variables.
2. Check the authenticated status endpoint until pending and failure counts reach zero. Alternatively run `dotnet LogicCommandCenter.Api.dll --assistant-sync-once` inside the deployed API container. This command performs reconciliation, checks the journal, and exits without starting background integrations. Failed or pending synchronization exits unsuccessfully.
3. Verify managed retrieval in preview, then set `ASSISTANT_USE_MANAGED_INDEX=true` in production and redeploy. All blog freshness checks apply to managed retrieval. Do not leave production on legacy retrieval after enabling the new workflow.
4. For an explicit rollback, set `ASSISTANT_USE_MANAGED_INDEX=false`. This restores the original profile-only namespace and its old behavior; blog synchronization can continue in the managed namespace. Keep the original namespace intact until rollback is no longer needed. `ASSISTANT_KNOWLEDGE_SYNC_ENABLED=false` pauses the worker without affecting blog saves.

A 404 from the status endpoint usually indicates that deployment does not contain this feature; check the API hostname and deployed image before diagnosing Pinecone. Build and deploy the feature on that branch. A 401/403 means the endpoint requires an authenticated admin. Retrying a pipeline built from an older commit cannot add these changes.

The automated ingestion implementation uses Pinecone integrated embeddings, matching the current deployment. The existing Supabase search adapter remains available but does not gain an ingestion worker from this change.

## Checks

From the API directory, run `dotnet run --configuration Release -- --validate-assistant-knowledge`. The same validation runs in CI, and Markdown-only changes trigger the existing application pipeline.

Run `dotnet run --project LogicCommandCenter.Api.Tests --configuration Release` for the default backend checks. Set `TEST_BLOG_DATABASE_CONNECTION` to a local PostgreSQL connection and add `-- --assistant-knowledge-postgres` to exercise migration, both publishing paths, revision cleanup, stale exclusion, retries, and restart recovery in a disposable schema.

For real provider verification, also set `TEST_PINECONE_HOST` and `TEST_PINECONE_API_KEY`, then use `-- --assistant-knowledge-pinecone`. It creates a random test namespace, exercises the workflow, verifies semantic retrieval, and deletes only its journaled test records. It never takes its namespace from production configuration.

Optionally set `TEST_GROQ_API_KEY` to extend that check with a real article answer and a server-validated reading action. The live check backfills all bundled Markdown files alongside a temporary verification entry.

From the client directory, run `node scripts/verify-assistant-actions.mjs` for the parser checks included in CI. With a preview server running on port 4173 and Playwright installed, run `node scripts/verify-assistant-blog.mjs` for browser verification across five locales and both application shells. `ASSISTANT_BROWSER_BASE` overrides the server URL; `PLAYWRIGHT_MODULE_PATH` can point to an existing Playwright package without adding an application dependency.
