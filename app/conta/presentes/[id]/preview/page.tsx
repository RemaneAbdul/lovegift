import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { z } from 'zod'
import { GiftExperience } from '@/components/gifts/gift-experience'
import { getTemplate, templates } from '@/config/templates'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { GiftRecord } from '@/types/gift'

export const metadata: Metadata = {
  title: 'Pré-visualização do presente',
  robots: { index: false },
}

export default async function GiftPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const user = await getCurrentUser()
  if (!user) redirect(`/login?next=/conta/presentes/${id}/preview`)

  const supabase = await createClient()
  const { data } = await supabase
    .from('gifts')
    .select('id, user_id, slug, template_slug, package_slug, status, content, published_at')
    .eq('id', id)
    .single()

  if (!data || data.user_id !== user.id) notFound()
  const gift = data as GiftRecord
  const template = getTemplate(gift.template_slug) ?? templates[0]

  return (
    <div className="overflow-hidden rounded-3xl border border-border shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-primary px-4 py-3 text-xs text-primary-foreground sm:px-6">
        <Link href={`/conta/presentes/${gift.id}`} className="inline-flex items-center gap-1.5 font-semibold underline-offset-4 hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar ao editor
        </Link>
        <span className="opacity-90">
          Pré-visualização privada — apenas tu consegues ver enquanto não estiver publicado
        </span>
      </div>
      <GiftExperience
        content={gift.content}
        theme={template.theme}
        effects={template.effects}
        giftSlug={gift.slug}
        isWedding={gift.package_slug === 'wedding'}
        isDemo
      />
    </div>
  )
}
