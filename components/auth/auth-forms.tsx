'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { signIn, signUp, type ActionState } from '@/lib/gifts/actions'

function StatusBanner({ state, initialError }: { state: ActionState; initialError?: string }) {
  const err = state?.error ?? initialError
  if (err) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      >
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{err}</span>
      </div>
    )
  }
  if (state?.ok) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-primary/20 bg-secondary/70 px-4 py-3 text-sm text-primary"
      >
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{state.ok}</span>
      </div>
    )
  }
  return null
}

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

export function LoginForm({
  next,
  modelo,
  pacote,
  initialError,
}: {
  next?: string
  modelo?: string
  pacote?: string
  initialError?: string
}) {
  const [state, action, pending] = useActionState(signIn, undefined)
  const [showPassword, setShowPassword] = useState(false)

  const signupParams = new URLSearchParams()
  if (modelo) signupParams.set('modelo', modelo)
  if (pacote) signupParams.set('pacote', pacote)
  const signupHref = signupParams.toString() ? `/registo?${signupParams.toString()}` : '/registo'

  return (
    <form action={action} className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-xl shadow-primary/5 md:p-8">
      <input type="hidden" name="next" value={next ?? ''} />
      <input type="hidden" name="modelo" value={modelo ?? ''} />
      <input type="hidden" name="pacote" value={pacote ?? ''} />

      <StatusBanner state={state} initialError={initialError} />

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="nome@exemplo.com"
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Palavra-passe
        <span className="relative">
          <input name="password" type={showPassword ? 'text' : 'password'} required minLength={6} autoComplete="current-password" placeholder="••••••••" className={inputClass + ' pr-12'} />
          <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'} aria-pressed={showPassword} className="absolute inset-y-0 right-3 inline-flex items-center text-muted-foreground hover:text-primary">
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </span>
      </label>

      <Button type="submit" disabled={pending} className="mt-2 h-11 rounded-full text-sm font-semibold">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        Entrar na conta
      </Button>

      <p className="pt-2 text-center text-sm text-muted-foreground">
        Ainda não tens conta?{' '}
        <Link href={signupHref} className="font-semibold text-primary underline-offset-4 hover:underline">
          Criar conta grátis
        </Link>
      </p>
    </form>
  )
}

export function SignupForm({
  modelo,
  pacote,
}: {
  modelo?: string
  pacote?: string
}) {
  const [state, action, pending] = useActionState(signUp, undefined)
  const [showPassword, setShowPassword] = useState(false)

  const loginParams = new URLSearchParams()
  if (modelo) loginParams.set('modelo', modelo)
  if (pacote) loginParams.set('pacote', pacote)
  const loginHref = loginParams.toString() ? `/login?${loginParams.toString()}` : '/login'

  return (
    <form action={action} className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-xl shadow-primary/5 md:p-8">
      <input type="hidden" name="modelo" value={modelo ?? ''} />
      <input type="hidden" name="pacote" value={pacote ?? ''} />

      <StatusBanner state={state} />

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        O teu nome
        <input
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          placeholder="Ex.: Amélia Silva"
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="nome@exemplo.com"
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Palavra-passe
        <span className="relative">
          <input name="password" type={showPassword ? 'text' : 'password'} required minLength={6} autoComplete="new-password" placeholder="Mínimo 6 caracteres" className={inputClass + ' pr-12'} />
          <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'} aria-pressed={showPassword} className="absolute inset-y-0 right-3 inline-flex items-center text-muted-foreground hover:text-primary">
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </span>
      </label>

      <Button type="submit" disabled={pending} className="mt-2 h-11 rounded-full text-sm font-semibold">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        Criar conta e começar
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Ao criar conta, concordas com os{' '}
        <Link href="/termos" className="underline underline-offset-4 hover:text-primary">
          Termos
        </Link>{' '}
        e a{' '}
        <Link href="/privacidade" className="underline underline-offset-4 hover:text-primary">
          Privacidade
        </Link>
        .
      </p>

      <p className="pt-1 text-center text-sm text-muted-foreground">
        Já tens conta?{' '}
        <Link href={loginHref} className="font-semibold text-primary underline-offset-4 hover:underline">
          Iniciar sessão
        </Link>
      </p>
    </form>
  )
}
