import Link from 'next/link'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { packages } from '@/config/packages'
import { formatPrice } from '@/config/site'
import { cn } from '@/lib/utils'

export function PricingGrid() {
  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
      {packages.map((p) => (
        <li
          key={p.slug}
          className={cn(
            'relative flex flex-col gap-6 rounded-2xl border bg-card p-6',
            p.highlighted ? 'border-primary shadow-xl shadow-primary/15 lg:-translate-y-3' : 'border-border',
          )}
        >
          {p.highlighted && (
            <span className="absolute -top-3 left-6 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-gold-foreground">
              Mais escolhido
            </span>
          )}
          <div className="flex flex-col gap-1">
            <h3 className="font-serif text-2xl font-semibold text-primary">{p.name}</h3>
            <p className="text-sm text-muted-foreground">{p.tagline}</p>
          </div>
          <p className="font-serif text-5xl font-semibold text-foreground">
            {formatPrice(p.price)}
          </p>
          <ul className="flex flex-col gap-2.5 text-sm">
            {p.features.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
          <Button
            variant={p.highlighted ? 'default' : 'outline'}
            className="mt-auto h-11 rounded-full"
            render={<Link href={`/registo?pacote=${p.slug}`} />}
            nativeButton={false}
          >
            Escolher {p.name}
          </Button>
        </li>
      ))}
    </ul>
  )
}
