export const runes = {
  flame: { label: 'Flame', color: '#ec7956' },
  spark: { label: 'Spark', color: '#f6cb63' },
  wave: { label: 'Wave', color: '#77c4ec' },
  light: { label: 'Light', color: '#fcf1d4' }
} as const;

export type Rune = keyof typeof runes;
export const runeKinds = Object.keys(runes) as Rune[];
export const runeBit = (rune: Rune) => 1 << runeKinds.indexOf(rune);
export const isRune = (kind: unknown): kind is Rune => typeof kind === 'string' && Object.hasOwn(runes, kind);
export type Charge = { kind: Rune; power: number };
