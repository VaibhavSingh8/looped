// Shared building blocks for images rendered from code (satori → SVG, resvg → PNG).
// satori turns text into vector paths, so the SVGs render correctly on GitHub without fonts.
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'

const require = createRequire(import.meta.url)
const font = (pkg, file) => readFile(require.resolve(`@fontsource/${pkg}/files/${file}`))

export const C = { toner: '#0D0D0D', paper: '#EEEAE0', paper2: '#FBF9F3', hi: '#E4FF3D', pink: '#FF3EA5', blue: '#2B3BFF', orange: '#FF6A1A' }

export const h = (type, style, children) => ({ type, props: { style, children } })
export const mono = (size, extra = {}) => ({ fontFamily: 'Space Mono', fontSize: size, letterSpacing: 1.5, textTransform: 'uppercase', ...extra })
export const disp = (size, extra = {}) => ({ fontFamily: 'Anton', fontSize: size, lineHeight: 0.9, textTransform: 'uppercase', ...extra })
export const serif = (size, extra = {}) => ({ fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: size, lineHeight: 1.05, ...extra })

/** Three stacked copies = the misregistered print look (satori has no text-shadow offsets per colour). */
export function misreg(text, style, { shift = 0.035 } = {}) {
  const size = style.fontSize
  const layer = (color, dx, dy) => h('div', { ...style, position: 'absolute', left: dx * size, top: dy * size, color }, text)
  return h('div', { display: 'flex', position: 'relative', height: style.height }, [
    layer(C.pink, shift, shift * 0.7),
    layer(C.blue, -shift * 0.6, -shift * 0.5),
    layer(style.color ?? C.hi, 0, 0),
  ])
}

export function halftone(color, box, dot = 14, opacity = 0.55) {
  return h('div', {
    position: 'absolute',
    borderRadius: 9999,
    backgroundImage: `radial-gradient(circle, ${color} 30%, transparent 34%)`,
    backgroundSize: `${dot}px ${dot}px`,
    opacity,
    ...box,
  })
}

export function barcode(width, height, color) {
  const bars = []
  for (let k = 0; bars.length < 40; k++) bars.push(h('div', { width: [2, 1, 3, 1, 2, 4, 1][k % 7], height, background: color, marginRight: [1, 2, 1, 3, 2][k % 5] }))
  return h('div', { display: 'flex', width, height, overflow: 'hidden' }, bars)
}

let fonts
async function loadFonts() {
  fonts ??= [
    { name: 'Anton', data: await font('anton', 'anton-latin-400-normal.woff'), weight: 400 },
    { name: 'Space Mono', data: await font('space-mono', 'space-mono-latin-400-normal.woff'), weight: 400 },
    { name: 'Space Mono', data: await font('space-mono', 'space-mono-latin-700-normal.woff'), weight: 700 },
    { name: 'Instrument Serif', data: await font('instrument-serif', 'instrument-serif-latin-400-italic.woff'), weight: 400, style: 'italic' },
  ]
  return fonts
}

export async function toSvg(tree, width, height) {
  return satori(tree, { width, height, fonts: await loadFonts() })
}

export async function toPng(tree, width, height, scale = 1) {
  return new Resvg(await toSvg(tree, width, height), { fitTo: { mode: 'width', value: width * scale } }).render().asPng()
}
