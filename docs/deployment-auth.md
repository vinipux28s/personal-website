# Google and GitHub login behind Caddy

Caddy accepts public HTTPS and forwards HTTP to the API on the private Docker network. The API must consume forwarded headers before authentication to generate HTTPS OAuth callbacks. GitLab deployments set `ReverseProxy__Enabled=true` and restrict forwarded hosts to the deployment's API hostname. The API trusts one forwarding hop from loopback or private IPv4 networks; the deployed API has no published host port. Local Docker disables forwarding and continues to use direct HTTP.

For another proxy topology, configure trusted networks and host restrictions in `Program.cs` before enabling forwarding. Do not expose the API container's HTTP port publicly with this private-network trust configuration. See [ASP.NET Core proxy configuration](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/proxy-load-balancer?view=aspnetcore-10.0).

Both provider client IDs and secrets belong in the GitLab `APP_ENV_FILE` file variable. Deployment fails when either provider's credentials are absent. The frontend receives only the API URL; provider secrets remain in the API environment.

| Deployment | Google redirect URI | GitHub redirect URI |
| --- | --- | --- |
| Production | `https://api.oleksandr-vinichenko.com/signin-google` | `https://api.oleksandr-vinichenko.com/api/signin-github` |
| Production (legacy `.xyz`) | `https://api.oleksandr-vinichenko.xyz/signin-google` | `https://api.oleksandr-vinichenko.xyz/api/signin-github` |
| Dev preview | `https://api-dev.preview.oleksandr-vinichenko.com/signin-google` | `https://api-dev.preview.oleksandr-vinichenko.com/api/signin-github` |
| Local API | `http://localhost:5236/signin-google` | `http://localhost:5236/api/signin-github` |
| Local Docker | `http://localhost:8080/signin-google` | `http://localhost:8080/api/signin-github` |

Google requires each preview callback to be registered explicitly. Its JavaScript origins use the frontend hostname. The HTTPS local API uses `https://localhost:7224/signin-google` (not HTTP).

GitHub can use exact callback entries or the `https://preview.oleksandr-vinichenko.com/api/signin-github` entry (plus legacy `https://preview.oleksandr-vinichenko.xyz/api/signin-github` during migration) with wildcard matching enabled, covering the API preview subdomains. This follows [GitHub's callback matching rules](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#redirect-urls). No provider setting change is needed for the shown production/dev entries once the API sends HTTPS callbacks.

Deploy a newly built image from the fix commit to each branch. Inspect the `Location` header of `/api/auth/login/google` and `/api/auth/login/github` without following it: `redirect_uri` must have the API's public HTTPS scheme and hostname. Do not copy the full header into logs or tickets; it includes OAuth state. A complete login still needs a real provider account and browser approval.

## TLS failures before login

`ERR_SSL_PROTOCOL_ERROR` and TLS handshake alerts happen before the API or OAuth provider receives the request. If the frontend loads but both blog fetching and login fail, check the API hostname at Caddy. A healthy API container only proves private HTTP availability. Deployment now also requires the public HTTPS health endpoint to respond, with a bounded retry window for proxy updates.

On October 21, the dev API route was present in Caddy Docker Proxy's generated `Caddyfile.autosave` but absent from its running configuration. The stored certificate was valid, and Caddy could reach the API over the private network. Restoring that single route from the generated configuration fixed public TLS, blog fetching, and HTTPS OAuth callbacks. The running configuration was backed up first; other routes were preserved because they included a separate manual override. No shared-proxy restart or provider setting change was required.

When diagnosing a recurrence, compare the generated configuration with the live Caddy admin configuration. Back up the live configuration before changing it, and preserve unrelated manual overrides. Check the configured process-log destination too: the current shared proxy routes its default logger to an access-only file, so `docker logs caddy` does not contain its recent operational errors.
