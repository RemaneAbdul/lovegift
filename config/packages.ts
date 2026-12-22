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
    tagline: 'Uma mensagem que fica.',
    highlighted: false,
    features: [
      'Até 5 fotografias',
      'Mensagem personalizada',
      'Música de fundo personalizada',
      'Modelo básico',
      'Link exclusivo',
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
  {
    slug: 'especial',
    name: 'Especial',
    price: 280,
    tagline: 'O favorito para surpreender.',
    highlighted: true,
    features: [
      'Até 12 fotografias',
      'Música',
      'Carta digital',
      'Contador',
      'Animações especiais',
      'QR Code',
    ],
    limits: {
      maxPhotos: 12,
      maxVideos: 0,
      music: true,
      countdown: true,
      qrCode: true,
      responses: false,
      advancedDesign: false,
    },
  },
  {
    slug: 'premium',
    name: 'Premium',
    price: 500,
    tagline: 'A experiência completa.',
    highlighted: false,
    features: [
      'Até 20 fotografias',
      'Upload de até 3 vídeos curtos',
      'Personalização avançada',
      'Galeria cinematográfica',
      'Respostas interactivas',
      'Tudo do pacote Especial',
    ],
    limits: {
      maxPhotos: 20,
      maxVideos: 3,
      music: true,
      countdown: true,
      qrCode: true,
      responses: true,
      advancedDesign: true,
    },
  },
  {
    slug: 'wedding',
    name: 'Wedding',
    price: 750,
    tagline: 'Para o grande dia.',
    highlighted: false,
    features: [
      'Tudo incluído do pacote Premium',
      'Convite digital personalizável',
      'Escolha de modelos e temas de casamento',
      'Personalização de cores, fontes, fotografias e animações',
      'Música de fundo e mensagem especial dos noivos',
      'Até 30 fotografias organizadas numa galeria',
      'Até 3 vídeos reproduzidos directamente no convite',
      'História do casal: como se conheceram, início do relacionamento e momentos especiais',
      'Mensagem dos noivos aos convidados',
      'Nome dos noivos, data e hora do casamento',
      'Local da cerimónia e local da recepção',
      'Endereço e localização no Google Maps',
      'Programa do evento e código de vestimenta (Dress Code)',
      'Confirmação de presença (RSVP) pelos convidados',
      'Registo do nome e número de acompanhantes',
      'Contagem total de presenças confirmadas',
      'Painel para consultar convidados confirmados',
      'Exportação da lista de convidados',
      'QR Code exclusivo gerado automaticamente',
      'Acesso ao convite através da leitura do QR Code',
      'QR Code disponível para impressão e partilha',
      'Contador decrescente para o casamento',
    ],
    limits: {
      maxPhotos: 30,
      maxVideos: 3,
      music: true,
      countdown: true,
      qrCode: true,
      responses: true,
      advancedDesign: true,
    },
  },
]

export const packages = z.array(packageSchema).parse(rawPackages)
