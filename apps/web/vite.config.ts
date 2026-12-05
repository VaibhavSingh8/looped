import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@looped/core': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)) },
  },
  worker: { format: 'es' },
  define: { __SITE_ORIGIN__: JSON.stringify(process.env.LOOPED_SITE_URL ? new URL(process.env.LOOPED_SITE_URL).origin : '') },
})
