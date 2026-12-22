export type GiftPhoto = {
  src: string
  caption?: string
}

export type GiftVideo = {
  src: string
  caption?: string
}

export type GiftMusicMode = 'none' | 'library' | 'link' | 'device'

export type GiftMusic = {
  mode: GiftMusicMode
  title?: string
  artist?: string
  trackId?: string
  url?: string
}

export type GiftFontStyle = 'serif' | 'sans' | 'editorial'
export type GiftAnimationStyle = 'classic' | 'romantic' | 'minimal' | 'celebration'
export type GiftGalleryLayout = 'editorial' | 'grid'

export type GiftCustomization = {
  primaryColor?: string
  accentColor?: string
  backgroundColor?: string
  fontStyle?: GiftFontStyle
  animationStyle?: GiftAnimationStyle
  galleryLayout?: GiftGalleryLayout
}

export type GiftTimelineItem = {
  time: string
  title: string
  description?: string
}

export type GiftCoupleStory = {
  howWeMet?: string
  howItStarted?: string
  specialMoments?: string
  messageToGuests?: string
}

export type GiftEventInfo = {
  coupleNames?: string
  weddingDate?: string
  weddingTime?: string
  ceremonyVenue?: string
  receptionVenue?: string
  address?: string
  mapsUrl?: string
  dressCode?: string
  program?: GiftTimelineItem[]
  maxGuestsPerInvite?: number
  lockCompanions?: boolean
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
  music?: GiftMusic
  customization?: GiftCustomization
  coupleStory?: GiftCoupleStory
  eventInfo?: GiftEventInfo
  rsvpEnabled?: boolean
  deletedByUser?: boolean
  deletedByUserAt?: string
}

export type WeddingRsvpRecord = {
  id: string
  gift_id: string
  guest_name: string
  attending: boolean
  companions: number
  message: string | null
  created_at: string
}

export type WeddingRsvpSummary = {
  confirmedResponses: number
  confirmedGuests: number
  declinedResponses: number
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
