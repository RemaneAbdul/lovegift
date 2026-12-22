import type { Metadata } from 'next'
import { ProsePage } from '@/components/marketing/prose-page'

export const metadata: Metadata = { title: 'Política de privacidade' }

export default function PrivacyPage() {
  return (
    <ProsePage
      eyebrow="Legal"
      title="Política de privacidade"
      intro="Versão provisória. Este texto deve ser revisto por um profissional jurídico antes do lançamento."
      sections={[
        { heading: 'Dados que recolhemos', body: ['Nome, email e número de telefone da conta; conteúdo que adicionas aos presentes; e dados da transferência informados por ti (referência, número/titular e estado). Nunca pedimos nem guardamos o PIN da tua conta e-Mola ou do banco.'] },
        { heading: 'Como usamos', body: ['Para criar, mostrar e entregar os teus presentes, processar pagamentos e prestar apoio. Não vendemos os teus dados.'] },
        { heading: 'Fotografias', body: ['As fotografias são guardadas em armazenamento privado e mostradas apenas a quem tiver o link do presente. Podes apagá-las a qualquer momento.'] },
        { heading: 'Os teus direitos', body: ['Podes pedir acesso, correcção ou eliminação dos teus dados através da página de contactos.'] },
      ]}
    />
  )
}
