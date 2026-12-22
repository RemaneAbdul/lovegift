'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { packages } from '@/config/packages'
import { getTemplate } from '@/config/templates'
import { getDemoContent } from '@/config/demo-gifts'
import { getSafeNextPath, isAdminUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  bimSenderSchema,
  giftContentSchema,
  giftPhotosArraySchema,
  loginSchema,
  mzPhoneSchema,
  packageSlugSchema,
  paymentProviderSchema,
  providerRefSchema,
  signupSchema,
} from './schema'

export type ActionState = { error?: string; ok?: string } | undefined

async function requireUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  return { supabase, user }
}

function buildContaRedirect(modelo?: string, pacote?: string) {
  const params = new URLSearchParams()
  if (modelo && getTemplate(modelo)) params.set('modelo', modelo)
  if (pacote && packageSlugSchema.safeParse(pacote).success) params.set('pacote', pacote)
  const qs = params.toString()
  return qs ? `/conta?${qs}` : '/conta'
}

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' }

  const next = getSafeNextPath(
    String(formData.get('next') ?? ''),
    buildContaRedirect(String(formData.get('modelo') ?? ''), String(formData.get('pacote') ?? '')),
  )

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error) {
    return { error: 'Email ou palavra-passe incorretos.' }
  }

  revalidatePath('/', 'layout')
  redirect(next)
}

export async function signUp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signupSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' }

  const modelo = String(formData.get('modelo') ?? '')
  const pacote = String(formData.get('pacote') ?? '')
  const target = buildContaRedirect(modelo, pacote)
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { name: parsed.data.name },
    },
  })

  if (error) {
    const message = error.message.toLowerCase()
    if (message.includes('already registered') || message.includes('user already registered')) {
      return { error: 'Este email já tem uma conta. Tenta iniciar sessão.' }
    }
    console.error('[LOVEGIFT] Falha no registo Supabase:', {
      status: error.status,
      code: error.code,
      message: error.message,
    })
    return { error: 'Não foi possível criar a conta. Verifica os dados e tenta novamente.' }
  }

  // With email confirmation disabled, signUp normally returns a session.
  // Some Auth configurations may create the user but omit the session; try
  // signing in immediately so the new account is never left on the signup form.
  if (!data.session && data.user) {
    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    })
    if (loginData.session) {
      revalidatePath('/', 'layout')
      redirect(target)
    }
    console.error('[LOVEGIFT] Conta criada sem sessão imediata:', {
      code: loginError?.code,
      message: loginError?.message,
    })
    return {
      error: 'A conta foi criada, mas não foi possível iniciar a sessão automaticamente. Confirma que a opção "Confirmar e-mail" está desactivada no Supabase e tenta iniciar sessão.',
    }
  }

  if (data.session) {
    revalidatePath('/', 'layout')
    redirect(target)
  }

  return { error: 'Não foi possível iniciar a sessão após criar a conta. Tenta iniciar sessão.' }
}

export async function createGift(formData: FormData) {
  const { supabase, user } = await requireUser()
  const template = getTemplate(String(formData.get('template') ?? ''))
  const selectedPackage = packageSlugSchema.safeParse(formData.get('package') ?? 'basico')
  if (!template || !selectedPackage.success) redirect('/conta?erro=modelo')
  const packageSlug = selectedPackage.data

  // 1 gift per payment: block creating a new draft while an unpaid gift exists
  const { data: unpaid } = await supabase
    .from('gifts')
    .select('id')
    .eq('user_id', user.id)
    .in('status', ['draft', 'pending_payment'])
    .limit(1)
    .maybeSingle()

  if (unpaid) {
    redirect('/conta?erro=pendente')
  }

  const demo = getDemoContent(template.categorySlug)
  const { photos: _photos, ...starter } = demo

  const { data, error } = await supabase
    .from('gifts')
    .insert({ template_slug: template.slug, package_slug: packageSlug, content: { ...starter, photos: [] } })
    .select('id')
    .single()

  if (error || !data) redirect('/conta?erro=criar')
  revalidatePath('/conta')
  redirect(`/conta/presentes/${data.id}`)
}

