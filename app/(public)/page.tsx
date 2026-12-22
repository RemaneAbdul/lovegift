import { FaqList, faqs } from '@/components/marketing/faq-list'
import { Hero } from '@/components/marketing/hero'
import {
  CategoriesSection,
  CtaSection,
  DemosSection,
  HowItWorksSection,
  PricingSection,
  TestimonialsSection,
} from '@/components/marketing/home-sections'
import { SectionHeading } from '@/components/marketing/section-heading'

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoriesSection />
      <DemosSection />
      <HowItWorksSection />
      <PricingSection />
      <TestimonialsSection />
      <section className="bg-muted/60 px-4 py-20 md:px-6 md:py-28">
        <SectionHeading eyebrow="Dúvidas" title="Perguntas frequentes" className="mb-12" />
        <FaqList />
      </section>
      <div className="pt-20 md:pt-28">
        <CtaSection />
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
    </>
  )
}
