const UNITS: [number, string][] = [
  [1e9, 'B'],
  [1e6, 'M'],
  [1e3, 'K'],
]

export function big(n: number): string {
  if (n < 1e4) return n.toLocaleString('en-US')
  let u = n >= 1e9 ? 0 : n >= 1e6 ? 1 : 2
  let shown = round(n / UNITS[u][0])
  // 999,999 reads "1M", not "1000K"
  if (shown >= 1000 && u > 0) shown = round(n / UNITS[--u][0])
  return fmt(shown) + UNITS[u][1]
}

function round(x: number): number {
  return x >= 100 ? Math.round(x) : Math.round(x * 10) / 10
}

function fmt(x: number): string {
  return x.toFixed(x >= 100 || Number.isInteger(x) ? 0 : 1)
}

export const WEEKDAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export function hourLabel(h: number): string {
  if (h === 0) return 'midnight'
  if (h === 12) return 'noon'
  return h < 12 ? `${h}AM` : `${h - 12}PM`
}

export function argmax(a: number[]): number {
  let best = 0
  for (let i = 1; i < a.length; i++) if (a[i] > a[best]) best = i
  return best
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}
