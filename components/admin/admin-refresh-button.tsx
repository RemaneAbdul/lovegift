'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function AdminRefreshButton() {
  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)

  function handleRefresh() {
    setRefreshing(true)
    router.refresh()
    window.setTimeout(() => setRefreshing(false), 700)
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      disabled={refreshing}
      onClick={handleRefresh}
      className="h-9 rounded-full bg-primary-foreground/15 px-3.5 text-primary-foreground hover:bg-primary-foreground/25"
    >
      <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
      {refreshing ? 'A actualizar...' : 'Actualizar'}
    </Button>
  )
}
