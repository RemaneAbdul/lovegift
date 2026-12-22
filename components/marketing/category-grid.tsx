import Image from 'next/image'
import Link from 'next/link'
import type { Category } from '@/config/categories'
import { CategoryIcon } from './category-icon'
import { Reveal } from './reveal'

export function CategoryGrid({ items }: { items: Category[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
      {items.map((c, i) => (
        <li key={c.slug}>
          <Reveal delay={(i % 4) * 0.06}>
            <Link
              href={`/categorias/${c.slug}`}
              className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              <Image
                src={c.image}
                alt=""
                fill
                sizes="(min-width: 768px) 25vw, 50vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/25 to-transparent" />
              <div className="relative flex flex-col gap-1.5 p-4 text-primary-foreground md:p-5">
                <CategoryIcon icon={c.icon} className="size-5 text-gold" />
                <h3 className="font-serif text-xl leading-tight font-semibold md:text-2xl">{c.label}</h3>
                <p className="hidden text-sm leading-relaxed text-primary-foreground/80 md:block">{c.description}</p>
              </div>
            </Link>
          </Reveal>
        </li>
      ))}
    </ul>
  )
}
