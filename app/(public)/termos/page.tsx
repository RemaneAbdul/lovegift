import type { Metadata } from 'next'
import { ProsePage } from '@/components/marketing/prose-page'

export const metadata: Metadata = { title: 'Termos de uso' }

export default function TermsPage() {
  return (
    <ProsePage
      eyebrow="Legal"
      title="Termos de uso"
      intro="Versão provisória. Este texto deve ser revisto por um profissional jurídico antes do lançamento."
      sections={[
        { heading: 'Serviço', body: ['A LOVEGIFT permite criar páginas digitais personalizadas ("presentes") acessíveis através de um link privado.'] },
        { heading: 'Conteúdo do utilizador', body: ['És responsável pelas fotografias, textos e músicas que adicionas e deves ter direito a utilizá-los. Não é permitido conteúdo ilegal, ofensivo ou que viole a privacidade de terceiros.'] },
        { heading: 'Pagamentos', body: ['Os pacotes têm pagamento único em meticais (MZN) através de M-Pesa ou e-Mola. O presente só é activado após confirmação do pagamento pelo operador.'] },
        { heading: 'Desactivação', body: ['Podes desactivar o teu presente a qualquer momento. Reservamo-nos o direito de desactivar presentes que violem estes termos.'] },
      ]}
    />
  )
}
