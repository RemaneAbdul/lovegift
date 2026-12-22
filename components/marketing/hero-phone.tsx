'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Heart, Play } from 'lucide-react'

export function HeroPhone() {
  const [opened, setOpened] = useState(false)
  const reduce = useReducedMotion()

  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <div className="relative aspect-[9/19] overflow-hidden rounded-[2.75rem] border-[10px] border-foreground bg-[#FFF6F4] shadow-2xl shadow-primary/25">
        <div className="absolute top-2 left-1/2 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-foreground" aria-hidden="true" />

        <AnimatePresence mode="wait" initial={false}>
          {!opened ? (
            <motion.div
              key="closed"
              className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-6 text-center"
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35 }}
            >
              <p className="text-[11px] font-semibold tracking-[0.25em] text-accent uppercase">Para ti, Amélia</p>
              <motion.button
                type="button"
                onClick={() => setOpened(true)}
                aria-label="Abrir o presente de demonstração"
                className="group relative h-32 w-48 rounded-md bg-secondary shadow-lg shadow-primary/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                animate={reduce ? undefined : { y: [0, -6, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-20 origin-top bg-accent/80 [clip-path:polygon(0_0,100%_0,50%_100%)] transition-transform duration-500 group-hover:[transform:rotateX(25deg)]"
                />
                <span className="absolute top-14 left-1/2 inline-flex size-11 -translate-x-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-4 ring-secondary">
                  <Heart className="size-5 fill-current" aria-hidden="true" />
                </span>
              </motion.button>
              <p className="font-serif text-xl leading-snug text-primary">Tens um presente à tua espera</p>
              <span className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">Toca no envelope</span>
            </motion.div>
          ) : (
            <motion.div
              key="open"
              className="absolute inset-0 flex flex-col"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="relative h-1/2">
                <Image src="/images/demo/romance-1.png" alt="Casal a caminhar na praia ao pôr-do-sol" fill sizes="280px" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#FFF6F4] via-transparent to-transparent" />
              </div>
              <div className="flex flex-1 flex-col gap-3 px-5 pb-6">
                <p className="text-[11px] font-semibold tracking-[0.25em] text-accent uppercase">Juntos há</p>
                <p className="font-serif text-3xl leading-none text-primary">
                  4 <span className="text-base">anos</span> 10 <span className="text-base">meses</span>
                </p>
                <p className="font-serif text-lg leading-snug text-[#3A1F2A] italic">
                  “Cada dia ao teu lado tem sido uma descoberta.”
                </p>
                <div className="mt-auto flex flex-col gap-2">
                  <Link
                    href="/demo/rose-romance"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground"
                  >
                    <Play className="size-3.5 fill-current" aria-hidden="true" />
                    Ver experiência completa
                  </Link>
                  <button type="button" onClick={() => setOpened(false)} className="text-xs text-muted-foreground underline-offset-4 hover:underline">
                    Fechar de novo
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
