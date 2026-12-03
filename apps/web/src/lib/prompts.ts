import type { Profession } from '@looped/core'

const WORK: Record<Profession, string> = {
  engineer: 'code changes, files or fixes you produced for me',
  pm: 'docs, specs, emails or plans you drafted for me',
  designer: 'images, mockups, copy or design ideas you generated for me',
}

/** The "let your AI snitch" prompt. Opens pre-filled in ChatGPT / Claude. */
export function snitchPrompt(profession: Profession, year = new Date().getFullYear()): string {
  return `I'm making my LOOPED — a funny "Wrapped"-style recap of how I worked with AI in ${year}.

Use what you know about me: your memory and our past chats this year (search them if you can). Rough honest estimates are fine. Do NOT include any names, company names, project names, links or private details.

Reply with ONLY this JSON in a code block, filled in with numbers:

{
  "looped": 1,
  "profession": "${profession}",
  "prompts": 0,
  "conversations": 0,
  "active_days": 0,
  "longest_streak_days": 0,
  "peak_hour": 0,
  "peak_weekday": "Mon",
  "busiest_month": "Jan",
  "ai_share_pct": 0,
  "drafts_written_for_you": 0,
  "avg_words_per_message": 0,
  "please_count": 0,
  "thanks_count": 0,
  "sorry_count": 0,
  "swear_count": 0,
  "no_count": 0,
  "top_phrases": [{ "text": "", "count": 0 }],
  "roast": ""
}

Field notes: prompts = messages I sent you this year. peak_hour = 0-23. ai_share_pct = how much of my actual work you think you did. drafts_written_for_you = ${WORK[profession]}. no_count = times I told you "no" or that you were wrong. top_phrases = up to 5 of my most repeated short messages (max 5 words each, nothing identifying). roast = one savage-but-kind sentence about how I work with AI, max 20 words, no names.`
}

export function chatgptUrl(prompt: string) {
  return `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`
}

export function claudeUrl(prompt: string) {
  return `https://claude.ai/new?q=${encodeURIComponent(prompt)}`
}

export function agentCommand(profession: Profession) {
  return `npx -y looped@latest --as ${profession}`
}

/** For people who live in Claude Code / Codex / Cursor: hand the job to the agent. */
export function agentPrompt(profession: Profession) {
  return `Get me my LOOPED (my AI work year in review). Run this in my terminal:

${agentCommand(profession)}

It reads my local Claude Code and Codex logs, uploads nothing, and opens a link in my browser. Then just tell me the top 3 numbers it printed.`
}
