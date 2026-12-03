import { animate, motion } from 'motion/react'
import { createContext, useContext, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { big } from '../lib/format'

/** When true, cards render their final frame (for PNG export + landing previews). */
export const StillContext = createContext(false)
const useStill = () => useContext(StillContext)

export function CountUp({ value, format = big, delay = 0.25, duration = 1.4 }: { value: number; format?: (n: number) => string; delay?: number; duration?: number }) {
  const still = useStill()
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || still) return
    const c = animate(0, value, {
      delay,
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = format(Math.round(v))),
    })
    return () => c.stop()
  }, [value, still, delay, duration, format])
  return <span ref={ref}>{still ? format(value) : format(0)}</span>
}

export function Rise({ children, delay = 0, style, className }: { children: ReactNode; delay?: number; style?: CSSProperties; className?: string }) {
  const still = useStill()
  return (
    <motion.div
      className={className}
      style={style}
      initial={still ? false : { opacity: 0, y: 24, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ delay, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function Slam({ children, delay = 1, rotate = -9, style, className = 'stamp' }: { children: ReactNode; delay?: number; rotate?: number; style?: CSSProperties; className?: string }) {
  const still = useStill()
  return (
    <motion.div
      className={className}
      style={style}
      initial={still ? false : { scale: 2.6, opacity: 0, rotate: rotate - 14 }}
      animate={{ scale: 1, opacity: 0.92, rotate }}
      transition={{ delay, type: 'spring', stiffness: 520, damping: 17 }}
    >
      {children}
    </motion.div>
  )
}

export function Fill({ pct, delay = 0.4, color }: { pct: number; delay?: number; color?: string }) {
  const still = useStill()
  const w = `${Math.max(1.5, Math.min(100, pct))}%`
  return (
    <div className="bar" style={{ color }}>
      <motion.i initial={still ? false : { width: 0 }} animate={{ width: w }} transition={{ delay, duration: 1, ease: [0.16, 1, 0.3, 1] }} />
    </div>
  )
}

export function Halftone({ color, style }: { color: string; style: CSSProperties }) {
  return <div className="halftone" style={{ ['--c' as string]: color, ...style }} />
}

export const fadeMask = (inner = 20, outer = 70): CSSProperties => ({
  WebkitMaskImage: `radial-gradient(circle, #000 ${inner}%, transparent ${outer}%)`,
  maskImage: `radial-gradient(circle, #000 ${inner}%, transparent ${outer}%)`,
  borderRadius: '50%',
})
