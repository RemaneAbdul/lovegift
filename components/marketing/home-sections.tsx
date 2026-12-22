import Link from 'next/link'
import { ArrowRight, CreditCard, LayoutTemplate, PenLine, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { featuredCategories } from '@/config/categories'
import { featuredDemoSlugs, getTemplate } from '@/config/templates'
import { CategoryGrid } from './category-grid'
import { PricingGrid } from './pricing-grid'
import { Reveal } from './reveal'
import { SectionHeading } from './section-heading'
import { TemplateCard } from './template-card'

export function CategoriesSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
      <SectionHeading
        eyebrow="Para cada momento"
        title="Escolhe a ocasião"
        description="Do primeiro pedido de namoro aos 50 anos de casamento — há um modelo pensado para cada sentimento."
      />
      <div className="mt-12">
        <CategoryGrid items={featuredCategories} />
      </div>
      <div className="mt-10 flex justify-center">
        <Button variant="outline" className="h-11 rounded-full px-5" render={<Link href="/categorias" />} nativeButton={false}>
          Ver todas as categorias
        </Button>
      </div>
    </section>
  )
}

export function DemosSection() {
  const demos = featuredDemoSlugs.map((s) => getTemplate(s)).filter((t) => t !== undefined)
  return (
    <section className="bg-muted/60 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <SectionHeading
          eyebrow="Experimenta antes de criar"
          title="Vê como fica um presente"
          description="Abre uma demonstração no teu telemóvel e sente o que a outra pessoa vai sentir."
        />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {demos.map((t, i) => (
            <li key={t.slug}>
              <Reveal delay={i * 0.08}>
                <TemplateCard template={t} />
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const steps = [
  { icon: LayoutTemplate, title: 'Escolhe um modelo', text: 'Navega pelas categorias e encontra o estilo que combina com o momento.' },
  { icon: PenLine, title: 'Personaliza', text: 'Adiciona fotografias, a vossa música, uma carta e as datas especiais.' },
  { icon: CreditCard, title: 'Transfere por e-Mola ou BIM', text: 'Envia o valor do pacote, cola a referência e nós ativamos o presente após confirmação.' },
  { icon: Send, title: 'Partilha o link', text: 'Envia por WhatsApp, SMS ou QR Code e espera pela reacção.' },
]

export function HowItWorksSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
      <SectionHeading eyebrow="Simples, do início ao fim" title="Como funciona" />
      <ol className="mt-14 grid gap-10 md:grid-cols-4 md:gap-6">
        {steps.map((s, i) => (
          <li key={s.title}>
            <Reveal delay={i * 0.08} className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
                  <s.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-serif text-lg text-gold italic">Passo {i + 1}</span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-primary">{s.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function PricingSection() {
  return (
    <section className="bg-muted/60 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <SectionHeading
          eyebrow="Preços em meticais"
          title="Um pacote para cada gesto"
          description="Pagamento único. Sem subscrições, sem surpresas."
        />
        <div className="mt-12">
          <PricingGrid />
        </div>
      </div>
    </section>
  )
}

export function TestimonialsSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
      <SectionHeading eyebrow="Histórias reais" title="O que dizem os primeiros clientes" />
      <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-dashed border-border bg-card p-8 text-center">
        <p className="font-serif text-2xl text-primary italic">Em breve, as vossas histórias aqui.</p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Só publicamos testemunhos verdadeiros, com autorização de quem os escreve. Sê dos primeiros a criar um presente.
        </p>
      </div>
    </section>
  )
}

export function CtaSection() {
  return (
    <section className="px-4 pb-20 md:px-6 md:pb-28">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 rounded-3xl bg-primary px-6 py-16 text-center text-primary-foreground md:py-20">
        <h2 className="max-w-2xl font-serif text-4xl leading-tight font-semibold text-balance md:text-6xl">
          Há alguém à espera de sentir isto.
        </h2>
        <p className="max-w-lg text-base leading-relaxed text-primary-foreground/80">
          Cria o teu presente digital hoje e transforma uma mensagem comum num momento inesquecível.
        </p>
        <Button
          className="h-12 rounded-full bg-primary-foreground px-6 text-base text-primary hover:bg-secondary"
          render={<Link href="/registo" />}
          nativeButton={false}
        >
          Criar meu presente
          <ArrowRight data-icon="inline-end" />
        </Button>
      </div>
    </section>
  )
}
