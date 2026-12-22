import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ShieldCheck } from 'lucide-react'
import { AdminLoginForm } from '@/components/admin/admin-login-form'
import { getCurrentUser, isAdminUser } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Acesso Admin',
  robots: { index: false, follow: false },
}

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>
}) {
  const user = await getCurrentUser()
  if (user && isAdminUser(user)) {
    redirect('/admin')
  }

  const { erro } = await searchParams
  const initialError =
    erro === 'acesso'
      ? 'A tua sessão atual não tem permissão de administrador. Inicia sessão com uma conta admin.'
      : undefined

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background px-4 py-16">
      <div className="flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-1 text-xs font-semibold tracking-[0.22em] text-accent uppercase">LOVEGIFT · Restrito</p>
          <h1 className="font-serif text-4xl font-semibold text-primary">Painel de Administração</h1>
          <p className="text-sm text-muted-foreground">
            Área exclusiva para validar transferências e-Mola e Millennium bim e gerir publicações.
          </p>
        </div>

        <AdminLoginForm initialError={initialError} />
      </div>
    </div>
  )
}
