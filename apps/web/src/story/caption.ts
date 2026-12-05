import type { Insights } from '../lib/derive'
import { big } from '../lib/format'

/** Numbers are only stated as fact when they were measured; estimates (AI snitch, quiz) are framed as claims. */
function line(i: Insights, measured: string, estimated: string): string {
  return i.s.measured ? measured : estimated
}

/** The most remarkable thing about this year, checked funniest-first. */
function standout(i: Insights): string {
  const { s } = i
  // Mid-sentence, "I'm the Robot Diplomat" reads better than "I'm The Robot Diplomat".
  const name = i.archetype.name.replace(/^The /, 'the ')

  if (s.agentEdits >= 100 && i.diffsReadPct <= 25)
    return line(
      i,
      `I approved ${big(s.agentEdits)} AI edits and read about ${i.diffsReadPct}% of them. Apparently I'm ${name}.`,
      `my AI says I read about ${i.diffsReadPct}% of the edits I approve. Apparently I'm ${name}.`,
    )
  if (i.lateNightPct >= 0.12) {
    const pct = Math.round(i.lateNightPct * 100)
    return line(
      i,
      `${pct}% of my prompts went out between midnight and 5AM. Apparently I'm ${name}.`,
      `my AI says ${pct}% of my prompts go out between midnight and 5AM. Apparently I'm ${name}.`,
    )
  }
  if (i.verdict === 'ON THE LIST' && s.nos >= 50)
    return line(i, `I told my AI "no" ${big(s.nos)} times this year. Apparently I'm ${name}.`, `my AI says I tell it "no" a lot. Apparently I'm ${name}.`)
  if (i.verdict === 'SPARED' && s.please + s.thanks >= 50)
    return line(
      i,
      `I said please or thanks to a chatbot ${big(s.please + s.thanks)} times, so ${name} gets spared.`,
      `my AI says I'm polite to it, so ${name} gets spared.`,
    )
  if (s.tokens >= 1e8)
    return line(i, `I burned ${big(s.tokens)} tokens this year. Apparently I'm ${name}.`, `my AI says I burned an absurd number of tokens. Apparently I'm ${name}.`)
  if (s.agentsSpawned >= 10)
    return line(
      i,
      `I spawned ${big(s.agentsSpawned)} agents this year. Apparently I'm ${name}.`,
      `by my own confession I run a small army of AI agents. Apparently I'm ${name}.`,
    )
  if (s.longestStreak >= 21)
    return line(
      i,
      `${s.longestStreak} days in a row of asking a machine something. Apparently I'm ${name}.`,
      `my AI says I asked it something ${s.longestStreak} days in a row. Apparently I'm ${name}.`,
    )
  if (i.humanPct >= 70)
    return line(
      i,
      `my work was ${i.humanPct}% human. Apparently I'm ${name}, possibly the last of my kind.`,
      `my AI says my work was ${i.humanPct}% human. Apparently I'm ${name}, possibly the last of my kind.`,
    )
  return line(i, `apparently I'm ${name} and my work was ${i.humanPct}% human.`, `my AI says I'm ${name} and my work was ${i.humanPct}% human.`)
}

/** Every share channel appends the site link right after this. Only numbers and the archetype, never the user's own text. */
export function caption(i: Insights): string {
  return `I got LOOPED: ${standout(i)} What does your AI year say about you? → check yours at`
}
