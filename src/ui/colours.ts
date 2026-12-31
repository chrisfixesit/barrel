// One colour per rigid line of the list, shared by the list's badges and the 3D view.
// The first four are the madras colours of the masthead.
const ITEMS: { fill: string; ink: string }[] = [
  { fill: '#C8102E', ink: '#FFFFFF' },
  { fill: '#FFD23F', ink: '#2B1A12' },
  { fill: '#1E7B4B', ink: '#FFFFFF' },
  { fill: '#F47B20', ink: '#2B1A12' },
  { fill: '#2B1A12', ink: '#FFFFFF' },
  { fill: '#177C8E', ink: '#FFFFFF' },
  { fill: '#E88BA4', ink: '#2B1A12' },
  { fill: '#C9A36B', ink: '#2B1A12' },
]

const at = (index: number) => ITEMS[index < 0 ? 0 : index % ITEMS.length]

export const colourFor = (index: number) => at(index).fill
/** Lettering colour that reads on that line's colour. */
export const inkFor = (index: number) => at(index).ink

/** The letter a list line shares with its boxes in the 3D view: A to Z, then AA, AB and on. */
export function letterFor(index: number): string {
  if (index < 0) return ''
  const last = String.fromCharCode(65 + (index % 26))
  return index < 26 ? last : letterFor(Math.floor(index / 26) - 1) + last
}
