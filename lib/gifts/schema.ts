import { z } from 'zod'

const text = (max: number) => z.string().trim().max(max)

const safeImageSrc = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (v) => v.startsWith('/') || v.startsWith('https://'),
    'URL de imagem inválido',
  )

export const giftPhotoSchema = z.object({
  src: safeImageSrc,
  caption: text(140).optional(),
})

export const giftContentSchema = z.object({
  senderName: text(60).min(1, 'Indica o teu nome'),
  recipientName: text(60).min(1, 'Indica o nome de quem recebe'),
  title: text(100).min(1, 'Escreve um título'),
  openingMessage: text(300),
  letter: text(4000),
  signature: text(80),
  closingMessage: text(300),
  videos: z.array(z.object({ src: z.string().url().max(1000), caption: text(140).optional() })).max(3).optional(),
  musicUrl: z.string().trim().max(1000).url('Link de música inválido').refine((value) => value.startsWith('https://'), 'O link de música deve usar HTTPS.').optional().or(z.literal('')),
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
