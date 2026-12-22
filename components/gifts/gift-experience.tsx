'use client'

import Image from 'next/image'
import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronDown, Heart, Music2, PartyPopper } from 'lucide-react'
import type { GiftEffect, TemplateTheme } from '@/config/templates'
import type { GiftContent } from '@/types/gift'
import { GiftCounter } from './gift-counter'
import { ConfettiBurst, FloatingHearts, SoftGlow } from './gift-effects'

const ease = [0.22, 1, 0.36, 1] as const

export function GiftExperience({
  content,
  theme,
  effects,
}: {
  content: GiftContent
  theme: TemplateTheme
  effects: GiftEffect[]
}) {
  const reduce = useReducedMotion()
  const hasEnvelope = effects.includes('envelope')
  const [opened, setOpened] = useState(!hasEnvelope)
  const [burst, setBurst] = useState(0)
  const headingClass = theme.headingStyle === 'serif' ? 'font-serif' : 'font-sans tracking-tight'

  const fadeUp = {
    initial: reduce ? false : ({ opacity: 0, y: 28 } as const),
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-80px' },
    transition: { duration: 0.8, ease },
  }

  return (
    <div className="relative min-h-svh overflow-x-hidden" style={{ backgroundColor: theme.background, color: theme.text }}>
      {effects.includes('soft-glow') && <SoftGlow color={theme.accent} />}
      {opened && effects.includes('floating-hearts') && <FloatingHearts color={theme.accent} />}
      <ConfettiBurst colors={[theme.primary, theme.accent, '#F5DCE5', '#C6A56B']} burstKey={burst} />
      {content.musicUrl && (() => {
        let parsed: URL | null = null
        try { parsed = new URL(content.musicUrl) } catch { parsed = null }
        const host = parsed?.hostname.toLowerCase().replace(/^www\\./, '') ?? ''
        let videoId: string | null = null
        if (host === 'youtu.be') videoId = parsed?.pathname.split('/').filter(Boolean)[0] ?? null
        if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
          if (parsed?.pathname === '/watch') videoId = parsed.searchParams.get('v')
          else if (parsed && /^\\/(shorts|embed|live)\\//.test(parsed.pathname)) videoId = parsed.pathname.split('/')[2] ?? null
        }
        const isYouTube = Boolean(videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId))
        return (
          <aside className={`fixed bottom-4 left-1/2 z-50 w-[min(92vw,420px)] -translate-x-1/2 rounded-2xl border border-white/20 bg-black/80 p-3 text-white shadow-2xl backdrop-blur-xl ${isYouTube ? 'max-h-[42vh] overflow-y-auto' : ''}`} aria-label="Música do presente">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium"><Music2 className="size-4" aria-hidden="true" /> Música especial</div>
            {isYouTube && videoId ? (
              <iframe title="Música do YouTube" src={`https://www.youtube-nocookie.com/embed/${videoId}`} className="aspect-video w-full rounded-lg" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
            ) : (
              <audio controls preload="none" src={content.musicUrl} className="h-9 w-full" />
            )}
          </aside>
        )
      })()}

      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.section
            key="envelope"
            aria-label="Presente fechado"
            className="relative z-10 flex min-h-svh flex-col items-center justify-center gap-8 px-6 text-center"
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.6, ease }}
          >
            <p className="text-xs font-semibold tracking-[0.3em] uppercase opacity-70">Para {content.recipientName}</p>
            <h1 className={`${headingClass} max-w-md text-4xl leading-tight font-semibold text-balance md:text-5xl`} style={{ color: theme.primary }}>
              {content.openingMessage}
            </h1>
            <motion.button
              type="button"
              onClick={() => setOpened(true)}
              className="group flex flex-col items-center gap-5 rounded-2xl p-3 focus-visible:outline-2 focus-visible:outline-offset-4"
              aria-label="Abrir presente"
            >
              <motion.span
                aria-hidden="true"
                className="relative block h-44 w-64 rounded-lg shadow-2xl"
                style={{ backgroundColor: theme.surface, boxShadow: `0 30px 60px -20px ${theme.primary}55` }}
                animate={reduce ? undefined : { y: [0, -8, 0] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <span className="absolute inset-x-0 top-0 h-28 origin-top rounded-t-lg [clip-path:polygon(0_0,100%_0,50%_100%)] transition-transform duration-500 group-hover:[transform:rotateX(30deg)]" style={{ backgroundColor: theme.accent }} />
                <span className="absolute top-20 left-1/2 inline-flex size-14 -translate-x-1/2 items-center justify-center rounded-full shadow-lg" style={{ backgroundColor: theme.primary, color: theme.surface }}>
                  <Heart className="size-6 fill-current" />
                </span>
              </motion.span>
              <span className="rounded-full px-6 py-3 text-sm font-semibold" style={{ backgroundColor: theme.primary, color: theme.surface }}>
                Abrir presente
              </span>
            </motion.button>
          </motion.section>
        ) : (
          <motion.div
            key="content"
            className="relative z-10"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease }}
          >
            <header className="relative flex min-h-svh flex-col items-center justify-end overflow-hidden px-6 pb-16 text-center">
              {content.photos[0] && (
                <>
                  <Image src={content.photos[0].src} alt={content.photos[0].caption ?? ''} fill priority sizes="100vw" className="object-cover" />
                  <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${theme.background} 8%, ${theme.background}cc 35%, transparent 75%)` }} />
                </>
              )}
              <div className="relative flex max-w-2xl flex-col items-center gap-5">
                <p className="text-xs font-semibold tracking-[0.3em] uppercase opacity-80">
                  De {content.senderName} para {content.recipientName}
                </p>
                <h1 className={`${headingClass} text-5xl leading-[1.05] font-semibold text-balance md:text-7xl`} style={{ color: theme.primary }}>
                  {content.title}
                </h1>
                <ChevronDown className="mt-6 size-6 animate-bounce opacity-60 motion-reduce:animate-none" aria-hidden="true" />
              </div>
            </header>

            {content.specialDate && (
              <motion.section {...fadeUp} aria-label="Contador" className="mx-auto max-w-3xl px-6 py-20">
                <GiftCounter
                  date={content.specialDate}
                  mode={content.counterMode ?? 'since'}
                  label={content.counterLabel ?? 'Desde'}
                  primary={theme.primary}
                  surface={theme.surface}
                />
              </motion.section>
            )}

            {content.videos && content.videos.length > 0 && (
              <section aria-label="Vídeos de recordações" className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-12">
                {content.videos.map((video, i) => <motion.figure key={video.src} {...fadeUp} className="flex flex-col gap-3">
                  <video controls playsInline preload="metadata" src={video.src} className="w-full max-h-[70vh] rounded-3xl bg-black shadow-2xl" />
                  {video.caption && <figcaption className={`${headingClass} text-xl italic opacity-90`}>{video.caption}</figcaption>}
                </motion.figure>)}
              </section>
            )}

            {content.photos.length > 0 && (
              <section aria-label="Galeria de recordações" className="mx-auto flex max-w-4xl flex-col gap-16 px-6 py-12">
                {content.photos.map((p, i) => (
                  <motion.figure key={p.src + i} {...fadeUp} className={`flex flex-col gap-4 ${i % 2 ? 'md:items-end' : 'md:items-start'}`}>
                    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl shadow-2xl md:w-4/5" style={{ boxShadow: `0 30px 60px -30px ${theme.primary}66` }}>
                      <Image src={p.src} alt={p.caption ?? `Recordação ${i + 1}`} fill sizes="(min-width: 768px) 640px, 100vw" className="object-cover" loading="lazy" />
                    </div>
                    {p.caption && <figcaption className={`${headingClass} text-2xl italic opacity-90`}>{p.caption}</figcaption>}
                  </motion.figure>
                ))}
              </section>
            )}

            <motion.section {...fadeUp} aria-label="Carta" className="mx-auto max-w-2xl px-6 py-20">
              <div className="rounded-3xl p-8 shadow-xl md:p-12" style={{ backgroundColor: theme.surface }}>
                <p className="text-xs font-semibold tracking-[0.3em] uppercase opacity-60">Uma carta para ti</p>
                <p className={`${headingClass} mt-6 text-xl leading-relaxed text-pretty md:text-2xl`}>{content.letter}</p>
                <p className={`${headingClass} mt-8 text-xl italic`} style={{ color: theme.primary }}>
                  {content.signature}
                </p>
              </div>
            </motion.section>

            <motion.section {...fadeUp} aria-label="Mensagem final" className="flex flex-col items-center gap-8 px-6 pt-12 pb-28 text-center">
              <Heart className="size-10 fill-current" style={{ color: theme.accent }} aria-hidden="true" />
              <h2 className={`${headingClass} max-w-xl text-4xl leading-tight font-semibold text-balance md:text-5xl`} style={{ color: theme.primary }}>
                {content.closingMessage}
              </h2>
              {effects.includes('confetti') || effects.includes('floating-hearts') ? (
                <button
                  type="button"
                  onClick={() => setBurst((b) => b + 1)}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold shadow-lg"
                  style={{ backgroundColor: theme.primary, color: theme.surface }}
                >
                  <PartyPopper className="size-4" aria-hidden="true" />
                  Celebrar
                </button>
              ) : null}
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
