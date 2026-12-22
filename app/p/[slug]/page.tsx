import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { GiftExperience } from '@/components/gifts/gift-experience'
import { getTemplate, templates } from '@/config/templates'
import { createClient } from '@/lib/supabase/server'
import type { GiftRecord } from '@/types/gift'

async function getPublishedGift(slug: string): Promise<GiftRecord | null> {
  if (!/^[a-z0-9-]{4,40}$/i.test(slug)) return null
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null

  const supabase = await createClient()
  const { data } = await supabase
    .from('gifts')
    .select('id, slug, template_slug, package_slug, status, content, published_at')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()

  return (data ?? null) as GiftRecord | null
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const gift = await getPublishedGift(slug)
  if (!gift) return { title: 'Presente não encontrado', robots: { index: false, follow: false } }

  const title = gift.content?.title || 'Um presente especial para ti'
  const description = gift.content?.openingMessage || 'Abre este presente digital preparado especialmente para ti.'
  const image = gift.content?.photos?.[0]?.src

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      images: image ? [{ url: image }] : undefined,
    },
  }
}

export default async function PublicGiftPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const gift = await getPublishedGift(slug)
  if (!gift) notFound()

  const template = getTemplate(gift.template_slug) ?? templates[0]

  return <GiftExperience content={gift.content} theme={template.theme} effects={template.effects} />
}
