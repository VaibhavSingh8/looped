// Renders public/og.png (1200×630) from code so the social preview stays on-brand and reproducible.
// Run after design changes: npm run og -w @looped/web
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'

const require = createRequire(import.meta.url)
const font = (pkg, file) => readFile(require.resolve(`@fontsource/${pkg}/files/${file}`))

const C = { toner: '#0D0D0D', paper: '#EEEAE0', hi: '#E4FF3D', pink: '#FF3EA5', blue: '#2B3BFF', orange: '#FF6A1A' }
const h = (type, style, children) => ({ type, props: { style, children } })
const mono = (size, extra = {}) => ({ fontFamily: 'Space Mono', fontSize: size, letterSpacing: 2, textTransform: 'uppercase', ...extra })

const halftone = h('div', {
  position: 'absolute',
  right: -120,
  bottom: -160,
  width: 620,
  height: 620,
  borderRadius: 999,
  backgroundImage: `radial-gradient(circle, ${C.pink} 30%, transparent 34%)`,
  backgroundSize: '16px 16px',
  opacity: 0.55,
})

const card = (rotate, left, top, bg, children) =>
  h('div', { position: 'absolute', left, top, width: 250, height: 444, background: bg, borderRadius: 18, transform: `rotate(${rotate}deg)`, display: 'flex', flexDirection: 'column', padding: 22, boxShadow: '0 30px 60px rgba(0,0,0,0.5)' }, children)

const tree = h('div', { width: 1200, height: 630, display: 'flex', position: 'relative', background: C.toner, color: C.paper, overflow: 'hidden' }, [
  halftone,
  h('div', { display: 'flex', flexDirection: 'column', padding: '56px 64px', width: 760, height: 630 }, [
    h('div', mono(18, { color: C.hi }), 'Work Wrapped · developers · PMs · designers'),
    h('div', { display: 'flex', position: 'relative', marginTop: 14, height: 200 }, [
      h('div', { position: 'absolute', left: 9, top: 6, fontFamily: 'Anton', fontSize: 200, lineHeight: 1, color: C.pink }, 'LOOPED.'),
      h('div', { position: 'absolute', left: -4, top: -3, fontFamily: 'Anton', fontSize: 200, lineHeight: 1, color: C.blue }, 'LOOPED.'),
      h('div', { position: 'absolute', left: 0, top: 0, fontFamily: 'Anton', fontSize: 200, lineHeight: 1, color: C.hi }, 'LOOPED.'),
    ]),
    h('div', { fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 52, lineHeight: 1.05, marginTop: 26 }, 'the year you became the middleware.'),
    h('div', mono(17, { marginTop: 150, opacity: 0.75, color: C.paper }), 'Your AI year, roasted. Nothing leaves your device.'),
  ]),
  card(-8, 800, 130, C.hi, [
    h('div', mono(13, { color: C.toner }), '02 / Approvals'),
    h('div', { fontFamily: 'Anton', fontSize: 34, color: C.toner, marginTop: 40, lineHeight: 1 }, 'YOU APPROVED'),
    h('div', { fontFamily: 'Anton', fontSize: 96, color: C.toner, lineHeight: 1 }, '4,812'),
    h('div', { fontFamily: 'Anton', fontSize: 34, color: C.toner, lineHeight: 1 }, 'AGENT EDITS.'),
    h('div', { fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 30, color: C.toner, marginTop: 18, lineHeight: 1 }, 'You read ~19% of them.'),
  ]),
  card(7, 975, 64, C.pink, [
    h('div', mono(13, { color: C.toner }), '10 / Archetype'),
    h('div', { display: 'flex', flexDirection: 'column', flex: 1, marginTop: 14, background: C.paper, border: `4px solid ${C.toner}`, borderRadius: 12, padding: 16, color: C.toner }, [
      h('div', mono(11), 'No. 01 / 12 · Rare'),
      h('div', { fontFamily: 'Anton', fontSize: 70, marginTop: 30, color: C.toner }, '</>'),
      h('div', { fontFamily: 'Anton', fontSize: 38, lineHeight: 1, marginTop: 'auto' }, 'THE HUMAN MIDDLEWARE'),
    ]),
  ]),
])

const svg = await satori(tree, {
  width: 1200,
  height: 630,
  fonts: [
    { name: 'Anton', data: await font('anton', 'anton-latin-400-normal.woff'), weight: 400 },
    { name: 'Space Mono', data: await font('space-mono', 'space-mono-latin-400-normal.woff'), weight: 400 },
    { name: 'Instrument Serif', data: await font('instrument-serif', 'instrument-serif-latin-400-italic.woff'), weight: 400, style: 'italic' },
  ],
})
const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
await writeFile(new URL('../public/og.png', import.meta.url), png)
console.log(`public/og.png ${Math.round(png.length / 1024)}KB`)
