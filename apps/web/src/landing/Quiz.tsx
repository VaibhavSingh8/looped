import { useState } from 'react'
import { emptyStats, safePhrase, type LoopedStats, type Profession } from '@looped/core'
import { Sheet } from './sheets'

type Answers = Record<string, number | string>

interface Choice {
  label: string
  value: number | string
}
type Question =
  | { id: string; q: string; kind: 'choice'; choices: Choice[] }
  | { id: string; q: string; kind: 'range'; min: number; max: number; step: number; suffix: string; init: number }

const PHRASES: Record<Profession, string[]> = {
  engineer: ['fix it', 'no. not like that', 'continue', 'why is this broken', 'try again', 'make the tests pass'],
  pm: ['make it more strategic', 'shorter', 'tldr', 'turn this into a prd', 'sound less like ai', 'try again'],
  designer: ['make it pop', 'more minimal', 'try again', 'less corporate', 'make it feel premium', 'no. not like that'],
  other: ['make it shorter', 'sound more human', 'try again', 'explain it simply', 'make it more professional', 'no. not like that'],
}

function questions(p: Profession): Question[] {
  const work = { engineer: 'code', pm: 'docs & specs', designer: 'designs', other: 'work' }[p]
  return [
    { id: 'ai', q: `How much of your ${work} did AI actually do this year?`, kind: 'range', min: 0, max: 100, step: 5, suffix: '%', init: 60 },
    {
      id: 'perDay',
      q: 'Prompts on a normal workday?',
      kind: 'choice',
      choices: [
        { label: 'A polite 5', value: 5 },
        { label: 'About 20', value: 20 },
        { label: '50, give or take', value: 50 },
        { label: "I don't stop", value: 120 },
      ],
    },
    {
      id: 'days',
      q: 'Days a week you talk to an AI?',
      kind: 'choice',
      choices: [
        { label: 'Twice, tops', value: 2 },
        { label: 'Every workday', value: 5 },
        { label: 'Weekends too', value: 6 },
        { label: 'Every. Single. Day.', value: 7 },
      ],
    },
    {
      id: 'hour',
      q: 'When do you prompt hardest?',
      kind: 'choice',
      choices: [
        { label: 'Morning, with coffee', value: 10 },
        { label: 'Afternoon slump', value: 15 },
        { label: 'After dinner', value: 21 },
        { label: '2AM. Obviously.', value: 2 },
      ],
    },
    {
      id: 'manners',
      q: 'How do you talk to your AI?',
      kind: 'choice',
      choices: [
        { label: 'Please & thank you, always', value: 'polite' },
        { label: 'Neutral. Professional.', value: 'neutral' },
        { label: 'Short commands only', value: 'bossy' },
        { label: 'CAPS LOCK AND SWEARING', value: 'rage' },
      ],
    },
    {
      id: 'read',
      q: p === 'engineer' ? 'Agent diffs: how much do you actually read?' : 'AI drafts: how much do you read before using them?',
      kind: 'choice',
      choices: [
        { label: 'Every line', value: 90 },
        { label: 'I skim', value: 40 },
        { label: 'Vibes-based review', value: 10 },
        { label: p === 'engineer' ? 'What diff?' : 'What draft?', value: 1 },
      ],
    },
    {
      id: 'phrase',
      q: 'Your most-typed prompt of the year?',
      kind: 'choice',
      choices: PHRASES[p].map((x) => ({ label: `“${x}”`, value: x })),
    },
    { id: 'meetings', q: 'And meetings per week, still?', kind: 'range', min: 0, max: 40, step: 1, suffix: '', init: 12 },
  ]
}

