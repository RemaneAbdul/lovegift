import Link from 'next/link'
import { ArrowRight, ShieldCheck, Smartphone, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HeroPhone } from './hero-phone'
import { Reveal } from './reveal'

const assurances = [
  { icon: Wallet, label: 'e-Mola e Millennium bim' },
  { icon: Smartphone, label: 'Pensado para telemóvel' },
  { icon: ShieldCheck, label: 'Link privado e seguro' },
]

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-12 pb-20 md:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-20 lg:pb-28">
        <Reveal className="flex flex-col gap-7">
          <p className="w-fit rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-primary">
            Presentes digitais feitos em Moçambique
          </p>
          <h1 className="font-serif text-5xl leading-[1.02] font-semibold text-balance text-primary md:text-7xl">
            Transforma sentimentos em <em className="font-medium text-accent">experiências</em> inesquecíveis.
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
            Cria presentes digitais personalizados com fotografias, música, cartas e recordações especiais. Paga
            facilmente e partilha com quem amas através de um link exclusivo.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button className="h-12 rounded-full px-6 text-base" render={<Link href="/registo" />} nativeButton={false}>
              Criar meu presente
              <ArrowRight data-icon="inline-end" />
            </Button>
            <Button variant="outline" className="h-12 rounded-full px-6 text-base" render={<Link href="/modelos" />} nativeButton={false}>
              Ver modelos
            </Button>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-3 pt-2 text-sm text-foreground/80">
            {assurances.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2">
                <Icon className="size-4 text-gold" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.15}>
          <HeroPhone />
        </Reveal>
      </div>
    </section>
  )
}
