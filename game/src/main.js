// Boot, input, overlays (reward / rest / shop / event), the demo autopilot,
// and deterministic screenshot scenes (?scene=combat|map|reward|boss).
import { CARDS, RELICS } from './cards.js';
import { newRun, enterNode, playCard, endTurn, intentDamage } from './state.js';
import { render, drawSky, playEvents, banner, showOverlay, hideOverlay, cardHtml } from './render.js';
import { sfx } from './audio.js';

let run = newRun();
let demo = false, demoTimer = null;
const handlers = { enter, card: clickCard, target: clickTarget };
const ROOM_BLURB = {
  fight: '⚔️ Fight<br><small>win ink + draft a card</small>',
  elite: '👑 Elite<br><small>harder foe, relic prize</small>',
  boss: '🌙 The Matriarch<br><small>the final room</small>',
  rest: '🛏️ Rest<br><small>heal or thin the deck</small>',
  shop: '🛒 Ink Merchant<br><small>rare cards for ink</small>',
  event: '❓ Strange Room<br><small>a moth, a jar, a trade</small>',
};
function mapOverlay() {
  const open = run.map[run.at ? run.at.row + 1 : 0] || [];
  const counts = {};
  run.deck.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
  const deckList = Object.entries(counts).map(([id, n]) => `${CARDS[id].name} ×${n}`).join(' · ');
  showOverlay(run.floor ? `Floor ${run.floor + 1} — Choose Your Road` : '✦ Begin the Climb ✦',
    `Twelve rooms to the Moon Moth Matriarch. Every foe shows its intent — plan around it.<br><small>Your deck (${run.deck.length}): ${deckList}</small>`,
    open.map((n, i) => `<button class="big-choice" data-room="${i}">${ROOM_BLURB[n.kind]}</button>`).join(''));
  document.querySelectorAll('[data-room]').forEach(el => el.onclick = () => enter(open[+el.dataset.room]));
}
const paint = () => { render(run, handlers); if (run.screen === 'map') mapOverlay(); };

