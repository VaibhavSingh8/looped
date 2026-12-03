// Regenerates every image drawn from code. Run after design changes: npm run brand -w @looped/web
//   apps/web/public/og.png   social preview (1200×630)
//   docs/assets/logo.svg     README wordmark
//   docs/assets/cards.png    README sample cards (fictional "sample" stats)
import { mkdir, writeFile } from 'node:fs/promises'
import { barcode, C, disp, h, halftone, misreg, mono, serif, toPng, toSvg } from './brand-kit.mjs'

const out = (p) => new URL(`../${p}`, import.meta.url)
const docsAssets = new URL('../../../docs/assets/', import.meta.url)

/* ── social preview ── */
const miniCard = (rotate, left, top, bg, children) =>
  h('div', { position: 'absolute', left, top, width: 250, height: 444, background: bg, borderRadius: 18, transform: `rotate(${rotate}deg)`, display: 'flex', flexDirection: 'column', padding: 22, boxShadow: '0 30px 60px rgba(0,0,0,0.5)' }, children)

const og = h('div', { width: 1200, height: 630, display: 'flex', position: 'relative', background: C.toner, color: C.paper, overflow: 'hidden' }, [
  halftone(C.pink, { right: -120, bottom: -160, width: 620, height: 620 }, 16),
  h('div', { display: 'flex', flexDirection: 'column', padding: '56px 64px', width: 760, height: 630 }, [
    h('div', mono(18, { color: C.hi }), 'Year in review · developers · PMs · designers'),
    h('div', { display: 'flex', marginTop: 14 }, [misreg('LOOPED.', disp(200, { lineHeight: 1, height: 200 }))]),
    h('div', serif(52, { marginTop: 26 }), 'the year you became the middleware.'),
    h('div', mono(17, { marginTop: 150, opacity: 0.75 }), 'Your AI year, roasted. Nothing leaves your device.'),
  ]),
  miniCard(-8, 800, 130, C.hi, [
    h('div', mono(13, { color: C.toner }), '02 / Approvals'),
    h('div', disp(34, { color: C.toner, marginTop: 40 }), 'You approved'),
    h('div', disp(96, { color: C.toner }), '4,812'),
    h('div', disp(34, { color: C.toner }), 'agent edits.'),
    h('div', serif(30, { color: C.toner, marginTop: 18 }), 'You read ~19% of them.'),
  ]),
  miniCard(7, 975, 64, C.pink, [
    h('div', mono(13, { color: C.toner }), '10 / Archetype'),
    h('div', { display: 'flex', flexDirection: 'column', flex: 1, marginTop: 14, background: C.paper, border: `4px solid ${C.toner}`, borderRadius: 12, padding: 16, color: C.toner }, [
      h('div', mono(11), 'No. 01 / 12 · Rare'),
      h('div', disp(70, { marginTop: 30 }), '</>'),
      h('div', disp(38, { marginTop: 'auto' }), 'The human middleware'),
    ]),
  ]),
])

/* ── README logo ── */
// Dark plate so the highlighter wordmark stays legible on GitHub's light theme too.
const logo = h('div', { width: 900, height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.toner, borderRadius: 28, position: 'relative', overflow: 'hidden' }, [
  halftone(C.pink, { right: -80, bottom: -170, width: 360, height: 360 }, 12, 0.5),
  h('div', { display: 'flex', width: 700, paddingLeft: 10 }, [misreg('LOOPED.', disp(210, { lineHeight: 1, height: 215 }))]),
])

/* ── README sample cards (360×640 each, same layouts as the app) ── */
const W = 360
const H = 640
// satori sizes boxes content-box, so padding lives on an inset child to keep cards exactly W×H.
// Absolute layers paint over later siblings in satori, so backdrops go under the content layer.
const card = (bg, children, backdrop = []) =>
  h('div', { width: W, height: H, background: bg, borderRadius: 22, display: 'flex', position: 'relative', overflow: 'hidden' }, [
    ...backdrop,
    h('div', { position: 'absolute', left: 26, right: 26, top: 26, bottom: 26, display: 'flex', flexDirection: 'column' }, children),
  ])
