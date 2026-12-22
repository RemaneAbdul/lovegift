import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AlertTriangle, CheckCircle2, Edit3, ExternalLink, LogOut, ShieldCheck } from 'lucide-react'
import { AdminDeleteGiftButton } from '@/components/admin/admin-delete-gift-button'
import { AdminPaymentActions } from '@/components/admin/payment-actions'
import { AdminRefreshButton } from '@/components/admin/admin-refresh-button'
import { AdminSqlNotice } from '@/components/admin/admin-sql-notice'
import { Button } from '@/components/ui/button'
import { formatPrice, paymentAccounts } from '@/config/site'
import { getCurrentUser, isAdminUser } from '@/lib/auth'
import { adminSignOut } from '@/lib/gifts/actions'
import { paymentStatusLabels, providerLabels, statusLabels, type GiftStatus } from '@/lib/gifts/schema'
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
  music_request?: string | null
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

type AdminGiftRow = {
  id: string
  slug: string
  template_slug: string
  package_slug: string
  status: GiftStatus
  title: string
  recipient_name: string
  sender_name: string
  deleted_by_user?: boolean
  created_at: string
  updated_at: string
  published_at: string | null
}

const badgeClass: Record<AdminPaymentRow['status'], string> = {
  pending: 'bg-gold/25 text-foreground',
  paid: 'bg-secondary text-primary',
  failed: 'bg-destructive/15 text-destructive',
}