function enter(node) {
  hideOverlay();
  const screen = enterNode(run, node);
  sfx.play();
  if (screen === 'combat') banner(node.kind === 'boss' ? '🌙 THE MOON MOTH MATRIARCH' : node.kind === 'elite' ? '👑 ELITE FOE' : '⚔️ FIGHT');
  paint();
  if (screen === 'rest') restOverlay();
  if (screen === 'shop') shopOverlay();
  if (screen === 'event') eventOverlay();
  if (demo) scheduleDemo();
}
function clickCard(i) {
  const c = run.combat; if (!c || c.over) return;
  const card = CARDS[c.hand[i]];
  if (!c.freeFirst && card.cost > c.energy) { run.log = `Not enough energy for ${card.name}.`; paint(); return; }
  if (card.kind === 'attack' && c.enemies.filter(e => e.hp > 0).length > 1 && c.selected !== i) {
    c.selected = i; run.log = `${card.name} ready — click a foe to strike.`; sfx.draw(); paint(); return;
  }
  const target = c.enemies.findIndex(e => e.hp > 0);
  doPlay(i, target);
}
function clickTarget(idx) {
  const c = run.combat; if (!c || c.selected < 0) return;
  doPlay(c.selected, idx);
}
function doPlay(i, target) {
  const events = playCard(run, i, target);
  run.combat.selected = -1;
  sfx.play(); paint(); playEvents(run, events, sfx);
  afterAction();
}
function doEndTurn() {
  const events = endTurn(run);
  paint(); playEvents(run, events, sfx);
  afterAction();
}
function afterAction() {
  setTimeout(() => {
    if (run.screen === 'reward') rewardOverlay();
    if (run.screen === 'victory') endOverlay(true);
    if (run.screen === 'over') endOverlay(false);
    paint();
    if (demo) scheduleDemo();
  }, 650);
}
function rewardOverlay() {
  const r = run.reward;
  showOverlay('✦ Victory ✦',
    `+${r.gold} ink gathered.${r.relic ? ` Elite prize: <b>${r.relic.art} ${r.relic.name}</b> — ${r.relic.text}` : ''}<br>Choose one card to press into your deck, or skip.`,
    r.cards.map((id, i) => `<div class="choice" data-pick="${i}">${cardHtml(id, 0, { flat: true })}</div>`).join('')
    + '<button class="big-choice" data-pick="skip">Skip<br><small>keep the deck lean</small></button>');
  document.querySelectorAll('[data-pick]').forEach(el => el.onclick = () => {
    if (el.dataset.pick !== 'skip') { run.deck.push(r.cards[+el.dataset.pick]); run.log = `${CARDS[r.cards[+el.dataset.pick]].name} pressed into your deck (${run.deck.length} cards).`; }
    if (r.relic && !run.relics.includes(r.relic.id)) run.relics.push(r.relic.id);
    run.screen = 'map'; hideOverlay(); paint(); if (demo) scheduleDemo();
  });
}
function restOverlay() {
  showOverlay('🛏️ A Quiet Landing', 'Moonlight pools on the glass. Rest, or press a card thinner and stronger?',
    `<button class="big-choice" id="rest-heal">Rest<br><small>heal ${Math.round(run.maxHp * 0.3)} HP</small></button>
     <button class="big-choice" id="rest-thin">Thin the deck<br><small>remove a starting card</small></button>`);
  document.getElementById('rest-heal').onclick = () => {
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
    run.log = 'You rest among the ferns. The lamp burns steadier.'; leaveRoom();
  };
  document.getElementById('rest-thin').onclick = () => {
    const i = run.deck.findIndex(id => id === 'pin' || id === 'lamplight');
    if (i >= 0) run.deck.splice(i, 1);
    run.log = `A worn card is composted. Deck: ${run.deck.length} cards.`; leaveRoom();
  };
}
function shopOverlay() {
  const stock = ['guillotine', 'bloom', 'quick'].filter(id => !run.deck.includes(id));
  showOverlay('🛒 The Ink Merchant', `A beetle in spectacles polishes rare cards. You carry <b>${run.gold} ink</b>.`,
    stock.map(id => `<div class="choice" data-buy="${id}">${cardHtml(id, 0, { flat: true })}</div>`).join('')
    + '<button class="big-choice" id="shop-leave">Leave<br><small>cards cost 60 ink</small></button>');
  document.querySelectorAll('[data-buy]').forEach(el => el.onclick = () => {
    if (run.gold < 60) { run.log = 'Not enough ink.'; leaveRoom(); return; }
    run.gold -= 60; run.deck.push(el.dataset.buy);
    run.log = `Bought ${CARDS[el.dataset.buy].name}. Deck: ${run.deck.length}.`; leaveRoom();
  });
  document.getElementById('shop-leave').onclick = leaveRoom;
}
function eventOverlay() {
  showOverlay('❓ A Moth in a Jar', 'A tiny moth taps the glass in Morse: <i>“trade a memory for a map?”</i>',
    `<button class="big-choice" id="ev-yes">Open the jar<br><small>lose 6 HP, gain a relic</small></button>
     <button class="big-choice" id="ev-no">Walk on<br><small>gain 25 ink instead</small></button>`);
  document.getElementById('ev-yes').onclick = () => {
    run.hp = Math.max(1, run.hp - 6);
    const relic = RELICS.find(r => !run.relics.includes(r.id));
    if (relic) { run.relics.push(relic.id); if (relic.id === 'amber') { run.maxHp += 10; run.hp += 10; } }
    run.log = relic ? `The moth leaves ${relic.art} ${relic.name}.` : 'The moth bows and vanishes.';
    leaveRoom();
  };
  document.getElementById('ev-no').onclick = () => { run.gold += 25; run.log = 'You pocket loose ink from the sill.'; leaveRoom(); };
}
function leaveRoom() { run.screen = 'map'; hideOverlay(); paint(); if (demo) scheduleDemo(); }
function endOverlay(won) {
  showOverlay(won ? '🌕 Dawn Breaks — You Win!' : '🌑 The Lamp Goes Out',
    `Floors climbed: <b>${run.floor}/12</b> · Foes pinned: <b>${run.kills}</b> · Cards played: <b>${run.cardsPlayed}</b> · Deck: <b>${run.deck.length}</b> cards · Relics: <b>${run.relics.length}</b>`,
    '<button class="big-choice" id="again">↻ New run<br><small>a different climb every time</small></button>');
  document.getElementById('again').onclick = () => { stopDemo(); run = newRun(); hideOverlay(); paint(); };
}
// Demo autopilot: a greedy little archivist, fun to watch and screenshot.
function demoStep() {
  if (!demo) return;
  if (run.screen === 'map') {
    const open = run.map[run.at ? run.at.row + 1 : 0] || [];
    const pick = open.find(n => n.kind === 'elite') || open[0];
    if (pick) enter(pick); return;
  }
  if (run.screen === 'reward') { document.querySelector('[data-pick="0"]')?.click(); return; }
  if (['rest', 'shop', 'event'].includes(run.screen)) {
    document.querySelector('#overlay-choices .big-choice, #overlay-choices .choice')?.click(); return;
  }
  if (run.screen === 'victory' || run.screen === 'over') { stopDemo(); return; }
  const c = run.combat; if (!c || c.over) return;
  const incoming = c.enemies.reduce((s, e) => s + (e.hp > 0 ? intentDamage(e) : 0), 0);
  const playable = c.hand.map((id, i) => ({ id, i, card: CARDS[id] }))
    .filter(x => c.freeFirst || x.card.cost <= c.energy);
  if (!playable.length) { doEndTurn(); return; }
  const wantBlock = incoming - c.block > 7;
  const pick = playable.find(x => x.card.draw && x.card.cost === 0)
    || (wantBlock && playable.find(x => x.card.block || x.card.mirrorBlock))
    || playable.filter(x => x.card.dmg || x.card.dmgAll).sort((a, b) => (b.card.dmg || b.card.dmgAll) - (a.card.dmg || a.card.dmgAll))[0]
    || playable[0];
  const weakest = c.enemies.filter(e => e.hp > 0).sort((a, b) => a.hp - b.hp)[0];
  doPlay(pick.i, weakest ? weakest.idx : 0);
}
function scheduleDemo() { clearTimeout(demoTimer); demoTimer = setTimeout(demoStep, 1050); }
function stopDemo() { demo = false; clearTimeout(demoTimer); document.getElementById('demo-btn').textContent = '▶ Watch demo'; }

