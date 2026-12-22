'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  Calendar,
  ChevronDown,
  Clock,
  Heart,
  MapPin,
  PartyPopper,
  QrCode,
  Shirt,
  Sparkles,
  X,
} from 'lucide-react'
import type { GiftEffect, TemplateTheme } from '@/config/templates'
import { siteConfig } from '@/config/site'
import { getGoogleMapsHref } from '@/lib/maps'
import type { GiftContent, WeddingRsvpSummary } from '@/types/gift'
import { GiftCounter } from './gift-counter'
import { ConfettiBurst, FloatingHearts, SoftGlow } from './gift-effects'
import { GiftMusicPlayer, type GiftMusicPlayerHandle } from './gift-music-player'
import { WeddingRsvpForm } from './wedding-rsvp-form'

const ease = [0.22, 1, 0.36, 1] as const

export function GiftExperience({
  content,
  theme,
  effects,
  giftSlug,
  isWedding = false,
  isDemo = false,
  rsvpSummary = null,
}: {
  content: GiftContent
  theme: TemplateTheme
  effects: GiftEffect[]
  giftSlug?: string
  isWedding?: boolean
  isDemo?: boolean
  rsvpSummary?: WeddingRsvpSummary | null
}) {
  const reduce = useReducedMotion()
  const custom = content.customization
  const effectiveTheme: TemplateTheme = {
    ...theme,
    primary: custom?.primaryColor || theme.primary,
    accent: custom?.accentColor || theme.accent,
    background: custom?.backgroundColor || theme.background,
    headingStyle:
      custom?.fontStyle === 'sans'
        ? 'sans'
        : custom?.fontStyle === 'serif' || custom?.fontStyle === 'editorial'
          ? 'serif'
          : theme.headingStyle,
  }

  const animStyle = custom?.animationStyle ?? 'classic'
  const showFloatingHearts =
    animStyle === 'romantic' ||
    (animStyle !== 'minimal' && effects.includes('floating-hearts'))
  const showSoftGlow =
    animStyle !== 'minimal' && (animStyle === 'romantic' || effects.includes('soft-glow'))
  const showConfettiOption =
    animStyle === 'celebration' || effects.includes('confetti') || effects.includes('floating-hearts')

  const hasEnvelope = animStyle !== 'minimal' && effects.includes('envelope')
  const [opened, setOpened] = useState(!hasEnvelope)
  const [burst, setBurst] = useState(0)
  const playerRef = useRef<GiftMusicPlayerHandle | null>(null)
  const [lightboxPhoto, setLightboxPhoto] = useState<{ src: string; caption?: string } | null>(null)

  const headingClass =
    custom?.fontStyle === 'editorial'
      ? 'font-serif italic tracking-tight'
      : effectiveTheme.headingStyle === 'serif'
        ? 'font-serif'
        : 'font-sans tracking-tight'

  const galleryLayout = custom?.galleryLayout ?? 'editorial'
  const videos = Array.isArray(content.videos) ? content.videos : []
  const photos = Array.isArray(content.photos) ? content.photos : []
  const story = content.coupleStory
  const hasStory = Boolean(
    story && (story.howWeMet?.trim() || story.howItStarted?.trim() || story.specialMoments?.trim() || story.messageToGuests?.trim()),
  )
  const event = content.eventInfo
  const hasEventInfo = Boolean(
    event &&
      (event.coupleNames?.trim() ||
        event.weddingDate ||
        event.weddingTime ||
        event.ceremonyVenue?.trim() ||
        event.receptionVenue?.trim() ||
        event.address?.trim() ||
        event.dressCode?.trim() ||
        (event.program && event.program.length > 0)),
  )
  const mapsHref = getGoogleMapsHref(event?.mapsUrl, event?.address)
  const counterDate = event?.weddingDate || content.specialDate
  const counterMode = event?.weddingDate ? 'until' : content.counterMode ?? 'since'
  const counterLabel = event?.weddingDate
    ? content.counterLabel || 'Contagem decrescente para o grande dia'
    : content.counterLabel ?? 'Desde'

  const showRsvp = isWedding && content.rsvpEnabled !== false
  const publicUrl = giftSlug ? `${siteConfig.url.replace(/\/$/, '')}/p/${giftSlug}` : null
  const qrUrl = publicUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=300x300&color=741f3d&bgcolor=ffffff&data=${encodeURIComponent(publicUrl)}`
    : null

  const fadeUp = {
    initial: reduce || animStyle === 'minimal' ? false : ({ opacity: 0, y: 24 } as const),
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-60px' },
    transition: { duration: 0.75, ease },
  }

  function handleOpenEnvelope() {
    playerRef.current?.playNow()
    setOpened(true)
    if (animStyle === 'celebration') {
      setBurst((b) => b + 1)
    }
  }

  const effectiveMusic =
    content.music && content.music.mode !== 'none'
      ? content.music
      : content.musicUrl
        ? {
            mode: (content.musicUrl.includes('youtube') || content.musicUrl.includes('youtu.be') || content.musicUrl.includes('spotify')
              ? 'link'
              : 'device') as 'link' | 'device',
            url: content.musicUrl,
            title: 'Música especial',
          }
        : content.music

  return (
    <div
      className="relative min-h-svh overflow-x-clip"
      style={{ backgroundColor: effectiveTheme.background, color: effectiveTheme.text }}
    >
      {showSoftGlow && <SoftGlow color={effectiveTheme.accent} />}
      {opened && showFloatingHearts && <FloatingHearts color={effectiveTheme.accent} />}
      <ConfettiBurst
        colors={[effectiveTheme.primary, effectiveTheme.accent, '#F5DCE5', '#C6A56B']}
        burstKey={burst}
      />

      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.section
            key="envelope"
            aria-label="Presente fechado"
            className="relative z-10 flex min-h-svh flex-col items-center justify-center gap-7 px-5 py-12 text-center"
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.55, ease }}
          >
            <p className="text-xs font-semibold tracking-[0.28em] uppercase opacity-70">
              Para {content.recipientName}
            </p>
            <h1
              className={`${headingClass} max-w-md text-3xl leading-tight font-semibold text-balance sm:text-5xl`}
              style={{ color: effectiveTheme.primary }}
            >
              {content.openingMessage || content.title}
            </h1>
            <motion.button
              type="button"
              onClick={handleOpenEnvelope}
              className="group relative h-40 w-60 rounded-lg shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-8 sm:h-44 sm:w-64"
              style={{
                backgroundColor: effectiveTheme.surface,
                outlineColor: effectiveTheme.primary,
                boxShadow: `0 30px 60px -20px ${effectiveTheme.primary}55`,
              }}
              animate={reduce ? undefined : { y: [0, -8, 0] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              aria-label="Abrir presente"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-24 origin-top rounded-t-lg [clip-path:polygon(0_0,100%_0,50%_100%)] transition-transform duration-500 group-hover:[transform:rotateX(30deg)] sm:h-28"
                style={{ backgroundColor: effectiveTheme.accent }}
              />
              <span
                aria-hidden="true"
                className="absolute top-16 left-1/2 inline-flex size-14 -translate-x-1/2 items-center justify-center rounded-full shadow-lg sm:top-20"
                style={{ backgroundColor: effectiveTheme.primary, color: effectiveTheme.surface }}
              >
                <Heart className="size-6 fill-current" />
              </span>
            </motion.button>
            <button
              type="button"
              onClick={handleOpenEnvelope}
              className="min-h-12 rounded-full px-7 py-3 text-sm font-semibold shadow-lg transition active:scale-95"
              style={{ backgroundColor: effectiveTheme.primary, color: effectiveTheme.surface }}
            >
              {isWedding ? 'Abrir convite' : 'Abrir presente'}
            </button>
          </motion.section>
        ) : (
          <motion.div
            key="content"
            className="relative z-10"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease }}
          >
            <header className="relative flex min-h-svh flex-col items-center justify-end overflow-hidden px-5 pb-16 text-center sm:px-6">
              {photos[0] && (
                <>
                  <Image
                    src={photos[0].src}
                    alt={photos[0].caption ?? ''}
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(to top, ${effectiveTheme.background} 10%, ${effectiveTheme.background}cc 38%, transparent 78%)`,
                    }}
                  />
                </>
              )}
              <div className="relative flex max-w-2xl flex-col items-center gap-4 sm:gap-5">
                <p className="text-xs font-semibold tracking-[0.26em] uppercase opacity-85">
                  {isWedding && event?.coupleNames
                    ? event.coupleNames
                    : `De ${content.senderName} para ${content.recipientName}`}
                </p>
                <h1
                  className={`${headingClass} text-4xl leading-[1.05] font-semibold text-balance sm:text-6xl md:text-7xl`}
                  style={{ color: effectiveTheme.primary }}
                >
                  {content.title}
                </h1>
                {isWedding && event?.weddingDate && (
                  <p
                    className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wider uppercase shadow-sm"
                    style={{ backgroundColor: effectiveTheme.surface, color: effectiveTheme.primary }}
                  >
                    <Calendar className="size-3.5" aria-hidden="true" />
                    {new Intl.DateTimeFormat('pt-MZ', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    }).format(new Date(`${event.weddingDate}T12:00:00`))}
                    {event.weddingTime ? ` · ${event.weddingTime}` : ''}
                  </p>
                )}
                <ChevronDown
                  className="mt-5 size-6 animate-bounce opacity-60 motion-reduce:animate-none"
                  aria-hidden="true"
                />
              </div>
            </header>

            {counterDate && (
              <motion.section {...fadeUp} aria-label="Contador" className="mx-auto max-w-3xl px-5 py-16 sm:px-6 sm:py-20">
                <GiftCounter
                  date={event?.weddingDate && event?.weddingTime ? `${event.weddingDate}T${event.weddingTime}:00` : counterDate}
                  mode={counterMode}
                  label={counterLabel}
                  primary={effectiveTheme.primary}
                  surface={effectiveTheme.surface}
                />
              </motion.section>
            )}

            {hasStory && (
              <motion.section {...fadeUp} aria-label="História do casal" className="mx-auto max-w-3xl px-5 py-14 sm:px-6 sm:py-16">
                <div className="mb-8 text-center">
                  <p className="text-xs font-semibold tracking-[0.28em] uppercase opacity-70">A nossa caminhada</p>
                  <h2
                    className={`${headingClass} mt-2 text-3xl font-semibold sm:text-5xl`}
                    style={{ color: effectiveTheme.primary }}
                  >
                    História do casal
                  </h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    { title: 'Como nos conhecemos', body: story?.howWeMet },
                    { title: 'Como tudo começou', body: story?.howItStarted },
                    { title: 'Momentos especiais', body: story?.specialMoments },
                    { title: 'Mensagem aos convidados', body: story?.messageToGuests },
                  ]
                    .filter((item) => item.body && item.body.trim().length > 0)
                    .map((item) => (
                      <article
                        key={item.title}
                        className="rounded-3xl p-6 shadow-lg"
                        style={{ backgroundColor: effectiveTheme.surface }}
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] uppercase" style={{ color: effectiveTheme.accent }}>
                          <Sparkles className="size-3.5" aria-hidden="true" />
                          {item.title}
                        </div>
                        <p className="mt-3 text-sm leading-relaxed opacity-90 sm:text-base">{item.body}</p>
                      </article>
                    ))}
                </div>
              </motion.section>
            )}

            {photos.length > 0 && (
              <section aria-label="Galeria de fotografias" className="mx-auto max-w-5xl px-5 py-12 sm:px-6">
                {isWedding && (
                  <div className="mb-10 text-center">
                    <p className="text-xs font-semibold tracking-[0.28em] uppercase opacity-70">Recordações</p>
                    <h2
                      className={`${headingClass} mt-2 text-3xl font-semibold sm:text-5xl`}
                      style={{ color: effectiveTheme.primary }}
                    >
                      Galeria
                    </h2>
                  </div>
                )}

                {galleryLayout === 'grid' ? (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
                    {photos.map((p, i) => (
                      <motion.figure key={p.src + i} {...fadeUp} className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => setLightboxPhoto(p)}
                          className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl shadow-lg focus-visible:outline-2"
                          style={{ outlineColor: effectiveTheme.primary }}
                        >
                          <Image
                            src={p.src}
                            alt={p.caption ?? `Recordação ${i + 1}`}
                            fill
                            sizes="(min-width: 768px) 32vw, 50vw"
                            className="object-cover transition duration-500 hover:scale-105"
                            loading="lazy"
                          />
                        </button>
                        {p.caption && (
                          <figcaption className="line-clamp-2 text-center text-xs opacity-80 sm:text-sm">
                            {p.caption}
                          </figcaption>
                        )}
                      </motion.figure>
                    ))}
                  </div>
                ) : (
                  <div className="mx-auto flex max-w-4xl flex-col gap-12 sm:gap-16">
                    {photos.map((p, i) => (
                      <motion.figure
                        key={p.src + i}
                        {...fadeUp}
                        className={`flex flex-col gap-3 sm:gap-4 ${i % 2 ? 'md:items-end' : 'md:items-start'}`}
                      >
                        <button
                          type="button"
                          onClick={() => setLightboxPhoto(p)}
                          className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl shadow-2xl md:w-4/5"
                          style={{ boxShadow: `0 30px 60px -30px ${effectiveTheme.primary}66` }}
                        >
                          <Image
                            src={p.src}
                            alt={p.caption ?? `Recordação ${i + 1}`}
                            fill
                            sizes="(min-width: 768px) 640px, 100vw"
                            className="object-cover"
                            loading="lazy"
                          />
                        </button>
                        {p.caption && (
                          <figcaption className={`${headingClass} text-xl italic opacity-90 sm:text-2xl`}>
                            {p.caption}
                          </figcaption>
                        )}
                      </motion.figure>
                    ))}
                  </div>
                )}
              </section>
            )}

            {videos.length > 0 && (
              <section aria-label="Galeria de vídeos" className="mx-auto max-w-4xl px-5 py-12 sm:px-6">
                <div className="mb-8 text-center">
                  <p className="text-xs font-semibold tracking-[0.28em] uppercase opacity-70">Em movimento</p>
                  <h2
                    className={`${headingClass} mt-2 text-3xl font-semibold sm:text-5xl`}
                    style={{ color: effectiveTheme.primary }}
                  >
                    Vídeos especiais
                  </h2>
                </div>
                <div className="grid gap-6">
                  {videos.map((v, i) => (
                    <motion.figure
                      key={v.src + i}
                      {...fadeUp}
                      className="overflow-hidden rounded-3xl shadow-xl"
                      style={{ backgroundColor: effectiveTheme.surface }}
                    >
                      <video
                        src={v.src}
                        controls
                        playsInline
                        preload="metadata"
                        className="aspect-video w-full bg-black object-contain"
                      />
                      {v.caption && (
                        <figcaption className={`${headingClass} px-5 py-4 text-center text-lg italic opacity-90`}>
                          {v.caption}
                        </figcaption>
                      )}
                    </motion.figure>
                  ))}
                </div>
              </section>
            )}

            <motion.section {...fadeUp} aria-label="Carta" className="mx-auto max-w-2xl px-5 py-16 sm:px-6 sm:py-20">
              <div className="rounded-3xl p-6 shadow-xl sm:p-10 md:p-12" style={{ backgroundColor: effectiveTheme.surface }}>
                <p className="text-xs font-semibold tracking-[0.3em] uppercase opacity-60">
                  {isWedding ? 'Mensagem especial dos noivos' : 'Uma carta para ti'}
                </p>
                <p className={`${headingClass} mt-6 whitespace-pre-line text-lg leading-relaxed text-pretty sm:text-2xl`}>
                  {content.letter}
                </p>
                <p className={`${headingClass} mt-8 text-lg italic sm:text-xl`} style={{ color: effectiveTheme.primary }}>
                  {content.signature}
                </p>
              </div>
            </motion.section>

            {hasEventInfo && (
              <motion.section {...fadeUp} aria-label="Informações do evento" className="mx-auto max-w-3xl px-5 py-14 sm:px-6 sm:py-16">
                <div className="rounded-3xl p-6 shadow-xl sm:p-10" style={{ backgroundColor: effectiveTheme.surface }}>
                  <div className="mb-8 text-center">
                    <p className="text-xs font-semibold tracking-[0.28em] uppercase opacity-70">O grande dia</p>
                    <h2
                      className={`${headingClass} mt-2 text-3xl font-semibold sm:text-5xl`}
                      style={{ color: effectiveTheme.primary }}
                    >
                      Informações do evento
                    </h2>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {(event?.weddingDate || event?.weddingTime) && (
                      <div className="flex items-start gap-3 rounded-2xl border p-4" style={{ borderColor: `${effectiveTheme.primary}22` }}>
                        <Calendar className="mt-0.5 size-5 shrink-0" style={{ color: effectiveTheme.accent }} />
                        <div>
                          <p className="text-xs font-semibold uppercase opacity-65">Data & hora</p>
                          <p className="mt-0.5 text-sm font-semibold sm:text-base">
                            {event.weddingDate
                              ? new Intl.DateTimeFormat('pt-MZ', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                }).format(new Date(`${event.weddingDate}T12:00:00`))
                              : ''}
                            {event.weddingTime ? ` às ${event.weddingTime}` : ''}
                          </p>
                        </div>
                      </div>
                    )}

                    {event?.dressCode && (
                      <div className="flex items-start gap-3 rounded-2xl border p-4" style={{ borderColor: `${effectiveTheme.primary}22` }}>
                        <Shirt className="mt-0.5 size-5 shrink-0" style={{ color: effectiveTheme.accent }} />
                        <div>
                          <p className="text-xs font-semibold uppercase opacity-65">Dress Code</p>
                          <p className="mt-0.5 text-sm font-semibold sm:text-base">{event.dressCode}</p>
                        </div>
                      </div>
                    )}

                    {event?.ceremonyVenue && (
                      <div className="flex items-start gap-3 rounded-2xl border p-4" style={{ borderColor: `${effectiveTheme.primary}22` }}>
                        <Heart className="mt-0.5 size-5 shrink-0" style={{ color: effectiveTheme.accent }} />
                        <div>
                          <p className="text-xs font-semibold uppercase opacity-65">Cerimónia</p>
                          <p className="mt-0.5 text-sm font-semibold sm:text-base">{event.ceremonyVenue}</p>
                        </div>
                      </div>
                    )}

                    {event?.receptionVenue && (
                      <div className="flex items-start gap-3 rounded-2xl border p-4" style={{ borderColor: `${effectiveTheme.primary}22` }}>
                        <PartyPopper className="mt-0.5 size-5 shrink-0" style={{ color: effectiveTheme.accent }} />
                        <div>
                          <p className="text-xs font-semibold uppercase opacity-65">Recepção</p>
                          <p className="mt-0.5 text-sm font-semibold sm:text-base">{event.receptionVenue}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {(event?.address || mapsHref) && (
                    <div
                      className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
                      style={{ borderColor: `${effectiveTheme.primary}22` }}
                    >
                      <div className="flex items-start gap-3">
                        <MapPin className="mt-0.5 size-5 shrink-0" style={{ color: effectiveTheme.accent }} />
                        <div>
                          <p className="text-xs font-semibold uppercase opacity-65">Endereço</p>
                          <p className="mt-0.5 text-sm sm:text-base">{event?.address || 'Abrir localização no mapa'}</p>
                        </div>
                      </div>
                      {mapsHref && (
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-xs font-semibold shadow-sm transition active:scale-95"
                          style={{ backgroundColor: effectiveTheme.primary, color: effectiveTheme.surface }}
                        >
                          <MapPin className="size-4" />
                          Ver no Google Maps
                        </a>
                      )}
                    </div>
                  )}

                  {event?.program && event.program.length > 0 && (
                    <div className="mt-8 border-t pt-6" style={{ borderColor: `${effectiveTheme.primary}1a` }}>
                      <div className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-[0.22em] uppercase opacity-75">
                        <Clock className="size-4" style={{ color: effectiveTheme.accent }} />
                        Programa do evento
                      </div>
                      <ol className="flex flex-col gap-3">
                        {event.program.map((item, idx) => (
                          <li
                            key={`${item.time}-${idx}`}
                            className="flex flex-col gap-1 rounded-2xl px-4 py-3 sm:flex-row sm:items-center sm:gap-5"
                            style={{ backgroundColor: `${effectiveTheme.primary}0a` }}
                          >
                            <span
                              className="w-16 shrink-0 font-mono text-sm font-bold"
                              style={{ color: effectiveTheme.primary }}
                            >
                              {item.time}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold sm:text-base">{item.title}</p>
                              {item.description && <p className="text-xs opacity-75 sm:text-sm">{item.description}</p>}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </motion.section>
            )}

            {showRsvp && (
              <motion.section {...fadeUp} aria-label="Confirmação de presença" className="mx-auto max-w-2xl px-5 py-12 sm:px-6 sm:py-16">
                <WeddingRsvpForm
                  giftSlug={giftSlug}
                  primary={effectiveTheme.primary}
                  accent={effectiveTheme.accent}
                  surface={effectiveTheme.surface}
                  text={effectiveTheme.text}
                  summary={rsvpSummary}
                  isDemo={isDemo || !giftSlug}
                  maxGuestsPerInvite={event?.maxGuestsPerInvite ?? 1}
                  lockCompanions={Boolean(event?.lockCompanions)}
                />
              </motion.section>
            )}

            {isWedding && qrUrl && !isDemo && (
              <motion.section {...fadeUp} aria-label="QR Code do convite" className="mx-auto max-w-md px-5 py-10 text-center">
                <div className="flex flex-col items-center gap-3 rounded-3xl p-6 shadow-lg" style={{ backgroundColor: effectiveTheme.surface }}>
                  <div className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: effectiveTheme.primary }}>
                    <QrCode className="size-4" />
                    QR Code do convite
                  </div>
                  <img
                    src={qrUrl}
                    alt="QR Code para aceder ao convite"
                    width={180}
                    height={180}
                    className="rounded-xl border bg-white p-2"
                  />
                  <p className="text-xs opacity-70">Aponta a câmara para abrir ou partilhar este convite.</p>
                </div>
              </motion.section>
            )}

            <motion.section
              {...fadeUp}
              aria-label="Mensagem final"
              className="flex flex-col items-center gap-7 px-5 pt-10 pb-28 text-center sm:px-6"
            >
              <Heart className="size-10 fill-current" style={{ color: effectiveTheme.accent }} aria-hidden="true" />
              <h2
                className={`${headingClass} max-w-xl text-3xl leading-tight font-semibold text-balance sm:text-5xl`}
                style={{ color: effectiveTheme.primary }}
              >
                {content.closingMessage}
              </h2>
              {showConfettiOption ? (
                <button
                  type="button"
                  onClick={() => setBurst((b) => b + 1)}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold shadow-lg transition active:scale-95"
                  style={{ backgroundColor: effectiveTheme.primary, color: effectiveTheme.surface }}
                >
                  <PartyPopper className="size-4" aria-hidden="true" />
                  Celebrar
                </button>
              ) : null}
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox modal for full-screen mobile/tablet photo viewing */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-label="Fotografia ampliada"
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center gap-4 bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxPhoto(null)}
            aria-label="Fechar fotografia"
            className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 inline-flex size-11 items-center justify-center rounded-full bg-white/15 text-white"
          >
            <X className="size-5" />
          </button>
          <img
            src={lightboxPhoto.src}
            alt={lightboxPhoto.caption ?? 'Fotografia'}
            className="max-h-[80svh] max-w-full rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          {lightboxPhoto.caption && (
            <p className="max-w-lg text-center text-sm text-white/90">{lightboxPhoto.caption}</p>
          )}
        </div>
      )}

      <GiftMusicPlayer
        ref={playerRef}
        music={effectiveMusic}
        primary={effectiveTheme.primary}
        surface={effectiveTheme.surface}
      />
    </div>
  )
}
