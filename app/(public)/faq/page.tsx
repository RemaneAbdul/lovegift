import type { Metadata } from 'next'
import { FaqList } from '@/components/marketing/faq-list'
import { PageHero } from '@/components/marketing/section-heading'

export const metadata: Metadata = { title: 'Perguntas frequentes', description: 'Respostas sobre presentes digitais, pagamentos, privacidade e partilha.' }

export default function FaqPage() {
  return (
    <>
      <PageHero eyebrow="Ajuda" title="Perguntas frequentes" />
      <section className="px-4 py-16 md:px-6">
        <FaqList />
      </section>
    </>
  )
}
