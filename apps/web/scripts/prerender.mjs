// Bakes the landing + privacy pages into static HTML so crawlers and link scrapers see real content.
// Story pages are never prerendered: stats live in the URL fragment and must stay un-indexable.
import { createHash } from 'node:crypto'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = `${root}dist`
const ssrOut = `${root}dist-ssr`
const site = process.env.LOOPED_SITE_URL ? new URL(process.env.LOOPED_SITE_URL).origin : undefined

await build({ root, logLevel: 'warn', build: { ssr: 'src/prerender.tsx', outDir: ssrOut, emptyOutDir: true } })
const { render } = await import(pathToFileURL(`${ssrOut}/prerender.js`).href)
const shell = await readFile(`${dist}/index.html`, 'utf8')
// Link scrapers cache the image by URL, so a new og.png needs a new URL to replace old previews.
const ogVersion = createHash('sha256').update(await readFile(`${dist}/og.png`)).digest('hex').slice(0, 10)
const ogImage = `/og.png?v=${ogVersion}`

const pages = [
  { path: '/', file: 'index.html', title: null },
  // privacy.html (not privacy/index.html): Cloudflare serves it at /privacy without a trailing-slash redirect.
  { path: '/privacy', file: 'privacy.html', title: 'Privacy — LOOPED' },
]

for (const page of pages) {
  let html = shell.replace('<div id="root"></div>', `<div id="root">${render(page.path)}</div>`)
  if (page.title) html = html.replace(/<title>.*?<\/title>/, `<title>${page.title}</title>`)
  html = html.replace('</head>', `${headTags(page.path)}\n  </head>`)
  await writeFile(`${dist}/${page.file}`, html)
}

await writeFile(`${dist}/robots.txt`, `User-agent: *\nAllow: /\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ''}`)
if (site) {
  const urls = pages.map((p) => `  <url><loc>${site}${p.path === '/' ? '/' : p.path}</loc></url>`).join('\n')
  await writeFile(`${dist}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
}
await rm(ssrOut, { recursive: true, force: true })
console.log(`prerendered ${pages.length} pages${site ? ` for ${site}` : ' (set LOOPED_SITE_URL for canonical + sitemap)'}`)

function headTags(path) {
  if (!site) return [`<meta property="og:image" content="${ogImage}" />`].map((t) => `    ${t}`).join('\n')
  const url = `${site}${path === '/' ? '/' : path}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'LOOPED',
    url: `${site}/`,
    description: 'Your work year in review for the AI era. Turn your year of prompting into a story. Runs in your browser; your data never leaves your device.',
    applicationCategory: 'EntertainmentApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }
  return [
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:url" content="${url}" />`,
    // Scrapers (LinkedIn especially) need an absolute image URL.
    `<meta property="og:image" content="${site}${ogImage}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="LOOPED: the year you became the middleware, with sample story cards" />',
    '<meta property="og:site_name" content="LOOPED" />',
    `<meta name="twitter:image" content="${site}${ogImage}" />`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
  ]
    .map((t) => `    ${t}`)
    .join('\n')
}
