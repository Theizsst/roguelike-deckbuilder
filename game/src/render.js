// Painting: map, foes with intent badges, the fanned hand, and juice
// (floating damage numbers, sparks, screen shake) from state events.
import { CARDS, RELICS } from './cards.js';
import { intentOf, openNodes } from './state.js';

const $ = (id) => document.getElementById(id);
export const NODE_ICON = { fight: '⚔️', elite: '👑', boss: '🌙', rest: '🛏️', shop: '🛒', event: '❓' };

export function drawSky(t = 0) {
  const cv = $('sky'), g = cv.getContext('2d');
  g.clearRect(0, 0, 1280, 720);
  // moon + halo
  const moon = g.createRadialGradient(1010, 120, 10, 1010, 120, 190);
  moon.addColorStop(0, 'rgba(255,240,200,.95)'); moon.addColorStop(0.22, 'rgba(255,233,173,.55)');
  moon.addColorStop(1, 'rgba(255,233,173,0)');
  g.fillStyle = moon; g.fillRect(760, -80, 520, 440);
  g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(1010, 120, 46, 0, 7); g.fill();
  g.fillStyle = '#0d2a36'; g.beginPath(); g.arc(1032, 106, 40, 0, 7); g.fill();
  // glasshouse arches
  g.strokeStyle = 'rgba(159,216,255,.20)'; g.lineWidth = 5;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(240 + i * 220, 560, 300, Math.PI, 0); g.stroke(); }
  g.strokeStyle = 'rgba(159,216,255,.10)';
  for (let x = 120; x < 1280; x += 110) { g.beginPath(); g.moveTo(x, 720); g.lineTo(x + 60, 300); g.stroke(); }
  // drifting spores / fireflies
  for (let i = 0; i < 70; i++) {
    const x = (i * 173 + Math.sin(t / 900 + i) * 22) % 1280;
    const y = (i * 97 + Math.cos(t / 1100 + i * 2) * 16) % 640;
    g.fillStyle = i % 4 ? 'rgba(255,217,122,.75)' : 'rgba(174,230,255,.8)';
    g.beginPath(); g.arc(x, y, i % 3 + 1.4, 0, 7); g.fill();
  }
  // plant silhouettes along the floor
  g.fillStyle = 'rgba(6,24,20,.92)';
  for (let i = 0; i < 26; i++) {
    const x = i * 52 + 8, h = 60 + (i * 37) % 90;
    g.beginPath(); g.ellipse(x, 726 - h / 2, 15, h / 2, (i % 5 - 2) * 0.22, 0, 7); g.fill();
  }
}

export function cardHtml(cardId, i, opts = {}) {
  const c = CARDS[cardId];
  const rot = opts.flat ? 0 : (i - (opts.total - 1) / 2) * 4.2;
  const lift = opts.flat ? 0 : Math.abs(i - (opts.total - 1) / 2) * 7;
  return `<div class="card ${opts.cls || ''}" data-hand="${i}" style="transform:rotate(${rot}deg) translateY(${lift}px)">
    <div class="cost">${opts.free ? 0 : c.cost}</div>
    <h3>${c.name}</h3>
    <div class="art" style="background:${c.hue}">${c.art}</div>
    <div class="type">${c.kind}</div><p>${c.text}</p>
    ${opts.flat ? '' : `<div class="key">${i + 1}</div>`}</div>`;
}

