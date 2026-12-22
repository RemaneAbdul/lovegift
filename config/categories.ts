import { z } from 'zod'

export const categorySchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(1),
  image: z.string().startsWith('/'),
  icon: z.enum([
    'heart',
    'cake',
    'gem',
    'flower',
    'rings',
    'home',
    'users',
    'sparkles',
    'calendar',
    'graduation',
  ]),
  active: z.boolean(),
  order: z.number().int(),
  featured: z.boolean(),
})

export type Category = z.infer<typeof categorySchema>

/**
 * Initial category catalogue. In Phase 2 this becomes the seed for the
 * `gift_categories` table and is managed from /admin/categorias.
 */
const rawCategories: Category[] = [
  {
    slug: 'romantic',
    name: 'Romântico',
    label: 'Amor e relacionamento',
    description: 'Para dizer o que o coração sente, com fotografias, cartas e a vossa música.',
    image: '/images/categories/romantic.png',
    icon: 'heart',
    active: true,
    order: 1,
    featured: true,
  },
  {
    slug: 'birthday',
    name: 'Aniversário',
    label: 'Aniversários',
    description: 'Uma celebração digital cheia de recordações para o dia mais especial do ano.',
    image: '/images/categories/birthday.png',
    icon: 'cake',
    active: true,
    order: 2,
    featured: true,
  },
  {
    slug: 'proposal',
    name: 'Pedido de namoro',
    label: 'Pedidos de namoro',
    description: 'Faz a pergunta mais importante de uma forma que ninguém vai esquecer.',
    image: '/images/categories/proposal.png',
    icon: 'gem',
    active: true,
    order: 3,
    featured: true,
  },
  {
    slug: 'apology',
    name: 'Pedido de desculpa',
    label: 'Pedidos de desculpa',
    description: 'Palavras sinceras, com cuidado e tempo, para reconstruir pontes.',
    image: '/images/categories/apology.png',
    icon: 'flower',
    active: true,
    order: 4,
    featured: true,
  },
  {
    slug: 'wedding',
    name: 'Casamento',
    label: 'Casamentos',
    description: 'Convites digitais, a história do casal e a contagem para o grande dia.',
    image: '/images/categories/wedding.png',
    icon: 'rings',
    active: true,
    order: 5,
    featured: true,
  },
  {
    slug: 'family',
    name: 'Família',
    label: 'Família',
    description: 'Para mães, pais, avós e todos os que fazem de uma casa um lar.',
    image: '/images/categories/family.png',
    icon: 'home',
    active: true,
    order: 6,
    featured: true,
  },
  {
    slug: 'friendship',
    name: 'Amizade',
    label: 'Amizade',
    description: 'Celebra quem está sempre lá — nas gargalhadas e nos dias difíceis.',
    image: '/images/categories/friendship.png',
    icon: 'users',
    active: true,
    order: 7,
    featured: true,
  },
  {
    slug: 'special-moments',
    name: 'Momentos especiais',
    label: 'Datas especiais',
    description: 'Conquistas, despedidas, reencontros: momentos que merecem ser guardados.',
    image: '/images/categories/special.png',
    icon: 'sparkles',
    active: true,
    order: 8,
    featured: true,
  },
  {
    slug: 'anniversary',
    name: 'Aniversário de relação',
    label: 'Aniversário de relação',
    description: 'Cada dia juntos conta. Mostra a vossa jornada com um contador vivo.',
    image: '/images/demo/romance-2.png',
    icon: 'calendar',
    active: true,
    order: 9,
    featured: false,
  },
  {
    slug: 'graduation',
    name: 'Formatura',
    label: 'Formatura',
    description: 'Anos de esforço merecem uma homenagem à altura da conquista.',
    image: '/images/categories/special.png',
    icon: 'graduation',
    active: true,
    order: 10,
    featured: false,
  },
]

export const categories = z
  .array(categorySchema)
  .parse(rawCategories)
  .filter((c) => c.active)
  .sort((a, b) => a.order - b.order)

export const featuredCategories = categories.filter((c) => c.featured)

export function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug)
}
