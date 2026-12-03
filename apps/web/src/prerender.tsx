import { renderToString } from 'react-dom/server'
import { Landing } from './landing/Landing'
import { Privacy } from './landing/Privacy'

export type PrerenderPath = '/' | '/privacy'

const noop = () => {}

export function render(path: PrerenderPath): string {
  return renderToString(path === '/privacy' ? <Privacy onBack={noop} /> : <Landing onStats={noop} onPrivacy={noop} />)
}