const meta = (left, right, color = C.toner) => h('div', { ...mono(11, { color }), display: 'flex', justifyContent: 'space-between' }, [h('div', {}, left), h('div', {}, right)])
const bar = (label, value, pct, color = C.toner) =>
  h('div', { display: 'flex', flexDirection: 'column', marginTop: 10 }, [
    h('div', { ...mono(11, { color: C.toner }), display: 'flex', justifyContent: 'space-between' }, [h('div', {}, label), h('div', { fontWeight: 700 }, value)]),
    h('div', { display: 'flex', height: 8, background: 'rgba(13,13,13,0.13)', borderRadius: 4, marginTop: 4 }, [h('div', { width: `${pct}%`, height: 8, background: color, borderRadius: 4 })]),
  ])
const stamp = (text, color, rotate, box) =>
  h('div', { ...mono(15, { color, fontWeight: 700, textAlign: 'center' }), position: 'absolute', border: `3px solid ${color}`, borderRadius: 8, padding: '6px 12px', transform: `rotate(${rotate}deg)`, display: 'flex', flexDirection: 'column', alignItems: 'center', ...box }, text.map((t) => h('div', {}, t)))

const cover = card(C.toner, [
  meta('Emp · @sample', 'Dept / Engineering', C.paper),
  h('div', { display: 'flex', marginTop: 14 }, [0, 1, 1, 0, 1, 1].map((f) => h('div', { width: 11, height: 22, borderRadius: 6, marginRight: 8, background: f ? C.paper : 'transparent', border: `2px solid ${C.paper}` }))),
  h('div', { display: 'flex', flexDirection: 'column', marginTop: 'auto' }, [misreg('LOOP', disp(132, { height: 118 })), misreg('ED', disp(132, { height: 118 }))]),
  h('div', serif(34, { color: C.paper, marginTop: 12 }), 'the year you became the middleware.'),
  h('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 22 }, [h('div', mono(11, { color: C.paper, fontWeight: 700 }), 'Work edition · 2026'), barcode(110, 30, C.paper)]),
], [halftone(C.pink, { right: -64, bottom: -34, width: 340, height: 340 }, 10)])

const approvals = card(C.hi, [
  meta('02 / Approvals', '2026'),
  h('div', disp(40, { marginTop: 44, color: C.toner }), 'You approved'),
  h('div', disp(124, { color: C.toner, marginTop: 10, lineHeight: 1 }), '4,812'),
  h('div', disp(40, { color: C.toner, marginTop: 8 }), 'agent edits.'),
  h('div', serif(31, { color: C.toner, marginTop: 30 }), 'You actually read ~19% of them.'),
  stamp(['LGTM', "(didn't look)"], C.blue, -9, { right: 24, bottom: 34 }),
])

const humanity = card(C.paper, [
  meta('08 / Humanity index', 'Self-assessed'),
  h('div', disp(40, { marginTop: 44, color: C.toner }), 'Your work was'),
  h('div', disp(140, { color: C.blue, marginTop: 8, lineHeight: 1 }), '23%'),
  h('div', disp(40, { color: C.toner, marginTop: 6 }), 'human.*'),
  h('div', { display: 'flex', flexDirection: 'column', marginTop: 'auto' }, [bar('You', '23%', 23), bar('The agents', '77%', 77, C.blue)]),
  h('div', mono(9, { color: C.toner, opacity: 0.6, marginTop: 12, textTransform: 'none' }), '*Humanity Index™. Scientifically meaningless. Emotionally accurate.'),
], [halftone(C.blue, { left: -84, top: 86, width: 290, height: 290 }, 10, 0.45)])

const translation = card(C.paper, [
  meta('09 / Translation', ''),
  h('div', mono(11, { color: C.toner, opacity: 0.6, marginTop: 30 }), 'What actually happened'),
  h('div', disp(44, { color: C.toner, marginTop: 8 }), 'Talked to 14 robots. Zero humans.'),
  h('div', { display: 'flex', flexDirection: 'column', marginTop: 'auto' }, [
    h('div', mono(11, { color: '#fff', opacity: 0.75 }), "What you'll post"),
    h('div', { ...serif(29, { color: '#fff', marginTop: 8 }), width: W - 52 }, '"Thrilled to share: I now lead a high-performing team of 14 autonomous agents."'),
    h('div', { ...mono(10, { color: '#fff', opacity: 0.8, marginTop: 18 }), display: 'flex', justifyContent: 'space-between' }, [h('div', {}, '#AIfirst #leadership'), h('div', {}, 'Agree?')]),
  ]),
], [h('div', { position: 'absolute', left: 0, right: 0, top: 320, bottom: 0, background: C.blue })])

const archetype = card(C.pink, [
  meta('10 / Archetype', 'Collect all 12'),
  h('div', { display: 'flex', flexDirection: 'column', flex: 1, marginTop: 16, background: C.paper, border: `4px solid ${C.toner}`, borderRadius: 12, padding: 18, boxShadow: `8px 8px 0 ${C.toner}` }, [
    h('div', { ...mono(10, { color: C.toner }), display: 'flex', justifyContent: 'space-between' }, [h('div', {}, 'No. 01 / 12'), h('div', { background: C.toner, color: C.hi, padding: '2px 6px' }, 'Rare')]),
    h('div', { display: 'flex', position: 'relative', height: 140, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, [
      halftone(C.orange, { left: 50, top: 0, width: 160, height: 140 }, 9, 0.8),
      h('div', disp(72, { color: C.toner }), '</>'),
    ]),
    h('div', disp(40, { color: C.toner, marginTop: 8 }), 'The human middleware'),
    h('div', serif(19, { color: C.toner, marginTop: 6 }), "Moves context between agents. Hasn't done the task itself since March."),
    h('div', { display: 'flex', flexDirection: 'column', marginTop: 'auto' }, [bar('AI dependence', '77', 77), bar('Manners', '44', 44), bar('Night owl', '16', 16)]),
  ]),
  h('div', mono(10, { color: C.toner, marginTop: 16 }), 'Natural enemy: rate limits'),
])

const receiptRows = [
  ['Prompts typed', '4,812'],
  ['Sessions', '612'],
  ['Tokens burned', '48.2M'],
  ['Agent edits', '2,887'],
  ['Agents spawned', '14'],
  ['"Please"', '290'],
  ['"No." said', '260'],
  ['Humanity', '23%'],
]
const receipt = card(C.orange, [
  h('div', { display: 'flex', flexDirection: 'column', flex: 1, background: C.paper2, padding: '26px 20px', position: 'relative' }, [
    h('div', mono(14, { color: C.toner, fontWeight: 700, textAlign: 'center' }), 'LOOPED Annual Payslip'),
    h('div', mono(11, { color: C.toner, opacity: 0.6, textAlign: 'center', marginTop: 2 }), 'FY2026 · @sample'),
    h('div', { borderTop: `2px dashed ${C.toner}`, marginTop: 12, marginBottom: 8 }),
    ...receiptRows.map(([k, v]) => h('div', { ...mono(12, { color: C.toner }), display: 'flex', justifyContent: 'space-between', marginTop: 4 }, [h('div', {}, k), h('div', {}, v)])),
    h('div', { borderTop: `2px dashed ${C.toner}`, marginTop: 10, marginBottom: 8 }),
    h('div', { ...mono(13, { color: C.toner, fontWeight: 700 }), display: 'flex', justifyContent: 'space-between' }, [h('div', {}, 'Total'), h('div', {}, 'Still employed')]),
    stamp(['Human', 'verified'], C.pink, -14, { right: 22, bottom: 74 }),
    h('div', { display: 'flex', marginTop: 'auto', justifyContent: 'center' }, [barcode(260, 34, C.toner)]),
  ]),
])

const gap = 28
const row = (cards) => h('div', { display: 'flex', gap }, cards)
const sheet = h('div', { width: W * 3 + gap * 4, height: H * 2 + gap * 3, display: 'flex', flexDirection: 'column', gap, padding: gap, background: '#161616' }, [
  row([cover, approvals, humanity]),
  row([translation, archetype, receipt]),
])

await mkdir(docsAssets, { recursive: true })
await writeFile(out('public/og.png'), await toPng(og, 1200, 630))
await writeFile(new URL('logo.svg', docsAssets), await toSvg(logo, 900, 280))
await writeFile(new URL('cards.png', docsAssets), await toPng(sheet, W * 3 + gap * 4, H * 2 + gap * 3))
console.log('wrote public/og.png, docs/assets/logo.svg, docs/assets/cards.png')
