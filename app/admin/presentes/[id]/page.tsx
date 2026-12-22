import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, ExternalLink, LogOut, ShieldCheck } from 'lucide-react'
import { z } from 'zod'
import { AdminDeleteGiftButton } from '@/components/admin/admin-delete-gift-button'
import { AdminGiftEditor } from '@/components/admin/admin-gift-editor'
import { Button } from '@/components/ui/button'
import { getCurrentUser, isAdminUser } from '@/lib/auth'
import { adminSignOut } from '@/lib/gifts/actions'
import { statusLabels } from '@/lib/gifts/schema'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import type { GiftRecord } from '@/types/gift'

export const metadata: Metadata = {
  title: 'Editar presente · Admin',
  robots: { index: false, follow: false },
}

export default async function AdminEditGiftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()

  const user = await getCurrentUser()
  if (!user) redirect('/admin/login')
  if (!isAdminUser(user)) redirect('/admin/login?erro=acesso')

  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  let gift: GiftRecord | null = null
  let migrationNeeded = false

  if (hasServiceRole) {
    const admin = createAdminClient()
    const { data } = await admin
      .from('gifts')
      .select('id, user_id, slug, template_slug, package_slug, status, content, created_at, updated_at, published_at')
      .eq('id', id)
      .maybeSingle()
    gift = (data ?? null) as GiftRecord | null
  } else {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('admin_get_gift', { p_gift_id: id })
    if (error) {
      migrationNeeded = true
    } else {
      gift = (data ?? null) as GiftRecord | null
    }
  }

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-40 border-b border-primary/15 bg-primary text-primary-foreground">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="size-5 text-gold" aria-hidden="true" />
            <span className="font-serif text-xl font-semibold tracking-wide">LOVEGIFT Admin</span>
          </div>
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
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Link
              href="/admin?vista=presentes"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
            >
              <ArrowLeft className="size-4" />
              Voltar ao painel admin
            </Link>
            <h1 className="font-serif text-3xl font-semibold text-primary sm:text-4xl">
              {gift?.content?.title || 'Editar presente'}
            </h1>
            {gift && (
              <p className="text-xs text-muted-foreground">
                Pacote: <strong className="text-foreground">{gift.package_slug}</strong>
                {' · '}Estado: <strong className="text-foreground">{statusLabels[gift.status]}</strong>
                {' · '}Slug: <strong className="font-mono text-foreground">{gift.slug}</strong>
              </p>
            )}
          </div>

          {gift && (
            <div className="flex flex-wrap items-center gap-2">
              {gift.status === 'published' && (
                <Button variant="outline" size="sm" className="h-10 rounded-full px-4" render={<Link href={`/p/${gift.slug}`} target="_blank" />} nativeButton={false}>
                  <ExternalLink className="size-4" />
                  Abrir presente
                </Button>
              )}
              <AdminDeleteGiftButton giftId={gift.id} giftTitle={gift.content?.title} compact={false} />
            </div>
          )}
        </div>

        {migrationNeeded && (
          <div className="rounded-2xl border border-gold/50 bg-gold/10 p-5 text-sm text-foreground">
            Executa uma vez o ficheiro{' '}
            <code className="font-mono text-xs">supabase/migrations/20261222_admin_manage_gifts.sql</code> no SQL
            Editor do Supabase (ou configura <code>SUPABASE_SERVICE_ROLE_KEY</code> na Vercel) para editar e apagar
            presentes pelo painel admin.
          </div>
        )}

        {!migrationNeeded && !gift && (
          <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
            <p className="font-serif text-2xl text-primary">Presente não encontrado</p>
          </div>
        )}

        {gift && <AdminGiftEditor gift={gift} />}
      </main>
    </div>
  )
}
