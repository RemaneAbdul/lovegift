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
  giftCoupleStorySchema,
  giftCustomizationSchema,
  giftEventInfoSchema,
  giftMusicSchema,
  giftPhotosArraySchema,
  giftVideosArraySchema,
  loginSchema,
  mzPhoneSchema,
  packageSlugSchema,
  paymentProviderSchema,
  providerRefSchema,
  signupSchema,
  weddingRsvpSchema,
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

function safeJsonParse(raw: FormDataEntryValue | null, fallback: unknown) {
  if (typeof raw !== 'string' || !raw.trim()) return fallback
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export async function createGift(formData: FormData) {
  const { supabase, user } = await requireUser()
  const template = getTemplate(String(formData.get('template') ?? ''))
  const selectedPackage = packageSlugSchema.safeParse(formData.get('package') ?? 'basico')
  if (!template || !selectedPackage.success) redirect('/conta?erro=modelo')
  const packageSlug = selectedPackage.data

  // 1 gift per payment: block creating a new draft while an active unpaid gift exists (ignore user-deleted ones)
  const { data: unpaidRows } = await supabase
    .from('gifts')
    .select('id, content')
    .eq('user_id', user.id)
    .in('status', ['draft', 'pending_payment'])
    .limit(10)

  const unpaid = (unpaidRows ?? []).find(
    (row) => !(row.content && typeof row.content === 'object' && (row.content as { deletedByUser?: boolean }).deletedByUser),
  )

  if (unpaid) {
    redirect('/conta?erro=pendente')
  }

  const demo = getDemoContent(packageSlug === 'wedding' ? 'wedding' : template.categorySlug)
  const { photos: _photos, videos: _videos, ...starter } = demo

  const { data, error } = await supabase
    .from('gifts')
    .insert({
      template_slug: template.slug,
      package_slug: packageSlug,
      content: {
        ...starter,
        photos: [],
        videos: [],
        rsvpEnabled: packageSlug === 'wedding',
      },
    })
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

  const { data: gift } = await supabase
    .from('gifts')
    .select('id, user_id, slug, package_slug, content')
    .eq('id', giftId)
    .single()
  if (!gift || gift.user_id !== user.id) return { error: 'Presente não encontrado.' }

  const currentContent = (gift.content && typeof gift.content === 'object' ? gift.content : {}) as Record<
    string,
    unknown
  >

  const parsed = giftContentSchema.safeParse({
    senderName: formData.get('senderName'),
    recipientName: formData.get('recipientName'),
    title: formData.get('title'),
    openingMessage: formData.get('openingMessage'),
    letter: formData.get('letter'),
    signature: formData.get('signature'),
    closingMessage: formData.get('closingMessage'),
    musicUrl: formData.get('musicUrl') ?? currentContent.musicUrl ?? '',
    specialDate: formData.get('specialDate') ?? '',
    counterLabel: formData.get('counterLabel') ?? '',
    counterMode: formData.get('counterMode') || undefined,
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' }

  const pkg = packages.find((p) => p.slug === gift.package_slug)
  const maxPhotos = pkg?.limits.maxPhotos ?? 5
  const maxVideos = pkg?.limits.maxVideos ?? 0

  const photosResult = giftPhotosArraySchema.safeParse(
    safeJsonParse(formData.get('photosJson'), currentContent.photos ?? []),
  )
  if (!photosResult.success) return { error: 'Uma ou mais fotografias são inválidas.' }
  if (photosResult.data.length > maxPhotos) {
    return { error: `O teu pacote permite no máximo ${maxPhotos} fotografias.` }
  }

  let nextVideos = Array.isArray(currentContent.videos) ? currentContent.videos : []
  if (formData.has('videosJson')) {
    const videosResult = giftVideosArraySchema.safeParse(safeJsonParse(formData.get('videosJson'), []))
    if (!videosResult.success) return { error: 'Um ou mais vídeos são inválidos.' }
    if (videosResult.data.length > maxVideos) {
      return { error: `O teu pacote permite no máximo ${maxVideos} vídeos.` }
    }
    nextVideos = videosResult.data
  }

  let nextMusic = currentContent.music
  if (formData.has('musicJson')) {
    const musicResult = giftMusicSchema.safeParse(safeJsonParse(formData.get('musicJson'), { mode: 'none' }))
    if (!musicResult.success) {
      return { error: musicResult.error.issues[0]?.message ?? 'Configuração de música inválida.' }
    }
    nextMusic = musicResult.data
  }

  let nextCustomization = currentContent.customization
  if (formData.has('customizationJson')) {
    const customResult = giftCustomizationSchema.safeParse(safeJsonParse(formData.get('customizationJson'), {}))
    if (!customResult.success) {
      return { error: customResult.error.issues[0]?.message ?? 'Personalização visual inválida.' }
    }
    nextCustomization = customResult.data
  }

  let nextCoupleStory = currentContent.coupleStory
  if (formData.has('coupleStoryJson')) {
    const storyResult = giftCoupleStorySchema.safeParse(safeJsonParse(formData.get('coupleStoryJson'), {}))
    if (!storyResult.success) {
      return { error: storyResult.error.issues[0]?.message ?? 'História do casal inválida.' }
    }
    nextCoupleStory = storyResult.data
  }

  let nextEventInfo = currentContent.eventInfo
  if (formData.has('eventInfoJson')) {
    const eventResult = giftEventInfoSchema.safeParse(safeJsonParse(formData.get('eventInfoJson'), {}))
    if (!eventResult.success) {
      return { error: eventResult.error.issues[0]?.message ?? 'Informações do evento inválidas.' }
    }
    nextEventInfo = eventResult.data
  }

  const nextRsvpEnabled = formData.has('rsvpEnabled')
    ? formData.get('rsvpEnabled') === 'true' || formData.get('rsvpEnabled') === 'on'
    : Boolean(currentContent.rsvpEnabled ?? gift.package_slug === 'wedding')

  const { error } = await supabase
    .from('gifts')
    .update({
      content: {
        ...currentContent,
        ...parsed.data,
        photos: photosResult.data,
        videos: nextVideos,
        music: nextMusic,
        customization: nextCustomization,
        coupleStory: nextCoupleStory,
        eventInfo: nextEventInfo,
        rsvpEnabled: nextRsvpEnabled,
      },
    })
    .eq('id', giftId)

  if (error) return { error: 'Não foi possível guardar. Tenta novamente.' }

  revalidatePath(`/conta/presentes/${giftId}`)
  revalidatePath(`/conta/presentes/${giftId}/preview`)
  revalidatePath(`/p/${gift.slug}`)
  return { ok: 'Alterações guardadas com sucesso.' }
}

export async function saveGiftVideos(
  giftId: string,
  videos: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { supabase, user } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) return { ok: false, error: 'Presente inválido.' }

  const videosResult = giftVideosArraySchema.safeParse(videos)
  if (!videosResult.success) {
    return { ok: false, error: 'Um ou mais vídeos são inválidos.' }
  }

  const { data: gift } = await supabase
    .from('gifts')
    .select('id, user_id, slug, package_slug, content')
    .eq('id', giftId)
    .single()
  if (!gift || gift.user_id !== user.id) return { ok: false, error: 'Presente não encontrado.' }

  const pkg = packages.find((p) => p.slug === gift.package_slug)
  const maxVideos = pkg?.limits.maxVideos ?? 0
  if (videosResult.data.length > maxVideos) {
    return { ok: false, error: `O teu pacote permite no máximo ${maxVideos} vídeos.` }
  }

  const currentContent = (gift.content && typeof gift.content === 'object' ? gift.content : {}) as Record<
    string,
    unknown
  >

  const { error } = await supabase
    .from('gifts')
    .update({ content: { ...currentContent, videos: videosResult.data } })
    .eq('id', giftId)

  if (error) return { ok: false, error: 'Não foi possível guardar os vídeos.' }

  revalidatePath(`/conta/presentes/${giftId}`)
  revalidatePath(`/conta/presentes/${giftId}/preview`)
  revalidatePath(`/p/${gift.slug}`)
  return { ok: true }
}

export async function saveGiftMusic(
  giftId: string,
  music: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { supabase, user } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) return { ok: false, error: 'Presente inválido.' }

  const musicResult = giftMusicSchema.safeParse(music)
  if (!musicResult.success) {
    return { ok: false, error: musicResult.error.issues[0]?.message ?? 'Música inválida.' }
  }

  const { data: gift } = await supabase
    .from('gifts')
    .select('id, user_id, slug, content')
    .eq('id', giftId)
    .single()
  if (!gift || gift.user_id !== user.id) return { ok: false, error: 'Presente não encontrado.' }

  const currentContent = (gift.content && typeof gift.content === 'object' ? gift.content : {}) as Record<
    string,
    unknown
  >

  const { error } = await supabase
    .from('gifts')
    .update({ content: { ...currentContent, music: musicResult.data } })
    .eq('id', giftId)

  if (error) return { ok: false, error: 'Não foi possível guardar a música.' }

  revalidatePath(`/conta/presentes/${giftId}`)
  revalidatePath(`/conta/presentes/${giftId}/preview`)
  revalidatePath(`/p/${gift.slug}`)
  return { ok: true }
}

export async function changeGiftTemplate(
  giftId: string,
  templateSlug: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { supabase, user } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) return { ok: false, error: 'Presente inválido.' }

  const template = getTemplate(templateSlug)
  if (!template) return { ok: false, error: 'Modelo inválido.' }

  const { data: gift } = await supabase
    .from('gifts')
    .select('id, user_id, slug')
    .eq('id', giftId)
    .single()
  if (!gift || gift.user_id !== user.id) return { ok: false, error: 'Presente não encontrado.' }

  const { error } = await supabase
    .from('gifts')
    .update({ template_slug: template.slug })
    .eq('id', giftId)

  if (error) return { ok: false, error: 'Não foi possível alterar o modelo.' }

  revalidatePath(`/conta/presentes/${giftId}`)
  revalidatePath(`/conta/presentes/${giftId}/preview`)
  revalidatePath(`/p/${gift.slug}`)
  return { ok: true }
}

