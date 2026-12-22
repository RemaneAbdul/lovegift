import type { Metadata } from 'next'
import { CtaSection, HowItWorksSection } from '@/components/marketing/home-sections'
import { PageHero } from '@/components/marketing/section-heading'

export const metadata: Metadata = {
  title: 'Como funciona',
  description: 'Escolhe um modelo, personaliza, transfere por e-Mola ou Millennium bim e partilha o link do teu presente digital.',
}

export default function HowItWorksPage() {
  return (
    <>
      <PageHero eyebrow="Passo a passo" title="Do sentimento ao link, em minutos" description="Não precisas de saber design nem de instalar nada. Tudo acontece no teu telemóvel." />
      <HowItWorksSection />
      <CtaSection />
    </>
  )
}
