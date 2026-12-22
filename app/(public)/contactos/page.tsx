import type { Metadata } from 'next'
import { Mail, MessageCircle } from 'lucide-react'
import { PageHero } from '@/components/marketing/section-heading'
import { siteConfig } from '@/config/site'

export const metadata: Metadata = { title: 'Contactos', description: 'Fala com a equipa LOVEGIFT.' }

export default function ContactPage() {
  const { email, whatsapp } = siteConfig.contact
  const digits = whatsapp.replace(/\D/g, '')

  return (
    <>
      <PageHero eyebrow="Contactos" title="Estamos aqui para ajudar" description="Dúvidas sobre um presente, um pagamento ou uma ideia? Fala connosco." />
      <section className="mx-auto grid max-w-3xl gap-5 px-4 py-16 md:grid-cols-2 md:px-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
          <MessageCircle className="size-6 text-accent" aria-hidden="true" />
          <h2 className="font-serif text-2xl font-semibold text-primary">WhatsApp</h2>
          {digits ? (
            <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
              {whatsapp}
            </a>
          ) : (
            <p className="text-sm text-muted-foreground">Número a anunciar em breve.</p>
          )}
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
          <Mail className="size-6 text-accent" aria-hidden="true" />
          <h2 className="font-serif text-2xl font-semibold text-primary">Email</h2>
          {email ? (
            <a href={`mailto:${email}`} className="font-semibold underline underline-offset-4">
              {email}
            </a>
          ) : (
            <p className="text-sm text-muted-foreground">Endereço a anunciar em breve.</p>
          )}
        </div>
      </section>
    </>
  )
}
