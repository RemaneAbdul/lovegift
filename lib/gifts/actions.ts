'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { packages } from '@/config/packages'
import { getTemplate } from '@/config/templates'
import { getDemoContent } from '@/config/demo-gifts'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { giftContentSchema, mzPhoneSchema } from './schema'

export type ActionState = { error?: string; ok?: string } | undefined

async function requireUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  return { supabase, user }
}

const packageSlugSchema = z.enum(['basico', 'especial', 'premium', 'wedding'])

export async function createGift(formData: FormData) {
  const { supabase } = await requireUser()
  const template = getTemplate(String(formData.get('template') ?? ''))
  const pkg = packageSlugSchema.safeParse(formData.get('package') ?? template?.tier)
  if (!template || !pkg.success) redirect('/conta?erro=modelo')

  const demo = getDemoContent(template.categorySlug)
  const { photos: _photos, ...starter } = demo

  const { data, error } = await supabase
    .from('gifts')
    .insert({ template_slug: template.slug, package_slug: pkg.data, content: { ...starter, photos: [] } })
    .select('id')
    .single()

  if (error || !data) redirect('/conta?erro=criar')
  redirect(`/conta/presentes/${data.id}`)
}

export async function updateGiftContent(giftId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) return { error: 'Presente inválido.' }

  const parsed = giftContentSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' }

  const { error } = await supabase
    .from('gifts')
    .update({ content: { ...parsed.data, photos: [] } })
    .eq('id', giftId)

  if (error) return { error: 'Não foi possível guardar. Tenta novamente.' }
  revalidatePath(`/conta/presentes/${giftId}`)
  return { ok: 'Alterações guardadas.' }
}

export async function deleteGift(giftId: string) {
  const { supabase } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) redirect('/conta')
  await supabase.from('gifts').delete().eq('id', giftId)
  revalidatePath('/conta')
  redirect('/conta')
}

/**
 * Creates (or reuses) the pending payment for a gift. The amount is always
 * derived from server-side package config, never from the client. The gift
 * is only published by `confirm_payment`, which the M-Pesa / e-Mola callback
 * will call after verifying the provider's result.
 */
export async function startCheckout(giftId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) return { error: 'Presente inválido.' }

  const provider = z.enum(['mpesa', 'emola']).safeParse(formData.get('provider'))
  const phone = mzPhoneSchema.safeParse(String(formData.get('phone') ?? ''))
  if (!provider.success) return { error: 'Escolhe M-Pesa ou e-Mola.' }
  if (!phone.success) return { error: 'Número moçambicano inválido (ex.: 84 123 4567).' }

  const { data: gift } = await supabase
    .from('gifts')
    .select('id, user_id, package_slug, status')
    .eq('id', giftId)
    .single()
  if (!gift || gift.user_id !== user.id) return { error: 'Presente não encontrado.' }
  if (gift.status === 'published') return { error: 'Este presente já está pago.' }

  const pkg = packages.find((p) => p.slug === gift.package_slug)
  if (!pkg) return { error: 'Pacote inválido.' }

  const admin = createAdminClient()
  const { data: existing } = await admin
    .from('payments')
    .select('id')
    .eq('gift_id', gift.id)
    .eq('status', 'pending')
    .maybeSingle()

  if (existing) {
    await admin
      .from('payments')
      .update({ provider: provider.data, phone: phone.data })
      .eq('id', existing.id)
      .eq('status', 'pending')
  } else {
    const { error } = await admin.from('payments').insert({
      gift_id: gift.id,
      user_id: user.id,
      provider: provider.data,
      phone: phone.data,
      package_slug: pkg.slug,
      amount_mzn: pkg.price,
    })
    if (error) return { error: 'Não foi possível iniciar o pagamento.' }
  }

  await admin.from('gifts').update({ status: 'pending_payment' }).eq('id', gift.id).eq('status', 'draft')

  revalidatePath(`/conta/presentes/${giftId}`)
  return {
    ok: 'Pedido de pagamento registado. A cobrança automática por M-Pesa/e-Mola será activada assim que o fornecedor estiver ligado.',
  }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}
