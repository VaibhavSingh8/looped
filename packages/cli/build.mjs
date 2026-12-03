import { build } from 'esbuild'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)))
// Set LOOPED_SITE_URL to the production domain before publishing.
const release = process.env.npm_lifecycle_event === 'prepublishOnly'
const site = siteOrigin(process.env.LOOPED_SITE_URL || (release ? '' : 'http://localhost:5173'))

function siteOrigin(raw) {
  let u
  try {
    u = new URL(raw)
  } catch {
    throw new Error(`LOOPED_SITE_URL must be a full URL like https://looped.work (got "${raw}")`)
  }
  if (release && (u.protocol !== 'https:' || ['localhost', '127.0.0.1'].includes(u.hostname)))
    throw new Error('Release builds need an https, non-localhost LOOPED_SITE_URL')
  return u.origin
}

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
