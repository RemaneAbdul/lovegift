import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { PageHero } from '@/components/marketing/section-heading'
import { TemplateCard } from '@/components/marketing/template-card'
import { categories, getCategory } from '@/config/categories'
import { templates } from '@/config/templates'

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const c = getCategory(slug)
  return c ? { title: `Presentes de ${c.label}`, description: c.description } : { title: 'Categoria não encontrada' }
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const c = getCategory(slug)
  if (!c) notFound()
  const list = templates.filter((t) => t.categorySlug === c.slug)

  return (
    <>
      <PageHero eyebrow="Categoria" title={c.label} description={c.description} />
      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        {list.length > 0 ? (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((t) => (
              <li key={t.slug}>
                <TemplateCard template={t} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <p className="font-serif text-2xl text-primary">Novos modelos a caminho</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Estamos a preparar modelos para esta ocasião. Entretanto, qualquer modelo pode ser adaptado.
            </p>
            <Button variant="outline" className="rounded-full" render={<Link href="/modelos" />} nativeButton={false}>
              Ver todos os modelos
            </Button>
          </div>
        )}
      </section>
    </>
  )
}
