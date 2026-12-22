'use client'

import { useEffect, useState } from 'react'
import { FeedbackPopup, type FeedbackPopupData } from '@/components/ui/feedback-popup'

export function ContaPopup({
  apagado,
  erro,
  unpaidGiftId,
}: {
  apagado?: boolean
  erro?: string
  unpaidGiftId?: string
}) {
  const [popup, setPopup] = useState<FeedbackPopupData | null>(null)

  useEffect(() => {
    if (apagado) {
      setPopup({
        id: Date.now(),
        type: 'success',
        title: 'Presente eliminado',
        message: 'O presente guardado foi removido da tua conta. Já podes criar um novo quando quiseres.',
      })
      return
    }
    if (erro === 'pendente') {
      setPopup({
        id: Date.now(),
        type: 'error',
        title: 'Tens um presente por pagar',
        message:
          'Cada pagamento dá direito a um presente exclusivo. Conclui o pagamento ou elimina o rascunho atual antes de criar outro.',
        previewHref: unpaidGiftId ? `/conta/presentes/${unpaidGiftId}/preview` : undefined,
        previewLabel: 'Pré-visualizar atual',
      })
      return
    }
    if (erro === 'modelo' || erro === 'criar') {
      setPopup({
        id: Date.now(),
        type: 'error',
        title: 'Não foi possível criar',
        message: 'Verifica o modelo e o pacote selecionados e tenta novamente.',
      })
    }
  }, [apagado, erro, unpaidGiftId])

  return <FeedbackPopup data={popup} onClose={() => setPopup(null)} />
}
