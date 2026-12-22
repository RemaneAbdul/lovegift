import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}

export function getSafeNextPath(next: string | null | undefined, fallback = '/conta') {
  if (!next) return fallback
  if (!next.startsWith('/') || next.startsWith('//')) return fallback
  return next
}

export function isAdminUser(user: User | null): boolean {
  if (!user) return false
  if (user.app_metadata?.role === 'admin') return true
  const rawEmails = process.env.ADMIN_EMAILS ?? ''
  if (!rawEmails.trim() || !user.email) return false
  const allowed = rawEmails
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return allowed.includes(user.email.toLowerCase())
}

export async function getCurrentUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) return null
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    return user ?? null
  } catch {
    return null
  }
}
