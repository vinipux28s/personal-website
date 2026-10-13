import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Monorepo root .env (VITE_*); Docker build still injects via ARG/ENV
  envDir: path.resolve(__dirname, '..'),
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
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
