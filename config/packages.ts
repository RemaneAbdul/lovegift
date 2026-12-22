import { z } from 'zod'

export const packageSchema = z.object({
  slug: z.enum(['basico', 'especial', 'premium', 'wedding']),
  name: z.string(),
  price: z.number().int().positive(),
  tagline: z.string(),
  highlighted: z.boolean(),
  features: z.array(z.string()).min(1),
  limits: z.object({
    maxPhotos: z.number().int().nonnegative(),
    maxVideos: z.number().int().nonnegative(),
    music: z.boolean(),
    countdown: z.boolean(),
    qrCode: z.boolean(),
    responses: z.boolean(),
    advancedDesign: z.boolean(),
  }),
})

export type GiftPackage = z.infer<typeof packageSchema>

/**
 * Initial packages (MZN). In Phase 2 these seed the `packages` configuration
 * managed at /admin/pacotes. The price paid is snapshotted on each order.
 */
const rawPackages: GiftPackage[] = [
  {
    slug: 'basico',
    name: 'Básico',
    price: 150,
    tagline: 'Tudo o que precisas para oferecer uma surpresa especial.',
    highlighted: true,
    features: [
      'Até 5 fotografias',
      'Música de fundo personalizada',
      'Mensagem personalizada',
      'Todos os modelos disponíveis',
      'Link exclusivo para partilhar',
      'Personalização de textos e cores',
    ],
    limits: {
      maxPhotos: 5,
      maxVideos: 0,
      music: true,
      countdown: false,
      qrCode: false,
      responses: false,
      advancedDesign: false,
    },
  },
]

export const packages = z.array(packageSchema).parse(rawPackages)
