import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Edit3, ExternalLink, Eye, Plus, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { packages } from '@/config/packages'
import { formatPrice } from '@/config/site'
import { getTemplate, templates } from '@/config/templates'
import { getCurrentUser } from '@/lib/auth'
import { createGift } from '@/lib/gifts/actions'
import { statusLabels, type GiftStatus } from '@/lib/gifts/schema'
import { createClient } from '@/lib/supabase/server'
import type { GiftRecord } from '@/types/gift'

export const metadata: Metadata = {
  title: 'Os meus presentes',
  robots: { index: false },
}

const statusClasses: Record<GiftStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  pending_payment: 'bg-gold/20 text-foreground',
  published: 'bg-secondary text-primary',
}

export default async function ContaPage({
  searchParams,
}: {
  searchParams: Promise<{ modelo?: string; pacote?: string; erro?: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/conta')

  const { modelo, pacote, erro } = await searchParams
  const selectedTemplate = (modelo ? getTemplate(modelo) : undefined) ?? templates[0]
  const selectedPackage =
    packages.find((p) => p.slug === pacote) ??
    packages.find((p) => p.slug === selectedTemplate.tier) ??
    packages[1]

  const supabase = await createClient()
  const { data } = await supabase
    .from('gifts')
    .select('id, slug, template_slug, package_slug, status, content, created_at, updated_at, published_at')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })

  const gifts = (data ?? []) as GiftRecord[]

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Área pessoal</p>
        <h1 className="font-serif text-4xl font-semibold text-primary md:text-5xl">Os meus presentes</h1>
        <p className="text-muted-foreground">
          Cria um novo presente a partir de qualquer modelo, personaliza com fotos e publica com M-Pesa ou e-Mola.
        </p>
      </div>

      {erro && (
        <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Não foi possível criar o presente. Verifica o modelo selecionado e tenta novamente.
        </div>
      )}

      <section className="rounded-3xl border border-border bg-card p-6 shadow-sm md:p-8">
        <div className="mb-5 flex items-center gap-2">
          <Sparkles className="size-5 text-accent" aria-hidden="true" />
          <h2 className="font-serif text-2xl font-semibold text-primary">Criar novo presente</h2>
        </div>

        <form action={createGift} className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Modelo
            <select
              name="template"
              defaultValue={selectedTemplate.slug}
              className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-accent focus:ring-3 focus:ring-ring/25"
            >
              {templates.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Pacote
            <select
              name="package"
              defaultValue={selectedPackage.slug}
              className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-accent focus:ring-3 focus:ring-ring/25"
            >
              {packages.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name} — {formatPrice(p.price)}
                </option>
              ))}
            </select>
          </label>

          <Button type="submit" className="h-11 rounded-full px-6 text-sm font-semibold">
            <Plus className="size-4" aria-hidden="true" />
            Criar presente
          </Button>
        </form>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-serif text-2xl font-semibold text-primary">
          Presentes guardados ({gifts.length})
        </h2>

        {gifts.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
            <p className="font-serif text-2xl text-primary">Ainda não criaste nenhum presente</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Escolhe um modelo acima e clica em <strong>Criar presente</strong> para abrir o editor.
            </p>
          </div>
        ) : (
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {gifts.map((gift) => {
              const template = getTemplate(gift.template_slug)
              const pkg = packages.find((p) => p.slug === gift.package_slug)
              const cover = gift.content?.photos?.[0]?.src || template?.cover || '/images/demo/romance-1.png'

              return (
                <li
                  key={gift.id}
                  className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:shadow-md"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <img src={cover} alt={gift.content?.title ?? template?.name ?? 'Presente'} className="h-full w-full object-cover" />
                    <span
                      className={`absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[gift.status]}`}
                    >
                      {statusLabels[gift.status]}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex flex-col gap-1">
                      <h3 className="line-clamp-1 font-serif text-xl font-semibold text-primary">
                        {gift.content?.title || template?.name || 'Sem título'}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Para <strong className="text-foreground">{gift.content?.recipientName || '—'}</strong>
                        {' · '}
                        {pkg ? `${pkg.name} (${formatPrice(pkg.price)})` : gift.package_slug}
                      </p>
                    </div>

                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      <Button size="sm" className="flex-1 rounded-full" render={<Link href={`/conta/presentes/${gift.id}`} />} nativeButton={false}>
                        <Edit3 className="size-3.5" aria-hidden="true" />
                        Editar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        render={<Link href={`/conta/presentes/${gift.id}/preview`} />}
                        nativeButton={false}
                      >
                        <Eye className="size-3.5" aria-hidden="true" />
                        Pré-ver
                      </Button>
                      {gift.status === 'published' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="rounded-full"
                          render={<Link href={`/p/${gift.slug}`} target="_blank" />}
                          nativeButton={false}
                        >
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                          Abrir
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
