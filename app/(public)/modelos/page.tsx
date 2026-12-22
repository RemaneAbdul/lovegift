import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHero } from '@/components/marketing/section-heading'
import { TemplateCard } from '@/components/marketing/template-card'
import { categories } from '@/config/categories'
import { templates } from '@/config/templates'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Explorar modelos',
  description: 'Escolhe entre modelos de presentes digitais românticos, de aniversário, casamento, amizade e muito mais.',
}

export default async function ModelsPage({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const { categoria } = await searchParams
  const usedCategories = categories.filter((c) => templates.some((t) => t.categorySlug === c.slug))
  const active = usedCategories.find((c) => c.slug === categoria)?.slug
  const list = active ? templates.filter((t) => t.categorySlug === active) : templates

  return (
    <>
      <PageHero
        eyebrow="Modelos"
        title="Explorar modelos"
        description="Cada modelo pode ser personalizado com as tuas fotografias, textos, música e cores."
      />
      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <nav aria-label="Filtrar por categoria" className="-mx-4 overflow-x-auto px-4">
          <ul className="flex w-max gap-2">
            <li>
              <Link
                href="/modelos"
                aria-current={!active ? 'page' : undefined}
                className={cn(
                  'inline-flex rounded-full border px-4 py-2 text-sm font-medium',
                  !active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary',
                )}
              >
                Todos
              </Link>
            </li>
            {usedCategories.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/modelos?categoria=${c.slug}`}
                  aria-current={active === c.slug ? 'page' : undefined}
                  className={cn(
                    'inline-flex rounded-full border px-4 py-2 text-sm font-medium',
                    active === c.slug ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary',
                  )}
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-8 text-sm text-muted-foreground">
          {list.length} {list.length === 1 ? 'modelo' : 'modelos'}
        </p>
        <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => (
            <li key={t.slug}>
              <TemplateCard template={t} />
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
