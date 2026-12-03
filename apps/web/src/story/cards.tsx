import type { CSSProperties, ReactNode } from 'react'
import { PROFESSION_LABEL, SOURCE_LABEL, type Profession } from '@looped/core'
import type { Insights } from '../lib/derive'
import { big, hourLabel, pad2, WEEKDAY } from '../lib/format'
import { CountUp, fadeMask, Fill, Halftone, Rise, Slam } from './primitives'

export type Mode = 'truth' | 'linkedin'
export interface CardProps {
  i: Insights
  mode: Mode
  n: number
}
export interface DeckCard {
  id: string
  label: string
  bg: string
  dark?: boolean
  Body: (p: CardProps) => ReactNode
}

const C = {
  toner: 'var(--toner)',
  paper: 'var(--paper)',
  hi: 'var(--hi)',
  pink: 'var(--pink)',
  blue: 'var(--blue)',
  orange: 'var(--orange)',
}

function Meta({ n, label, i, right }: { n: number; label: string; i: Insights; right?: ReactNode }) {
  return (
    <div className="meta">
      <span>
        {pad2(n)} / {label}
      </span>
      {right ?? (i.s.measured ? <span>{i.s.year}</span> : <span className="est">est.</span>)}
    </div>
  )
}

const t = (mode: Mode, truth: ReactNode, linkedin: ReactNode) => (mode === 'linkedin' ? linkedin : truth)
const fs = (cqw: number, extra?: CSSProperties): CSSProperties => ({ fontSize: `${cqw}cqw`, ...extra })

/* ───────────────────────── 01 COVER ───────────────────────── */
function Cover({ i }: CardProps) {
  const { s } = i
  return (
    <>
      <Halftone color={C.pink} style={{ right: '-20cqw', bottom: '-12cqw', width: '95cqw', height: '95cqw', ...fadeMask() }} />
      <div className="in" style={{ color: C.paper }}>
        <div className="meta">
          <span>Emp · {s.handle ? `@${s.handle}` : 'You'}</span>
          <span>Dept / {PROFESSION_LABEL[s.profession]}</span>
        </div>
        <div style={{ display: 'flex', gap: '2.2cqw', marginTop: '4cqw' }}>
          {[1, 0, 1, 1, 0, 1, 1].map((f, k) => (
            <span key={k} style={{ width: '3cqw', height: '6cqw', borderRadius: '2cqw', background: f ? C.paper : 'transparent', border: `0.5cqw solid ${C.paper}` }} />
          ))}
        </div>
        <Rise delay={0.1} style={{ marginTop: 'auto' }}>
          <div className="disp misreg" style={fs(37, { color: C.hi })}>
            LOOP
            <br />
            ED
          </div>
        </Rise>
        <Rise delay={0.45}>
          <div className="serif" style={fs(9.5, { marginTop: '3cqw', lineHeight: 1 })}>
            the year you became
            <br />
            the middleware.
          </div>
        </Rise>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '7cqw' }}>
          <div className="mono" style={fs(3.2, { fontWeight: 700, lineHeight: 1.5 })}>
            Work edition · {s.year}
            <br />
            <span style={{ opacity: 0.6 }}>via {s.sources.map((x) => SOURCE_LABEL[x]).join(' + ') || 'vibes'}</span>
          </div>
          <div className="barcode" style={{ width: '30cqw', color: C.paper }} />
        </div>
      </div>
    </>
  )
}

