/**
 * The story soundtrack, synthesised live with Web Audio: no audio files, so nothing to license
 * and nothing to download. A lookahead scheduler queues notes slightly ahead of the audio clock,
 * which keeps the beat steady even when the main thread is busy animating cards.
 *
 * Each card picks a Section; within a section the chords move every bar and every fourth bar
 * gets a fill, so the loop never sits still.
 */

export type Section = 'intro' | 'groove' | 'lift' | 'build' | 'drop' | 'peak' | 'outro'

export interface Soundtrack {
  setSection(section: Section): void
  /** Mechanical copier "chunk" for a card change. */
  chunk(): void
  duck(on: boolean): void
  /** True while the browser holds audio until the visitor interacts. */
  blocked(): boolean
  onBlockedChange(listener: (blocked: boolean) => void): void
  /** Must run inside a user gesture (a tap or key press). */
  resume(): void
  close(): void
}

// Touch screens only grant audio permission on the end of a tap, mice on the press.
const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const

const BPM = 126
const STEP = 60 / BPM / 4
const BAR = STEP * 16
const LOOKAHEAD_S = 0.12
const TICK_MS = 25
const VOLUME = 0.5
const DUCKED = 0.15

const A1 = 55
const A3 = 220
/** Am – F – C – G: bass roots in semitones from A1, triads in semitones from A3. */
const ROOTS = [0, -4, 3, -2]
const CHORDS = [
  [0, 3, 7],
  [-4, 0, 3],
  [3, 7, 10],
  [-2, 2, 5],
]
/** Acid basslines: semitones over the chord root per sixteenth, null rests. */
const ACID_A = [0, null, 0, 12, null, 0, 3, null, 0, null, 7, 0, null, 12, 10, 3]
const ACID_B = [0, 0, null, 12, 0, null, 7, 0, null, 3, 0, 12, null, 0, 15, 12]
const ACCENTS = new Set([3, 6, 10, 13])

const hz = (base: number, semis: number) => base * 2 ** (semis / 12)
const has = (s: Section, ...list: Section[]) => list.includes(s)

