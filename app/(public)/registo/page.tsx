import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { getTemplate } from '@/config/templates'

export const metadata: Metadata = { title: 'Criar conta', robots: { index: false } }

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ modelo?: string }> }) {
  const { modelo } = await searchParams
  const template = modelo ? getTemplate(modelo) : undefined

  return (
    <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-6 px-4 py-20 text-center">
      <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Quase pronto</p>
      <h1 className="font-serif text-4xl leading-tight font-semibold text-balance text-primary md:text-5xl">
        As contas abrem muito em breve
      </h1>
      <p className="leading-relaxed text-muted-foreground">
        {template
          ? `Guardámos a tua escolha: o modelo ${template.name}. `
          : ''}
        Estamos a finalizar o registo, o editor de presentes e os pagamentos com M-Pesa e e-Mola. Enquanto isso, explora as demonstrações.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button className="h-11 rounded-full px-5" render={<Link href={template ? `/demo/${template.slug}` : '/demo/rose-romance'} />} nativeButton={false}>
          Ver uma demonstração
        </Button>
        <Button variant="outline" className="h-11 rounded-full px-5" render={<Link href="/modelos" />} nativeButton={false}>
          Explorar modelos
        </Button>
      </div>
    </section>
  )
}
