'use client'

import { useActionState, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Users } from 'lucide-react'
import { submitWeddingRsvp, type ActionState } from '@/lib/gifts/actions'
import type { WeddingRsvpSummary } from '@/types/gift'

export function WeddingRsvpForm({
  giftSlug,
  primary,
  accent,
  surface,
  text,
  summary,
  isDemo = false,
  maxGuestsPerInvite = 1,
  lockCompanions = false,
}: {
  giftSlug?: string
  primary: string
  accent: string
  surface: string
  text: string
  summary?: WeddingRsvpSummary | null
  isDemo?: boolean
  maxGuestsPerInvite?: number
  lockCompanions?: boolean
}) {
  const [attending, setAttending] = useState<'yes' | 'no'>('yes')
  const [demoDone, setDemoDone] = useState(false)
  const fixedGuests = Math.max(1, Math.min(11, maxGuestsPerInvite))
  const fixedCompanions = Math.max(0, fixedGuests - 1)

  const boundAction = giftSlug ? submitWeddingRsvp.bind(null, giftSlug) : async () => ({ ok: 'Resposta de demonstração registada!' })
  const [state, action, pending] = useActionState<ActionState, FormData>(boundAction, undefined)

  const inputStyle = {
    borderColor: `${primary}33`,
    backgroundColor: 'transparent',
    color: text,
  }

  return (
    <div
      className="mx-auto flex w-full max-w-xl flex-col gap-5 rounded-3xl p-6 shadow-xl sm:p-8"
      style={{ backgroundColor: surface, color: text }}
    >
      <div className="flex flex-col items-center gap-2 text-center">
        <span
          className="inline-flex size-11 items-center justify-center rounded-full"
          style={{ backgroundColor: `${accent}22`, color: primary }}
        >
          <Users className="size-5" aria-hidden="true" />
        </span>
        <p className="text-xs font-semibold tracking-[0.25em] uppercase opacity-70">Confirmação de presença</p>
        <h3 className="font-serif text-3xl font-semibold sm:text-4xl" style={{ color: primary }}>
          RSVP
        </h3>
        {summary && summary.confirmedGuests > 0 && (
          <p className="rounded-full px-3.5 py-1 text-xs font-semibold" style={{ backgroundColor: `${primary}14`, color: primary }}>
            {summary.confirmedGuests}{' '}
            {summary.confirmedGuests === 1 ? 'convidado confirmado' : 'convidados confirmados'} (
            {summary.confirmedResponses} {summary.confirmedResponses === 1 ? 'resposta' : 'respostas'})
          </p>
        )}
      </div>

      {isDemo && demoDone ? (
        <div
          className="flex flex-col items-center gap-2 rounded-2xl p-5 text-center text-sm"
          style={{ backgroundColor: `${primary}12`, color: primary }}
        >
          <CheckCircle2 className="size-6" />
          <p className="font-semibold">Esta é uma demonstração — no teu convite real a resposta fica guardada no painel dos noivos!</p>
        </div>
      ) : state?.ok ? (
        <div
          role="status"
          className="flex flex-col items-center gap-2 rounded-2xl p-5 text-center text-sm"
          style={{ backgroundColor: `${primary}12`, color: primary }}
        >
          <CheckCircle2 className="size-6" />
          <p className="font-semibold">{state.ok}</p>
        </div>
      ) : (
        <form
          action={
            isDemo
              ? () => {
                  setDemoDone(true)
                }
              : action
          }
          className="flex flex-col gap-4"
        >
          {state?.error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            {([
              { value: 'yes' as const, label: 'Sim, vou estar!' },
              { value: 'no' as const, label: 'Não poderei ir' },
            ]).map((opt) => {
              const selected = attending === opt.value
              return (
                <label
                  key={opt.value}
                  className="flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border px-3 py-2 text-center text-sm font-semibold transition"
                  style={{
                    borderColor: selected ? primary : `${primary}33`,
                    backgroundColor: selected ? primary : 'transparent',
                    color: selected ? surface : text,
                  }}
                >
                  <input
                    type="radio"
                    name="attending"
                    value={opt.value}
                    checked={selected}
                    onChange={() => setAttending(opt.value)}
                    className="sr-only"
                  />
                  {opt.label}
                </label>
              )
            })}
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-medium">
            O teu nome completo
            <input
              name="guestName"
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder="Ex.: Maria José"
              style={inputStyle}
              className="h-12 w-full rounded-xl border px-3.5 text-base outline-none focus:ring-2"
            />
          </label>

          {attending === 'yes' && (
            lockCompanions ? (
              <div
                className="flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm"
                style={{ borderColor: `${primary}33`, backgroundColor: `${primary}0d` }}
              >
                <input type="hidden" name="companions" value={fixedCompanions} />
                <span className="font-medium">Número de lugares reservados</span>
                <strong className="rounded-full px-3 py-0.5 text-xs font-semibold" style={{ backgroundColor: primary, color: surface }}>
                  {fixedGuests} {fixedGuests === 1 ? 'pessoa' : 'pessoas'}
                </strong>
              </div>
            ) : (
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Número de acompanhantes (além de ti)
                <select
                  name="companions"
                  defaultValue="0"
                  style={inputStyle}
                  className="h-12 w-full rounded-xl border px-3.5 text-base outline-none focus:ring-2"
                >
                  {Array.from({ length: fixedGuests > 1 ? fixedGuests : 11 }, (_, n) => (
                    <option key={n} value={n} style={{ color: '#29232a', backgroundColor: '#ffffff' }}>
                      {n === 0 ? 'Apenas eu (0 acompanhantes)' : `${n} ${n === 1 ? 'acompanhante' : 'acompanhantes'}`}
                    </option>
                  ))}
                </select>
              </label>
            )
          )}

          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Mensagem para os noivos (opcional)
            <textarea
              name="message"
              maxLength={400}
              rows={2}
              placeholder="Deixa um desejo especial..."
              style={inputStyle}
              className="min-h-20 w-full resize-y rounded-xl border px-3.5 py-2.5 text-base outline-none focus:ring-2"
            />
          </label>

          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold shadow-lg transition active:scale-[0.98] disabled:opacity-60"
            style={{ backgroundColor: primary, color: surface }}
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            Confirmar resposta
          </button>
        </form>
      )}
    </div>
  )
}
