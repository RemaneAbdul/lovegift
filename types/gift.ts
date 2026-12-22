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
  specialDate?: string
  counterLabel?: string
  counterMode?: 'since' | 'until'
  photos: GiftPhoto[]
}
