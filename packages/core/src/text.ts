/** Text signals + the redaction rules that decide what may ever appear on a card. */
import { COMMON_WORDS } from './words'

const SWEAR = /\b(fuck\w*|shit\w*|wtf|damn\w*|crap|bullshit|ffs|omfg|bloody hell)\b/gi
const PLEASE = /\b(please|pls|plz)\b/i
const THANKS = /\b(thanks|thank you|thx|ty|cheers)\b/i
const SORRY = /\b(sorry|my bad|apologies|oops)\b/i
const NO = /^\s*(no|nope|nah|wrong|stop|undo|revert|that'?s not)\b/i

export interface TextSignals {
  words: number
  please: boolean
  thanks: boolean
  sorry: boolean
  swears: number
  no: boolean
  caps: boolean
}

export function signals(text: string): TextSignals {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  const letters = text.replace(/[^a-zA-Z]/g, '')
  const upper = letters.replace(/[^A-Z]/g, '').length
  return {
    words,
    please: PLEASE.test(text),
    thanks: THANKS.test(text),
    sorry: SORRY.test(text),
    swears: (text.match(SWEAR) || []).length,
    no: NO.test(text),
    caps: letters.length >= 8 && upper / letters.length > 0.8,
  }
}

/** Prompts injected by tools (system reminders, slash-command wrappers, pasted logs) aren't "you". */
export function looksMachineMade(text: string): boolean {
  const t = text.trimStart()
  return (
    t.length === 0 ||
    t.startsWith('<') ||
    t.startsWith('[Request interrupted') ||
    t.startsWith('Caveat:') ||
    t.startsWith('This session is being continued') ||
    t.startsWith('{') ||
    t.startsWith('```')
  )
}

const MAX_PHRASE_WORDS = 5
const MAX_PHRASE_CHARS = 40
const UNSAFE = [
  /https?:\/\//i,
  /www\./i,
  /\S+@\S+/, // emails, @mentions
  /[\\/]/, // paths
  /\d{3,}/, // ids, numbers, phone-ish
  /[{}<>=;`$#|[\]]/, // code-ish
  /\b[a-z0-9]+[-_.][a-z0-9]+/i, // kebab/snake/dotted identifiers (project names, hosts, files)
  /\b(sk|pk|ghp|xox[bp])[-_]/i, // key prefixes
]

/**
 * Returns a normalized short phrase, or null if the prompt is too long or could leak something.
 * Only whole short prompts count ("fix it", "continue", "no. not like that.").
 */
export function safePhrase(text: string): string | null {
  const t = text.trim().replace(/\s+/g, ' ')
  if (!t || t.length > MAX_PHRASE_CHARS) return null
  if (t.split(' ').length > MAX_PHRASE_WORDS) return null
  if (UNSAFE.some((re) => re.test(t))) return null
  const norm = t.toLowerCase().replace(/[!?.,…]+$/g, '').trim()
  if (!norm || !/[a-z]/.test(norm)) return null
  // Allowlist, not blocklist: names, companies and project words never make it onto a card.
  const words = norm.split(' ').map((w) => w.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, ''))
  if (!words.every((w) => w === '' || COMMON_WORDS.has(w))) return null
  return norm
}
