import { useEffect, useRef, useState, type ReactNode } from 'react'
import { parseSnitchText, type LoopedStats, type Profession } from '@looped/core'
import { exportWorkerUrl } from '../lib/offline'
import { agentCommand, agentPrompt, chatgptUrl, CLAUDE_NEW_CHAT, snitchPrompt } from '../lib/prompts'
import type { WorkerIn, WorkerOut } from '../lib/exportWorker'
import { statsFromLink } from '../lib/share'

export function Sheet({ title, lead, onClose, children }: { title: string; lead: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="overlay" onClick={onClose}>
      {/* The frame carries the grain and the close button; only the inner sheet scrolls, so neither scrolls away. */}
      <div className="sheet-frame grainy" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <button className="close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <div className="sheet">
          <h3>{title}</h3>
          <p className="lead">{lead}</p>
          {children}
        </div>
      </div>
    </div>
  )
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="step">
      <div className="num">{n}</div>
      <div className="body">{children}</div>
    </div>
  )
}

function useCopy(): [string | null, (key: string, text: string) => void] {
  const [copied, setCopied] = useState<string | null>(null)
  return [
    copied,
    (key, text) => {
      navigator.clipboard.writeText(text).then(() => {
        setCopied(key)
        setTimeout(() => setCopied(null), 1600)
      })
    },
  ]
}

type Props = { profession: Profession; onStats: (s: LoopedStats) => void; onClose: () => void }

export function SnitchSheet({ onStats, onClose }: Omit<Props, 'profession'>) {
  const prompt = snitchPrompt()
  const [copied, copy] = useCopy()
  const [text, setText] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [claudeHint, setClaudeHint] = useState<string | null>(null)
  // The clipboard write starts before the new tab steals focus, so it still succeeds.
  const openClaude = () =>
    navigator.clipboard.writeText(prompt).then(
      () => setClaudeHint('Prompt copied. Paste it into the new Claude chat and send it.'),
      () => setClaudeHint('Your browser blocked copying. Use "Copy for Gemini / others", then paste it into Claude.'),
    )
  const go = () => {
    const s = parseSnitchText(text)
    if (!s) return setErr("Couldn't find the JSON in that. Paste the whole reply, code block and all.")
    if (s.prompts === 0 && s.sessions === 0) return setErr('Your AI returned all zeros. Try ChatGPT with memory on, or take the quiz.')
    onStats(s)
  }
  return (
    <Sheet title="Let your AI snitch" lead="Your AI already knows how you work. One click, it confesses on your behalf." onClose={onClose}>
      <Step n={1}>
        Open your AI with the question ready: ChatGPT gets it typed in, and for Claude we copy it so you just paste. Works best with memory or chat history turned on.
        <div className="row">
          <a className="btn small" href={chatgptUrl(prompt)} target="_blank" rel="noreferrer">
            Open ChatGPT ↗
          </a>
          <a className="btn small dark" href={CLAUDE_NEW_CHAT} target="_blank" rel="noreferrer" onClick={openClaude}>
            Copy &amp; open Claude ↗
          </a>
          <button className="btn small ghost" style={{ color: 'var(--toner)', borderColor: 'var(--toner)' }} onClick={() => copy('p', prompt)}>
            {copied === 'p' ? 'Copied ✓' : 'Copy for Gemini / others'}
          </button>
        </div>
        {claudeHint && <div className="note" style={{ opacity: 1, fontWeight: 700 }}>{claudeHint}</div>}
      </Step>
      <Step n={2}>
        Paste whatever it replies here. Code block, chatter, all of it.
        <textarea
          className="paste"
          placeholder={'```json\n{ "looped": 1, "prompts": 2140, … }\n```'}
          value={text}
          onChange={(e) => (setText(e.target.value), setErr(null))}
        />
        {err && <div className="err">{err}</div>}
        <div className="row">
          <button className="btn" disabled={!text.trim()} onClick={go}>
            Build my LOOPED →
          </button>
        </div>
      </Step>
      <p className="note">
        Your AI is guessing, so the cards will say "est." The pasted text is read right here in your browser and never sent anywhere. The prompt tells your AI to leave out names and private details.
      </p>
    </Sheet>
  )
}