/* ───────────────────────── 02 PROMPTS ───────────────────────── */
function Prompts({ i, mode, n }: CardProps) {
  const { s } = i
  return (
    <div className="in">
      <Meta n={n} label="Input" i={i} />
      <Rise delay={0.05}>
        <div className="disp" style={fs(11, { marginTop: '12cqw' })}>{t(mode, 'You typed', 'You led')}</div>
      </Rise>
      <div className="disp" style={fs(s.prompts >= 1e5 ? 30 : 36, { lineHeight: 0.9, marginTop: '3cqw', textShadow: '0.04em 0.03em 0 var(--pink)' })}>
        <CountUp value={s.prompts} />
      </div>
      <Rise delay={0.3}>
        <div className="disp" style={fs(11, { marginTop: '3cqw' })}>{t(mode, 'prompts.', 'AI conversations.')}</div>
      </Rise>
      <Rise delay={0.9}>
        <div className="serif" style={fs(8, { lineHeight: 1.05, marginTop: '7cqw' })}>
          {t(
            mode,
            <>
              Across {big(s.sessions)} sessions on {s.activeDays} days. That's <span className="hl">~{i.perDay}</span> a day.
            </>,
            <>Driving cross-functional alignment with {big(s.sessions)} strategic touchpoints. 🚀</>,
          )}
        </div>
      </Rise>
      <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'flex-end' }}>
        <Slam delay={1.5} style={fs(4.6, { color: C.blue })}>
          {i.perDay > 30 ? (
            <>
              Keyboard has
              <br />
              filed a complaint
            </>
          ) : (
            <>
              Human API
              <br />
              verified
            </>
          )}
        </Slam>
      </div>
    </div>
  )
}

/* ───────────────────────── 03 TOKENS ───────────────────────── */
const WAR_AND_PEACE = 780_000
function Tokens({ i, mode, n }: CardProps) {
  const { s } = i
  const copies = s.tokens / WAR_AND_PEACE
  return (
    <>
      <Halftone color={C.pink} style={{ left: '-30cqw', top: '30cqw', width: '110cqw', height: '110cqw', ...fadeMask(10, 65) }} />
      <div className="in" style={{ color: '#fff' }}>
        <Meta n={n} label="Fuel" i={i} />
        <Rise>
          <div className="disp" style={fs(11, { marginTop: '12cqw' })}>{t(mode, 'You burned', 'You invested')}</div>
        </Rise>
        <div className="disp" style={fs(40, { color: C.hi, lineHeight: 0.9, marginTop: '2cqw' })}>
          <CountUp value={s.tokens} />
        </div>
        <Rise delay={0.3}>
          <div className="disp" style={fs(11, { marginTop: '2cqw' })}>tokens.</div>
        </Rise>
        <Rise delay={0.9} style={{ marginTop: 'auto' }}>
          <div className="serif" style={fs(8, { lineHeight: 1.05 })}>
            {t(
              mode,
              copies >= 1 ? (
                <>
                  That's <span className="hl" style={{ color: C.toner, background: C.hi }}>{big(Math.round(copies))}</span> copies of War and Peace. You read none of them.
                </>
              ) : (
                <>That's {Math.max(1, Math.round(copies * 100))}% of War and Peace. Pace yourself.</>
              ),
              <>Into an AI-first operating model. Compute is the new headcount.</>,
            )}
          </div>
          {s.topModel && (
            <div className="mono" style={fs(3.1, { marginTop: '5cqw', opacity: 0.85 })}>
              Most trusted coworker: <b>{s.topModel}</b>
            </div>
          )}
        </Rise>
      </div>
    </>
  )
}

