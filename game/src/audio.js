// Tiny WebAudio synth: card snaps, hits, heals. No files, no network.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  const ac = ensure(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
export const sfx = {
  draw: () => tone(660, 0.09, 'triangle', 0.06, 990),
  play: () => tone(520, 0.12, 'triangle', 0.1, 780),
  hit: (big) => { tone(big ? 140 : 220, 0.18, 'sawtooth', 0.14, 60); tone(880, 0.08, 'square', 0.05, 440); },
  block: () => tone(330, 0.14, 'sine', 0.12, 262),
  heal: () => { tone(523, 0.16, 'sine', 0.09); setTimeout(() => tone(784, 0.2, 'sine', 0.09), 90); },
  hurt: () => tone(196, 0.22, 'sawtooth', 0.13, 98),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.11), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'sine', 0.11), i * 170)),
};