const giftBadgeClass: Record<GiftStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  pending_payment: 'bg-gold/25 text-foreground',
  published: 'bg-secondary text-primary',
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; vista?: string; apagado?: string }>
}) {
  const { estado, vista, apagado } = await searchParams
  const activeView = vista === 'presentes' ? 'presentes' : 'pagamentos'
  const activeStatus = estado === 'pending' || estado === 'paid' || estado === 'failed' ? estado : 'all'

  const user = await getCurrentUser()
  if (!user) redirect('/admin/login')
  if (!isAdminUser(user)) redirect('/admin/login?erro=acesso')

  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  let rows: AdminPaymentRow[] = []
  let giftRows: AdminGiftRow[] = []
  let needsSessionRefresh = false
  let giftsMigrationNeeded = false
  let loadError: string | null = null

  if (hasServiceRole) {
    const admin = createAdminClient()
    const [paymentsRes, giftsRes] = await Promise.all([
      admin
        .from('payments')
        .select(
          'id, gift_id, provider, phone, package_slug, amount_mzn, status, provider_ref, notes, created_at, confirmed_at, gifts(slug, status, content)',
        )
        .order('created_at', { ascending: false })
        .limit(200),
      admin
        .from('gifts')
        .select('id, slug, template_slug, package_slug, status, content, created_at, updated_at, published_at')
        .order('updated_at', { ascending: false })
        .limit(300),
    ])

    if (paymentsRes.error) {
      loadError = 'Não foi possível carregar os pagamentos neste momento.'
    } else {
      rows = (paymentsRes.data ?? []).map((p) => {
        const gift = Array.isArray(p.gifts) ? p.gifts[0] : p.gifts
        const title = (gift?.content as { title?: string } | null)?.title || 'Presente'
        return {
          id: p.id,
          gift_id: p.gift_id,
          gift_slug: gift?.slug ?? '',
          gift_title: title,
          music_request: (gift?.content as { musicRequest?: string } | null)?.musicRequest ?? null,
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

    if (!giftsRes.error) {
      giftRows = (giftsRes.data ?? []).map((g) => {
        const c = (g.content && typeof g.content === 'object' ? g.content : {}) as Record<string, unknown>
        return {
          id: g.id,
          slug: g.slug,
          template_slug: g.template_slug,
          package_slug: g.package_slug,
          status: g.status as GiftStatus,
          title: String(c.title || g.template_slug),
          recipient_name: String(c.recipientName || ''),
          sender_name: String(c.senderName || ''),
          deleted_by_user: Boolean(c.deletedByUser),
          created_at: g.created_at,
          updated_at: g.updated_at,
          published_at: g.published_at,
        }
      })
    }
  } else {
    const supabase = await createClient()
    const [paymentsRes, giftsRes] = await Promise.all([
      supabase.rpc('admin_list_payments'),
      supabase.rpc('admin_list_gifts'),
    ])

    if (paymentsRes.error) {
      if (paymentsRes.error.code === '42501') {
        needsSessionRefresh = true
      } else {
        loadError = 'Não foi possível carregar os pagamentos neste momento.'
      }
    } else {
      rows = (paymentsRes.data ?? []) as AdminPaymentRow[]
    }

    if (giftsRes.error) {
      giftsMigrationNeeded = true
      // Graceful fallback: derive unique gifts from payments so the Presentes tab is immediately useful
      const seen = new Set<string>()
      for (const r of rows) {
        if (seen.has(r.gift_id)) continue
        seen.add(r.gift_id)
        giftRows.push({
          id: r.gift_id,
          slug: r.gift_slug,
          template_slug: r.package_slug,
          package_slug: r.package_slug,
          status: (r.gift_status === 'published' || r.gift_status === 'pending_payment' ? r.gift_status : 'draft') as GiftStatus,
          title: r.gift_title,
          recipient_name: '',
          sender_name: r.phone,
          created_at: r.created_at,
          updated_at: r.created_at,
          published_at: r.confirmed_at,
        })
      }
    } else {
      giftRows = (giftsRes.data ?? []) as AdminGiftRow[]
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
          <div className="flex items-center gap-2 sm:gap-3">
            <AdminRefreshButton />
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
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Painel administrativo</p>
          <h1 className="font-serif text-4xl font-semibold text-primary">
            {activeView === 'presentes' ? 'Gestão de presentes' : 'Aprovação e-Mola e Millennium bim'}
          </h1>
          <p className="text-sm text-muted-foreground">
            Confirma as transferências recebidas (e-Mola <strong>{paymentAccounts.emola.number}</strong> · BIM{' '}
            <strong>{paymentAccounts.bim.number}</strong>), edita ou apaga qualquer presente.
          </p>
        </div>

        {apagado === '1' && (
          <div role="status" className="flex items-center gap-2 rounded-2xl border border-primary/20 bg-secondary/70 px-4 py-3 text-sm text-primary">
            <CheckCircle2 className="size-4 shrink-0" />
            Presente apagado com sucesso.
          </div>
        )}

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

        {/* Main view switcher: Pagamentos vs Presentes */}
        <nav aria-label="Secções do painel admin" className="flex flex-wrap gap-2 border-b border-border pb-4">
          <Link
            href="/admin"
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 py-2 text-sm font-semibold transition ${
              activeView === 'pagamentos'
                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                : 'border-border bg-card text-foreground hover:border-primary hover:bg-secondary'
            }`}
          >
            Pagamentos
            <span className={`rounded-full px-2 py-0.5 text-xs ${activeView === 'pagamentos' ? 'bg-primary-foreground/15' : 'bg-muted'}`}>
              {rows.length}
            </span>
          </Link>
          <Link
            href="/admin?vista=presentes"
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 py-2 text-sm font-semibold transition ${
              activeView === 'presentes'
                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                : 'border-border bg-card text-foreground hover:border-primary hover:bg-secondary'
            }`}
          >
            Presentes
            <span className={`rounded-full px-2 py-0.5 text-xs ${activeView === 'presentes' ? 'bg-primary-foreground/15' : 'bg-muted'}`}>
              {giftRows.length}
            </span>
          </Link>
        </nav>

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

        {activeView === 'pagamentos' ? (
          <>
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
                      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                        activeStatus === tab.value
                          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                          : 'border-border bg-card text-foreground hover:border-primary hover:bg-secondary'
                      }`}
                    >
                      {tab.label}
                      <span className={`rounded-full px-2 py-0.5 text-xs ${activeStatus === tab.value ? 'bg-primary-foreground/15' : 'bg-muted'}`}>
                        {tab.count}
                      </span>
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
                            {row.music_request && (
                              <div className="mt-2 rounded-xl border border-primary/15 bg-secondary/40 px-3 py-2 text-xs">
                                <span className="font-semibold text-primary">Música pretendida:</span>{' '}
                                <span className="break-all text-foreground">{row.music_request}</span>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <p className="mr-1 font-serif text-2xl font-semibold text-foreground">{formatPrice(row.amount_mzn)}</p>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-9 rounded-full px-3"
                              render={<Link href={`/admin/presentes/${row.gift_id}`} />}
                              nativeButton={false}
                            >
                              <Edit3 className="size-3.5" />
                              Editar
                            </Button>
                            {row.gift_slug && row.gift_status === 'published' && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-9 rounded-full px-3"
                                render={<Link href={`/p/${row.gift_slug}`} target="_blank" />}
                                nativeButton={false}
                              >
                                <ExternalLink className="size-3.5" />
                                Ver
                              </Button>
                            )}
                            <AdminDeleteGiftButton giftId={row.gift_id} giftTitle={row.gift_title} />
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
          </>
        ) : (
          <>
            {giftsMigrationNeeded && <AdminSqlNotice compact />}

            {giftRows.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
                <p className="font-serif text-2xl text-primary">Ainda não existem presentes criados</p>
              </div>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2">
                {giftRows.map((g) => (
                  <li key={g.id} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${giftBadgeClass[g.status]}`}>
                        {statusLabels[g.status]}
                      </span>
                      {g.deleted_by_user && (
                        <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                          Apagado pelo utilizador
                        </span>
                      )}
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                        {g.package_slug}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(g.updated_at).toLocaleDateString('pt-MZ')}
                      </span>
                    </div>
                    <div>
                      <h2 className="line-clamp-1 font-serif text-2xl font-semibold text-primary">{g.title}</h2>
                      <p className="text-xs text-muted-foreground">
                        De <strong className="text-foreground">{g.sender_name || '—'}</strong> para{' '}
                        <strong className="text-foreground">{g.recipient_name || '—'}</strong>
                      </p>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                      <Button
                        size="sm"
                        className="h-9 flex-1 rounded-full px-4"
                        render={<Link href={`/admin/presentes/${g.id}`} />}
                        nativeButton={false}
                      >
                        <Edit3 className="size-3.5" />
                        Editar presente
                      </Button>
                      {g.status === 'published' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-9 rounded-full px-3"
                          render={<Link href={`/p/${g.slug}`} target="_blank" />}
                          nativeButton={false}
                        >
                          <ExternalLink className="size-3.5" />
                          Ver
                        </Button>
                      )}
                      <AdminDeleteGiftButton giftId={g.id} giftTitle={g.title} />
                    </div>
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
