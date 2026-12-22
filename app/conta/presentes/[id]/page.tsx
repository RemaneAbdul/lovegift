import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, Eye } from 'lucide-react'
import { z } from 'zod'
import { CheckoutPanel } from '@/components/gifts/checkout-panel'
import { DeleteGiftButton } from '@/components/gifts/delete-gift-button'
import { GiftEditor } from '@/components/gifts/gift-editor'
import { Button } from '@/components/ui/button'
import { packages } from '@/config/packages'
import { getTemplate } from '@/config/templates'
import { getCurrentUser } from '@/lib/auth'
import { statusLabels } from '@/lib/gifts/schema'
import { createClient } from '@/lib/supabase/server'
import type { GiftRecord, PaymentRecord } from '@/types/gift'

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

  const { data: paymentData } = await supabase
    .from('payments')
    .select('id, gift_id, provider, phone, package_slug, amount_mzn, status, provider_ref, notes, created_at, confirmed_at')
    .eq('gift_id', gift.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const latestPayment = (paymentData ?? null) as PaymentRecord | null
  const template = getTemplate(gift.template_slug)
  const pkg = packages.find((p) => p.slug === gift.package_slug) ?? packages[0]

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
            initialContent={gift.content}
            maxPhotos={pkg.limits.maxPhotos}
            maxVideos={pkg.limits.maxVideos}
            hasCountdown={pkg.limits.countdown}
          />
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-5">
          <CheckoutPanel
            giftId={gift.id}
            giftSlug={gift.slug}
            giftStatus={gift.status}
            packageName={pkg.name}
            priceMzn={pkg.price}
            hasQrCode={pkg.limits.qrCode}
            latestPayment={latestPayment}
          />

          {gift.status !== 'published' && <DeleteGiftButton giftId={gift.id} />}
        </div>
      </div>
    </div>
  )
}
