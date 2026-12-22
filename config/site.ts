export const siteConfig = {
  name: 'LOVEGIFT',
  slogan: 'Transforma sentimentos em experiências digitais.',
  description:
    'Cria presentes digitais personalizados com fotografias, música, cartas e recordações. Paga com M-Pesa ou e-Mola e partilha um link exclusivo.',
  url: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  currency: 'MZN',
  currencySymbol: 'MT',
  locale: 'pt-MZ',
  contact: {
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '',
    whatsapp: process.env.NEXT_PUBLIC_CONTACT_WHATSAPP ?? '',
  },
  social: {
    instagram: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM ?? '',
    facebook: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK ?? '',
    tiktok: process.env.NEXT_PUBLIC_SOCIAL_TIKTOK ?? '',
  },
} as const

export const mainNav = [
  { href: '/', label: 'Início' },
  { href: '/modelos', label: 'Explorar modelos' },
  { href: '/categorias', label: 'Categorias' },
  { href: '/como-funciona', label: 'Como funciona' },
  { href: '/precos', label: 'Preços' },
] as const

export function formatPrice(amount: number) {
  return `${new Intl.NumberFormat('pt-MZ').format(amount)} ${siteConfig.currencySymbol}`
}
