import type { Metadata } from 'next'
import { ProsePage } from '@/components/marketing/prose-page'

export const metadata: Metadata = { title: 'Sobre nós', description: 'A história e a missão da LOVEGIFT.' }

export default function AboutPage() {
  return (
    <ProsePage
      eyebrow="Sobre nós"
      title="Feito para quem sente muito e diz pouco"
      intro="A LOVEGIFT nasceu em Moçambique com uma ideia simples: um presente não precisa de ser caro para ser inesquecível."
      sections={[
        {
          heading: 'A nossa missão',
          body: [
            'Ajudar qualquer pessoa a transformar fotografias, palavras e recordações numa experiência digital bonita, pessoal e fácil de partilhar.',
            'Desenhamos cada modelo para funcionar perfeitamente no telemóvel, com pagamentos locais e preços em meticais.',
          ],
        },
        {
          heading: 'Os nossos valores',
          body: [
            'Privacidade em primeiro lugar: cada presente vive num link privado e as fotografias são tuas.',
            'Simplicidade: se demora mais de alguns minutos a criar, ainda não está suficientemente simples.',
          ],
        },
      ]}
    />
  )
}