export async function submitWeddingRsvp(
  giftSlug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!/^[a-z0-9-]{4,40}$/i.test(giftSlug)) return { error: 'Convite inválido.' }

  const parsed = weddingRsvpSchema.safeParse({
    guestName: formData.get('guestName'),
    attending: formData.get('attending') === 'yes',
    companions: formData.get('attending') === 'yes' ? formData.get('companions') ?? 0 : 0,
    message: formData.get('message') ?? '',
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' }

  const supabase = await createClient()
  const { data: gift } = await supabase
    .from('gifts')
    .select('id, slug, status, package_slug, content')
    .eq('slug', giftSlug)
    .eq('status', 'published')
    .in('package_slug', ['wedding', 'premium'])
    .maybeSingle()

  if (!gift) return { error: 'Este convite não está disponível para confirmação de presença.' }

  const giftContent = (gift.content && typeof gift.content === 'object' ? gift.content : {}) as {
    deletedByUser?: boolean
    eventInfo?: { maxGuestsPerInvite?: number; lockCompanions?: boolean }
  }
  if (giftContent.deletedByUser) {
    return { error: 'Este convite já não está disponível.' }
  }

  // Enforce owner-defined guest limit on the server so guests cannot pick extra companions
  const eventInfo = giftContent.eventInfo
  const maxGuests = Math.max(1, Math.min(11, Number(eventInfo?.maxGuestsPerInvite ?? 1)))
  const lockCompanions = eventInfo?.lockCompanions !== false && gift.package_slug === 'premium'
    ? true
    : Boolean(eventInfo?.lockCompanions)

  const maxAllowedCompanions = Math.max(0, maxGuests - 1)
  const finalCompanions = parsed.data.attending
    ? lockCompanions
      ? maxAllowedCompanions
      : Math.min(parsed.data.companions, maxAllowedCompanions > 0 ? maxAllowedCompanions : 10)
    : 0

  const { error } = await supabase.from('wedding_rsvps').insert({
    gift_id: gift.id,
    guest_name: parsed.data.guestName,
    attending: parsed.data.attending,
    companions: finalCompanions,
    message: parsed.data.message || null,
  })

  if (error) {
    return { error: 'Não foi possível registar a tua confirmação. Tenta novamente mais tarde.' }
  }

  revalidatePath(`/p/${giftSlug}`)
  const totalPeople = parsed.data.attending ? 1 + finalCompanions : 0
  return {
    ok: parsed.data.attending
      ? `Presença confirmada para ${parsed.data.guestName} (${totalPeople} ${totalPeople === 1 ? 'pessoa' : 'pessoas'}). Até ao grande dia!`
      : `Obrigado por avisares, ${parsed.data.guestName}. Registámos a tua resposta.`,
  }
}

export async function deleteWeddingRsvp(giftId: string, rsvpId: string): Promise<{ ok: boolean }> {
  const { supabase, user } = await requireUser()
  if (!z.uuid().safeParse(giftId).success || !z.uuid().safeParse(rsvpId).success) {
    return { ok: false }
  }

  const { data: gift } = await supabase
    .from('gifts')
    .select('id, user_id')
    .eq('id', giftId)
    .single()
  if (!gift || gift.user_id !== user.id) return { ok: false }

  const { error } = await supabase
    .from('wedding_rsvps')
    .delete()
    .eq('id', rsvpId)
    .eq('gift_id', giftId)

  if (error) return { ok: false }
  revalidatePath(`/conta/presentes/${giftId}`)
  return { ok: true }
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
  const { supabase, user } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) redirect('/conta')

  // Soft-delete for users: hides from /conta and /p/[slug], keeps full record visible in /admin for control
  const { data: gift } = await supabase
    .from('gifts')
    .select('id, user_id, slug, content')
    .eq('id', giftId)
    .single()

  if (gift && gift.user_id === user.id) {
    const currentContent = (gift.content && typeof gift.content === 'object' ? gift.content : {}) as Record<
      string,
      unknown
    >
    await supabase
      .from('gifts')
      .update({
        content: {
          ...currentContent,
          deletedByUser: true,
          deletedByUserAt: new Date().toISOString(),
        },
      })
      .eq('id', giftId)

    revalidatePath(`/p/${gift.slug}`)
  }

  revalidatePath('/conta')
  revalidatePath('/admin')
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
  const { supabase, user } = await requireUser()
  if (!z.uuid().safeParse(giftId).success) return { error: 'Presente inválido.' }

  const musicRequest = String(formData.get('musicRequest') ?? '').trim().slice(0, 500)
  const { data: giftForMusic } = await supabase
    .from('gifts')
    .select('id, user_id, content')
    .eq('id', giftId)
    .single()
  if (!giftForMusic || giftForMusic.user_id !== user.id) {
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

  if (musicRequest) {
    const currentContent = (giftForMusic.content && typeof giftForMusic.content === 'object'
      ? giftForMusic.content
      : {}) as Record<string, unknown>
    await supabase
      .from('gifts')
      .update({ content: { ...currentContent, musicRequest } })
      .eq('id', giftId)
  }

  revalidatePath(`/conta/presentes/${giftId}`)
  revalidatePath('/conta')
  revalidatePath('/admin')

  const label = provider.data === 'emola' ? 'e-Mola' : 'Millennium bim'
  const target = provider.data === 'emola' ? '877433813' : '400435110'
  return {
    ok: ref.data
      ? `Transferência ${label} registada (ref. ${ref.data}) para ${target}. Aguarda pela Actualização — assim que confirmarmos, o presente será publicado!`
      : `Pedido ${label} registado (${data.amount_mzn} MT) para ${target}. Aguarda pela Actualização.`,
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

export async function adminUpdateGift(
  giftId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireUser()
  if (!isAdminUser(user)) return { error: 'Acesso reservado ao administrador.' }
  if (!z.uuid().safeParse(giftId).success) return { error: 'Presente inválido.' }

  const templateSlug = String(formData.get('templateSlug') ?? '')
  const template = getTemplate(templateSlug)
  if (!template) return { error: 'Modelo inválido.' }

  const statusParsed = z.enum(['draft', 'pending_payment', 'published']).safeParse(formData.get('status'))
  if (!statusParsed.success) return { error: 'Estado inválido.' }

  const parsed = giftContentSchema.safeParse({
    senderName: formData.get('senderName'),
    recipientName: formData.get('recipientName'),
    title: formData.get('title'),
    openingMessage: formData.get('openingMessage'),
    letter: formData.get('letter'),
    signature: formData.get('signature'),
    closingMessage: formData.get('closingMessage'),
    musicUrl: formData.get('musicUrl') ?? '',
    specialDate: formData.get('specialDate') ?? '',
    counterLabel: formData.get('counterLabel') ?? '',
    counterMode: formData.get('counterMode') || undefined,
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' }

  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  let existingContent: Record<string, unknown> = {}
  let giftSlug = ''

  if (hasServiceRole) {
    const admin = createAdminClient()
    const { data: existing } = await admin.from('gifts').select('slug, content').eq('id', giftId).single()
    if (!existing) return { error: 'Presente não encontrado.' }
    giftSlug = existing.slug
    existingContent = (existing.content && typeof existing.content === 'object' ? existing.content : {}) as Record<string, unknown>
  } else {
    const { data: existing, error } = await supabase.rpc('admin_get_gift', { p_gift_id: giftId })
    if (error || !existing) {
      return {
        error:
          'Para editar presentes como admin, executa a migração supabase/migrations/20261222_admin_manage_gifts.sql no Supabase ou adiciona SUPABASE_SERVICE_ROLE_KEY na Vercel.',
      }
    }
    giftSlug = String((existing as { slug?: string }).slug ?? '')
    const c = (existing as { content?: unknown }).content
    existingContent = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>
  }

  let nextMusic = existingContent.music
  if (formData.has('musicJson')) {
    const musicRaw = safeJsonParse(formData.get('musicJson'), { mode: 'none' })
    const musicResult = giftMusicSchema.safeParse(musicRaw)
    if (!musicResult.success) {
      return { error: musicResult.error.issues[0]?.message ?? 'Configuração de música inválida.' }
    }
    nextMusic = musicResult.data
  }

  const restoreForUser = formData.get('restoreForUser') === 'true' || formData.get('restoreForUser') === 'on'
  const nextContent: Record<string, unknown> = {
    ...existingContent,
    ...parsed.data,
    music: nextMusic,
  }
  if (restoreForUser) {
    nextContent.deletedByUser = false
    delete nextContent.deletedByUserAt
  }

  if (hasServiceRole) {
    const admin = createAdminClient()
    const updatePayload: Record<string, unknown> = {
      template_slug: template.slug,
      status: statusParsed.data,
      content: nextContent,
    }
    if (statusParsed.data === 'published') {
      updatePayload.published_at = new Date().toISOString()
    }
    const { error } = await admin.from('gifts').update(updatePayload).eq('id', giftId)
    if (error) return { error: 'Não foi possível atualizar o presente.' }
  } else {
    const { data, error } = await supabase.rpc('admin_update_gift', {
      p_gift_id: giftId,
      p_template_slug: template.slug,
      p_status: statusParsed.data,
      p_content: nextContent,
    })
    if (error || !data || data.ok !== true) {
      return { error: 'Não foi possível atualizar o presente.' }
    }
  }

  revalidatePath('/admin')
  revalidatePath(`/admin/presentes/${giftId}`)
  revalidatePath('/conta')
  revalidatePath(`/conta/presentes/${giftId}`)
  if (giftSlug) revalidatePath(`/p/${giftSlug}`)
  return { ok: 'Presente atualizado com sucesso!' }
}

export async function adminDeleteGift(giftId: string) {
  const { supabase, user } = await requireUser()
  if (!isAdminUser(user)) redirect('/admin/login?erro=acesso')
  if (!z.uuid().safeParse(giftId).success) redirect('/admin?vista=presentes')

  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  if (hasServiceRole) {
    const admin = createAdminClient()
    await admin.from('gifts').delete().eq('id', giftId)
  } else {
    await supabase.rpc('admin_delete_gift', { p_gift_id: giftId })
  }

  revalidatePath('/admin')
  revalidatePath('/conta')
  redirect('/admin?vista=presentes&apagado=1')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}
