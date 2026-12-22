import { z } from 'zod'

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/)

export const giftEffectSchema = z.enum([
  'floating-hearts',
  'soft-glow',
  'envelope',
  'letter-reveal',
  'cinematic-gallery',
  'confetti',
])

export type GiftEffect = z.infer<typeof giftEffectSchema>

/**
 * Template configuration is pure data validated by schema. It never carries
 * executable code — rendering is done by our own components.
 */
export const templateThemeSchema = z.object({
  background: hex,
  surface: hex,
  text: hex,
  primary: hex,
  accent: hex,
  headingStyle: z.enum(['serif', 'sans']),
})

export type TemplateTheme = z.infer<typeof templateThemeSchema>

export const templateSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  categorySlug: z.string(),
  description: z.string(),
  tier: z.enum(['basico', 'especial', 'premium', 'wedding']),
  theme: templateThemeSchema,
  effects: z.array(giftEffectSchema),
  cover: z.string().startsWith('/'),
})

export type GiftTemplate = z.infer<typeof templateSchema>

const rose: TemplateTheme = {
  background: '#FFF6F4',
  surface: '#FFFFFF',
  text: '#3A1F2A',
  primary: '#741F3D',
  accent: '#C45A78',
  headingStyle: 'serif',
}
const midnight: TemplateTheme = {
  background: '#2A1520',
  surface: '#3A1F2C',
  text: '#FBEFF2',
  primary: '#F5DCE5',
  accent: '#C6A56B',
  headingStyle: 'serif',
}
const blush: TemplateTheme = {
  background: '#FDF0F3',
  surface: '#FFFFFF',
  text: '#3B2730',
  primary: '#C45A78',
  accent: '#741F3D',
  headingStyle: 'sans',
}
const golden: TemplateTheme = {
  background: '#FBF6EC',
  surface: '#FFFFFF',
  text: '#2F2A22',
  primary: '#8A6A35',
  accent: '#C6A56B',
  headingStyle: 'serif',
}
const sunny: TemplateTheme = {
  background: '#FFF7EC',
  surface: '#FFFFFF',
  text: '#33261C',
  primary: '#B5532F',
  accent: '#E0A34A',
  headingStyle: 'sans',
}
const ocean: TemplateTheme = {
  background: '#EEF4F3',
  surface: '#FFFFFF',
  text: '#1E2D2C',
  primary: '#2D5E5A',
  accent: '#C6A56B',
  headingStyle: 'sans',
}

const allEffects: GiftEffect[] = [
  'floating-hearts',
  'soft-glow',
  'envelope',
  'letter-reveal',
  'cinematic-gallery',
  'confetti',
]

