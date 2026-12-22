import Link from 'next/link'
import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-7', className)}>
      <path
        d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
        className="fill-primary"
      />
      <path d="M12 5v16" className="stroke-gold" strokeWidth="1.6" fill="none" />
      <path d="M3.2 10.5h17.6" className="stroke-gold" strokeWidth="1.6" fill="none" />
      <path
        d="M12 5c-1.2-1.6-3.4-2.1-3.9-.9-.4 1 1.6 1.7 3.9.9Zm0 0c1.2-1.6 3.4-2.1 3.9-.9.4 1-1.6 1.7-3.9.9Z"
        className="fill-gold"
      />
    </svg>
  )
}

export function Logo({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'light' }) {
  return (
    <Link
      href="/"
      className={cn('flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4', className)}
      aria-label="LOVEGIFT — página inicial"
    >
      <LogoMark />
      <span
        className={cn(
          'font-serif text-2xl font-semibold tracking-wide',
          tone === 'light' ? 'text-primary-foreground' : 'text-primary',
        )}
      >
        LOVE<span className="italic text-accent">gift</span>
      </span>
    </Link>
  )
}
