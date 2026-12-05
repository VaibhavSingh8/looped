import { useMemo, useState } from 'react'
import { jobLabel, professionFor, type LoopedStats } from '@looped/core'
import { demoStats } from '../lib/demo'
import { derive } from '../lib/derive'
import { buildDeck, CardFrame } from '../story/cards'
import { StillContext } from '../story/primitives'
import { count, createdEvent } from '../lib/count'
import { REPO_URL } from '../lib/site'
import { QuizSheet } from './Quiz'
import { AgentSheet, SnitchSheet, ZipSheet } from './sheets'

type Method = 'snitch' | 'agent' | 'zip' | 'quiz'
// Quick picks only; any typed job works too. Each maps to a joke set via professionFor.
const JOBS = ['Engineer', 'Designer', 'Product manager', 'Founder', 'Marketing', 'Data analyst', 'Student', 'Writer']

const METHODS: { id: Method; title: string; line: string; time: string; tag?: string; bg: string; fg: string }[] = [
  { id: 'snitch', title: 'Let your AI snitch', line: 'One click opens ChatGPT or Claude with the question ready. It confesses for you.', time: '30 sec', tag: 'Easiest', bg: 'var(--hi)', fg: 'var(--toner)' },
  { id: 'agent', title: 'Hand it to your agent', line: 'Paste one prompt into Claude Code, Codex or Cursor. It reads your real logs.', time: '1 min', tag: 'Real numbers', bg: 'var(--pink)', fg: 'var(--toner)' },
  { id: 'zip', title: 'Drop your export', line: 'Drag in your ChatGPT or Claude data zip, as-is. We unzip it in your browser.', time: '2 min', tag: 'Most accurate', bg: 'var(--blue)', fg: '#fff' },
  { id: 'quiz', title: 'Confess manually', line: 'No AI history? Eight questions. Brutal honesty encouraged.', time: '60 sec', bg: 'var(--orange)', fg: 'var(--toner)' },
]

