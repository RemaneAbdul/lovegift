import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, Eye } from 'lucide-react'
import { z } from 'zod'
import { CheckoutPanel } from '@/components/gifts/checkout-panel'
import { DeleteGiftButton } from '@/components/gifts/delete-gift-button'
import { GiftEditor } from '@/components/gifts/gift-editor'
import { RsvpPanel } from '@/components/gifts/rsvp-panel'
import { Button } from '@/components/ui/button'
import { packages } from '@/config/packages'
import { getTemplate } from '@/config/templates'
import { getCurrentUser } from '@/lib/auth'
import { statusLabels } from '@/lib/gifts/schema'
import { createClient } from '@/lib/supabase/server'
import type { GiftRecord, PaymentRecord, WeddingRsvpRecord } from '@/types/gift'

export const metadata: Metadata = {
  title: 'Editar presente',
  robots: { index: false },
}

export default async function GiftEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const user = await getCurrentUser()
  if (!user) redirect(`/login?next=/conta/presentes/${id}`)

  const supabase = await createClient()
  const { data: giftData } = await supabase
    .from('gifts')
    .select('id, user_id, slug, template_slug, package_slug, status, content, created_at, updated_at, published_at')
    .eq('id', id)
    .single()

  if (!giftData || giftData.user_id !== user.id) notFound()
  const gift = giftData as GiftRecord

  const { data: paymentRows } = await supabase
    .from('payments')
    .select('id, gift_id, provider, phone, package_slug, amount_mzn, status, provider_ref, notes, created_at, confirmed_at')
    .eq('gift_id', gift.id)
    .order('created_at', { ascending: false })
    .limit(5)

  const payments = (paymentRows ?? []) as PaymentRecord[]
  const paidPayment = payments.find((p) => p.status === 'paid') ?? null
  const latestPayment = paidPayment ?? payments[0] ?? null
  const isPaid = gift.status === 'published' || Boolean(paidPayment)

  const template = getTemplate(gift.template_slug)
  const pkg = packages.find((p) => p.slug === gift.package_slug) ?? packages[0]
  const isWedding = gift.package_slug === 'wedding'

  let rsvps: WeddingRsvpRecord[] = []
  let rsvpSetupPending = false
  if (isWedding) {
    const { data: rsvpData, error: rsvpError } = await supabase
      .from('wedding_rsvps')
      .select('id, gift_id, guest_name, attending, companions, message, created_at')
      .eq('gift_id', gift.id)
      .order('created_at', { ascending: false })
      .limit(500)
    if (rsvpError) {
      rsvpSetupPending = true
    } else {
      rsvps = (rsvpData ?? []) as WeddingRsvpRecord[]
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link href="/conta" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar aos meus presentes
          </Link>
          <h1 className="font-serif text-3xl font-semibold text-primary md:text-4xl">
            {gift.content?.title || template?.name || 'Editar presente'}
          </h1>
          <p className="text-sm text-muted-foreground">
            Modelo: <strong className="text-foreground">{template?.name ?? gift.template_slug}</strong>
            {' · '}Pacote: <strong className="text-foreground">{pkg.name}</strong>
            {' · '}Estado: <strong className="text-foreground">{statusLabels[gift.status]}</strong>
          </p>
        </div>

        <Button
          variant="outline"
          className="h-10 rounded-full px-5"
          render={<Link href={`/conta/presentes/${gift.id}/preview`} />}
          nativeButton={false}
        >
          <Eye className="size-4" aria-hidden="true" />
          Pré-visualizar experiência
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <GiftEditor
            giftId={gift.id}
            userId={user.id}
            initialTemplateSlug={gift.template_slug}
            initialContent={gift.content}
            maxPhotos={pkg.limits.maxPhotos}
            maxVideos={pkg.limits.maxVideos}
            hasMusic={pkg.limits.music}
            hasCountdown={pkg.limits.countdown}
            isWedding={isWedding}
          />
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-5">
          <CheckoutPanel
            giftId={gift.id}
            giftSlug={gift.slug}
            giftStatus={gift.status}
            giftTitle={gift.content?.title || template?.name}
            isPaid={isPaid}
            packageName={pkg.name}
            priceMzn={pkg.price}
            hasQrCode={pkg.limits.qrCode}
            latestPayment={latestPayment}
          />

          {isWedding && <RsvpPanel giftId={gift.id} initialRsvps={rsvps} setupPending={rsvpSetupPending} />}

          <DeleteGiftButton giftId={gift.id} giftTitle={gift.content?.title || template?.name} />
        </div>
      </div>
    </div>
  )
}