const rawTemplates: GiftTemplate[] = [
  { slug: 'rose-romance', name: 'Romance em Rosas', categorySlug: 'romantic', description: 'Pétalas, uma carta elegante e corações que flutuam suavemente.', tier: 'basico', theme: rose, effects: allEffects, cover: '/images/demo/romance-1.png' },
  { slug: 'our-story', name: 'A Nossa História', categorySlug: 'romantic', description: 'A vossa história contada capítulo a capítulo, com fotografias.', tier: 'basico', theme: midnight, effects: ['soft-glow', 'envelope', 'letter-reveal', 'cinematic-gallery'], cover: '/images/demo/romance-2.png' },
  { slug: 'forever-together', name: 'Juntos para Sempre', categorySlug: 'romantic', description: 'Um contador vivo do tempo que passaram juntos.', tier: 'basico', theme: rose, effects: ['floating-hearts', 'envelope', 'letter-reveal'], cover: '/images/demo/romance-3.png' },
  { slug: 'memories', name: 'Recordações', categorySlug: 'romantic', description: 'Uma galeria cinematográfica para as vossas melhores recordações.', tier: 'basico', theme: midnight, effects: ['cinematic-gallery', 'soft-glow', 'envelope'], cover: '/images/categories/romantic.png' },
  { slug: 'love-letter', name: 'Carta de Amor', categorySlug: 'romantic', description: 'Minimalista: só tu, as tuas palavras e um envelope.', tier: 'basico', theme: blush, effects: ['envelope', 'letter-reveal'], cover: '/images/categories/apology.png' },
  { slug: 'birthday-celebration', name: 'Celebração de Aniversário', categorySlug: 'birthday', description: 'Confetes, desejos e fotografias para um dia inesquecível.', tier: 'basico', theme: sunny, effects: ['confetti', 'envelope', 'letter-reveal', 'cinematic-gallery'], cover: '/images/demo/birthday-1.png' },
  { slug: 'happy-day', name: 'Dia Feliz', categorySlug: 'birthday', description: 'Leve e alegre, perfeito para uma mensagem rápida e especial.', tier: 'basico', theme: sunny, effects: ['confetti', 'envelope'], cover: '/images/categories/birthday.png' },
  { slug: 'special-surprise', name: 'Surpresa Especial', categorySlug: 'birthday', description: 'Um presente que se desembrulha aos poucos.', tier: 'basico', theme: blush, effects: allEffects, cover: '/images/categories/friendship.png' },
  { slug: 'birthday-memories', name: 'Recordações de Aniversário', categorySlug: 'birthday', description: 'Um ano de recordações numa só página.', tier: 'basico', theme: sunny, effects: ['cinematic-gallery', 'confetti', 'envelope'], cover: '/images/demo/birthday-1.png' },
  { slug: 'our-journey', name: 'A Nossa Jornada', categorySlug: 'anniversary', description: 'Do primeiro encontro até hoje, numa linha do tempo emotiva.', tier: 'basico', theme: rose, effects: ['envelope', 'letter-reveal', 'cinematic-gallery'], cover: '/images/demo/romance-1.png' },
  { slug: 'time-together', name: 'Tempo Juntos', categorySlug: 'anniversary', description: 'Anos, meses e dias juntos — a contar em tempo real.', tier: 'basico', theme: midnight, effects: ['soft-glow', 'envelope', 'letter-reveal'], cover: '/images/demo/romance-2.png' },
  { slug: 'eternal-love', name: 'Amor Eterno', categorySlug: 'anniversary', description: 'Elegância intemporal para celebrar um amor que dura.', tier: 'basico', theme: golden, effects: ['floating-hearts', 'envelope', 'letter-reveal'], cover: '/images/demo/romance-3.png' },
  { slug: 'elegant-wedding', name: 'Casamento Elegante', categorySlug: 'wedding', description: 'Convite digital com contagem decrescente e detalhes do evento.', tier: 'basico', theme: golden, effects: ['envelope', 'letter-reveal', 'cinematic-gallery', 'soft-glow'], cover: '/images/demo/wedding-1.png' },
  { slug: 'golden-celebration', name: 'Celebração Dourada', categorySlug: 'wedding', description: 'Dourado subtil para bodas e celebrações de casamento.', tier: 'basico', theme: golden, effects: ['soft-glow', 'envelope', 'confetti'], cover: '/images/categories/wedding.png' },
  { slug: 'our-wedding-story', name: 'A Nossa História de Casamento', categorySlug: 'wedding', description: 'A história do casal contada para todos os convidados.', tier: 'basico', theme: rose, effects: ['envelope', 'letter-reveal', 'cinematic-gallery'], cover: '/images/demo/wedding-1.png' },
  { slug: 'best-friends', name: 'Melhores Amigos', categorySlug: 'friendship', description: 'Para a pessoa que conhece todas as tuas histórias.', tier: 'basico', theme: ocean, effects: ['confetti', 'envelope'], cover: '/images/categories/friendship.png' },
  { slug: 'memories-together', name: 'Recordações Partilhadas', categorySlug: 'friendship', description: 'Uma galeria de momentos partilhados ao longo dos anos.', tier: 'basico', theme: ocean, effects: ['cinematic-gallery', 'envelope', 'letter-reveal'], cover: '/images/categories/family.png' },
]

export const templates = z.array(templateSchema).parse(rawTemplates)

export function getTemplate(slug: string) {
  return templates.find((t) => t.slug === slug)
}

export function getTemplatesByCategory(categorySlug: string) {
  return templates.filter((t) => t.categorySlug === categorySlug)
}

export const featuredDemoSlugs = ['rose-romance', 'birthday-celebration', 'elegant-wedding'] as const
