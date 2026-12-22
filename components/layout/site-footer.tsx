import Link from 'next/link'
import { siteConfig } from '@/config/site'
import { Logo } from './logo'

const columns = [
  {
    title: 'Plataforma',
    links: [
      { href: '/modelos', label: 'Explorar modelos' },
      { href: '/categorias', label: 'Categorias' },
      { href: '/como-funciona', label: 'Como funciona' },
      { href: '/precos', label: 'Preços' },
    ],
  },
  {
    title: 'LOVEGIFT',
    links: [
      { href: '/sobre', label: 'Sobre nós' },
      { href: '/contactos', label: 'Contactos' },
      { href: '/faq', label: 'Perguntas frequentes' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/termos', label: 'Termos de uso' },
      { href: '/privacidade', label: 'Política de privacidade' },
    ],
  },
]

export function SiteFooter() {
  const social = [
    { href: siteConfig.social.instagram, label: 'Instagram' },
    { href: siteConfig.social.facebook, label: 'Facebook' },
    { href: siteConfig.social.tiktok, label: 'TikTok' },
  ].filter((s) => s.href)

  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)] md:px-6">
        <div className="flex flex-col gap-4">
          <Logo tone="light" />
          <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/75">{siteConfig.slogan}</p>
          <div className="flex items-center gap-2.5 pt-1">
            <img src="/images/payments/emola.png" alt="e-Mola" width={28} height={28} className="size-7 rounded-md object-contain" />
            <img src="/images/payments/bim.png" alt="Millennium bim" width={28} height={28} className="size-7 rounded-md object-contain" />
            <p className="text-sm text-primary-foreground/75">e-Mola e Millennium bim.</p>
          </div>
          {social.length > 0 && (
            <ul className="flex gap-4 text-sm">
              {social.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
            <h2 className="font-serif text-lg font-semibold text-gold">{col.title}</h2>
            <ul className="flex flex-col gap-2 text-sm">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-primary-foreground/80 hover:text-primary-foreground hover:underline underline-offset-4">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-primary-foreground/15">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-primary-foreground/65 md:flex-row md:justify-between md:px-6">
          <p>
            © {new Date().getFullYear()} {siteConfig.name}. Todos os direitos reservados.
          </p>
          <p>Feito com carinho em Moçambique.</p>
        </div>
      </div>
    </footer>
  )
}
