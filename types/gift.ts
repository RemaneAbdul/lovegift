export type GiftVideo = { src: string; caption?: string }

export type GiftPhoto = {
  src: string
  caption?: string
}

export type GiftContent = {
  senderName: string
  recipientName: string
  title: string
  openingMessage: string
  letter: string
  signature: string
  closingMessage: string
  musicUrl?: string
  musicRequest?: string
  specialDate?: string
  counterLabel?: string
  counterMode?: 'since' | 'until'
  photos: GiftPhoto[]
  videos?: GiftVideo[]
}

export type GiftStatus = 'draft' | 'pending_payment' | 'published'

export type PackageSlug = 'basico' | 'especial' | 'premium' | 'wedding'

export type PaymentProvider = 'emola' | 'bim' | 'mpesa'

export type PaymentStatus = 'pending' | 'paid' | 'failed'

export type GiftRecord = {
  id: string
  user_id?: string
  slug: string
  template_slug: string
  package_slug: PackageSlug
  status: GiftStatus
  content: GiftContent
  created_at?: string
  updated_at?: string
  published_at: string | null
}

export type PaymentRecord = {
  id: string
  gift_id: string
  user_id?: string
  provider: PaymentProvider
  phone: string
  package_slug: PackageSlug
  amount_mzn: number
  status: PaymentStatus
  provider_ref: string | null
  notes: string | null
  created_at: string
  confirmed_at: string | null
}