export function createSoundtrack(): Soundtrack {
  // Safari's Audio Session API: 'ambient' respects the iPhone silent switch.
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (session) session.type = 'ambient'

  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = VOLUME
  const glue = ctx.createDynamicsCompressor()
  glue.threshold.value = -14
  glue.ratio.value = 4
  master.connect(glue).connect(ctx.destination)

  // Pads and bass run through a bus the kick pushes down: the EDM "pump".
  const pump = ctx.createGain()
  pump.connect(master)
  const arpBus = ctx.createGain()
  arpBus.gain.value = 0.9
  const echo = ctx.createDelay(1)
  echo.delayTime.value = STEP * 3
  const feedback = ctx.createGain()
  feedback.gain.value = 0.32
  arpBus.connect(master)
  arpBus.connect(echo).connect(feedback).connect(echo)
  echo.connect(master)

  const noise = whiteNoise(ctx)
  let section: Section = 'intro'
  let requested: Section = 'intro'
  let ducked = false
  let count = 0
  let next = ctx.currentTime + 0.06

  const timer = window.setInterval(() => {
    while (next < ctx.currentTime + LOOKAHEAD_S) {
      play(count % 16, Math.floor(count / 16), next)
      next += STEP
      count++
    }
  }, TICK_MS)

  // Without a prior tap the browser starts us suspended; the first tap anywhere unlocks sound.
  const unlock = () => ctx.state === 'suspended' && !document.hidden && ctx.resume()
  for (const e of UNLOCK_EVENTS) window.addEventListener(e, unlock)
  let blockedListener: ((blocked: boolean) => void) | undefined
  ctx.onstatechange = () => blockedListener?.(ctx.state !== 'running')
  const onVisibility = () => (document.hidden ? ctx.suspend() : ctx.resume())
  document.addEventListener('visibilitychange', onVisibility)

  function play(step: number, bar: number, t: number) {
    const beat = step % 4 === 0
    // Card changes land on the next beat, so the groove carries straight into the new section.
    if (beat && requested !== section) {
      const phraseStart = step === 0 && bar % 4 === 0
      if (has(requested, 'drop', 'peak') && !has(section, 'drop', 'peak') && !phraseStart) crash(t)
      section = requested
    }
    const s = section
    const chord = bar % 4
    const phraseEnd = bar % 4 === 3
    const root = ROOTS[chord]

    if (step === 0) padChord(t, s, chord)
    if (step === 0 && bar % 4 === 0 && has(s, 'drop', 'peak')) crash(t)

    if (beat && has(s, 'groove', 'lift', 'drop', 'peak')) kick(t)
    if (beat && s === 'build' && !(phraseEnd && step === 12)) kick(t)
    if ((step === 4 || step === 12) && has(s, 'groove', 'lift', 'drop', 'peak')) snare(t, 0.3)
    if (s === 'build') {
      const every = [4, 2, 1, 1][bar % 4]
      if (step % every === 0) snare(t, 0.08 + 0.2 * ((bar % 4) * 16 + step) / 64)
      if (step === 0 && phraseEnd) riser(t)
    } else if (phraseEnd && step >= 12 && has(s, 'groove', 'lift')) snare(t, 0.12 + (step - 12) * 0.05)

    if (step % 4 === 2 && s !== 'outro') hat(t, 0.05, s === 'intro' ? 0.1 : 0.16)
    if (step % 2 === 1 && has(s, 'lift', 'peak')) hat(t, 0.025, 0.06)
    if (step % 8 === 6 && has(s, 'drop', 'peak')) hat(t, 0.22, 0.1)

    if (s === 'intro' && step % 4 === 2) bass(t, hz(A1, root), 320, false)
    if (s === 'groove' || s === 'lift') {
      const line = s === 'lift' && bar % 2 === 1 ? ACID_B : ACID_A
      const note = line[step]
      if (note !== null) bass(t, hz(A1, root + note), s === 'lift' ? 1400 : 900, ACCENTS.has(step))
    }
    if (s === 'build' && step % 2 === 0) bass(t, hz(A1, root), 500 + 2200 * (((bar % 4) * 16 + step) / 64), false)
    if (has(s, 'drop', 'peak') && step % 4 === 2) bass(t, hz(A1, root + (step === 14 ? 12 : 0)), 2400, true)

    if (has(s, 'lift') && step % 2 === 0) arp(t, chord, step / 2, false)
    if (has(s, 'drop')) arp(t, chord, step, false)
    if (has(s, 'peak')) arp(t, chord, step, true)
    if (s === 'outro' && step % 2 === 0) arp(t, chord, step / 2, false)
  }

  function padChord(t: number, s: Section, chord: number) {
    const cutoff = { intro: 700, groove: 900, lift: 1300, build: 1100, drop: 3200, peak: 3800, outro: 1500 }[s]
    const level = has(s, 'drop', 'peak') ? 0.05 : 0.035
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(cutoff, t)
    if (s === 'build') filter.frequency.exponentialRampToValueAtTime(cutoff * 2.5, t + BAR)
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.exponentialRampToValueAtTime(level, t + 0.12)
    amp.gain.setValueAtTime(level, t + BAR - 0.08)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + BAR + (s === 'outro' ? 0.6 : 0.05))
    filter.connect(amp).connect(pump)
    for (const semis of CHORDS[chord]) {
      for (const detune of [-14, 0, 14]) {
        const osc = ctx.createOscillator()
        osc.type = 'sawtooth'
        osc.frequency.value = hz(A3, semis)
        osc.detune.value = detune
        osc.connect(filter)
        osc.start(t)
        osc.stop(t + BAR + 0.7)
      }
    }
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
    pump.gain.setValueAtTime(0.3, t)
    pump.gain.linearRampToValueAtTime(1, t + STEP * 3)
  }

  function bass(t: number, freq: number, cutoff: number, accent: boolean) {
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const amp = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(freq, t)
    filter.type = 'lowpass'
    filter.Q.value = 12
    filter.frequency.setValueAtTime(cutoff * (accent ? 3.5 : 2.2), t)
    filter.frequency.exponentialRampToValueAtTime(cutoff, t + 0.14)
    amp.gain.setValueAtTime(accent ? 0.26 : 0.2, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + STEP * 1.8)
    osc.connect(filter).connect(amp).connect(pump)
    osc.start(t)
    osc.stop(t + STEP * 2)
  }

  function arp(t: number, chord: number, i: number, wide: boolean) {
    const tones = [...CHORDS[chord], CHORDS[chord][0] + 12]
    const up = Math.floor(i / tones.length) % 2 === 0 || !wide
    const k = i % tones.length
    const semis = tones[up ? k : tones.length - 1 - k] + (wide && i % 8 >= 4 ? 12 : 0)
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const amp = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = hz(A3 * 2, semis)
    filter.type = 'lowpass'
    filter.frequency.value = 2800
    amp.gain.setValueAtTime(0.06, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + STEP * 1.5)
    osc.connect(filter).connect(amp).connect(arpBus)
    osc.start(t)
    osc.stop(t + STEP * 1.6)
  }

  function burst(t: number, length: number, type: BiquadFilterType, freq: number, q: number, volume: number) {
    const src = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const amp = ctx.createGain()
    src.buffer = noise
    filter.type = type
    filter.frequency.value = freq
    filter.Q.value = q
    amp.gain.setValueAtTime(volume, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + length)
    src.connect(filter).connect(amp).connect(master)
    src.start(t, Math.random() * 0.5, length + 0.02)
  }

  const hat = (t: number, length: number, volume: number) => burst(t, length, 'highpass', 7500, 0.7, volume)
  const snare = (t: number, volume: number) => burst(t, 0.12, 'bandpass', 1700, 0.9, volume)
  const crash = (t: number) => burst(t, 1.6, 'highpass', 4800, 0.5, 0.3)

  function riser(t: number) {
    const src = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const amp = ctx.createGain()
    src.buffer = noise
    src.loop = true
    filter.type = 'highpass'
    filter.frequency.setValueAtTime(400, t)
    filter.frequency.exponentialRampToValueAtTime(9000, t + BAR)
    amp.gain.setValueAtTime(0.001, t)
    amp.gain.exponentialRampToValueAtTime(0.22, t + BAR)
    src.connect(filter).connect(amp).connect(master)
    src.start(t)
    src.stop(t + BAR)
  }

  function thump(t: number, freq: number, length: number, volume: number) {
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.frequency.setValueAtTime(freq, t)
    amp.gain.setValueAtTime(volume, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + length)
    osc.connect(amp).connect(master)
    osc.start(t)
    osc.stop(t + length)
  }

  const level = () => (ducked ? DUCKED : VOLUME)

  return {
    setSection(s) {
      requested = s
    },
    chunk() {
      const t = ctx.currentTime
      burst(t, 0.07, 'bandpass', 950, 2.2, 0.3)
      thump(t + 0.01, 82, 0.09, 0.35)
    },
    duck(on) {
      ducked = on
      master.gain.setTargetAtTime(level(), ctx.currentTime, 0.08)
    },
    blocked: () => ctx.state !== 'running',
    onBlockedChange(listener) {
      blockedListener = listener
    },
    resume() {
      void ctx.resume()
    },
    close() {
      window.clearInterval(timer)
      for (const e of UNLOCK_EVENTS) window.removeEventListener(e, unlock)
      ctx.onstatechange = null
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
