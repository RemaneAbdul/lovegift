import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/auth/auth-forms'
import { getCurrentUser, getSafeNextPath } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Entrar',
  robots: { index: false },
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; erro?: string; modelo?: string; pacote?: string }>
}) {
  const { next, erro, modelo, pacote } = await searchParams
  const user = await getCurrentUser()
  if (user) {
    redirect(getSafeNextPath(next, '/conta'))
  }

  const initialError =
    erro === 'confirmacao'
      ? 'O link de confirmação expirou ou já foi usado. Inicia sessão ou cria um novo registo.'
      : undefined

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-6 px-4 py-16">
      <div className="flex flex-col gap-2 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Bem-vindo de volta</p>
        <h1 className="font-serif text-4xl font-semibold text-primary md:text-5xl">Entrar na tua conta</h1>
        <p className="text-sm text-muted-foreground">
          Acede aos teus presentes, edita recordações e acompanha os teus pagamentos.
        </p>
      </div>
      <LoginForm next={next} modelo={modelo} pacote={pacote} initialError={initialError} />
    </section>
  )
}