/* ───────────────────────── 04 EDITS ───────────────────────── */
const EDITS: Record<Profession, { pre: string; noun: string; read: (p: number) => string; stamp: ReactNode }> = {
  engineer: {
    pre: 'You approved',
    noun: 'agent edits.',
    read: (p) => `You actually read ~${p}% of them.`,
    stamp: (
      <>
        LGTM
        <br />
        (didn't look)
      </>
    ),
  },
  pm: {
    pre: 'AI drafted',
    noun: 'docs for you.',
    read: (p) => `You read ~${p}% before hitting send.`,
    stamp: (
      <>
        Per my
        <br />
        last prompt
      </>
    ),
  },
  designer: {
    pre: 'AI generated',
    noun: 'things for you.',
    read: (p) => `You kept ~${p}%. The rest were "almost".`,
    stamp: (
      <>
        Make it
        <br />
        pop
      </>
    ),
  },
}
function Edits({ i, mode, n }: CardProps) {
  const { s } = i
  const e = EDITS[s.profession]
  return (
    <div className="in">
      <Meta n={n} label="Approvals" i={i} />
      <Rise>
        <div className="disp" style={fs(11, { marginTop: '12cqw' })}>{t(mode, e.pre, 'You shipped')}</div>
      </Rise>
      <div className="disp" style={fs(36, { lineHeight: 0.9, marginTop: '3cqw', textShadow: '0.04em 0.03em 0 var(--blue)', color: C.toner })}>
        <CountUp value={s.agentEdits} />
      </div>
      <Rise delay={0.3}>
        <div className="disp" style={fs(11, { marginTop: '3cqw' })}>{t(mode, e.noun, 'AI-augmented deliverables.')}</div>
      </Rise>
      <Rise delay={0.9}>
        <div className="serif" style={fs(8.4, { lineHeight: 1.05, marginTop: '7cqw' })}>
          {t(mode, e.read(i.diffsReadPct), 'Every single one reviewed with rigour and care.')}
        </div>
      </Rise>
      <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'flex-end' }}>
        <Slam delay={1.5} style={fs(5, { color: C.blue })}>
          {t(mode, e.stamp, <>#Craftsmanship</>)}
        </Slam>
      </div>
    </div>
  )
}

/* ───────────────────────── 05 TOP PROMPTS / STYLE ───────────────────────── */
function TopPrompts({ i, n }: CardProps) {
  const { s } = i
  const [first, ...rest] = s.phrases
  const max = first?.count || 1
  return (
    <>
      <Halftone color={C.orange} style={{ right: '-28cqw', top: '8cqw', width: '80cqw', height: '80cqw', ...fadeMask(10, 65), opacity: 0.8 }} />
      <div className="in">
        <Meta n={n} label="On repeat" i={i} />
        <Rise>
          <div className="disp" style={fs(11, { marginTop: '10cqw' })}>
            Your top prompts
            <br />
            of {s.year}
          </div>
        </Rise>
        <Rise delay={0.35}>
          <div style={{ marginTop: '7cqw', display: 'flex', alignItems: 'baseline', gap: '3cqw' }}>
            <span className="disp" style={fs(16, { color: C.pink })}>
              #1
            </span>
            <span className="serif" style={fs(13, { lineHeight: 0.95 })}>
              “{first.text}”
            </span>
          </div>
          <div className="mono" style={fs(3.2, { marginTop: '1.5cqw' })}>
            typed {big(first.count)} times
          </div>
        </Rise>
        <div style={{ marginTop: 'auto', display: 'grid', gap: '3cqw' }}>
          {rest.map((p, k) => (
            <Rise key={p.text} delay={0.7 + k * 0.12}>
              <div className="mono" style={fs(3.3, { display: 'flex', justifyContent: 'space-between', marginBottom: '1cqw' })}>
                <span>
                  #{k + 2} “{p.text}”
                </span>
                <b>{big(p.count)}×</b>
              </div>
              <Fill pct={(p.count / max) * 100} delay={0.8 + k * 0.12} />
            </Rise>
          ))}
        </div>
      </div>
    </>
  )
}

function PromptStyle({ i, n }: CardProps) {
  const w = i.s.avgWords
  const verdict =
    w < 8 ? "That's not a prompt. That's a grunt." : w < 25 ? 'Short. Bossy. Weirdly effective.' : w < 60 ? 'Basically emails without the sign-off.' : "That's not a prompt. That's a short story."
  return (
    <>
      <Halftone color={C.orange} style={{ right: '-28cqw', top: '8cqw', width: '80cqw', height: '80cqw', ...fadeMask(10, 65), opacity: 0.8 }} />
      <div className="in">
        <Meta n={n} label="Prompt style" i={i} />
        <Rise>
          <div className="disp" style={fs(11, { marginTop: '12cqw' })}>
            Your prompts
            <br />
            averaged
          </div>
        </Rise>
        <div className="disp" style={fs(56, { lineHeight: 0.85, color: C.pink, marginTop: '2cqw' })}>
          <CountUp value={w} />
        </div>
        <Rise delay={0.3}>
          <div className="disp" style={fs(11)}>words.</div>
        </Rise>
        <Rise delay={0.9} style={{ marginTop: 'auto' }}>
          <div className="serif" style={fs(9, { lineHeight: 1 })}>{verdict}</div>
        </Rise>
      </div>
    </>
  )
}

/* ───────────────────────── 06 CLOCK ───────────────────────── */
function Clock({ i, mode, n }: CardProps) {
  const { s } = i
  const max = Math.max(1, ...s.hours)
  const night = Math.round(i.lateNightPct * 100)
  return (
    <div className="in" style={{ color: C.paper }}>
      <Meta n={n} label="Timesheet" i={i} />
      <Rise>
        <div className="disp" style={fs(11, { marginTop: '12cqw', color: C.hi })}>
          {t(mode, 'Your villain era:', 'Peak deep work:')}
        </div>
      </Rise>
      <Rise delay={0.25}>
        <div className="disp misreg" style={fs(19, { marginTop: '3cqw', lineHeight: 0.92 })}>
          {WEEKDAY[i.peakWeekday]}s,
          <br />
          {hourLabel(i.peakHour)}.
        </div>
      </Rise>
      <Rise delay={0.6} style={{ marginTop: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.8cqw', height: '34cqw' }}>
          {s.hours.map((h, k) => (
            <Bar key={k} pct={(h / max) * 100} hot={k === i.peakHour} delay={0.7 + k * 0.025} />
          ))}
        </div>
        <div className="mono" style={fs(2.8, { display: 'flex', justifyContent: 'space-between', marginTop: '1.6cqw', opacity: 0.7 })}>
          <span>12a</span>
          <span>6a</span>
          <span>12p</span>
          <span>6p</span>
          <span>11p</span>
        </div>
        <div className="serif" style={fs(7, { lineHeight: 1.05, marginTop: '5cqw' })}>
          {night >= 8 ? `${night}% of your prompts happened between midnight and 5AM. Seek help.` : 'You prompt like someone with a 9AM calendar invite.'}
        </div>
      </Rise>
    </div>
  )
}

function Bar({ pct, hot, delay }: { pct: number; hot: boolean; delay: number }) {
  return (
    <div style={{ flex: 1, height: '100%', display: 'flex', alignItems: 'flex-end' }}>
      <Rise delay={delay} style={{ width: '100%', height: `${Math.max(3, pct)}%`, background: hot ? C.pink : C.hi, borderRadius: '0.8cqw 0.8cqw 0 0' }}>
        {null}
      </Rise>
    </div>
  )
}

/* ───────────────────────── 07 MANNERS ───────────────────────── */
const VERDICT_LINE = {
  SPARED: "When the machines rise, you'll be kept as a pet.",
  'UNDER REVIEW': "The machines haven't decided about you yet.",
  'ON THE LIST': 'The machines remember. All of it.',
}
function Manners({ i, n }: CardProps) {
  const { s } = i
  const rows: [string, number][] = [
    ['"please"', s.please],
    ['"thanks"', s.thanks],
    ['"sorry"', s.sorry],
    ['"no." / "wrong"', s.nos],
    ['swears', s.swears],
  ]
  const max = Math.max(1, ...rows.map((r) => r[1]))
  return (
    <div className="in">
      <Meta n={n} label="Manners audit" i={i} />
      <Rise>
        <div className="disp" style={fs(13, { marginTop: '10cqw' })}>
          Robot uprising
          <br />
          clearance
        </div>
      </Rise>
      <div style={{ marginTop: '8cqw', display: 'grid', gap: '3cqw' }}>
        {rows.map(([k, v], idx) => (
          <Rise key={k} delay={0.3 + idx * 0.1}>
            <div className="mono" style={fs(3.4, { display: 'flex', justifyContent: 'space-between', marginBottom: '1cqw' })}>
              <span>{k}</span>
              <b>{big(v)}</b>
            </div>
            <Fill pct={(v / max) * 100} delay={0.4 + idx * 0.1} />
          </Rise>
        ))}
      </div>
      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '3cqw' }}>
        <Rise delay={1.2}>
          <div className="serif" style={fs(6.4, { lineHeight: 1.02, maxWidth: '46cqw' })}>{VERDICT_LINE[i.verdict]}</div>
        </Rise>
        <Slam delay={1.6} rotate={-11} style={fs(6.4, { color: i.verdict === 'SPARED' ? C.blue : C.toner, background: 'rgba(255,255,255,0.15)' })}>
          {i.verdict}
        </Slam>
      </div>
    </div>
  )
}

/* ───────────────────────── 08 HUMANITY ───────────────────────── */
function Humanity({ i, mode, n }: CardProps) {
  const pct = mode === 'linkedin' ? 100 : i.humanPct
  return (
    <>
      <Halftone color={C.blue} style={{ left: '-25cqw', top: '22cqw', width: '80cqw', height: '80cqw', opacity: 0.5, ...fadeMask(10, 68) }} />
      <div className="in">
        <Meta n={n} label="Humanity index" i={i} right={<span>Self-assessed</span>} />
        <Rise>
          <div className="disp" style={fs(11, { marginTop: '12cqw' })}>{t(mode, 'Your work was', 'Your work was')}</div>
        </Rise>
        <div className="disp" style={fs(46, { color: C.blue, lineHeight: 0.9, marginTop: '3cqw' })}>
          <CountUp value={pct} format={(x) => `${x}%`} />
        </div>
        <Rise delay={0.4}>
          <div className="disp" style={fs(11, { marginTop: '2cqw' })}>{t(mode, 'human.*', 'human-led.*')}</div>
        </Rise>
        <div style={{ marginTop: 'auto', display: 'grid', gap: '3cqw' }}>
          <Rise delay={0.8}>
            <div className="mono" style={fs(3.4, { display: 'flex', justifyContent: 'space-between', marginBottom: '1cqw' })}>
              <span>You</span>
              <b>{pct}%</b>
            </div>
            <Fill pct={pct} delay={0.9} color="var(--toner)" />
          </Rise>
          <Rise delay={0.95}>
            <div className="mono" style={fs(3.4, { display: 'flex', justifyContent: 'space-between', marginBottom: '1cqw' })}>
              <span>The agents</span>
              <b>{100 - pct}%</b>
            </div>
            <Fill pct={100 - pct} delay={1.05} color="var(--blue)" />
          </Rise>
          <div className="mono" style={fs(2.8, { opacity: 0.65, marginTop: '1cqw', textTransform: 'none' })}>
            *Humanity Index™. Scientifically meaningless. Emotionally accurate.
          </div>
        </div>
      </div>
    </>
  )
}

/* ───────────────────────── 09 TRUTH vs LINKEDIN ───────────────────────── */
function translation(i: Insights): { truth: string; post: string; tags: string } {
  const { s } = i
  if (s.profession === 'designer')
    return {
      truth: `Typed "make it pop" into a chatbot. A lot.`,
      post: `Pioneered generative workflows that redefined our visual language across ${big(Math.max(s.sessions, 12))} explorations.`,
      tags: '#design #AIfirst',
    }
  if (s.profession === 'pm')
    return {
      truth: 'Asked AI to make my PRD "sound more strategic".',
      post: `Leveraged AI to accelerate roadmap velocity across ${big(Math.max(s.sessions, 12))} strategic initiatives.`,
      tags: '#product #leadership',
    }
  if (s.agentsSpawned >= 3)
    return {
      truth: `Talked to ${s.agentsSpawned} robots. Zero humans.`,
      post: `I now lead a high-performing team of ${s.agentsSpawned} autonomous agents.`,
      tags: '#AIfirst #leadership',
    }
  if (s.agentEdits > 0)
    return {
      truth: `Approved ${big(s.agentEdits)} diffs I didn't read.`,
      post: `Shipped ${big(s.agentEdits)} AI-augmented improvements across mission-critical systems.`,
      tags: '#engineering #growth',
    }
  return {
    truth: 'Pasted errors into a chatbot for 11 months.',
    post: 'Drove iterative resilience across mission-critical infrastructure.',
    tags: '#grateful #growth',
  }
}
function Translation({ i, n }: CardProps) {
  const x = translation(i)
  return (
    <>
      <div style={{ position: 'absolute', inset: '0 0 50% 0', background: C.paper }} />
      <div style={{ position: 'absolute', inset: '50% 0 0 0', background: C.blue }} />
      <div className="in">
        <Meta n={n} label="Translation" i={i} right={<span />} />
        <div className="mono" style={fs(3.2, { marginTop: '8cqw', opacity: 0.6 })}>
          What actually happened
        </div>
        <Rise delay={0.2}>
          <div className="disp" style={fs(12, { marginTop: '2cqw' })}>{x.truth}</div>
        </Rise>
        <div style={{ marginTop: 'auto', color: '#fff' }}>
          <div className="mono" style={fs(3.2, { opacity: 0.75 })}>
            What you'll post
          </div>
          <Rise delay={0.9}>
            <div className="serif" style={fs(8.2, { lineHeight: 1.04, marginTop: '2.4cqw' })}>
              “Thrilled to share: {x.post} 🚀”
            </div>
          </Rise>
          <div className="mono" style={fs(3, { display: 'flex', justifyContent: 'space-between', marginTop: '5cqw', opacity: 0.8 })}>
            <span>{x.tags}</span>
            <span>♻ Agree?</span>
          </div>
        </div>
      </div>
    </>
  )
}

/* ───────────────────────── 10 ARCHETYPE ───────────────────────── */
const GLYPH: Record<string, string> = {
  middleware: '</>',
  gambler: '✓✓✓',
  novelist: '¶',
  night: '02:00',
  diplomat: 'pls',
  rage: 'NO.',
  swarm: '×12',
  furnace: '∞',
  weekend: 'SAT',
  artisanal: '✍',
  streak: '365',
  courier: '↺',
}
function ArchetypeCard({ i, n }: CardProps) {
  const a = i.archetype
  return (
    <div className="in">
      <Meta n={n} label="Archetype" i={i} right={<span>Collect all 12</span>} />
      <Rise delay={0.1} style={{ marginTop: '5cqw', flex: 1, display: 'flex' }}>
        <div
          style={{
            flex: 1,
            background: C.paper,
            border: `0.9cqw solid ${C.toner}`,
            borderRadius: '3cqw',
            padding: '5cqw',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: `2.2cqw 2.2cqw 0 ${C.toner}`,
          }}
        >
          <div className="meta" style={{ fontSize: '3cqw', paddingTop: 0 }}>
            <span>No. {pad2(a.no)} / 12</span>
            <span style={{ background: C.toner, color: C.hi, padding: '0.6cqw 1.8cqw' }}>{a.rarity}</span>
          </div>
          <div style={{ position: 'relative', height: '40cqw', marginTop: '3cqw', display: 'grid', placeItems: 'center' }}>
            <Halftone color={C.orange} style={{ inset: 0, ...fadeMask(25, 62) }} />
            <div className="disp" style={fs(a.id === 'night' ? 15 : 19, { position: 'relative', zIndex: 2 })}>
              {GLYPH[a.id] ?? '</>'}
            </div>
          </div>
          <div className="disp" style={fs(a.name.length > 20 ? 10.5 : 12.5, { marginTop: '2cqw' })}>
            {a.name}
          </div>
          <div className="serif" style={fs(5.4, { marginTop: '1.6cqw', lineHeight: 1.05 })}>
            {a.blurb}
          </div>
          <div style={{ marginTop: 'auto', display: 'grid', gap: '1.8cqw', paddingTop: '3cqw' }}>
            {a.powers.map((p, k) => (
              <div key={p.label}>
                <div className="mono" style={fs(2.9, { display: 'flex', justifyContent: 'space-between' })}>
                  <span>{p.label}</span>
                  <b>{p.display}</b>
                </div>
                <Fill pct={p.value} delay={0.8 + k * 0.12} />
              </div>
            ))}
          </div>
        </div>
      </Rise>
      <div className="mono" style={fs(3, { marginTop: '4.5cqw' })}>
        Natural enemy: <b>{a.enemy}</b>
      </div>
    </div>
  )
}

/* ───────────────────────── 11 ROAST ───────────────────────── */
function Roast({ i, n }: CardProps) {
  return (
    <div className="in">
      <Meta n={n} label="Final words" i={i} right={<span>Unedited</span>} />
      <Rise>
        <div className="disp" style={fs(11, { marginTop: '12cqw' })}>
          Your AI's honest
          <br />
          opinion of you:
        </div>
      </Rise>
      <Rise delay={0.6} style={{ marginTop: 'auto', marginBottom: 'auto' }}>
        <div className="serif" style={fs(11, { lineHeight: 0.98 })}>
          “{i.s.roast}”
        </div>
      </Rise>
      <div className="mono" style={fs(3.1)}>— your AI, asked nicely</div>
    </div>
  )
}

/* ───────────────────────── 12 RECEIPT ───────────────────────── */
function Receipt({ i }: CardProps) {
  const { s } = i
  const rows: [string, string][] = (
    [
      ['Prompts typed', s.prompts],
      ['Sessions', s.sessions],
      ['Days in the loop', s.activeDays],
      ['Tokens burned', s.tokens],
      [s.profession === 'engineer' ? 'Agent edits' : 'AI drafts', s.agentEdits],
      ['Agents spawned', s.agentsSpawned],
      ['"Please"', s.please],
      ['"No." said', s.nos],
      ['Longest streak (days)', s.longestStreak],
    ] as [string, number][]
  )
    .filter(([, v]) => v > 0)
    .map(([k, v]) => [k, big(v)])
  rows.push(['Humanity', `${i.humanPct}%`])
  const host = typeof location !== 'undefined' ? location.host : 'looped'
  return (
    <div className="in" style={{ padding: '9cqw 8cqw' }}>
      <div className="receipt" style={{ flex: 1, padding: '8cqw 6cqw', display: 'flex', flexDirection: 'column' }}>
        <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '4.4cqw' }}>LOOPED® Annual Payslip</div>
        <div style={{ textAlign: 'center', opacity: 0.6 }}>
          FY{s.year} · {s.handle ? `@${s.handle}` : PROFESSION_LABEL[s.profession]}
        </div>
        <div className="rule" />
        {rows.map(([k, v], idx) => (
          <Rise key={k} delay={0.15 + idx * 0.08}>
            <div className="r">
              <span>{k}</span>
              <span>{v}</span>
            </div>
          </Rise>
        ))}
        <div className="rule" />
        <div className="r" style={{ fontWeight: 700, fontSize: '4cqw' }}>
          <span>Total</span>
          <span>Still employed</span>
        </div>
        <div className="r" style={{ opacity: 0.6, fontSize: '2.8cqw', marginTop: '1cqw' }}>
          <span>{i.archetype.name}</span>
          <span>{s.measured ? 'Measured' : 'Estimated'}</span>
        </div>
        <div style={{ marginTop: 'auto', position: 'relative' }}>
          <Slam delay={1.4} rotate={-14} style={{ position: 'absolute', right: '2cqw', bottom: '14cqw', color: C.pink, fontSize: '4.6cqw' }}>
            Human
            <br />
            verified
          </Slam>
          <div className="barcode" style={{ color: C.toner }} />
          <div style={{ textAlign: 'center', fontSize: '2.8cqw', marginTop: '1.5cqw' }}>{host} · get yours</div>
        </div>
      </div>
    </div>
  )
}

