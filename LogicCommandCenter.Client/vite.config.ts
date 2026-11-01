import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { preferenceBootstrap } from './src/lib/preference-bootstrap'

export default defineConfig({
  // Monorepo root .env (VITE_*); Docker build still injects via ARG/ENV
  envDir: path.resolve(__dirname, '..'),
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
    {
      name: 'portfolio-documents',
      transformIndexHtml(html) {
        return html.replace('</head>', `<script>${preferenceBootstrap}</script></head>`)
      },
      configurePreviewServer(server) {
        server.middlewares.use(async (request, response, next) => {
          const pathname = new URL(request.url || '/', 'http://localhost').pathname
          // Match production: absent discovery manifests are not SPA routes.
          if (['/.well-known/ard.json', '/.well-known/ai-catalog.json'].includes(pathname)) {
            try {
              const body = await fs.readFile(path.resolve(__dirname, 'dist', pathname.slice(1)))
              response.setHeader('Content-Type', 'application/json')
              response.end(body)
            } catch {
              response.statusCode = 404
              response.end('Not found')
            }
            return
          }
          if (pathname.startsWith('/assets/') || /\.[a-z0-9]+$/i.test(pathname)) return next()
          const match = /^\/(en|bg|de|uk|ru)\/?$/.exec(pathname)
          const file = pathname === '/' ? 'index.html' : match ? `${match[1]}/index.html` : 'spa.html'
          try {
            const body = await fs.readFile(path.resolve(__dirname, 'dist', file))
            response.setHeader('Content-Type', 'text/html; charset=utf-8')
            response.setHeader('Cache-Control', 'no-cache')
            response.setHeader('Vary', 'Accept-Encoding')
            if (request.headers['accept-encoding']?.includes('gzip')) {
              response.setHeader('Content-Encoding', 'gzip')
              response.end(gzipSync(body, { level: 6 }))
            } else response.end(body)
          } catch { next() }
        })
      },
    },
  ],
  build: { cssCodeSplit: false, assetsInlineLimit: 0 },
  css: {
    preprocessorOptions: {
      scss: {
        // Silence Sass deprecation warnings from @primer/css which still uses
        // legacy @import and global built-ins (map-merge, map-get, etc.).
        // These can't be fixed on our side — the package needs to migrate.
        silenceDeprecations: ['import', 'global-builtin'],
      },
    },
  },
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
      '@primer/react': path.resolve(__dirname, './src/components/ui/primer-mock/react.tsx'),
      '@primer/octicons-react': path.resolve(__dirname, './src/components/ui/primer-mock/octicons.tsx'),
      '@primer/css/dist/markdown.css': path.resolve(__dirname, './src/components/ui/primer-mock/markdown.css'),
    },
  },
})
