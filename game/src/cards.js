// The card pool: pressed flowers, moth tricks and lamplight, built to combo.
// kind: attack (needs a foe) | skill (plays at once) | power (stays for the fight)
export const CARDS = {
  pin:      { name: 'Pin & Label',      cost: 1, kind: 'attack', art: '📌', hue: '#f6c9a0', text: 'Deal 7 damage.', dmg: 7 },
  wingbeat: { name: 'Wingbeat',         cost: 1, kind: 'attack', art: '🪽', hue: '#cfe8f6', text: 'Deal 5 damage. Draw 1 card.', dmg: 5, draw: 1 },
  lamplight:{ name: 'Lamplight Guard',  cost: 1, kind: 'skill',  art: '🏮', hue: '#ffe9ad', text: 'Gain 9 Block.', block: 9 },
  dust:     { name: 'Moth Dust',        cost: 0, kind: 'attack', art: '✨', hue: '#e8d8ff', text: 'Deal 3 damage. Apply 2 Vulnerable.', dmg: 3, vuln: 2 },
  nectar:   { name: 'Night Nectar',     cost: 1, kind: 'skill',  art: '🌙', hue: '#c9f0d8', text: 'Heal 5. Gain 1 Energy next turn.', heal: 5, energyNext: 1 },
  snip:     { name: 'Pruning Shears',   cost: 2, kind: 'attack', art: '✂️', hue: '#f6b8b8', text: 'Deal 15 damage.', dmg: 15 },
  swarm:    { name: 'Paper Swarm',      cost: 2, kind: 'attack', art: '🦋', hue: '#ffd9ec', text: 'Deal 4 damage to ALL foes, twice.', dmgAll: 4, hits: 2 },
  pollen:   { name: 'Sleep Pollen',     cost: 1, kind: 'attack', art: '🌸', hue: '#ffd9ec', text: 'Apply 4 Poison. Foe deals 3 less next turn.', poison: 4, weaken: 3 },
  ledger:   { name: 'Open the Ledger',  cost: 1, kind: 'skill',  art: '📖', hue: '#f3dfae', text: 'Draw 3 cards. Exhaust.', draw: 3, exhaust: true },
  cocoon:   { name: 'Silk Cocoon',      cost: 2, kind: 'skill',  art: '🧵', hue: '#e6f2f6', text: 'Gain 16 Block. Heal 3.', block: 16, heal: 3 },
  moonbite: { name: 'Moonbite',         cost: 2, kind: 'attack', art: '🌕', hue: '#fff3cf', text: 'Deal 11 damage. If it kills, gain 2 Energy.', dmg: 11, killEnergy: 2 },
  thorn:    { name: 'Thorn Margin',     cost: 1, kind: 'power',  art: '🌹', hue: '#f6c9d8', text: 'Power: attackers take 3 damage back.', thorns: 3 },
  bloom:    { name: 'Glasshouse Bloom', cost: 2, kind: 'power',  art: '🌺', hue: '#ffd9ec', text: 'Power: your attacks deal +2 damage.', strength: 2 },
  quick:    { name: 'Quick Antennae',   cost: 0, kind: 'skill',  art: '📡', hue: '#cfe8f6', text: 'Gain 1 Energy. Draw 1. Exhaust.', energy: 1, draw: 1, exhaust: true },
  guillotine:{ name: 'Page Guillotine', cost: 3, kind: 'attack', art: '🪓', hue: '#f6b8b8', text: 'Deal 26 damage. Exhaust.', dmg: 26, exhaust: true },
  mirror:   { name: 'Dew Mirror',       cost: 1, kind: 'skill',  art: '🪞', hue: '#cfe8f6', text: 'Gain Block equal to the biggest intent.', mirrorBlock: true },
  feast:    { name: 'Moth Feast',       cost: 1, kind: 'attack', art: '🧶', hue: '#e8d8ff', text: 'Deal 6 damage. Heal for half.', dmg: 6, lifesteal: true },
  starfall: { name: 'Starfall Index',   cost: 2, kind: 'attack', art: '☄️', hue: '#d8e2ff', text: 'Deal 8 damage to ALL foes. Draw 1.', dmgAll: 8, hits: 1, draw: 1 },
};
export const STARTER_DECK = ['pin','pin','pin','pin','wingbeat','wingbeat','lamplight','lamplight','lamplight','dust','nectar','snip'];
export const REWARD_POOL = ['swarm','pollen','ledger','cocoon','moonbite','thorn','bloom','quick','guillotine','mirror','feast','starfall','snip','wingbeat','dust'];
export const RELICS = [
  { id: 'brass-key', art: '🗝️', name: 'Brass Key', text: 'Start each fight with 6 Block.' },
  { id: 'inkwell', art: '🖋️', name: 'Bottomless Inkwell', text: 'Draw +1 card on turn 1.' },
  { id: 'amber', art: '🟠', name: 'Amber Heart', text: '+10 max HP, heal 10.' },
  { id: 'prism', art: '🔷', name: 'Dew Prism', text: 'First card each turn costs 0.' },
  { id: 'bell', art: '🔔', name: 'Tiny Bell', text: 'Enemies start Vulnerable 1.' },
];
