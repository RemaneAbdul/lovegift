import { z } from 'zod'

const text = (max: number) => z.string().trim().max(max)

export const giftContentSchema = z.object({
  senderName: text(60).min(1, 'Indica o teu nome'),
  recipientName: text(60).min(1, 'Indica o nome de quem recebe'),
  title: text(100).min(1, 'Escreve um título'),
  openingMessage: text(300),
  letter: text(4000),
  signature: text(80),
  closingMessage: text(300),
  specialDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  counterLabel: text(40).optional(),
  counterMode: z.enum(['since', 'until']).optional(),
})

export type GiftContentInput = z.infer<typeof giftContentSchema>

export const mzPhoneSchema = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, ''))
  .transform((v) => (v.startsWith('+') ? v.slice(1) : v))
  .transform((v) => (v.length === 9 ? `258${v}` : v))
  .pipe(z.string().regex(/^258(8[2-7])\d{7}$/, 'Número moçambicano inválido'))

export type GiftStatus = 'draft' | 'pending_payment' | 'published'

export const statusLabels: Record<GiftStatus, string> = {
  draft: 'Rascunho',
  pending_payment: 'A aguardar pagamento',
  published: 'Publicado',
}