export async function updateGiftContent(
  giftId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) return { error: 'Presente inválido.' }

  const rawPhotos = String(formData.get('photosJson') ?? '[]')
  let parsedPhotosJson: unknown = []
  try {
    parsedPhotosJson = JSON.parse(rawPhotos)
  } catch {
    return { error: 'Lista de fotografias inválida.' }
  }

  const photosResult = giftPhotosArraySchema.safeParse(parsedPhotosJson)
  if (!photosResult.success) {
    return { error: 'Uma ou mais fotografias são inválidas.' }
  }

  const parsed = giftContentSchema.safeParse({
    senderName: formData.get('senderName'),
    recipientName: formData.get('recipientName'),
    title: formData.get('title'),
    openingMessage: formData.get('openingMessage'),
    letter: formData.get('letter'),
    signature: formData.get('signature'),
    closingMessage: formData.get('closingMessage'),
    musicUrl: formData.get('musicUrl') ?? '',
    videos: (() => { try { return JSON.parse(String(formData.get('videosJson') ?? '[]')) } catch { return [] } })(),
    specialDate: formData.get('specialDate') ?? '',
    counterLabel: formData.get('counterLabel') ?? '',
    counterMode: formData.get('counterMode') || undefined,
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' }

  const { data: gift } = await supabase
    .from('gifts')
    .select('id, user_id, slug, package_slug')
    .eq('id', giftId)
    .single()
  if (!gift || gift.user_id !== user.id) return { error: 'Presente não encontrado.' }

  const pkg = packages.find((p) => p.slug === gift.package_slug)
  const maxPhotos = pkg?.limits.maxPhotos ?? 5
  const videos = Array.isArray(parsed.data.videos) ? parsed.data.videos : []
  const maxVideos = pkg?.limits.maxVideos ?? 0
  if (videos.length > maxVideos) return { error: `O teu pacote permite no máximo ${maxVideos} vídeos.` }
  if (photosResult.data.length > maxPhotos) {
    return { error: `O teu pacote permite no máximo ${maxPhotos} fotografias.` }
  }

  const { error } = await supabase
    .from('gifts')
    .update({
      content: {
        ...parsed.data,
        photos: photosResult.data,
      },
    })
    .eq('id', giftId)

  if (error) return { error: 'Não foi possível guardar. Tenta novamente.' }

  if (musicRequest) {
    const currentContent = (giftForMusic.content && typeof giftForMusic.content === 'object'
      ? giftForMusic.content
      : {}) as Record<string, unknown>
    const { error: musicSaveError } = await supabase
      .from('gifts')
      .update({ content: { ...currentContent, musicRequest } })
      .eq('id', giftId)
    if (musicSaveError) {
      console.error('[LOVEGIFT] Não foi possível guardar a música pretendida:', musicSaveError.message)
    }
  }

  revalidatePath(`/conta/presentes/${giftId}`)
  revalidatePath(`/conta/presentes/${giftId}/preview`)
  revalidatePath(`/p/${gift.slug}`)
  return { ok: 'Alterações guardadas com sucesso.' }
}

export async function saveGiftPhotos(
  giftId: string,
  photos: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { supabase, user } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) return { ok: false, error: 'Presente inválido.' }

  const photosResult = giftPhotosArraySchema.safeParse(photos)
  if (!photosResult.success) {
    return { ok: false, error: 'Uma ou mais fotografias são inválidas.' }
  }

  const { data: gift } = await supabase
    .from('gifts')
    .select('id, user_id, slug, package_slug, content')
    .eq('id', giftId)
    .single()
  if (!gift || gift.user_id !== user.id) return { ok: false, error: 'Presente não encontrado.' }

  const pkg = packages.find((p) => p.slug === gift.package_slug)
  const maxPhotos = pkg?.limits.maxPhotos ?? 5
  if (photosResult.data.length > maxPhotos) {
    return { ok: false, error: `O teu pacote permite no máximo ${maxPhotos} fotografias.` }
  }

  const currentContent = (gift.content && typeof gift.content === 'object' ? gift.content : {}) as Record<
    string,
    unknown
  >

  const { error } = await supabase
    .from('gifts')
    .update({
      content: {
        ...currentContent,
        photos: photosResult.data,
      },
    })
    .eq('id', giftId)

  if (error) return { ok: false, error: 'Não foi possível guardar as fotografias.' }

  revalidatePath(`/conta/presentes/${giftId}`)
  revalidatePath(`/conta/presentes/${giftId}/preview`)
  revalidatePath(`/p/${gift.slug}`)
  return { ok: true }
}

export async function adminSignIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error || !data.user) {
    return { error: 'Email ou palavra-passe incorretos.' }
  }

  if (!isAdminUser(data.user)) {
    await supabase.auth.signOut()
    return { error: 'Esta conta não tem permissão para aceder ao painel de administração.' }
  }

  revalidatePath('/admin', 'layout')
  redirect('/admin')
}

export async function adminSignOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/admin', 'layout')
  redirect('/admin/login')
}

export async function deleteGift(giftId: string) {
  const { supabase } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) redirect('/conta')
  await supabase.from('gifts').delete().eq('id', giftId)
  revalidatePath('/conta')
  redirect('/conta?apagado=1')
}

/**
 * Creates (or updates) the pending payment for a gift via the hardened
 * `request_checkout` RPC. The amount is always computed server-side inside
 * Postgres from the gift's package_slug.
 */