export function AgentSheet({ job, onStats, onClose }: Omit<Props, 'profession'> & { job?: string }) {
  const [copied, copy] = useCopy()
  const [text, setText] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const cmd = agentCommand(job)
  const go = async () => {
    const s = (await statsFromLink(text)) ?? parseSnitchText(text)
    if (!s) return setErr('Paste the link it printed (the one with #d=) or the JSON from --json.')
    onStats(s)
  }
  return (
    <Sheet title="Hand it to your agent" lead="You've delegated everything else this year. Why stop now? Real numbers, straight from your logs." onClose={onClose}>
      <Step n={1}>
        Paste this into <b>Claude Code, Codex, Cursor</b> or any agent with a terminal:
        <div className="code">{agentPrompt(job)}</div>
        <div className="row">
          <button className="btn small" onClick={() => copy('a', agentPrompt(job))}>
            {copied === 'a' ? 'Copied ✓' : 'Copy prompt'}
          </button>
        </div>
      </Step>
      <Step n={2}>
        Or skip the middleman and run it yourself:
        <div className="code">{cmd}</div>
        <div className="row">
          <button className="btn small dark" onClick={() => copy('c', cmd)}>
            {copied === 'c' ? 'Copied ✓' : 'Copy command'}
          </button>
        </div>
      </Step>
      <Step n={3}>
        It opens your story in the browser automatically. If it doesn't, paste the link it printed:
        <textarea className="paste" style={{ minHeight: 70 }} placeholder="https://…/#d=1.…" value={text} onChange={(e) => (setText(e.target.value), setErr(null))} />
        {err && <div className="err">{err}</div>}
        <div className="row">
          <button className="btn" disabled={!text.trim()} onClick={go}>
            Open my LOOPED →
          </button>
        </div>
      </Step>
      <p className="note">
        Reads <code>~/.claude/projects</code>, <code>~/.codex/sessions</code> and Cursor's local chat database on your machine. It makes zero network requests. Your stats ride in the link after the <code>#</code>, which browsers never send to a server. Project names and file paths are never included.
      </p>
    </Sheet>
  )
}

export function ZipSheet({ profession, onStats, onClose }: Props) {
  const [over, setOver] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const worker = useRef<Worker | null>(null)
  useEffect(() => () => worker.current?.terminate(), [])

  const run = (file: File) => {
    setErr(null)
    setStatus('Starting…')
    worker.current?.terminate()
    const w = new Worker(exportWorkerUrl, { type: 'module' })
    worker.current = w
    w.onmessage = (e: MessageEvent<WorkerOut>) => {
      const m = e.data
      if (m.type === 'progress') setStatus(m.label)
      else if (m.type === 'error') (setErr(m.message), setStatus(null))
      else if (m.type === 'done') onStats(m.stats)
    }
    w.postMessage({ file, profession, year: new Date().getFullYear() } satisfies WorkerIn)
  }

  return (
    <Sheet title="Drop your export" lead="The most accurate LOOPED. Drop the zip exactly as it arrives. No unzipping." onClose={onClose}>
      <Step n={1}>
        Request your data. It arrives by email, usually within minutes.
        <div className="row">
          <a className="btn small" href="https://chatgpt.com/#settings/DataControls" target="_blank" rel="noreferrer">
            ChatGPT export ↗
          </a>
          <a className="btn small dark" href="https://claude.ai/settings/data-privacy-controls" target="_blank" rel="noreferrer">
            Claude export ↗
          </a>
        </div>
      </Step>
      <Step n={2}>
        Drop the .zip (or conversations.json) here:
        <div
          className={`drop${over ? ' over' : ''}`}
          onDragOver={(e) => (e.preventDefault(), setOver(true))}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setOver(false)
            const f = e.dataTransfer.files[0]
            if (f) run(f)
          }}
          onClick={() => input.current?.click()}
          role="button"
          tabIndex={0}
        >
          <b>{status ?? 'Drop it like it’s hot'}</b>
          <span style={{ fontSize: 12 }}>{status ? 'Hang tight. This happens on your device.' : 'or click to choose a file'}</span>
          <input ref={input} type="file" accept=".zip,.json,application/zip,application/json" hidden onChange={(e) => e.target.files?.[0] && run(e.target.files[0])} />
        </div>
        {err && <div className="err">{err}</div>}
      </Step>
      <p className="note">
        Unzipped and counted in your browser. We only open conversations.json, never your account file. Want proof? Load this page, turn off your wifi, then drop the file. It still works.
      </p>
    </Sheet>
  )
}
