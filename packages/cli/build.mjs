import { build } from 'esbuild'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)))
// Set LOOPED_SITE_URL to the production domain before publishing.
const site = process.env.LOOPED_SITE_URL || 'http://localhost:5173'

await build({
  entryPoints: ['src/index.ts'],
  outfile: 'dist/looped.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node18',
  banner: { js: '#!/usr/bin/env node' },
  define: { __SITE_URL__: JSON.stringify(site), __VERSION__: JSON.stringify(pkg.version) },
  alias: { '@looped/core': '../core/src/index.ts' },
  legalComments: 'none',
})
console.log(`built dist/looped.mjs → ${site}`)
