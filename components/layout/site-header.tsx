'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { motion, useScroll, useSpring } from 'motion/react'
import { Menu, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { mainNav } from '@/config/site'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { Logo } from './logo'

export function SiteHeader({
  initialAuthenticated,
  showAdmin = false,
}: {
  initialAuthenticated?: boolean
  showAdmin?: boolean
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(initialAuthenticated))
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 })

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (typeof initialAuthenticated === 'boolean') {
      setIsAuthenticated(initialAuthenticated)
      return
    }
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return

    const supabase = createClient()
    let active = true
    supabase.auth.getUser().then(({ data }) => {
      if (active) setIsAuthenticated(Boolean(data.user))
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setIsAuthenticated(Boolean(session?.user))
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [initialAuthenticated])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:h-18 md:px-6">
        <Logo />

        <nav aria-label="Navegação principal" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {mainNav.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'rounded-full px-3.5 py-2 text-sm font-medium transition-colors hover:text-primary',
                      active ? 'bg-secondary text-primary' : 'text-foreground/75',
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {isAuthenticated ? (
            <>
              {showAdmin && (
                <Button variant="ghost" size="sm" render={<Link href="/admin" />} nativeButton={false}>
                  Admin
                </Button>
              )}
              <Button size="sm" className="rounded-full px-4" render={<Link href="/conta" />} nativeButton={false}>
                Minha conta
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" render={<Link href="/login" />} nativeButton={false}>
                Entrar
              </Button>
              <Button size="sm" className="rounded-full px-4" render={<Link href="/registo" />} nativeButton={false}>
                Criar presente
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-full text-primary hover:bg-secondary lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-border bg-background lg:hidden">
          <nav aria-label="Navegação móvel" className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl px-3 py-3 text-base font-medium text-foreground hover:bg-secondary hover:text-primary"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {isAuthenticated ? (
                <>
                  {showAdmin && (
                    <Button variant="outline" className="h-11 rounded-full" render={<Link href="/admin" />} nativeButton={false}>
                      Admin
                    </Button>
                  )}
                  <Button
                    className={cn('h-11 rounded-full', !showAdmin && 'col-span-2')}
                    render={<Link href="/conta" />}
                    nativeButton={false}
                  >
                    Minha conta
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" className="h-11 rounded-full" render={<Link href="/login" />} nativeButton={false}>
                    Entrar
                  </Button>
                  <Button className="h-11 rounded-full" render={<Link href="/registo" />} nativeButton={false}>
                    Criar presente
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}

      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-accent"
        style={{ scaleX: progress }}
      />
    </header>
  )
}