document.getElementById('end-turn').onclick = doEndTurn;
document.getElementById('new-btn').onclick = () => { stopDemo(); run = newRun(); hideOverlay(); paint(); };
document.getElementById('demo-btn').onclick = (e) => {
  demo = !demo; e.target.textContent = demo ? '⏸ Stop demo' : '▶ Watch demo';
  if (demo) scheduleDemo(); else clearTimeout(demoTimer);
};
window.addEventListener('keydown', (e) => {
  if (run.screen !== 'combat') return;
  if (e.key >= '1' && e.key <= '9') clickCard(+e.key - 1);
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); doEndTurn(); }
});
(function skyLoop(t) { drawSky(t || 0); requestAnimationFrame(skyLoop); })();

// Deterministic scenes so screenshots show real gameplay at its best.
function scene(name) {
  run = newRun(20261213);
  run.hp = 54; run.gold = 132; run.relics = ['brass-key', 'inkwell', 'bell'];
  run.deck = [...run.deck, 'swarm', 'moonbite', 'bloom', 'quick'];
  if (name === 'map') {
    run.floor = 7; run.visited = new Set(['0-1', '1-0', '2-2', '3-0', '4-1', '5-0', '6-1']);
    run.at = run.map[6][0]; run.screen = 'map';
    run.log = 'Two roads glow: an elite owl above, a quiet landing beside it. Choose.';
    paint(); return;
  }
  const node = name === 'boss' ? run.map[11][0] : run.map[3][0];
  run.floor = name === 'boss' ? 12 : 4;
  run.visited = new Set(['0-1', '1-0', '2-2']);
  enterNode(run, node);
  const c = run.combat;
  if (name === 'boss') { c.enemies[0].moveIdx = 0; c.enemies[0].hp = 86; c.enemies[0].vuln = 2; c.enemies[0].poison = 5; }
  else { c.enemies = c.enemies.slice(0, 1); }
  c.hand = ['moonbite', 'swarm', 'lamplight', 'dust', 'quick'];
  c.energy = 3; c.block = 9; c.chain = 2; c.strength = 2; c.turn = 3;
  c.drawPile = run.deck.slice(0, 7); c.discard = run.deck.slice(7, 10);
  run.log = name === 'boss'
    ? 'Turn 3 — she winds up 18 moonfall. Block, or burst her down first?'
    : 'Turn 3 — Moonbite is ready and the foe is Vulnerable. Click a card, then a foe.';
  paint();
  if (name === 'reward') {
    run.screen = 'reward';
    run.reward = { gold: 34, cards: ['guillotine', 'bloom', 'starfall'], relic: RELICS[3] };
    paint(); rewardOverlay();
    return;
  }
  // freeze a juicy mid-hit frame for the cover shot (same .dmg styling,
  // held still so a screenshot catches the number at full strength)
  if (name !== 'boss') c.enemies[0].hp = Math.max(9, c.enemies[0].hp - 16);
  paint();
  const fx = document.getElementById('fx-layer');
  const frozen = (x, y, text, cls) => {
    const el = document.createElement('div');
    el.className = 'dmg ' + cls; el.textContent = text;
    el.style.cssText = `left:${x}px;top:${y}px;animation:none;opacity:1;transform:translateY(-26px) scale(1.12)`;
    fx.appendChild(el);
  };
  frozen(872, 196, name === 'boss' ? '-19' : '-16', '');
  frozen(150, 128, '+5 ♥', 'good');
  frozen(806, 252, '🛡 4', 'block');
}
const wanted = new URLSearchParams(location.search).get('scene');
if (wanted) scene(wanted); else paint();
