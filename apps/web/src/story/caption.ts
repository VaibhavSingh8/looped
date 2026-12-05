import type { Insights } from '../lib/derive'
import { WEEKDAY, big, hourLabel } from '../lib/format'

const NUDGES = ["What's yours?", 'Your turn.', 'Brave enough to check yours?', 'Go on, get yours.', 'Tell me yours is worse.']

/** Numbers are only stated as fact when they were measured; estimates (AI snitch, quiz) are framed as claims. */
function line(i: Insights, measured: string, estimated: string): string {
  return i.s.measured ? measured : estimated
}

function headline(i: Insights): string {
  const { s, archetype } = i
  // Mid-sentence, "I'm the Robot Diplomat" reads better than "I'm The Robot Diplomat".
  const name = archetype.name.replace(/^The /, 'the ')

  if (s.agentEdits >= 100 && i.diffsReadPct <= 25) {
    const edits = big(Math.round(s.agentEdits))
    return line(
      i,
      `I approved ${edits} AI edits and read about ${i.diffsReadPct}% of them. Apparently I'm ${name}.`,
      `By my own confession I approve AI edits and read about ${i.diffsReadPct}% of them. Apparently I'm ${name}.`,
    )
  }
  if (i.lateNightPct >= 0.12) {
    const pct = Math.round(i.lateNightPct * 100)
    return line(
      i,
      `${pct}% of my prompts went out between midnight and 5AM. Apparently I'm ${name}.`,
      `My AI says ${pct}% of my prompts go out between midnight and 5AM. Apparently I'm ${name}.`,
    )
  }
  if (i.verdict === 'ON THE LIST' && s.nos >= 50) {
    return line(
      i,
      `I told my AI "no" ${big(s.nos)} times this year. It filed me under ${name}.`,
      `My AI says I tell it "no" constantly. It filed me under ${name}.`,
    )
  }
  if (i.verdict === 'SPARED' && s.please + s.thanks >= 50) {
    return line(
      i,
      `I said please or thanks to a chatbot ${big(s.please + s.thanks)} times. When the machines take over, ${name} is safe.`,
      `My AI says I'm polite to it. When the machines take over, ${name} is safe.`,
    )
  }
  if (s.tokens >= 1e8) {
    return line(
      i,
      `I burned through ${big(s.tokens)} tokens this year. I'm ${name}, and the invoice knows it.`,
      `My AI says I burned through an absurd number of tokens. I'm ${name}, and the invoice knows it.`,
    )
  }
  if (s.agentsSpawned >= 10) {
    return line(
      i,
      `I spawned ${big(s.agentsSpawned)} agents this year and supervised none of them well. Apparently I'm ${name}.`,
      `By my own confession I run a small army of AI agents. Apparently I'm ${name}.`,
    )
  }
  if (s.longestStreak >= 21) {
    return line(
      i,
      `${s.longestStreak} days in a row of asking a machine something. Apparently I'm ${name}.`,
      `My AI says I once asked it something ${s.longestStreak} days in a row. Apparently I'm ${name}.`,
    )
  }
  if (i.humanPct >= 70) {
    return line(
      i,
      `My work was ${i.humanPct}% human. I'm ${name}, possibly the last of my kind.`,
      `My AI says my work was ${i.humanPct}% human. I'm ${name}, possibly the last of my kind.`,
    )
  }
  if (i.humanPct <= 30) {
    return line(
      i,
      `My work year was ${i.humanPct}% human. I'm ${name}, a very polite layer of middleware.`,
      `My AI says my work year was ${i.humanPct}% human. I'm ${name}, a very polite layer of middleware.`,
    )
  }
  return line(
    i,
    `My AI year peaks on ${WEEKDAY[i.peakWeekday]}s around ${hourLabel(i.peakHour)}. Apparently I'm ${name}.`,
    `My AI says I'm ${name}, and my work was ${i.humanPct}% human.`,
  )
}

export function caption(i: Insights): string {
  // Keyed on the archetype so the same stats always get the same nudge.
  const nudge = NUDGES[i.archetype.no % NUDGES.length]
  return `${headline(i)} ${nudge}`
}