/* ───────────────────────── 13 OUTRO ───────────────────────── */
function Outro({ i }: CardProps) {
  return (
    <>
      <Halftone color={C.hi} style={{ left: '-20cqw', top: '-20cqw', width: '100cqw', height: '100cqw', ...fadeMask(10, 65), opacity: 0.55 }} />
      <div className="in" style={{ color: C.paper }}>
        <div className="meta">
          <span>End of transmission</span>
          <span>{i.s.year}</span>
        </div>
        <Rise delay={0.1} style={{ marginTop: 'auto' }}>
          <div className="serif" style={fs(9, { lineHeight: 1 })}>That was your year in the loop,</div>
          <div className="disp misreg" style={fs(15, { color: C.hi, marginTop: '2cqw' })}>
            {i.archetype.name}.
          </div>
        </Rise>
        <Rise delay={0.5}>
          <div className="mono" style={fs(3.3, { marginTop: '6cqw', lineHeight: 1.6, opacity: 0.85 })}>
            Now go touch grass.
            <br />
            Or prompt. We both know which.
          </div>
        </Rise>
        <div style={{ height: '34cqw' }} />
      </div>
    </>
  )
}

/* ───────────────────────── deck ───────────────────────── */
export function buildDeck(i: Insights): DeckCard[] {
  const { s } = i
  const deck: (DeckCard | false)[] = [
    { id: 'cover', label: 'Cover', bg: C.toner, dark: true, Body: Cover },
    s.prompts > 0 && { id: 'prompts', label: 'Input', bg: C.hi, Body: Prompts },
    s.tokens > 0 && { id: 'tokens', label: 'Fuel', bg: C.blue, dark: true, Body: Tokens },
    s.agentEdits > 0 && { id: 'edits', label: 'Approvals', bg: C.pink, Body: Edits },
    s.phrases.length > 0
      ? { id: 'top', label: 'On repeat', bg: C.paper, Body: TopPrompts }
      : s.avgWords > 0 && { id: 'style', label: 'Prompt style', bg: C.paper, Body: PromptStyle },
    s.hours.some((h) => h > 0) && { id: 'clock', label: 'Timesheet', bg: C.toner, dark: true, Body: Clock },
    s.prompts > 0 && { id: 'manners', label: 'Manners', bg: C.orange, Body: Manners },
    { id: 'human', label: 'Humanity', bg: C.paper, Body: Humanity },
    { id: 'translation', label: 'Translation', bg: C.paper, Body: Translation },
    { id: 'archetype', label: 'Archetype', bg: C.pink, Body: ArchetypeCard },
    !!s.roast && { id: 'roast', label: 'Roast', bg: C.hi, Body: Roast },
    { id: 'receipt', label: 'Receipt', bg: C.orange, dark: true, Body: Receipt },
    { id: 'outro', label: 'Outro', bg: C.toner, dark: true, Body: Outro },
  ]
  return deck.filter(Boolean) as DeckCard[]
}

export function CardFrame({ card, i, mode, n }: { card: DeckCard; i: Insights; mode: Mode; n: number }) {
  const { Body } = card
  return (
    <div className={`card grainy${card.dark ? ' dark' : ''}`} style={{ background: card.bg }}>
      <Body i={i} mode={mode} n={n} />
    </div>
  )
}
