export type LibraryTrack = {
  id: string
  title: string
  artist: string
  mood: 'romantico' | 'casamento' | 'alegre' | 'suave'
  moodLabel: string
  bpm: number
  waveform: OscillatorType
  /** Sequence of [midiNote (0 = rest), durationInBeats] */
  melody: Array<[number, number]>
  /** Warm bass/chord foundation [midiNote, durationInBeats] */
  bass: Array<[number, number]>
}

export const loveGiftMusicLibrary: LibraryTrack[] = [
  {
    id: 'piano-eterno',
    title: 'Piano Eterno',
    artist: 'Biblioteca LOVEGIFT',
    mood: 'romantico',
    moodLabel: 'Romântico',
    bpm: 72,
    waveform: 'triangle',
    melody: [
      [64, 1], [67, 1], [72, 2], [71, 1], [67, 1], [69, 2],
      [65, 1], [69, 1], [72, 1.5], [71, 0.5], [67, 2], [0, 2],
      [64, 1], [67, 1], [74, 2], [72, 1], [69, 1], [71, 2],
      [67, 1], [71, 1], [72, 3], [0, 1],
    ],
    bass: [
      [48, 4], [45, 4], [41, 4], [43, 4],
      [48, 4], [45, 4], [41, 4], [43, 4],
    ],
  },
  {
    id: 'valsa-do-altar',
    title: 'Valsa do Altar',
    artist: 'Biblioteca LOVEGIFT',
    mood: 'casamento',
    moodLabel: 'Casamento',
    bpm: 88,
    waveform: 'sine',
    melody: [
      [67, 2], [72, 1], [76, 3], [74, 1], [72, 1], [71, 1], [72, 3],
      [69, 2], [72, 1], [77, 3], [76, 1], [74, 1], [72, 1], [74, 3],
      [67, 2], [71, 1], [74, 2], [76, 1], [79, 3], [76, 1], [74, 1], [72, 4],
    ],
    bass: [
      [48, 3], [52, 3], [45, 3], [48, 3],
      [41, 3], [45, 3], [43, 3], [48, 3],
    ],
  },
  {
    id: 'caixa-de-musica',
    title: 'Caixa de Música',
    artist: 'Biblioteca LOVEGIFT',
    mood: 'suave',
    moodLabel: 'Delicado',
    bpm: 80,
    waveform: 'sine',
    melody: [
      [76, 1], [74, 1], [72, 1], [74, 1], [76, 2], [79, 2],
      [77, 1], [76, 1], [74, 2], [72, 2], [0, 2],
      [72, 1], [74, 1], [76, 1], [79, 1], [81, 2], [79, 2],
      [76, 1], [74, 1], [72, 4], [0, 2],
    ],
    bass: [
      [55, 4], [52, 4], [53, 4], [55, 4],
      [55, 4], [52, 4], [53, 4], [48, 4],
    ],
  },
  {
    id: 'brisa-dourada',
    title: 'Brisa Dourada',
    artist: 'Biblioteca LOVEGIFT',
    mood: 'casamento',
    moodLabel: 'Casamento',
    bpm: 66,
    waveform: 'triangle',
    melody: [
      [62, 1.5], [66, 0.5], [69, 2], [74, 2], [73, 1], [71, 1],
      [69, 2], [66, 1], [67, 1], [69, 4],
      [62, 1.5], [66, 0.5], [71, 2], [74, 1.5], [73, 0.5], [71, 1], [69, 1],
      [67, 2], [66, 2], [62, 4],
    ],
    bass: [
      [50, 4], [47, 4], [43, 4], [45, 4],
      [50, 4], [47, 4], [43, 4], [50, 4],
    ],
  },
  {
    id: 'noite-de-estrelas',
    title: 'Noite de Estrelas',
    artist: 'Biblioteca LOVEGIFT',
    mood: 'romantico',
    moodLabel: 'Romântico',
    bpm: 68,
    waveform: 'sine',
    melody: [
      [69, 2], [72, 2], [76, 2], [74, 2],
      [71, 2], [74, 1], [72, 1], [69, 4],
      [65, 2], [69, 2], [72, 2], [71, 2],
      [67, 2], [69, 1], [71, 1], [69, 4],
    ],
    bass: [
      [45, 4], [48, 4], [41, 4], [43, 4],
      [45, 4], [41, 4], [43, 4], [45, 4],
    ],
  },
  {
    id: 'festa-alegre',
    title: 'Celebração Alegre',
    artist: 'Biblioteca LOVEGIFT',
    mood: 'alegre',
    moodLabel: 'Celebração',
    bpm: 112,
    waveform: 'triangle',
    melody: [
      [67, 1], [67, 1], [71, 1], [74, 1], [76, 1.5], [74, 0.5], [71, 2],
      [72, 1], [74, 1], [76, 1], [79, 1], [78, 2], [74, 2],
      [67, 1], [71, 1], [74, 1], [79, 1], [76, 1.5], [74, 0.5], [72, 2],
      [71, 1], [72, 1], [74, 2], [79, 4],
    ],
    bass: [
      [43, 4], [48, 4], [50, 4], [43, 4],
      [43, 4], [48, 4], [50, 4], [43, 4],
    ],
  },
]

export function getLibraryTrack(trackId?: string | null): LibraryTrack | undefined {
  if (!trackId) return undefined
  return loveGiftMusicLibrary.find((t) => t.id === trackId)
}