export function Landing({ onStats, onPrivacy }: { onStats: (s: LoopedStats, start?: string) => void; onPrivacy: () => void }) {
  const [jobText, setJobText] = useState('')
  const [handle, setHandle] = useState('')
  const [open, setOpen] = useState<Method | null>(null)

  const job = jobLabel(jobText)
  const profession = professionFor(job)
  const sample = useMemo(() => {
    const i = derive(demoStats())
    const deck = buildDeck(i)
    const pick = ['cover', 'archetype', 'receipt'].map((id) => deck.find((c) => c.id === id)!).filter(Boolean)
    return { i, pick }
  }, [])

  const finish = (s: LoopedStats) => {
    count(createdEvent(s))
    const h = handle.replace(/^@/, '').trim().slice(0, 24)
    onStats({ ...s, ...(job && { job, profession }), handle: h || s.handle })
  }
  const close = () => setOpen(null)
  const scrollToStart = () => document.getElementById('start')?.scrollIntoView({ behavior: 'smooth' })

  return (
    <div className="grainy dark" style={{ minHeight: '100dvh' }}>
      <div className="wrap">
        <nav className="nav mono">
          <span className="logo">LOOPED</span>
          <span className="nav-links">
            <span style={{ opacity: 0.7 }}>Work edition · {new Date().getFullYear()}</span>
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              GitHub ↗
            </a>
          </span>
        </nav>

        <section className="hero">
          <div>
            <div className="mono kicker">For anyone who works with AI</div>
            <h1 className="disp misreg">Looped.</h1>
            <div className="serif tag">the year you became the middleware.</div>
            <p>
              You didn't write the code. You didn't write the doc. You approved it, re-prompted it, and pasted it somewhere else. Your work year in review for the AI era: built from your AI history, roasted with love, and it never leaves your device.
            </p>
            <div className="ctas">
              <button className="btn" onClick={scrollToStart}>
                Get looped →
              </button>
              <button className="btn ghost" onClick={() => (count('sample'), onStats(demoStats()))}>
                See a sample
              </button>
            </div>
          </div>
          <StillContext.Provider value={true}>
            <div className="fan">
              {sample.pick.map((c, k) => (
                <button key={c.id} aria-label={`Open the sample story at the ${c.label.toLowerCase()} card`} onClick={() => (count('sample'), onStats(demoStats(), c.id))}>
                  <span className="lift">
                    <CardFrame card={c} i={sample.i} mode="truth" n={k + 1} />
                  </span>
                </button>
              ))}
            </div>
          </StillContext.Provider>
        </section>

        <section className="section" id="start">
          <div className="mono kicker">Step 1 · Who are you (optional)</div>
          <h2>Clock in.</h2>
          <p className="sub">Tell us what you do and we'll tune the jokes to it. Skip it and you still get roasted.</p>
          <div className="prof" role="group" aria-label="What do you do (optional)" style={{ marginBottom: 10 }}>
            {JOBS.map((j) => (
              <button key={j} className="chip" aria-pressed={jobText === j} onClick={() => setJobText(jobText === j ? '' : j)}>
                {j}
              </button>
            ))}
          </div>
          <div className="prof">
            <input
              className="chip"
              style={{ textTransform: 'none', minWidth: 290, outline: 'none' }}
              placeholder="Something else? Type it"
              aria-label="Or type your job (optional)"
              value={JOBS.includes(jobText) ? '' : jobText}
              maxLength={24}
              onChange={(e) => setJobText(e.target.value)}
            />
            <input
              className="chip"
              style={{ textTransform: 'none', minWidth: 220, outline: 'none' }}
              placeholder="@name for your cards (optional)"
              aria-label="Name for your cards (optional)"
              value={handle}
              maxLength={25}
              onChange={(e) => setHandle(e.target.value)}
            />
          </div>

          <div className="mono kicker" style={{ marginTop: 30 }}>
            Step 2 · Pick your way in
          </div>
          <div className="methods">
            {METHODS.map((m, k) => (
              <button key={m.id} className="method grainy" style={{ background: m.bg, color: m.fg }} onClick={() => setOpen(m.id)}>
                <div className="n mono">
                  <span>0{k + 1}</span>
                  {m.tag ? <span className="pill">{m.tag}</span> : <span>{m.time}</span>}
                </div>
                <h3>{m.title}</h3>
                <p>{m.line}</p>
                <span className="go mono">
                  {m.time} · Start →
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="mono kicker">The fine print, in big print</div>
          <h2>Your data stays home.</h2>
          <p className="sub">No accounts. No sign up. No upload button, because there's nowhere to upload your data to.</p>
          <div className="trust">
            <div>
              <b>Airplane-mode test</b>
              <span>Load this page, turn off your wifi, then make your LOOPED. Everything still works, because everything runs on your device.</span>
            </div>
            <div>
              <b>Redacted by default</b>
              <span>Project names, file paths, links, emails and long numbers never make it onto a card. Only short phrases you repeated 3+ times can appear.</span>
            </div>
            <div>
              <b>Locked down</b>
              <span>The site is blocked from sending anything to any other server. The only thing it sends to ours is an anonymous +1 when a story is made, a shared story is opened or the sample is viewed, so we know how many exist. Never your stats. The CLI makes zero network requests. The code is{' '}
                <a href={REPO_URL} target="_blank" rel="noreferrer">
                  open source
                </a>
                : check it yourself.
              </span>
            </div>
          </div>
        </section>

        <footer className="foot mono">
          <span>LOOPED is an unofficial fan project. Not affiliated with Spotify, OpenAI, Anthropic, Cursor, or your employer.</span>
          <span className="nav-links">
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              Code &amp; issues on GitHub ↗
            </a>
            <a href="/privacy" onClick={(e) => (e.preventDefault(), onPrivacy())}>
              Privacy →
            </a>
          </span>
        </footer>
      </div>

      {open === 'snitch' && <SnitchSheet onStats={finish} onClose={close} />}
      {open === 'agent' && <AgentSheet job={job} onStats={finish} onClose={close} />}
      {open === 'zip' && <ZipSheet profession={profession} onStats={finish} onClose={close} />}
      {open === 'quiz' && <QuizSheet profession={profession} onStats={finish} onClose={close} />}
    </div>
  )
}
