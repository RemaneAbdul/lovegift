import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Sparkles } from 'lucide-react'
import { SignupForm } from '@/components/auth/auth-forms'
import { packages } from '@/config/packages'
import { formatPrice } from '@/config/site'
import { getTemplate } from '@/config/templates'
import { getCurrentUser } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Criar conta',
  robots: { index: false },
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ modelo?: string; pacote?: string }>
}) {
  const { modelo, pacote } = await searchParams
  const template = modelo ? getTemplate(modelo) : undefined
  const pkg = pacote ? packages.find((p) => p.slug === pacote) : undefined

  const user = await getCurrentUser()
  if (user) {
    const qs = new URLSearchParams()
    if (template) qs.set('modelo', template.slug)
    if (pkg) qs.set('pacote', pkg.slug)
    redirect(qs.toString() ? `/conta?${qs.toString()}` : '/conta')
  }

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-6 px-4 py-16">
      <div className="flex flex-col gap-2 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Começar agora</p>
        <h1 className="font-serif text-4xl font-semibold text-primary md:text-5xl">Cria a tua conta</h1>
        <p className="text-sm text-muted-foreground">
          Personaliza o teu presente, adiciona fotografias, pré-visualiza grátis e paga só quando estiver pronto.
        </p>
      </div>

      {(template || pkg) && (
        <div className="flex items-center gap-3 rounded-2xl border border-primary/15 bg-secondary/60 px-4 py-3 text-sm text-primary">
          <Sparkles className="size-4 shrink-0 text-accent" aria-hidden="true" />
          <p>
            Escolha guardada:{' '}
            {template && <strong className="font-semibold">{template.name}</strong>}
            {template && pkg && ' · '}
            {pkg && (
              <strong className="font-semibold">
                {pkg.name} ({formatPrice(pkg.price)})
              </strong>
            )}
          </p>
        </div>
      )}

      <SignupForm modelo={template?.slug} pacote={pkg?.slug} />
    </section>
  )
}
