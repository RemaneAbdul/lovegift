'use client'

import Link from 'next/link'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function ContaError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertCircle className="size-6" aria-hidden="true" />
      </span>
      <h1 className="font-serif text-3xl font-semibold text-primary">Algo correu mal ao carregar</h1>
      <p className="text-sm text-muted-foreground">
        As tuas alterações já guardadas estão seguras. Tenta novamente ou volta à tua conta.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Button onClick={() => reset()} className="rounded-full px-5">
          <RefreshCw className="size-4" aria-hidden="true" />
          Tentar novamente
        </Button>
        <Button variant="outline" className="rounded-full px-5" render={<Link href="/conta" />} nativeButton={false}>
          Voltar à conta
        </Button>
      </div>
    </div>
  )
}
