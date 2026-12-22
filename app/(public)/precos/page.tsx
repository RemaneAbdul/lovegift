import type { Metadata } from 'next'
import { FaqList } from '@/components/marketing/faq-list'
import { PricingGrid } from '@/components/marketing/pricing-grid'
import { PageHero, SectionHeading } from '@/components/marketing/section-heading'

export const metadata: Metadata = {
  title: 'Preços',
  description: 'Pacotes de presentes digitais em meticais, com pagamento único por e-Mola ou Millennium bim.',
}

export default function PricingPage() {
  return (
    <>
      <PageHero eyebrow="Preços em MZN" title="Pagamento único, sem subscrições" description="Um único pacote, simples e acessível. Transfere por e-Mola ou Millennium bim e partilha o teu presente." />
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6">
        <PricingGrid />
      </section>
      <section className="bg-muted/60 px-4 py-20 md:px-6">
        <SectionHeading title="Dúvidas sobre pagamento" className="mb-10" />
        <FaqList />
      </section>
    </>
  )
}