export async function startCheckout(
  giftId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) return { error: 'Presente inválido.' }

  const musicRequest = String(formData.get('musicRequest') ?? '').trim().slice(0, 500)
  const { data: giftForMusic } = await supabase
    .from('gifts')
    .select('id, user_id, content')
    .eq('id', giftId)
    .single()
  if (!giftForMusic || giftForMusic.user_id !== (await supabase.auth.getUser()).data.user?.id) {
    return { error: 'Presente não encontrado.' }
  }

  const provider = paymentProviderSchema.safeParse(formData.get('provider'))
  const rawContact = String(formData.get('phone') ?? '')
  const ref = providerRefSchema.safeParse(String(formData.get('providerRef') ?? ''))

  if (!provider.success) return { error: 'Escolhe e-Mola ou Millennium bim.' }

  let validatedContact = ''
  if (provider.data === 'emola') {
    const phone = mzPhoneSchema.safeParse(rawContact)
    if (!phone.success) return { error: 'Número e-Mola inválido (ex.: 87 123 4567).' }
    validatedContact = phone.data
  } else {
    const sender = bimSenderSchema.safeParse(rawContact)
    if (!sender.success) return { error: 'Indica o nome do titular ou número da conta/telefone BIM.' }
    validatedContact = sender.data
  }

  if (!ref.success) return { error: ref.error.issues[0]?.message ?? 'Referência inválida.' }

  const { data, error } = await supabase.rpc('request_checkout', {
    p_gift_id: giftId,
    p_provider: provider.data,
    p_phone: validatedContact,
    p_provider_ref: ref.data ?? null,
  })

  if (error || !data || data.ok !== true) {
    const code = data?.error
    if (code === 'already_published') return { error: 'Este presente já está pago e publicado.' }
    if (code === 'gift_not_found') return { error: 'Presente não encontrado.' }
    if (code === 'invalid_phone') return { error: 'Número e-Mola inválido (ex.: 87 123 4567).' }
    if (code === 'invalid_contact') return { error: 'Indica o nome do titular ou conta/telefone BIM.' }
    if (code === 'duplicate_ref') {
      return { error: 'Esta referência já foi usada noutro presente. Cada pagamento dá direito a 1 presente.' }
    }
    return { error: 'Não foi possível registar a transferência. Tenta novamente.' }
  }

  revalidatePath(`/conta/presentes/${giftId}`)
  revalidatePath('/conta')
  revalidatePath('/admin')

  const label = provider.data === 'emola' ? 'e-Mola' : 'Millennium bim'
  const target = provider.data === 'emola' ? '877433813' : '400435110'
  return {
    ok: ref.data
      ? `Transferência ${label} registada (ref. ${ref.data}) para ${target}. Assim que confirmarmos a receção, o teu presente será publicado!`
      : `Pedido ${label} registado (${data.amount_mzn} MT). Transfere para ${target} e adiciona a referência do comprovativo para validação rápida.`,
  }
}

export async function adminConfirmPayment(
  paymentId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireUser()
  if (!isAdminUser(user)) return { error: 'Acesso reservado ao administrador.' }
  if (!z.uuid().safeParse(paymentId).success) return { error: 'Pagamento inválido.' }

  const ref = providerRefSchema.safeParse(String(formData.get('providerRef') ?? ''))
  if (!ref.success) return { error: 'Referência inválida.' }

  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  const result = hasServiceRole
    ? await createAdminClient().rpc('confirm_payment', {
        p_payment_id: paymentId,
        p_provider_ref: ref.data ?? null,
      })
    : await supabase.rpc('admin_confirm_payment', {
        p_payment_id: paymentId,
        p_provider_ref: ref.data ?? null,
      })

  if (result.error || !result.data || result.data.ok !== true) {
    return { error: 'Não foi possível confirmar (verifica se o utilizador tem papel admin ou SUPABASE_SERVICE_ROLE_KEY).' }
  }

  revalidatePath('/admin')
  revalidatePath('/conta')
  return { ok: 'Pagamento confirmado e presente publicado!' }
}

export async function adminRejectPayment(
  paymentId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireUser()
  if (!isAdminUser(user)) return { error: 'Acesso reservado ao administrador.' }
  if (!z.uuid().safeParse(paymentId).success) return { error: 'Pagamento inválido.' }

  const notes = String(formData.get('notes') ?? '').trim().slice(0, 200) || 'Referência não encontrada.'

  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  const result = hasServiceRole
    ? await createAdminClient().rpc('reject_payment', {
        p_payment_id: paymentId,
        p_notes: notes,
      })
    : await supabase.rpc('admin_reject_payment', {
        p_payment_id: paymentId,
        p_notes: notes,
      })

  if (result.error || !result.data || result.data.ok !== true) {
    return { error: 'Não foi possível recusar o pagamento.' }
  }

  revalidatePath('/admin')
  revalidatePath('/conta')
  return { ok: 'Pagamento recusado e presente devolvido a rascunho.' }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}
