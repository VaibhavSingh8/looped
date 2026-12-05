export function Privacy({ onBack }: { onBack: () => void }) {
  const H = ({ children }: { children: string }) => (
    <h2 className="disp" style={{ fontSize: 40, margin: '40px 0 10px', color: 'var(--hi)' }}>
      {children}
    </h2>
  )
  const P = ({ children }: { children: React.ReactNode }) => <p style={{ lineHeight: 1.7, fontSize: 14, maxWidth: '68ch', opacity: 0.88 }}>{children}</p>
  return (
    <div className="wrap" style={{ paddingBottom: 80 }}>
      <nav className="nav mono">
        <a href="/" className="logo" style={{ textDecoration: 'none' }} onClick={(e) => (e.preventDefault(), onBack())}>
          LOOPED
        </a>
        <span style={{ opacity: 0.7 }}>Privacy, in plain English</span>
      </nav>
      <h1 className="disp misreg" style={{ fontSize: 'clamp(64px, 12vw, 140px)', color: 'var(--hi)', margin: '30px 0 0' }}>
        We don't want your data.
      </h1>

      <H>The short version</H>
      <P>
        LOOPED runs entirely on your device. There's no account and no server that receives your files, prompts or stats. We couldn't read them if we wanted to.
      </P>

      <H>What each way in touches</H>
      <P>
        <b>AI snitch:</b> we open ChatGPT or Claude in a new tab with a pre-written question. Your AI's reply is pasted back into this page and parsed in your browser. That conversation happens between you and your AI provider, under their privacy terms.
      </P>
      <P>
        <b>Hand it to your agent / npx @whyvaibhavv/looped:</b> the command line tool reads <code>~/.claude/projects</code>, <code>~/.codex/sessions</code> and Cursor's local chat database on your machine, counts things, and makes zero network requests. It's open source.
      </P>
      <P>
        <b>Export zip:</b> unzipped in your browser. We only open <code>conversations.json</code>. Account files (with your email, phone and so on) are never read.
      </P>
      <P>
        <b>Quiz:</b> your answers stay in the page.
      </P>

      <H>What can appear on a card</H>
      <P>
        Only counts (prompts, tokens, edits, hours of day) and short phrases you repeated at least three times. Anything that looks like a link, email, file path, project or company identifier, key or long number is dropped before it can reach a card. You choose which cards to save or post.
      </P>

      <H>Share links</H>
      <P>
        "Copy my story link" puts your stats after the <code>#</code> in the URL. Browsers never send that part to a server, so the link works without us storing anything. Anyone you give the link to can see those stats. The X and LinkedIn buttons share the homepage, not your stats.
      </P>

      <H>Analytics &amp; cookies</H>
      <P>
        No cookies, no tracking pixels, no ad networks. When a story gets made, a shared story gets opened or someone views the sample, the site sends one anonymous +1 to our own server so we know how many exist. That request carries the event name and nothing else: never your stats, and we don't store your IP or any ID, only daily totals. The site's security policy blocks it from sending data to any other server.
      </P>

      <H>Work stuff</H>
      <P>
        If your AI history is from a work account, check your company's AI policy before exporting it. LOOPED processes it locally either way, but your employer's rules are your employer's rules.
      </P>

      <H>Not affiliated</H>
      <P>LOOPED is an unofficial fan project. Not affiliated with or endorsed by Spotify, OpenAI, Anthropic, Google, or anyone else whose products we joke about.</P>

      <button className="btn" style={{ marginTop: 40 }} onClick={onBack}>
        ← Back to getting looped
      </button>
    </div>
  )
}
