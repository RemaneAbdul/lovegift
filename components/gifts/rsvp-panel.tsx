'use client'

import { useState, useTransition } from 'react'
import { Download, Loader2, Trash2, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { deleteWeddingRsvp } from '@/lib/gifts/actions'
import type { WeddingRsvpRecord } from '@/types/gift'

function csvEscape(value: string | number | null | undefined) {
  const s = String(value ?? '')
  return `"${s.replaceAll('"', '""')}"`
}

export function RsvpPanel({
  giftId,
  initialRsvps,
  setupPending = false,
}: {
  giftId: string
  initialRsvps: WeddingRsvpRecord[]
  setupPending?: boolean
}) {
  const [rsvps, setRsvps] = useState<WeddingRsvpRecord[]>(initialRsvps)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const confirmed = rsvps.filter((r) => r.attending)
  const declined = rsvps.filter((r) => !r.attending)
  const totalPeople = confirmed.reduce((sum, r) => sum + 1 + (r.companions ?? 0), 0)

  function handleExportCsv() {
    const header = ['Nome', 'Estado', 'Acompanhantes', 'Total Pessoas', 'Mensagem', 'Data']
    const rows = rsvps.map((r) => [
      r.guest_name,
      r.attending ? 'Confirmado' : 'Não comparece',
      r.attending ? r.companions : 0,
      r.attending ? 1 + r.companions : 0,
      r.message ?? '',
      new Date(r.created_at).toLocaleString('pt-MZ'),
    ])
    const csv = [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n')
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lista-convidados-${giftId.slice(0, 8)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function handleRemove(rsvpId: string) {
    setPendingId(rsvpId)
    startTransition(async () => {
      const res = await deleteWeddingRsvp(giftId, rsvpId)
      if (res.ok) {
        setRsvps((prev) => prev.filter((r) => r.id !== rsvpId))
      }
      setPendingId(null)
    })
  }

  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-secondary text-primary">
            <Users className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-primary">Lista de convidados (RSVP)</h2>
            <p className="text-xs text-muted-foreground">Acompanha todas as confirmações do teu casamento.</p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={rsvps.length === 0}
          onClick={handleExportCsv}
          className="h-9 rounded-full px-4"
        >
          <Download className="size-4" aria-hidden="true" />
          Exportar CSV
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-secondary/60 p-3 text-center">
          <p className="font-serif text-2xl font-semibold text-primary sm:text-3xl">{totalPeople}</p>
          <p className="text-[11px] font-medium text-muted-foreground">Total pessoas</p>
        </div>
        <div className="rounded-2xl bg-muted/70 p-3 text-center">
          <p className="font-serif text-2xl font-semibold text-foreground sm:text-3xl">{confirmed.length}</p>
          <p className="text-[11px] font-medium text-muted-foreground">Confirmados</p>
        </div>
        <div className="rounded-2xl bg-muted/70 p-3 text-center">
          <p className="font-serif text-2xl font-semibold text-foreground sm:text-3xl">{declined.length}</p>
          <p className="text-[11px] font-medium text-muted-foreground">Ausências</p>
        </div>
      </div>

      {setupPending && (
        <p className="rounded-2xl border border-gold/50 bg-gold/10 px-4 py-3 text-xs text-foreground">
          Executa a migração <code>supabase/migrations/20261222_wedding_music_rsvp.sql</code> no Supabase para ativar o armazenamento de confirmações RSVP.
        </p>
      )}

      {!setupPending && rsvps.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
          Ainda não há respostas. Assim que os convidados confirmarem no convite, aparecerão aqui.
        </p>
      )}

      {rsvps.length > 0 && (
        <ul className="flex max-h-96 flex-col gap-2.5 overflow-y-auto pr-1">
          {rsvps.map((r) => (
            <li
              key={r.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-background/60 p-3.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">{r.guest_name}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      r.attending ? 'bg-secondary text-primary' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {r.attending ? `Confirmado · ${1 + r.companions}p` : 'Não vai'}
                  </span>
                </div>
                {r.attending && r.companions > 0 && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    +{r.companions} {r.companions === 1 ? 'acompanhante' : 'acompanhantes'}
                  </p>
                )}
                {r.message && <p className="mt-1 text-xs italic text-foreground/80">“{r.message}”</p>}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={pendingId === r.id}
                onClick={() => handleRemove(r.id)}
                aria-label={`Remover resposta de ${r.guest_name}`}
                className="shrink-0 text-destructive hover:bg-destructive/10"
              >
                {pendingId === r.id ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
