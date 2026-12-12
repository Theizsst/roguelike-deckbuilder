// Run state: the branching climb, the deck, and turn-based combat rules.
// Pure logic lives here; render.js only paints what this module decides.
import { CARDS, STARTER_DECK, REWARD_POOL, RELICS } from './cards.js';
import { ENEMIES, ENCOUNTERS } from './enemies.js';

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const shuffle = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// A 12-row climb: two roads that braid together and end at the boss.
export function buildMap(rng) {
  const kinds = ['fight','fight','event','fight','rest','fight','elite','shop','fight','rest','elite','boss'];
  const nodes = kinds.map((kind, row) => {
    if (row === 0 || row === kinds.length - 1) return [{ row, col: 1, kind, id: row + '-1' }];
    const pair = rng() < 0.75;
    return pair
      ? [{ row, col: 0, kind, id: row + '-0' }, { row, col: 2, kind: row % 3 ? 'fight' : 'event', id: row + '-2' }]
      : [{ row, col: 1, kind, id: row + '-1' }];
  });
  return nodes;
}

export function newRun(seed = Date.now()) {
  const rng = makeRng(seed);
  return {
    rng, seed, screen: 'map', // map | combat | reward | rest | shop | event | over | victory
    hp: 72, maxHp: 72, gold: 84, floor: 0,
    deck: [...STARTER_DECK], relics: ['brass-key'],
    map: buildMap(rng), at: null, visited: new Set(),
    combat: null, reward: null, log: 'Choose a glowing room to begin the climb.',
    kills: 0, cardsPlayed: 0,
  };
}
export const openNodes = (run) => {
  const row = run.at ? run.at.row + 1 : 0;
  return run.map[row] ? run.map[row].map(n => n.id) : [];
};

export function startCombat(run, kind) {
  const tier = Math.min(ENCOUNTERS.length - 1, Math.floor(run.floor * 0.85) + (kind === 'elite' ? 3 : 0));
  const ids = kind === 'boss' ? ['matriarch'] : kind === 'elite' ? ['owl'] : ENCOUNTERS[Math.min(tier, 7)];
  const scale = kind === 'boss' ? 1.15 : 1 + Math.min(run.floor, 9) * 0.05;
  run.combat = {
    kind, turn: 1, energy: 3, maxEnergy: 3, block: run.relics.includes('brass-key') ? 6 : 0,
    drawPile: shuffle(run.deck, run.rng), hand: [], discard: [], exhaust: [],
    strength: 0, thorns: 0, chain: 0, freeFirst: run.relics.includes('prism'),
    energyNext: 0, slowDraw: 0, vulnSelf: 0, selected: -1, over: false,
    enemies: ids.map((id, i) => {
      const base = ENEMIES[id];
      return { id, idx: i, name: base.name, glyph: base.glyph, hp: Math.round(base.hp * scale),
        maxHp: Math.round(base.hp * scale), block: 0, strength: 0, vuln: run.relics.includes('bell') ? 1 : 0,
        poison: 0, weaken: 0, moveIdx: Math.floor(run.rng() * base.moves.length), moves: base.moves };
    }),
  };
  drawCards(run, 5 + (run.relics.includes('inkwell') ? 1 : 0));
  run.screen = 'combat';
  run.log = kind === 'boss' ? 'The Moon Moth Matriarch opens her wings.' : 'A foe blocks the glasshouse stair!';
}
export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) { c.drawPile = shuffle(c.discard, run.rng); c.discard = []; }
    if (c.drawPile.length && c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}
