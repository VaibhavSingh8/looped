import { createRoot } from 'react-dom/client'
import { parseSnitchText } from '@looped/core'
import { demoStats } from '../src/lib/demo'
import { derive } from '../src/lib/derive'
import { buildDeck, CardFrame } from '../src/story/cards'
import { StillContext } from '../src/story/primitives'
import '../src/styles.css'

/** Dev-only: every card in its final frame, for design QA. Open /dev/gallery.html in `npm run dev`. */
const snitch = parseSnitchText(`{"looped":1,"profession":"designer","prompts":2140,"conversations":310,"active_days":180,"peak_hour":23,"peak_weekday":"Thu","busiest_month":"Oct","ai_share_pct":72,"drafts_written_for_you":800,"avg_words_per_message":14,"please_count":400,"thanks_count":220,"sorry_count":12,"swear_count":9,"no_count":160,"top_phrases":[{"text":"make it pop","count":88},{"text":"more minimal","count":40}],"roast":"You treat me like an intern who is also your therapist and your art director."}`)!
const sets = [demoStats('engineer'), snitch]

function Gallery() {
  return (
    <StillContext.Provider value={true}>
      {sets.map((s, si) => {
        const i = derive(s)
        const deck = buildDeck(i)
        return (
          <div key={si} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14, padding: 14 }}>
            {deck.map((c, k) => (
              <div key={c.id} style={{ borderRadius: 14, overflow: 'hidden' }}>
                <CardFrame card={c} i={i} mode="truth" n={k + 1} />
              </div>
            ))}
          </div>
        )
      })}
    </StillContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<Gallery />)
