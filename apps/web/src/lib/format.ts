export function big(n: number): string {
  if (n >= 1e9) return trim(n / 1e9) + 'B'
  if (n >= 1e6) return trim(n / 1e6) + 'M'
  if (n >= 1e4) return trim(n / 1e3) + 'K'
  return n.toLocaleString('en-US')
}

function trim(x: number): string {
  return x >= 100 ? Math.round(x).toString() : x.toFixed(1).replace(/\.0$/, '')
}

export const WEEKDAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function hourLabel(h: number): string {
  if (h === 0) return 'midnight'
  if (h === 12) return 'noon'
  return h < 12 ? `${h}AM` : `${h - 12}PM`
}

export function plural(n: number, one: string, many = one + 's'): string {
  return n === 1 ? one : many
}

export function argmax(a: number[]): number {
  let best = 0
  for (let i = 1; i < a.length; i++) if (a[i] > a[best]) best = i
  return best
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}
