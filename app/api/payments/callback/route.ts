import crypto from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'

const callbackPayloadSchema = z.object({
  paymentId: z.uuid(),
  status: z.enum(['paid', 'failed']),
  providerRef: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(200).optional(),
})

function verifySecret(provided: string | null, expected: string): boolean {
  if (!provided) return false
  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

/**
 * Webhook endpoint for M-Pesa (Vodacom) / e-Mola (Movitel) payment confirmations.
 * Requires `PAYMENT_WEBHOOK_SECRET` (sent as `x-webhook-secret` header) and
 * `SUPABASE_SERVICE_ROLE_KEY` in Vercel environment variables.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 })
  }

  const provided = request.headers.get('x-webhook-secret')
  if (!verifySecret(provided, secret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = callbackPayloadSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload', issues: parsed.error.issues }, { status: 400 })
  }

  const admin = createAdminClient()
  if (parsed.data.status === 'paid') {
    const { data, error } = await admin.rpc('confirm_payment', {
      p_payment_id: parsed.data.paymentId,
      p_provider_ref: parsed.data.providerRef ?? null,
    })
    if (error || !data || data.ok !== true) {
      return NextResponse.json({ error: data?.error ?? error?.message ?? 'Failed' }, { status: 400 })
    }
    return NextResponse.json({ ok: true, result: data })
  }

  const { data, error } = await admin.rpc('reject_payment', {
    p_payment_id: parsed.data.paymentId,
    p_notes: parsed.data.notes ?? 'Pagamento não confirmado pelo fornecedor.',
  })
  if (error || !data || data.ok !== true) {
    return NextResponse.json({ error: data?.error ?? error?.message ?? 'Failed' }, { status: 400 })
  }
  return NextResponse.json({ ok: true, result: data })
}
