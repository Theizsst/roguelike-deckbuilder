// Glasshouse foes. Each telegraphs its next move as an intent, so every
// turn is a small puzzle: block the big hit, race the buff, or burst now.
export const ENEMIES = {
  aphid:   { name: 'Aphid Bruiser',      glyph: '🐛', hp: 30, moves: [
    { kind: 'attack', value: 8,  label: '⚔ 8' },
    { kind: 'attack', value: 11, label: '⚔ 11' },
    { kind: 'buff',   value: 3,  label: '⬆ +3 strength' } ] },
  spider:  { name: 'Index Spider',       glyph: '🕷️', hp: 36, moves: [
    { kind: 'attack', value: 7,  label: '⚔ 7 ×2', hits: 2 },
    { kind: 'debuff', value: 2,  label: '🕸 weaken you' },
    { kind: 'attack', value: 13, label: '⚔ 13' } ] },
  beetle:  { name: 'Bookplate Beetle',   glyph: '🪲', hp: 48, moves: [
    { kind: 'buff',   value: 12, label: '🛡 gains 12 block' },
    { kind: 'attack', value: 14, label: '⚔ 14' },
    { kind: 'attack', value: 9,  label: '⚔ 9' } ] },
  wasp:    { name: 'Footnote Wasp',      glyph: '🐝', hp: 27, moves: [
    { kind: 'attack', value: 6,  label: '⚔ 6 ×2', hits: 2 },
    { kind: 'attack', value: 12, label: '⚔ 12 sting' },
    { kind: 'buff',   value: 2,  label: '⬆ +2 strength' } ] },
  snail:   { name: 'Margin Snail',       glyph: '🐌', hp: 58, moves: [
    { kind: 'attack', value: 10, label: '⚔ 10' },
    { kind: 'debuff', value: 3,  label: '🐌 slows your draw' },
    { kind: 'buff',   value: 16, label: '🛡 gains 16 block' } ] },
  owl:     { name: 'Archivist Owl',      glyph: '🦉', hp: 74, elite: true, moves: [
    { kind: 'attack', value: 16, label: '⚔ 16 talons' },
    { kind: 'debuff', value: 2,  label: '👁 marks you Vulnerable' },
    { kind: 'attack', value: 9,  label: '⚔ 9 ×2', hits: 2 },
    { kind: 'buff',   value: 3,  label: '⬆ +3 strength' } ] },
  matriarch:{ name: 'Moon Moth Matriarch', glyph: '🦇', hp: 128, boss: true, moves: [
    { kind: 'attack', value: 18, label: '⚔ 18 moonfall' },
    { kind: 'buff',   value: 4,  label: '⬆ +4 strength' },
    { kind: 'attack', value: 11, label: '⚔ 11 ×2', hits: 2 },
    { kind: 'debuff', value: 2,  label: '🌑 dims your lamp' } ] },
};
export const ENCOUNTERS = [
  ['aphid'], ['wasp', 'aphid'], ['spider'], ['beetle'], ['wasp', 'wasp'],
  ['snail'], ['spider', 'aphid'], ['beetle', 'wasp'], ['owl'], ['matriarch'],
];
