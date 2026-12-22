'use client'

import { useActionState, useState } from 'react'
import { AlertCircle, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { adminSignIn, type ActionState } from '@/lib/gifts/actions'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

export function AdminLoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(adminSignIn, undefined)
  const [showPassword, setShowPassword] = useState(false)
  const err = state?.error ?? initialError

  return (
    <form
      action={action}
      className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-xl shadow-primary/5 md:p-8"
    >
      {err && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{err}</span>
        </div>
      )}

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Email de administrador
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="admin@exemplo.com"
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
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <ShieldCheck className="size-4" aria-hidden="true" />
        )}
        Entrar no painel admin
      </Button>
    </form>
  )
}
