import { ChevronDown } from 'lucide-react'

export const faqs = [
  { q: 'O que é um presente digital?', a: 'É uma página exclusiva e personalizada com as tuas fotografias, mensagens, música e recordações. A pessoa abre-a no telemóvel através de um link privado e vive uma pequena experiência animada.' },
  { q: 'Como posso pagar?', a: 'Aceitamos transferência direta por e-Mola (877433813) e Millennium bim (400435110). Depois de transferires, envias a referência no editor e publicamos o teu presente após confirmação.' },
  { q: 'Quanto tempo demora a criar?', a: 'A maioria das pessoas cria um presente em 10 a 20 minutos. Podes guardar como rascunho e continuar mais tarde.' },
  { q: 'Posso editar depois de pagar?', a: 'Sim, podes corrigir textos e trocar fotografias dentro dos limites do pacote escolhido, enquanto o presente estiver activo.' },
  { q: 'Quem pode ver o meu presente?', a: 'Apenas quem tiver o link. Os links são longos e impossíveis de adivinhar. Também podes proteger o presente com um código e desactivá-lo a qualquer momento.' },
  { q: 'As minhas fotografias ficam seguras?', a: 'As fotografias são guardadas em armazenamento privado e só são mostradas dentro do presente. Podes apagá-las quando quiseres.' },
  { q: 'Como envio o presente?', a: 'Recebes um link e um QR Code. Podes partilhar por WhatsApp, SMS, redes sociais ou imprimir o QR Code num cartão.' },
  { q: 'E se o pagamento falhar?', a: 'Nenhum valor é cobrado sem a tua confirmação no telemóvel. Se algo falhar, podes tentar novamente e o presente continua guardado como rascunho.' },
]

export function FaqList() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3">
      {faqs.map((f) => (
        <details key={f.q} className="group rounded-2xl border border-border bg-card px-5 open:shadow-md open:shadow-primary/5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-serif text-xl font-semibold text-primary [&::-webkit-details-marker]:hidden">
            {f.q}
            <ChevronDown className="size-5 shrink-0 text-accent transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p className="pb-5 text-sm leading-relaxed text-muted-foreground md:text-base">{f.a}</p>
        </details>
      ))}
    </div>
  )
}
