'use client'

import { motion } from 'motion/react'
import { Heart } from 'lucide-react'

const hearts = Array.from({ length: 12 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 12 + ((i * 7) % 16),
  duration: 11 + ((i * 5) % 9),
  delay: (i * 1.3) % 10,
  opacity: 0.25 + ((i * 3) % 4) / 10,
}))

export function FloatingHearts({ color }: { color: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden motion-reduce:hidden">
      {hearts.map((h, i) => (
        <Heart
          key={i}
          className="absolute -bottom-10 fill-current"
          style={{
            left: `${h.left}%`,
            width: h.size,
            height: h.size,
            color,
            ['--heart-opacity' as string]: h.opacity,
            animation: `float-up ${h.duration}s linear ${h.delay}s infinite`,
          }}
        />
      ))}
    </div>
  )
}

export function SoftGlow({ color }: { color: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[60vh] motion-reduce:hidden"
      style={{
        background: `radial-gradient(ellipse at 50% 0%, ${color}33 0%, transparent 70%)`,
        animation: 'soft-pulse 8s ease-in-out infinite',
      }}
    />
  )
}

const confettiPieces = Array.from({ length: 36 }, (_, i) => ({
  x: ((i * 53) % 200) - 100,
  rotate: (i * 47) % 360,
  delay: (i % 6) * 0.04,
  shape: i % 3,
}))

export function ConfettiBurst({ colors, burstKey }: { colors: string[]; burstKey: number }) {
  if (burstKey === 0) return null
  return (
    <div key={burstKey} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {confettiPieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute top-1/2 left-1/2 block"
          style={{
            width: p.shape === 0 ? 8 : 6,
            height: p.shape === 0 ? 8 : 14,
            borderRadius: p.shape === 0 ? 999 : 2,
            backgroundColor: colors[i % colors.length],
          }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.x * 4, y: [0, -260 - (i % 5) * 40, 420], opacity: [1, 1, 0], rotate: p.rotate * 3 }}
          transition={{ duration: 2.2, delay: p.delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  )
}
