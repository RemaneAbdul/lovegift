import { z } from 'zod'
import { isSafeGoogleMapsUrl } from '@/lib/maps'
import { isAuthorizedMusicUrl } from '@/lib/music'

const text = (max: number) => z.string().trim().max(max)

const safeMediaSrc = z
  .string()
  .trim()
  .min(1)
  .max(1000)
  .refine(
    (v) => v.startsWith('/') || v.startsWith('https://'),
    'URL inválido',
  )

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida')

export const giftPhotoSchema = z.object({
  src: safeMediaSrc,
  caption: text(140).optional(),
})

export const giftVideoSchema = z.object({
  src: safeMediaSrc,
  caption: text(140).optional(),
})

export const giftMusicSchema = z
  .object({
    mode: z.enum(['none', 'library', 'link', 'device']),
    title: text(100).optional(),
    artist: text(80).optional(),
    trackId: text(60).optional(),
    url: z.string().trim().max(1000).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.mode === 'library' && !val.trackId) {
      ctx.addIssue({ code: 'custom', message: 'Escolhe uma música da biblioteca LOVEGIFT.' })
    }
    if (val.mode === 'link' && !isAuthorizedMusicUrl(val.url)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Usa um link autorizado do Spotify ou YouTube.',
      })
    }
    if (val.mode === 'device' && (!val.url || !val.url.startsWith('https://'))) {
      ctx.addIssue({ code: 'custom', message: 'Envia um ficheiro de áudio válido do dispositivo.' })
    }
  })

export const giftCustomizationSchema = z.object({
  primaryColor: hexColor.optional().or(z.literal('').transform(() => undefined)),
  accentColor: hexColor.optional().or(z.literal('').transform(() => undefined)),
  backgroundColor: hexColor.optional().or(z.literal('').transform(() => undefined)),
  fontStyle: z.enum(['serif', 'sans', 'editorial']).optional(),
  animationStyle: z.enum(['classic', 'romantic', 'minimal', 'celebration']).optional(),
  galleryLayout: z.enum(['editorial', 'grid']).optional(),
})

export const giftTimelineItemSchema = z.object({
  time: text(20).min(1, 'Indica a hora'),
  title: text(80).min(1, 'Indica a atividade'),
  description: text(160).optional(),
})

export const giftCoupleStorySchema = z.object({
  howWeMet: text(1200).optional(),
  howItStarted: text(1200).optional(),
  specialMoments: text(1200).optional(),
  messageToGuests: text(1200).optional(),
})

export const giftEventInfoSchema = z.object({
  coupleNames: text(100).optional(),
  weddingDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  weddingTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  ceremonyVenue: text(160).optional(),
  receptionVenue: text(160).optional(),
  address: text(240).optional(),
  mapsUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine((v) => !v || isSafeGoogleMapsUrl(v), 'Usa um link válido do Google Maps.')
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  dressCode: text(160).optional(),
  program: z.array(giftTimelineItemSchema).max(20).optional(),
  maxGuestsPerInvite: z.coerce.number().int().min(1).max(11).optional(),
  lockCompanions: z.boolean().optional(),
})

export const giftContentSchema = z.object({
  senderName: text(60).min(1, 'Indica o teu nome'),
  recipientName: text(60).min(1, 'Indica o nome de quem recebe'),
  title: text(100).min(1, 'Escreve um título'),
  openingMessage: text(300),
  letter: text(4000),
  signature: text(80),
  closingMessage: text(300),
  musicUrl: z
    .string()
    .trim()
    .max(1000)
    .url('Link de música inválido')
    .refine((value) => value.startsWith('https://'), 'O link de música deve usar HTTPS.')
    .optional()
    .or(z.literal('')),
  specialDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  counterLabel: text(40).optional(),
  counterMode: z.enum(['since', 'until']).optional(),
})

export type GiftContentInput = z.infer<typeof giftContentSchema>

export const giftPhotosArraySchema = z.array(giftPhotoSchema).max(30)
export const giftVideosArraySchema = z.array(giftVideoSchema).max(3)

export const weddingRsvpSchema = z.object({
  guestName: text(100).min(2, 'Indica o teu nome completo'),
  attending: z.boolean(),
  companions: z.coerce.number().int().min(0, 'Mínimo 0').max(10, 'Máximo 10 acompanhantes'),
  message: text(400).optional(),
})

export const mzPhoneSchema = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, ''))
  .transform((v) => (v.startsWith('+') ? v.slice(1) : v))
  .transform((v) => (v.length === 9 ? `258${v}` : v))
  .pipe(z.string().regex(/^258(8[2-7])\d{7}$/, 'Número moçambicano inválido'))

export const bimSenderSchema = text(80).min(3, 'Indica a tua conta ou nome do titular')

export const providerRefSchema = z
  .string()
  .trim()
  .max(80, 'Referência demasiado longa')
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined))

export const packageSlugSchema = z.enum(['basico', 'especial', 'premium', 'wedding'])

export const paymentProviderSchema = z.enum(['emola', 'bim'])

export const loginSchema = z.object({
  email: z.string().trim().email('Email inválido'),
  password: z.string().min(6, 'A palavra-passe deve ter pelo menos 6 caracteres'),
})

export const signupSchema = z.object({
  name: text(80).min(2, 'Indica o teu nome'),
  email: z.string().trim().email('Email inválido'),
  password: z.string().min(6, 'A palavra-passe deve ter pelo menos 6 caracteres'),
})

export type GiftStatus = 'draft' | 'pending_payment' | 'published'

export const statusLabels: Record<GiftStatus, string> = {
  draft: 'Rascunho',
  pending_payment: 'A aguardar pagamento',
  published: 'Publicado',
}

export const paymentStatusLabels = {
  pending: 'Pendente',
  paid: 'Confirmado',
  failed: 'Recusado',
} as const

export const providerLabels = {
  emola: 'e-Mola',
  bim: 'Millennium bim',
  mpesa: 'M-Pesa',
} as const
