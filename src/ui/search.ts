/** Lower case, with accents taken off, so "Nescafé" and "nescafe" are the same word. */
const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Whether a name holds every word typed, in any order. Nothing typed matches everything. */
export function matches(name: string, query: string): boolean {
  const within = plain(name)
  return plain(query).split(/\s+/).filter(Boolean).every((word) => within.includes(word))
}
