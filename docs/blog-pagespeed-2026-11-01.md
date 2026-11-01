# Blog startup fixes

The supplied [mobile PageSpeed report](https://pagespeed.web.dev/analysis/https-oleksandr-vinichenko-xyz-blog/0qwozlopqd?form_factor=mobile)
recorded Performance 79, Accessibility 96, Best Practices 100, SEO 100 and Agentic
Browsing 2/3. LCP was 4.8 s, Speed Index 4.6 s, TBT 0 ms and CLS 0.

## Changes

- Start the public blog-list request with startup, before the React route mounts.
  Reuse it only for the initial anonymous, unfiltered list; authenticated and
  filtered requests still use their normal API path. A failed preload retries.
- Preconnect to the API and preload the selected featured cover as soon as the
  public response arrives. The rendered cover uses matching responsive sources,
  eager loading and high fetch priority.
- Generate 400, 800 and 1200 pixel WebP covers from existing local uploads using
  SkiaSharp. Originals remain unchanged. Variants are cached on disk next to the
  persistent media, and immutable image responses receive a one-year cache policy.
  Only server-generated upload names and the three supported widths are accepted.
  Decodes are serialized and limited to 40 megapixels. Unsupported images,
  including EXIF-oriented files, fall back to the original in the browser.
- Mark collapsed controls inert in React, the native portfolio controller and the
  pre-hydration bootstrap. This addresses the exact focusable-descendant failure
  shared by the accessibility and agentic-browsing audits.

## Local validation

- `npm run build`: production client and all five static portfolio languages pass.
- `dotnet publish LogicCommandCenter.Api/LogicCommandCenter.Api.csproj -c Release`:
  passes. Existing System.Security.Cryptography.Pkcs advisories remain.
- `dotnet run --project LogicCommandCenter.Api.Tests -c Release -- --blog-media`:
  validates WebP format, all three sizes, aspect ratio, disk-cache reuse, cache
  headers, path/size validation, missing files and corrupt-file fallback.
- `scripts/verify-blog-startup.browser.js`, against local Vite with mocked APIs:
  validates one initial public fetch, featured preload/priority/srcset, inert
  collapsed controls, operable expanded controls, fresh search and image fallback.
- Project card checked locally at a 390 px viewport: named scores wrap inside the
  card, the detail view contains the correct report link, and no page overflow.
- The English CV remains one A4 page; all five language print checks passed.

The supplied report remains the baseline. No new deployed Lighthouse score is
claimed, and no deployment checks are run after pushing, as requested. The blog
still renders through the SPA; the changes shorten its data/image waterfall and
reduce image transfer size rather than introducing a build-time content snapshot.