export const intentOf = (e) => e.moves[e.moveIdx % e.moves.length];
export const intentDamage = (e) => {
  const m = intentOf(e);
  return m.kind === 'attack' ? Math.max(0, m.value + e.strength - e.weaken) * (m.hits || 1) : 0;
};
function hurtEnemy(run, e, raw, events) {
  let dmg = raw + run.combat.strength;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg); e.block -= blocked; dmg -= blocked;
  e.hp -= dmg;
  events.push({ type: 'damage', enemy: e.idx, amount: dmg, blocked });
  if (e.hp <= 0 && !e.counted) { e.counted = true; run.kills++; events.push({ type: 'kill', enemy: e.idx }); }
  return dmg;
}
// Returns animation events for the renderer; mutates run.
export function playCard(run, handIdx, targetIdx = 0) {
  const c = run.combat, cardId = c.hand[handIdx], card = CARDS[cardId];
  const events = [];
  if (!card || c.over) return events;
  const cost = c.freeFirst ? 0 : card.cost;
  if (cost > c.energy) return events;
  c.energy -= cost; c.freeFirst = false; c.chain++; run.cardsPlayed++;
  c.hand.splice(handIdx, 1);
  (card.exhaust ? c.exhaust : c.discard).push(cardId);
  const alive = c.enemies.filter(e => e.hp > 0);
  const target = c.enemies[targetIdx] && c.enemies[targetIdx].hp > 0 ? c.enemies[targetIdx] : alive[0];
  let dealt = 0;
  if (card.dmg && target) dealt = hurtEnemy(run, target, card.dmg, events);
  if (card.dmgAll) for (let h = 0; h < (card.hits || 1); h++)
    for (const e of alive) dealt += hurtEnemy(run, e, card.dmgAll, events);
  if (target) {
    if (card.vuln) target.vuln += card.vuln;
    if (card.poison) target.poison += card.poison;
    if (card.weaken) target.weaken += card.weaken;
    if (card.killEnergy && target.hp <= 0) c.energy += card.killEnergy;
  }
  if (card.block) { c.block += card.block; events.push({ type: 'block', amount: card.block }); }
  if (card.mirrorBlock) { const b = Math.max(0, ...c.enemies.map(intentDamage)); c.block += b; events.push({ type: 'block', amount: b }); }
  if (card.heal) { const h = Math.min(card.heal, run.maxHp - run.hp); run.hp += h; events.push({ type: 'heal', amount: h }); }
  if (card.lifesteal && dealt) { const h = Math.min(Math.floor(dealt / 2), run.maxHp - run.hp); run.hp += h; events.push({ type: 'heal', amount: h }); }
  if (card.energy) c.energy += card.energy;
  if (card.energyNext) c.energyNext += card.energyNext;
  if (card.strength) c.strength += card.strength;
  if (card.thorns) c.thorns += card.thorns;
  if (card.draw) { drawCards(run, card.draw); events.push({ type: 'draw' }); }
  run.log = `You play ${card.name}.` + (c.chain >= 3 ? ` Bloom chain ×${c.chain}!` : '');
  if (c.enemies.every(e => e.hp <= 0)) winCombat(run, events);
  return events;
}
function winCombat(run, events) {
  const c = run.combat; c.over = true;
  const gold = 18 + Math.floor(run.rng() * 16) + (c.kind === 'elite' ? 30 : 0);
  run.gold += gold;
  events.push({ type: 'victory', gold });
  if (c.kind === 'boss') { run.screen = 'victory'; run.log = 'The ledger closes. Dawn breaks over the glasshouse.'; return; }
  run.reward = { gold, cards: shuffle(REWARD_POOL, run.rng).slice(0, 3),
    relic: c.kind === 'elite' ? RELICS.find(r => !run.relics.includes(r.id)) || null : null };
  run.screen = 'reward';
  run.log = `Victory! +${gold} ink. Choose a card for your deck.`;
}
export function endTurn(run) {
  const c = run.combat, events = [];
  if (!c || c.over) return events;
  c.discard.push(...c.hand); c.hand = [];
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    if (e.poison > 0) { e.hp -= e.poison; events.push({ type: 'damage', enemy: e.idx, amount: e.poison, poison: true });
      e.poison = Math.max(0, e.poison - 1); if (e.hp <= 0) { run.kills++; continue; } }
    const m = intentOf(e);
    if (m.kind === 'attack') {
      for (let h = 0; h < (m.hits || 1); h++) {
        let dmg = Math.max(0, m.value + e.strength - e.weaken);
        if (c.vulnSelf > 0) dmg = Math.floor(dmg * 1.5);
        const blocked = Math.min(c.block, dmg); c.block -= blocked; dmg -= blocked;
        run.hp -= dmg; events.push({ type: 'hurt', amount: dmg, blocked });
        if (c.thorns) hurtEnemy(run, e, c.thorns, events);
      }
    } else if (m.kind === 'buff') {
      if (m.label.includes('block')) e.block += m.value; else e.strength += m.value;
      events.push({ type: 'enemyBuff', enemy: e.idx });
    } else { // debuff
      if (e.id === 'snail') c.slowDraw = 1; else if (e.id === 'owl') c.vulnSelf = 2;
      else if (e.id === 'matriarch') c.energyNext -= 1; else c.block = Math.max(0, c.block - m.value);
      events.push({ type: 'enemyBuff', enemy: e.idx });
    }
    e.weaken = 0; e.vuln = Math.max(0, e.vuln - 1); e.moveIdx++;
  }
  if (run.hp <= 0) { run.hp = 0; run.screen = 'over'; c.over = true; events.push({ type: 'defeat' }); return events; }
  if (c.enemies.every(e => e.hp <= 0)) { winCombat(run, events); return events; }
  c.turn++; c.chain = 0; c.block = 0; c.vulnSelf = Math.max(0, c.vulnSelf - 1);
  c.energy = c.maxEnergy + c.energyNext; c.energyNext = 0;
  c.freeFirst = run.relics.includes('prism');
  drawCards(run, 5 - c.slowDraw); c.slowDraw = 0;
  run.log = `Turn ${c.turn}. The intents above each foe show what comes next.`;
  return events;
}
export function enterNode(run, node) {
  run.at = node; run.visited.add(node.id); run.floor = node.row + 1;
  if (node.kind === 'fight' || node.kind === 'elite' || node.kind === 'boss') startCombat(run, node.kind);
  else run.screen = node.kind; // rest | shop | event
  return run.screen;
}