export function render(run, handlers) {
  $('stat-hp').textContent = `♥ ${run.hp}/${run.maxHp}`;
  $('stat-gold').textContent = `◉ ${run.gold} ink`;
  $('stat-floor').textContent = `Floor ${Math.max(1, run.floor)}/12 · Glasshouse`;
  $('stat-deck').textContent = `Deck ${run.deck.length}`;
  $('relics').textContent = run.relics.map(id => (RELICS.find(r => r.id === id) || {}).art || '').join('');
  $('relics').title = run.relics.map(id => { const r = RELICS.find(x => x.id === id); return r ? `${r.name}: ${r.text}` : ''; }).join('\n');
  $('log').textContent = run.log;
  renderMap(run, handlers);
  const c = run.combat;
  $('hero-hp-fill').style.width = Math.max(0, run.hp / run.maxHp * 100) + '%';
  $('hero-hp-text').textContent = `${run.hp} / ${run.maxHp}`;
  $('hero-status').textContent = c && run.screen === 'combat'
    ? [c.block ? `🛡 ${c.block} Block` : '', c.strength ? `⬆ +${c.strength} strength` : '',
       c.thorns ? `🌹 thorns ${c.thorns}` : ''].filter(Boolean).join(' · ') : '';
  renderEnemies(run, handlers);
  renderHand(run, handlers);
}

function renderMap(run, handlers) {
  const box = $('map-nodes'); box.innerHTML = '';
  const open = new Set(run.screen === 'map' ? openNodes(run) : []);
  const pos = (n) => ({ x: 24 + n.col * 60, y: 388 - n.row * 33 });
  run.map.flat().forEach(n => {
    const next = run.map[n.row + 1] || [];
    next.forEach(m => {
      const a = pos(n), b = pos(m), len = Math.hypot(b.x - a.x, b.y - a.y);
      const edge = document.createElement('div'); edge.className = 'map-edge';
      edge.style.cssText = `left:${a.x}px;top:${a.y}px;width:${len}px;transform:rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad)`;
      box.appendChild(edge);
    });
  });
  run.map.flat().forEach(n => {
    const p = pos(n), el = document.createElement('div');
    el.className = 'map-node' + (n.kind === 'boss' ? ' boss' : '')
      + (run.visited.has(n.id) ? ' done' : '') + (run.at && run.at.id === n.id ? ' here' : '')
      + (open.has(n.id) ? ' open' : '');
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    el.textContent = NODE_ICON[n.kind]; el.title = n.kind;
    if (open.has(n.id)) el.onclick = () => handlers.enter(n);
    box.appendChild(el);
  });
}

function renderEnemies(run, handlers) {
  const zone = $('enemy-zone'); zone.innerHTML = '';
  const c = run.combat;
  if (!c || run.screen !== 'combat') return;
  c.enemies.forEach(e => {
    const m = intentOf(e);
    const el = document.createElement('div');
    el.className = 'enemy' + (e.hp <= 0 ? ' dead' : '') + (c.selected >= 0 && e.hp > 0 ? ' targetable' : '');
    el.innerHTML = `<div class="enemy-art">
        ${e.hp > 0 ? `<div class="intent ${m.kind === 'attack' ? '' : m.kind}">${m.kind === 'attack' ? '⚔ ' + Math.max(0, m.value + e.strength - e.weaken) + (m.hits ? ' ×' + m.hits : '') : m.label}</div>` : ''}
        <div class="glyph">${e.glyph}</div></div>
      <div class="nameplate">${e.name}</div>
      <div class="hpbar"><i style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></i><span>${Math.max(0, e.hp)} / ${e.maxHp}</span></div>
      <div class="enemy-status">${[e.block ? `🛡 ${e.block}` : '', e.vuln ? `💢 Vulnerable ${e.vuln}` : '',
        e.poison ? `☠ Poison ${e.poison}` : '', e.strength ? `⬆ +${e.strength}` : ''].filter(Boolean).join(' · ')}</div>`;
    el.onclick = () => handlers.target(e.idx);
    zone.appendChild(el);
  });
}