function build(p: Profession, a: Answers): LoopedStats {
  const year = new Date().getFullYear()
  const s = emptyStats(year, p)
  const perDay = Number(a.perDay ?? 20)
  const daysWk = Number(a.days ?? 5)
  const activeDays = Math.round(daysWk * 47)
  const prompts = perDay * activeDays
  const hour = Number(a.hour ?? 15)
  s.sources = ['quiz']
  s.measured = false
  s.prompts = prompts
  s.activeDays = activeDays
  s.sessions = Math.round(activeDays * Math.min(4, Math.max(1, perDay / 15)))
  s.longestStreak = daysWk >= 7 ? 60 : daysWk === 6 ? 24 : daysWk === 5 ? 5 : 2
  s.hours = s.hours.map((_, h) => {
    const d = Math.min(Math.abs(h - hour), 24 - Math.abs(h - hour))
    return Math.round(prompts * (Math.exp(-(d * d) / 18) + 0.05) / 9)
  })
  s.weekdays = s.weekdays.map((_, d) => Math.round((prompts / 7) * (d < 5 ? 1 : daysWk > 5 ? 0.7 : 0.05)))
  s.months = s.months.map((_, m) => Math.round((prompts / 12) * (0.6 + m * 0.07)))
  const m = String(a.manners ?? 'neutral')
  s.please = Math.round(prompts * (m === 'polite' ? 0.35 : m === 'neutral' ? 0.05 : 0.01))
  s.thanks = Math.round(prompts * (m === 'polite' ? 0.22 : m === 'neutral' ? 0.03 : 0.005))
  s.sorry = Math.round(prompts * (m === 'polite' ? 0.03 : 0.002))
  s.swears = Math.round(prompts * (m === 'rage' ? 0.12 : m === 'bossy' ? 0.02 : 0.002))
  s.caps = Math.round(prompts * (m === 'rage' ? 0.1 : 0.005))
  s.nos = Math.round(prompts * (m === 'rage' ? 0.15 : m === 'bossy' ? 0.1 : 0.04))
  s.avgWords = m === 'bossy' ? 6 : m === 'polite' ? 28 : 16
  s.aiSharePct = Number(a.ai ?? 60)
  s.diffsReadPct = Number(a.read ?? 40)
  s.agentEdits = Math.round(prompts * (s.aiSharePct / 100) * 0.5)
  s.meetingsPerWeek = Number(a.meetings ?? 12)
  const phrase = safePhrase(String(a.phrase ?? ''))
  if (phrase) s.phrases = [{ text: phrase, count: Math.max(3, Math.round(prompts * 0.06)) }]
  return s
}

export function QuizSheet({ profession, onStats, onClose }: { profession: Profession; onStats: (s: LoopedStats) => void; onClose: () => void }) {
  const qs = questions(profession)
  const [step, setStep] = useState(0)
  const [a, setA] = useState<Answers>({})
  const q = qs[step]
  const answer = (v: number | string) => {
    const next = { ...a, [q.id]: v }
    setA(next)
    if (step === qs.length - 1) onStats(build(profession, next))
    else setStep(step + 1)
  }
  const rangeVal = q.kind === 'range' ? Number(a[q.id] ?? q.init) : 0
  return (
    <Sheet title="Confess" lead="Eight questions. Be honest. Nobody's watching (we literally can't)." onClose={onClose}>
      <div className="qbar">
        <i style={{ width: `${(step / qs.length) * 100}%` }} />
      </div>
      <div className="mono" style={{ fontSize: 11 }}>
        {step + 1} / {qs.length}
      </div>
      <div className="q">{q.q}</div>
      {q.kind === 'choice' ? (
        <div className="opts">
          {q.choices.map((c) => (
            <button key={c.label} className="opt" onClick={() => answer(c.value)}>
              {c.label}
            </button>
          ))}
        </div>
      ) : (
        <div>
          <div className="rangeval">
            {rangeVal}
            {q.suffix}
          </div>
          <input className="range" type="range" min={q.min} max={q.max} step={q.step} value={rangeVal} onChange={(e) => setA({ ...a, [q.id]: Number(e.target.value) })} />
          <button className="btn" style={{ marginTop: 14 }} onClick={() => answer(rangeVal)}>
            {step === qs.length - 1 ? 'Build my LOOPED →' : 'Next →'}
          </button>
        </div>
      )}
      {step > 0 && (
        <button className="btn ghost small" style={{ marginTop: 18, color: 'var(--toner)', borderColor: 'var(--toner)' }} onClick={() => setStep(step - 1)}>
          ← Back
        </button>
      )}
    </Sheet>
  )
}
