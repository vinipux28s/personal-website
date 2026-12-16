# Portfolio rendering

`scripts/build-ssg.mjs` produces localized documents in `dist/{en,bg,de,uk,ru}/`. The English fallback at `/` uses the saved language, preserving query and hash. With JavaScript disabled it displays the English document. The other routes start from `spa.html`, so the blog, editor and DotLink demo never flash portfolio content.

`entry-server.tsx` and `entry-client.tsx` use the same components, locale, year, identifier prefix and provider order. The build rejects network requests during server rendering and checks generated asset references. The initial DOM contains five roles, five projects and eight selected awards. Each résumé link points to a static PDF.

The pre-paint bootstrap reads theme and language preferences if storage is available. The responsive portrait has explicit dimensions, a size hint and high fetch priority. Let the browser select one of the source images. A separate low-resolution preload would waste bandwidth.

`main.tsx` starts the interactive client after first contentful paint or earlier user intent. It loads React and the full stylesheet together. The client resolves all rendered sections before hydration to keep React from replacing their markup. Clicks on pending buttons replay once after handlers are ready. Native links work immediately. An early language selection follows the corresponding localized document.

Map tiles, assistant, contact and gallery load on demand. The map reserves the time label width and keeps a local preview if the tile service fails. Public controls live in the header. Chat restores the conversation on request and starts closed on each page load.

See [client verification](../LogicCommandCenter.Client/README.md) for the static-document, hydration, layout, keyboard and accessibility checks.
