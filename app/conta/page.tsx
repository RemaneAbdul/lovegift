import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Edit3, ExternalLink, Eye, Info, Sparkles } from 'lucide-react'
import { ContaPopup } from '@/components/gifts/conta-popup'
import { CreateGiftForm } from '@/components/gifts/create-gift-form'
import { DeleteGiftButton } from '@/components/gifts/delete-gift-button'
import { Button } from '@/components/ui/button'
import { packages } from '@/config/packages'
import { formatPrice } from '@/config/site'
import { getTemplate, templates } from '@/config/templates'
import { getCurrentUser } from '@/lib/auth'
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
  searchParams: Promise<{ modelo?: string; pacote?: string; erro?: string; apagado?: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/conta')

  const { modelo, pacote, erro, apagado } = await searchParams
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

  const gifts = ((data ?? []) as GiftRecord[]).filter((g) => !g.content?.deletedByUser)
  const unpaidGift = gifts.find((g) => g.status === 'draft' || g.status === 'pending_payment')
  const publishedCount = gifts.filter((g) => g.status === 'published').length

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Área pessoal</p>
        <h1 className="font-serif text-4xl font-semibold text-primary md:text-5xl">Os meus presentes</h1>
        <p className="text-muted-foreground">
          Cada pagamento dá direito a um presente exclusivo. Personaliza com fotos, pré-visualiza grátis e publica por transferência e-Mola ou Millennium bim.
        </p>
      </div>

      <section className="rounded-3xl border border-border bg-card p-6 shadow-sm md:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="size-5 text-accent" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-semibold text-primary">Criar novo presente</h2>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
            1 pagamento = 1 presente · Publicados: {publishedCount}
          </span>
        </div>

        {unpaidGift && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/50 bg-gold/10 px-4 py-3 text-sm">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <p className="text-foreground">
                Já tens um presente por pagar (<strong className="font-semibold">{unpaidGift.content?.title || 'Rascunho'}</strong>).
                Conclui o pagamento ou elimina esse rascunho abaixo para criar um novo.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" className="rounded-full" render={<Link href={`/conta/presentes/${unpaidGift.id}`} />} nativeButton={false}>
                Continuar edição
              </Button>
            </div>
          </div>
        )}

        <CreateGiftForm
          templates={templates.map((t) => ({ slug: t.slug, name: t.name }))}
          packages={packages.map((p) => ({ slug: p.slug, label: `${p.name} — ${formatPrice(p.price)}` }))}
          defaultTemplate={selectedTemplate.slug}
          defaultPackage={selectedPackage.slug}
          blockedByUnpaid={Boolean(unpaidGift)}
        />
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
              const giftTitle = gift.content?.title || template?.name || 'Sem título'

              return (
                <li
                  key={gift.id}
                  className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:shadow-md"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <Image src={cover} alt={giftTitle} fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
                    <span
                      className={`absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[gift.status]}`}
                    >
                      {statusLabels[gift.status]}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex flex-col gap-1">
                      <h3 className="line-clamp-1 font-serif text-xl font-semibold text-primary">{giftTitle}</h3>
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
                      <DeleteGiftButton giftId={gift.id} giftTitle={giftTitle} compact />
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <ContaPopup apagado={apagado === '1'} erro={erro} unpaidGiftId={unpaidGift?.id} />
    </div>
  )
}
