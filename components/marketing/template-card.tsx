import Image from 'next/image'
import Link from 'next/link'
import { Eye } from 'lucide-react'
import { getCategory } from '@/config/categories'
import { packages } from '@/config/packages'
import type { GiftTemplate } from '@/config/templates'
import { formatPrice } from '@/config/site'

export function TemplateCard({ template }: { template: GiftTemplate }) {
  const category = getCategory(template.categorySlug)
  const pkg = packages.find((p) => p.slug === template.tier)

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-xl hover:shadow-primary/10">
      <Link href={`/modelos/${template.slug}`} className="relative block aspect-[4/5] overflow-hidden" tabIndex={-1} aria-hidden="true">
        <Image
          src={template.cover}
          alt=""
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 flex gap-1.5 p-3" aria-hidden="true">
          {[template.theme.primary, template.theme.accent, template.theme.background].map((color) => (
            <span key={color} className="size-4 rounded-full ring-2 ring-card" style={{ backgroundColor: color }} />
          ))}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold tracking-wide text-accent uppercase">{category?.label}</span>
          {pkg && <span className="text-muted-foreground">desde {formatPrice(pkg.price)}</span>}
        </div>
        <h3 className="font-serif text-2xl leading-tight font-semibold text-primary">
          <Link href={`/modelos/${template.slug}`} className="hover:underline underline-offset-4">
            {template.name}
          </Link>
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{template.description}</p>
        <Link
          href={`/demo/${template.slug}`}
          className="mt-auto inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          <Eye className="size-4" aria-hidden="true" />
          Pré-visualizar
          <span className="sr-only"> o modelo {template.name}</span>
        </Link>
      </div>
    </article>
  )
}
