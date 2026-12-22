'use client'

import { useFormStatus } from 'react-dom'
import { Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createGift } from '@/lib/gifts/actions'

type TemplateOption = { slug: string; name: string }
type PackageOption = { slug: string; label: string }

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending || disabled} className="h-11 rounded-full px-6 text-sm font-semibold">
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Plus className="size-4" aria-hidden="true" />
      )}
      {pending ? 'A criar...' : 'Criar presente'}
    </Button>
  )
}

export function CreateGiftForm({
  templates,
  packages,
  defaultTemplate,
  defaultPackage,
  blockedByUnpaid,
}: {
  templates: TemplateOption[]
  packages: PackageOption[]
  defaultTemplate: string
  defaultPackage: string
  blockedByUnpaid: boolean
}) {
  return (
    <form action={createGift} className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Modelo
        <select
          name="template"
          defaultValue={defaultTemplate}
          disabled={blockedByUnpaid}
          className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-accent focus:ring-3 focus:ring-ring/25 disabled:opacity-60"
        >
          {templates.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Pacote
        <select
          name="package"
          defaultValue={defaultPackage}
          disabled={blockedByUnpaid}
          className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-accent focus:ring-3 focus:ring-ring/25 disabled:opacity-60"
        >
          {packages.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      <SubmitButton disabled={blockedByUnpaid} />
    </form>
  )
}
