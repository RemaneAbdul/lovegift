import type { GiftContent } from '@/types/gift'

/**
 * Example content used ONLY by /demo/[slug] previews. These pages are clearly
 * labelled as demonstrations and are excluded from search indexing.
 */
const romanticDemo: GiftContent = {
  senderName: 'Tiago',
  recipientName: 'Amélia',
  title: 'Para a pessoa que mudou a minha vida',
  openingMessage: 'Preparei isto com calma, a pensar em ti. Abre devagar.',
  letter:
    'Desde aquele fim de tarde na marginal, cada dia ao teu lado tem sido uma descoberta. Obrigado pela paciência, pelas gargalhadas e por acreditares em nós mesmo quando eu duvidava. Este presente é pequeno perto do que sinto, mas guarda as recordações que mais quero que nunca esqueças.',
  signature: 'Sempre teu, Tiago',
  closingMessage: 'Que venham muitos mais capítulos juntos.',
  specialDate: '2022-02-14',
  counterLabel: 'Juntos há',
  counterMode: 'since',
  photos: [
    { src: '/images/demo/romance-1.png', caption: 'O pôr-do-sol em que tudo começou' },
    { src: '/images/demo/romance-2.png', caption: 'Os nossos cafés de domingo' },
    { src: '/images/demo/romance-3.png', caption: 'O teu sorriso, o meu lugar favorito' },
  ],
}

const birthdayDemo: GiftContent = {
  senderName: 'Os teus amigos',
  recipientName: 'Edson',
  title: 'Feliz aniversário, Edson!',
  openingMessage: 'Juntámos as melhores recordações do teu ano. Prepara-te.',
  letter:
    'Mais um ano de histórias, viagens improvisadas e jantares que acabam sempre tarde demais. Obrigado por seres o amigo que aparece, que ouve e que faz tudo ficar mais leve. Que este novo ano te traga tudo aquilo que mereces — e que nós estejamos lá para celebrar contigo.',
  signature: 'Com carinho, a malta',
  closingMessage: 'Parabéns! Hoje o dia é todo teu.',
  specialDate: '1998-03-21',
  counterLabel: 'Anos de pura alegria',
  counterMode: 'since',
  photos: [
    { src: '/images/demo/birthday-1.png', caption: 'Hora de pedir um desejo' },
    { src: '/images/categories/friendship.png', caption: 'A melhor equipa' },
    { src: '/images/categories/birthday.png', caption: 'O bolo que quase não chegou' },
  ],
}

const weddingDemo: GiftContent = {
  senderName: 'Nádia & Carlos',
  recipientName: 'Família e amigos',
  title: 'Vamos casar!',
  openingMessage: 'Temos uma notícia muito especial para partilhar convosco.',
  letter:
    'Depois de seis anos de caminho partilhado, decidimos dar o próximo passo. Seria uma enorme alegria contar com a vossa presença para celebrar connosco o início desta nova etapa. A vossa presença é o nosso maior presente.',
  signature: 'Com amor, Nádia & Carlos',
  closingMessage: 'Contamos convosco para dançar até de manhã.',
  specialDate: '2027-09-18',
  counterLabel: 'Faltam',
  counterMode: 'until',
  photos: [
    { src: '/images/demo/wedding-1.png', caption: 'A nossa primeira dança (ensaio)' },
    { src: '/images/categories/wedding.png', caption: 'O sim mais fácil' },
    { src: '/images/demo/romance-1.png', caption: 'Onde tudo começou' },
  ],
  videos: [],
  music: {
    mode: 'library',
    trackId: 'valsa-do-altar',
    title: 'Valsa do Altar',
    artist: 'Biblioteca LOVEGIFT',
  },
  customization: {
    fontStyle: 'serif',
    animationStyle: 'romantic',
    galleryLayout: 'editorial',
  },
  coupleStory: {
    howWeMet:
      'Conhecemo-nos num sábado chuvoso em Maputo, numa livraria pequena onde ambos procurávamos o mesmo livro. Uma conversa de cinco minutos transformou-se num café de três horas.',
    howItStarted:
      'Meses depois, numa viagem pela costa, percebemos que rir juntos tornava qualquer lugar especial. Foi aí que decidimos caminhar lado a lado.',
    specialMoments:
      'A nossa primeira casa, as viagens improváveis em família e o pedido de casamento ao pôr-do-sol com toda a gente que amamos a torcer por nós.',
    messageToGuests:
      'Cada pessoa que recebe este convite faz parte da nossa história. Obrigado por caminharem connosco até este grande dia.',
  },
  eventInfo: {
    coupleNames: 'Nádia & Carlos',
    weddingDate: '2027-09-18',
    weddingTime: '14:30',
    ceremonyVenue: 'Capela de Santo António, Polana',
    receptionVenue: 'Jardins da Costa do Sol',
    address: 'Av. da Marginal, Maputo, Moçambique',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Maputo+Marginal',
    dressCode: 'Traje formal / Elegante (tons neutros ou pastel)',
    program: [
      { time: '14:00', title: 'Recepção dos convidados', description: 'Chegada e acomodação na capela' },
      { time: '14:30', title: 'Cerimónia', description: 'Troca de votos e bênção' },
      { time: '16:30', title: 'Cocktail & fotografias', description: 'Brinde ao pôr-do-sol no jardim' },
      { time: '19:00', title: 'Jantar & celebração', description: 'Discursos, bolo e pista de dança' },
    ],
  },
  rsvpEnabled: true,
}

const familyDemo: GiftContent = {
  ...romanticDemo,
  senderName: 'Lúcia',
  recipientName: 'Avó Rosa',
  title: 'Para a avó mais querida do mundo',
  openingMessage: 'Avó, isto é só um pouco do muito que sentimos por ti.',
  letter:
    'Obrigada por cada história contada na varanda, por cada prato feito com amor e por nos ensinares que a família é o nosso maior tesouro. Tudo o que somos tem um bocadinho de ti.',
  signature: 'Com todo o carinho, Lúcia',
  closingMessage: 'Amamos-te hoje e sempre.',
  counterLabel: 'Anos de amor',
  photos: [
    { src: '/images/categories/family.png', caption: 'A nossa varanda' },
    { src: '/images/demo/romance-3.png', caption: 'Sorrisos herdados' },
  ],
}

const demosByCategory: Record<string, GiftContent> = {
  romantic: romanticDemo,
  anniversary: romanticDemo,
  proposal: romanticDemo,
  apology: romanticDemo,
  birthday: birthdayDemo,
  friendship: birthdayDemo,
  graduation: birthdayDemo,
  'special-moments': birthdayDemo,
  wedding: weddingDemo,
  family: familyDemo,
}

export function getDemoContent(categorySlug: string): GiftContent {
  return demosByCategory[categorySlug] ?? romanticDemo
}
