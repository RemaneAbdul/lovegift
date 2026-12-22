import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LogOut, ShieldCheck } from 'lucide-react'
import { SiteHeader } from '@/components/layout/site-header'
import { Button } from '@/components/ui/button'
import { getCurrentUser, isAdminUser } from '@/lib/auth'
import { signOut } from '@/lib/gifts/actions'

export default async function ContaLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/conta')

  const isAdmin = isAdminUser(user)
  const displayName = (user.user_metadata?.name as string | undefined) || user.email

  return (
    <div className="min-h-svh bg-background">
      <SiteHeader initialAuthenticated showAdmin={isAdmin} />
      <div className="border-b border-border/60 bg-muted/40">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <p className="text-sm text-muted-foreground">
            Sessão iniciada como <strong className="font-semibold text-foreground">{displayName}</strong>
          </p>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Button variant="outline" size="sm" className="rounded-full" render={<Link href="/admin" />} nativeButton={false}>
                <ShieldCheck className="size-4" aria-hidden="true" />
                Painel Admin
              </Button>
            )}
            <form action={signOut}>
              <Button type="submit" variant="ghost" size="sm" className="rounded-full">
                <LogOut className="size-4" aria-hidden="true" />
                Sair
              </Button>
            </form>
          </div>
        </div>
      </div>
      <main className="mx-auto max-w-6xl px-4 py-10 md:px-6">{children}</main>
    </div>
  )
}
