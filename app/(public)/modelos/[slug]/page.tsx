import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, Check, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TemplateCard } from '@/components/marketing/template-card'
import { getCategory } from '@/config/categories'
import { packages } from '@/config/packages'
import { formatPrice } from '@/config/site'
import { getTemplate, templates, type GiftEffect } from '@/config/templates'

const effectLabels: Record<GiftEffect, string> = {
  'floating-hearts': 'Corações a flutuar',
  'soft-glow': 'Brilho suave',
  envelope: 'Abertura com envelope',
  'letter-reveal': 'Carta revelada aos poucos',
  'cinematic-gallery': 'Galeria cinematográfica',
  confetti: 'Confetes de celebração',
}

export function generateStaticParams() {
  return templates.map((t) => ({ slug: t.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const t = getTemplate(slug)
  if (!t) return { title: 'Modelo não encontrado' }
  return { title: `Modelo ${t.name}`, description: t.description, openGraph: { images: [t.cover] } }
}

export default async function TemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const t = getTemplate(slug)
  if (!t) notFound()
  const category = getCategory(t.categorySlug)
  const pkg = packages.find((p) => p.slug === t.tier)
  const related = templates.filter((x) => x.categorySlug === t.categorySlug && x.slug !== t.slug).slice(0, 3)

  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:px-6 md:py-20 lg:grid-cols-2 lg:items-center">
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl shadow-2xl shadow-primary/15">
          <Image src={t.cover} alt={`Capa do modelo ${t.name}`} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col gap-6">
          <nav aria-label="Navegação estrutural" className="text-sm text-muted-foreground">
            <Link href="/modelos" className="hover:underline underline-offset-4">Modelos</Link>
            {category && (
              <>
                {' / '}
                <Link href={`/categorias/${category.slug}`} className="hover:underline underline-offset-4">{category.label}</Link>
              </>
            )}
          </nav>
          <h1 className="font-serif text-5xl leading-tight font-semibold text-primary md:text-6xl">{t.name}</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">{t.description}</p>
          {pkg && (
            <p className="text-sm">
              Disponível a partir do pacote <strong>{pkg.name}</strong> · <span className="font-semibold">{formatPrice(pkg.price)}</span>
            </p>
          )}
          <div>
            <h2 className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Efeitos incluídos</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {t.effects.map((e) => (
                <li key={e} className="flex items-center gap-2 text-sm">
                  <Check className="size-4 text-accent" aria-hidden="true" />
                  {effectLabels[e]}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex items-center gap-2" aria-label="Paleta de cores">
            {[t.theme.primary, t.theme.accent, t.theme.background, t.theme.text].map((c) => (
              <span key={c} className="size-7 rounded-full border border-border" style={{ backgroundColor: c }} />
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button className="h-12 rounded-full px-6" render={<Link href={`/registo?modelo=${t.slug}`} />} nativeButton={false}>
              Usar este modelo
              <ArrowRight data-icon="inline-end" />
            </Button>
            <Button variant="outline" className="h-12 rounded-full px-6" render={<Link href={`/demo/${t.slug}`} />} nativeButton={false}>
              <Eye data-icon="inline-start" />
              Ver demonstração
            </Button>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="border-t border-border bg-muted/60">
          <div className="mx-auto max-w-6xl px-4 py-16 md:px-6">
            <h2 className="font-serif text-3xl font-semibold text-primary">Mais modelos em {category?.label}</h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <li key={r.slug}>
                  <TemplateCard template={r} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  )
}