function renderHand(run, handlers) {
  const c = run.combat, hand = $('hand');
  const inCombat = c && run.screen === 'combat' && !c.over;
  hand.innerHTML = inCombat ? c.hand.map((id, i) => cardHtml(id, i, {
    total: c.hand.length, free: c.freeFirst && i === c.selected,
    cls: (i === c.selected ? 'selected ' : '') + (!c.freeFirst && CARDS[id].cost > c.energy ? 'unaffordable' : ''),
  })).join('') : '';
  hand.querySelectorAll('.card').forEach(el => el.onclick = () => handlers.card(+el.dataset.hand));
  $('draw-count').textContent = c ? c.drawPile.length : run.deck.length;
  $('discard-count').textContent = c ? c.discard.length : 0;
  $('energy').innerHTML = inCombat
    ? Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
        `<div class="orb ${i < c.energy ? '' : 'spent'}"></div>`).join('')
      + `<div id="energy-label">${c.energy}/${c.maxEnergy} energy</div>` : '';
  $('chain').textContent = inCombat && c.chain ? `🌸 Bloom chain ×${c.chain}` : 'Bloom chain ×0';
  $('end-turn').disabled = !inCombat;
  $('end-turn').style.opacity = inCombat ? 1 : 0.45;
}

export function banner(text) {
  const b = $('banner'); b.textContent = text; b.classList.add('show');
  setTimeout(() => b.classList.remove('show'), 1500);
}
function floatText(x, y, text, cls = '') {
  const el = document.createElement('div'); el.className = 'dmg ' + cls;
  el.textContent = text; el.style.left = x + 'px'; el.style.top = y + 'px';
  $('fx-layer').appendChild(el); setTimeout(() => el.remove(), 1050);
}
function sparks(x, y, n = 14) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div'); s.className = 'spark';
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', (Math.random() * 190 - 95) + 'px');
    s.style.setProperty('--dy', (Math.random() * -170 - 20) + 'px');
    $('fx-layer').appendChild(s); setTimeout(() => s.remove(), 750);
  }
}
// Turn state events into juice at the right screen spots.
export function playEvents(run, events, sfx) {
  const arena = $('arena').getBoundingClientRect();
  const enemyPos = (idx) => {
    const els = document.querySelectorAll('.enemy');
    const el = els[idx]; if (!el) return { x: 760, y: 180 };
    const r = el.getBoundingClientRect();
    return { x: r.left - arena.left + r.width / 2 - 20, y: r.top - arena.top + 60 };
  };
  events.forEach((ev, i) => setTimeout(() => {
    if (ev.type === 'damage') {
      const p = enemyPos(ev.enemy);
      floatText(p.x, p.y, ev.poison ? `☠ ${ev.amount}` : `-${ev.amount}`, ev.amount >= 14 ? '' : 'bad');
      if (ev.blocked) floatText(p.x - 46, p.y + 44, `🛡 ${ev.blocked}`, 'block');
      sparks(p.x + 20, p.y + 30, ev.amount >= 14 ? 26 : 13);
      const el = document.querySelectorAll('.enemy')[ev.enemy];
      if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 320); }
      if (ev.amount >= 14) { $('stage').classList.add('shake'); setTimeout(() => $('stage').classList.remove('shake'), 340); }
      sfx.hit(ev.amount >= 14);
    } else if (ev.type === 'hurt') {
      floatText(150, 150, ev.amount ? `-${ev.amount}` : '🛡 blocked', ev.amount ? 'bad' : 'block');
      if (ev.amount) { $('hero-art').classList.add('hit'); setTimeout(() => $('hero-art').classList.remove('hit'), 320); sfx.hurt(); }
      else sfx.block();
    } else if (ev.type === 'heal' && ev.amount) { floatText(150, 130, `+${ev.amount} ♥`, 'good'); sfx.heal(); }
    else if (ev.type === 'block' && ev.amount) { floatText(150, 130, `🛡 +${ev.amount}`, 'block'); sfx.block(); }
    else if (ev.type === 'kill') banner('✦ FOE PINNED ✦');
    else if (ev.type === 'victory') { banner('✦ VICTORY ✦'); sfx.win(); }
    else if (ev.type === 'defeat') { banner('THE LAMP GOES OUT'); sfx.lose(); }
    else if (ev.type === 'draw') sfx.draw();
  }, i * 190));
}
export function showOverlay(title, text, choicesHtml) {
  $('overlay-title').innerHTML = title;
  $('overlay-text').innerHTML = text;
  $('overlay-choices').innerHTML = choicesHtml;
  $('overlay').hidden = false;
}
export const hideOverlay = () => { $('overlay').hidden = true; };
