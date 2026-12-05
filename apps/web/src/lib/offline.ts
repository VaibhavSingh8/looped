import exportWorkerUrl from './exportWorker?worker&url'

export { exportWorkerUrl }

// The zip reader and the card saver normally download on first use. Fetching our own copies once
// the page is idle means they're already on the device if the wifi goes off (the airplane-mode
// promise on the landing page). Nothing is sent: these are plain GETs of our own static files.
export function warmOfflineChunks() {
  const warm = () => {
    void import('../story/exportCard').catch(() => {})
    void fetch(exportWorkerUrl).catch(() => {})
  }
  if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 5000 })
  else setTimeout(warm, 2500)
}
