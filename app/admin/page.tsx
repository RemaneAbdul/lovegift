import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AlertTriangle, ExternalLink, LogOut, ShieldCheck } from 'lucide-react'
import { AdminPaymentActions } from '@/components/admin/payment-actions'
import { Button } from '@/components/ui/button'
import { formatPrice, paymentAccounts } from '@/config/site'
import { getCurrentUser, isAdminUser } from '@/lib/auth'
import { adminSignOut } from '@/lib/gifts/actions'
import { paymentStatusLabels, providerLabels } from '@/lib/gifts/schema'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Administração',
  robots: { index: false, follow: false },
}

type AdminPaymentRow = {
  id: string
  gift_id: string
  gift_slug: string
  gift_title: string
  gift_status: string
  provider: 'emola' | 'bim' | 'mpesa'
  phone: string
  package_slug: string
  amount_mzn: number
  status: 'pending' | 'paid' | 'failed'
  provider_ref: string | null
  notes: string | null
  created_at: string
  confirmed_at: string | null
}

const badgeClass: Record<AdminPaymentRow['status'], string> = {
  pending: 'bg-gold/25 text-foreground',
  paid: 'bg-secondary text-primary',
  failed: 'bg-destructive/15 text-destructive',
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams
  const activeStatus = estado === 'pending' || estado === 'paid' || estado === 'failed' ? estado : 'all'
  const user = await getCurrentUser()
  if (!user) redirect('/admin/login')
  if (!isAdminUser(user)) redirect('/admin/login?erro=acesso')

  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  let rows: AdminPaymentRow[] = []
  let needsSessionRefresh = false
  let loadError: string | null = null

  if (hasServiceRole) {
    const admin = createAdminClient()
    const { data, error } = await admin
      .from('payments')
      .select(
        'id, gift_id, provider, phone, package_slug, amount_mzn, status, provider_ref, notes, created_at, confirmed_at, gifts(slug, status, content)',
      )
      .order('created_at', { ascending: false })
      .limit(200)

    if (error) {
      loadError = 'Não foi possível carregar os pagamentos neste momento.'
    } else {
      rows = (data ?? []).map((p) => {
        const gift = Array.isArray(p.gifts) ? p.gifts[0] : p.gifts
        const title = (gift?.content as { title?: string } | null)?.title || 'Presente'
        return {
          id: p.id,
          gift_id: p.gift_id,
          gift_slug: gift?.slug ?? '',
          gift_title: title,
          gift_status: gift?.status ?? 'draft',
          provider: p.provider as 'emola' | 'bim' | 'mpesa',
          phone: p.phone,
          package_slug: p.package_slug,
          amount_mzn: p.amount_mzn,
          status: p.status as 'pending' | 'paid' | 'failed',
          provider_ref: p.provider_ref,
          notes: p.notes,
          created_at: p.created_at,
          confirmed_at: p.confirmed_at,
        }
      })
    }
  } else {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('admin_list_payments')
    if (error) {
      if (error.code === '42501') {
        needsSessionRefresh = true
      } else {
        loadError = 'Não foi possível carregar os pagamentos neste momento.'
      }
    } else {
      rows = (data ?? []) as AdminPaymentRow[]
    }
  }

  const pendingRows = rows.filter((r) => r.status === 'pending')
  const paidRows = rows.filter((r) => r.status === 'paid')
  const failedRows = rows.filter((r) => r.status === 'failed')
  const orderedRows = [...pendingRows, ...paidRows, ...failedRows]
  const visibleRows = activeStatus === 'all' ? orderedRows : orderedRows.filter((row) => row.status === activeStatus)
  const pendingTotal = pendingRows.reduce((sum, r) => sum + r.amount_mzn, 0)
  const paidTotal = paidRows.reduce((sum, r) => sum + r.amount_mzn, 0)

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-40 border-b border-primary/15 bg-primary text-primary-foreground">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="size-5 text-gold" aria-hidden="true" />
            <span className="font-serif text-xl font-semibold tracking-wide">LOVEGIFT Admin</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs opacity-80 sm:inline">{user.email}</span>
            <form action={adminSignOut}>
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                className="rounded-full bg-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/25"
              >
                <LogOut className="size-4" aria-hidden="true" />
                Terminar sessão
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 md:px-6">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Gestão de pagamentos</p>
          <h1 className="font-serif text-4xl font-semibold text-primary">Aprovação e-Mola e Millennium bim</h1>
          <p className="text-sm text-muted-foreground">
            Confirma as transferências recebidas (e-Mola <strong>{paymentAccounts.emola.number}</strong> · BIM <strong>{paymentAccounts.bim.number}</strong>) para publicar o presente.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="text-xs font-semibold tracking-[0.15em] text-muted-foreground uppercase">Pendentes</p>
            <p className="mt-1 font-serif text-4xl font-semibold text-primary">{pendingRows.length}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="text-xs font-semibold tracking-[0.15em] text-muted-foreground uppercase">Valor pendente</p>
            <p className="mt-1 font-serif text-4xl font-semibold text-foreground">{formatPrice(pendingTotal)}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="text-xs font-semibold tracking-[0.15em] text-muted-foreground uppercase">Confirmados</p>
            <p className="mt-1 font-serif text-4xl font-semibold text-primary">{paidRows.length}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="text-xs font-semibold tracking-[0.15em] text-muted-foreground uppercase">Receita confirmada</p>
            <p className="mt-1 font-serif text-4xl font-semibold text-foreground">{formatPrice(paidTotal)}</p>
          </div>
        </div>

        {needsSessionRefresh && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/50 bg-gold/10 p-5 text-sm">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-foreground">Atualiza a tua sessão para ativar as permissões de admin</p>
                <p className="text-muted-foreground">
                  A tua conta já é administradora. Clica ao lado para terminar sessão e entrar novamente.
                </p>
              </div>
            </div>
            <form action={adminSignOut}>
              <Button type="submit" className="rounded-full px-5">
                Entrar novamente
              </Button>
            </form>
          </div>
        )}

        {loadError && (
          <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {loadError}
          </div>
        )}

        {!needsSessionRefresh && !loadError && rows.length === 0 && (
          <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
            <p className="font-serif text-2xl text-primary">Ainda não há pedidos de pagamento</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Quando um cliente registar uma transferência e-Mola ou Millennium bim no editor, aparecerá aqui imediatamente.
            </p>
          </div>
        )}

        {rows.length > 0 && (
          <>
            <nav aria-label="Filtrar pagamentos por estado" className="flex flex-wrap gap-2">
              {([
                { value: 'all', label: 'Todos', count: rows.length },
                { value: 'pending', label: 'Pendentes de confirmação', count: pendingRows.length },
                { value: 'paid', label: 'Confirmados', count: paidRows.length },
                { value: 'failed', label: 'Recusados', count: failedRows.length },
              ] as const).map((tab) => (
                <Link
                  key={tab.value}
                  href={tab.value === 'all' ? '/admin' : `/admin?estado=${tab.value}`}
                  aria-current={activeStatus === tab.value ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${activeStatus === tab.value ? 'border-primary bg-primary text-primary-foreground shadow-sm' : 'border-border bg-card text-foreground hover:border-primary hover:bg-secondary'}`}
                >
                  {tab.label}
                  <span className={`rounded-full px-2 py-0.5 text-xs ${activeStatus === tab.value ? 'bg-primary-foreground/15' : 'bg-muted'}`}>{tab.count}</span>
                </Link>
              ))}
            </nav>
            {visibleRows.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
                <p className="font-serif text-xl text-primary">Não existem pagamentos nesta categoria.</p>
              </div>
            ) : (
          <ul className="flex flex-col gap-4">
            {visibleRows.map((row) => (
              <li key={row.id} className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm">
                {(index === 0 || orderedRows[index - 1]?.status !== row.status) && (
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <h2 className="text-sm font-semibold text-primary">
                      {row.status === 'pending' ? 'Pagamentos pendentes de confirmação' : row.status === 'paid' ? 'Pagamentos confirmados' : 'Pagamentos recusados'}
                    </h2>
                    <span className="text-xs text-muted-foreground">
                      {row.status === 'pending' ? pendingRows.length : row.status === 'paid' ? paidRows.length : failedRows.length}
                    </span>
                  </div>
                )}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass[row.status]}`}>
                        {paymentStatusLabels[row.status]}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                        {(row.provider === 'emola' || row.provider === 'bim') && (
                          <img
                            src={paymentAccounts[row.provider].logo}
                            alt={paymentAccounts[row.provider].name}
                            width={14}
                            height={14}
                            className="size-3.5 rounded-sm object-contain"
                          />
                        )}
                        {providerLabels[row.provider]}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(row.created_at).toLocaleString('pt-MZ')}
                      </span>
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-primary">{row.gift_title}</h2>
                    <p className="text-xs text-muted-foreground">
                      Telefone: <strong className="text-foreground">{row.phone}</strong>
                      {' · '}Pacote: <strong className="text-foreground">{row.package_slug}</strong>
                      {row.provider_ref && (
                        <>
                          {' · '}Ref.: <strong className="text-foreground">{row.provider_ref}</strong>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <p className="font-serif text-2xl font-semibold text-foreground">{formatPrice(row.amount_mzn)}</p>
                    {row.gift_slug && row.gift_status === 'published' && (
                      <Button variant="outline" size="sm" className="rounded-full" render={<Link href={`/p/${row.gift_slug}`} target="_blank" />} nativeButton={false}>
                        <ExternalLink className="size-3.5" />
                        Ver presente
                      </Button>
                    )}
                  </div>
                </div>

                {row.status === 'pending' && (
                  <AdminPaymentActions paymentId={row.id} defaultRef={row.provider_ref} />
                )}

                {row.status === 'failed' && row.notes && (
                  <p className="text-xs text-destructive">Motivo: {row.notes}</p>
                )}
              </li>
            ))}
          </ul>
            )}
          </>
        )}
      </main>
    </div>
  )
}
