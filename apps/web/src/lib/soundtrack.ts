/**
 * The story soundtrack, synthesised live with Web Audio: no audio files, so nothing to license
 * and nothing to download. A lookahead scheduler queues notes slightly ahead of the audio clock,
 * which keeps the beat steady even when the main thread is busy animating cards.
 */

export type Energy = 1 | 2 | 3

export interface Soundtrack {
  setEnergy(energy: Energy): void
  /** Mechanical copier "chunk" for a card change. */
  chunk(): void
  /** A beat of silence, a crash, then everything at once. */
  drop(): void
  duck(on: boolean): void
  close(): void
}

const BPM = 124
const SIXTEENTH = 60 / BPM / 4
const LOOKAHEAD_S = 0.12
const TICK_MS = 25
const VOLUME = 0.55
const DUCKED = 0.18
const ROOT_HZ = 55
/** Semitones above A1 per sixteenth; null rests. A minor, acid-house shaped. */
const BASSLINE = [0, null, 0, 12, null, 0, 3, null, 0, null, 7, 0, null, 12, 10, 3] as const
const ACCENTS = new Set([3, 6, 10, 13])
const CUTOFF: Record<Energy, number> = { 1: 380, 2: 900, 3: 2100 }

export function createSoundtrack(): Soundtrack {
  // Safari's Audio Session API: 'ambient' respects the iPhone silent switch.
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (session) session.type = 'ambient'

  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = VOLUME
  const glue = ctx.createDynamicsCompressor()
  master.connect(glue).connect(ctx.destination)
  const noise = whiteNoise(ctx)

  let energy: Energy = 1
  let ducked = false
  let step = 0
  let next = ctx.currentTime + 0.06

  const timer = window.setInterval(() => {
    while (next < ctx.currentTime + LOOKAHEAD_S) {
      playStep(step, next)
      next += SIXTEENTH
      step = (step + 1) % 16
    }
  }, TICK_MS)

  const onVisibility = () => (document.hidden ? ctx.suspend() : ctx.resume())
  document.addEventListener('visibilitychange', onVisibility)

  function playStep(s: number, t: number) {
    if (energy >= 2 && s % 4 === 0) kick(t)
    if (energy >= 2 && (s === 4 || s === 12)) hit(t, 0.12, 'bandpass', 1600, 0.9, 0.32)
    if (s % 4 === 2) hit(t, 0.05, 'highpass', 7500, 0.7, energy === 1 ? 0.12 : 0.18)
    if (energy === 3 && s % 2 === 1) hit(t, 0.025, 'highpass', 9000, 0.7, 0.07)
    const note = BASSLINE[s]
    if (note !== null) bass(t, ROOT_HZ * 2 ** (note / 12), ACCENTS.has(s))
  }

  function kick(t: number) {
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.frequency.setValueAtTime(150, t)
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.12)
    amp.gain.setValueAtTime(0.95, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + 0.34)
    osc.connect(amp).connect(master)
    osc.start(t)
    osc.stop(t + 0.35)
  }

  function bass(t: number, hz: number, accent: boolean) {
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const amp = ctx.createGain()
    const cutoff = CUTOFF[energy]
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(hz, t)
    filter.type = 'lowpass'
    filter.Q.value = 13
    filter.frequency.setValueAtTime(cutoff * (accent ? 4 : 2.4), t)
    filter.frequency.exponentialRampToValueAtTime(cutoff, t + 0.14)
    amp.gain.setValueAtTime(accent ? 0.3 : 0.22, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + SIXTEENTH * 0.95)
    osc.connect(filter).connect(amp).connect(master)
    osc.start(t)
    osc.stop(t + SIXTEENTH)
  }

  function hit(t: number, length: number, type: BiquadFilterType, hz: number, q: number, volume: number) {
    const src = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const amp = ctx.createGain()
    src.buffer = noise
    filter.type = type
    filter.frequency.value = hz
    filter.Q.value = q
    amp.gain.setValueAtTime(volume, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + length)
    src.connect(filter).connect(amp).connect(master)
    src.start(t, Math.random() * 0.5, length + 0.02)
  }

  function thump(t: number, hz: number, length: number, volume: number) {
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.frequency.setValueAtTime(hz, t)
    amp.gain.setValueAtTime(volume, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + length)
    osc.connect(amp).connect(master)
    osc.start(t)
    osc.stop(t + length)
  }

  const level = () => (ducked ? DUCKED : VOLUME)

  return {
    setEnergy(e) {
      energy = e
    },
    chunk() {
      const t = ctx.currentTime
      hit(t, 0.07, 'bandpass', 950, 2.2, 0.35)
      thump(t + 0.01, 82, 0.09, 0.4)
    },
    drop() {
      const t = ctx.currentTime
      const beat = SIXTEENTH * 4
      master.gain.cancelScheduledValues(t)
      master.gain.setValueAtTime(0.0001, t)
      master.gain.setValueAtTime(level(), t + beat)
      hit(t + beat, 1.6, 'highpass', 4800, 0.5, 0.4)
      energy = 3
    },
    duck(on) {
      ducked = on
      master.gain.setTargetAtTime(level(), ctx.currentTime, 0.08)
    },
    close() {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      ctx.close().catch(() => {})
    },
  }
}

function whiteNoise(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let k = 0; k < data.length; k++) data[k] = Math.random() * 2 - 1
  return buffer
}
