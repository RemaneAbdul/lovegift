import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { GiftExperience } from '@/components/gifts/gift-experience'
import { getDemoContent } from '@/config/demo-gifts'
import { getTemplate, templates } from '@/config/templates'

export function generateStaticParams() {
  return templates.map((t) => ({ slug: t.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const template = getTemplate(slug)
  return {
    title: template ? `Demonstração: ${template.name}` : 'Demonstração',
    robots: { index: false, follow: false },
  }
}

export default async function DemoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const template = getTemplate(slug)
  if (!template) notFound()

  return (
    <>
      <div className="no-print fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 bg-primary/95 px-4 py-2 text-xs text-primary-foreground backdrop-blur">
        <Link href={`/modelos/${template.slug}`} className="inline-flex items-center gap-1.5 font-semibold underline-offset-4 hover:underline">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Voltar
        </Link>
        <p className="truncate">
          Demonstração do modelo <strong>{template.name}</strong> · conteúdo de exemplo
        </p>
        <Link href={`/registo?modelo=${template.slug}`} className="shrink-0 rounded-full bg-primary-foreground px-3 py-1 font-semibold text-primary">
          Usar modelo
        </Link>
      </div>
      <main>
        <GiftExperience
          content={getDemoContent(template.categorySlug)}
          theme={template.theme}
          effects={template.effects}
          isWedding={template.tier === 'wedding' || template.categorySlug === 'wedding'}
          isDemo
        />
      </main>
    </>
  )
}
