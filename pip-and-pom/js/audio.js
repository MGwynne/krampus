// ---------------------------------------------------------------------------
// audio.js: all sound is made from simple beeps and noise, except for
// the voices of Master Santa and Krampus in the films (and when they see your pet). The music is traditional carols written as note lists. The sound maker
// started as a copy of the one in the Krampus game; the tunes are different.
// ---------------------------------------------------------------------------
import { get, put } from './store.js';
let ctx = null, master, musicBus, noiseBuf;
export let muted = false;
muted = get('pip-and-pom-muted') === '1';

// Browsers only allow sound after a key press or tap.
export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.32; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export function toggleMute() {
  muted = !muted;
  put('pip-and-pom-muted', muted ? '1' : '0');
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

function tone(freq, to, time, vol = 0.2, type = 'square', delay = 0, bus = master) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + time);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g).connect(bus); o.start(t); o.stop(t + time + 0.02);
}
function noise(time, vol = 0.2, freq = 1200, type = 'lowpass', delay = 0) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.4); s.stop(t + time);
}
const notes = (list, step, len, vol, type) => list.forEach((f, i) => tone(f, f, len, vol, type, i * step));

const SOUNDS = {
  swing: () => { noise(0.12, 0.16, 2600, 'bandpass'); tone(700, 260, 0.09, 0.04, 'triangle'); },
  hit: () => { tone(320, 110, 0.12, 0.2); noise(0.07, 0.2, 1800); },
  block: () => { tone(1500, 1300, 0.12, 0.12, 'triangle'); tone(980, 900, 0.18, 0.1, 'triangle'); },
  hurt: () => { tone(240, 80, 0.25, 0.25, 'sawtooth'); },
  defeat: () => { tone(420, 60, 0.28, 0.18); noise(0.22, 0.18, 900); },
  land: () => { tone(180, 90, 0.1, 0.16, 'triangle'); },
  boom: () => { noise(0.45, 0.45, 700); tone(130, 36, 0.4, 0.35, 'sine'); },
  thump: () => { tone(110, 34, 0.3, 0.45, 'sine'); noise(0.14, 0.25, 420); },
  roar: () => { tone(130, 55, 0.9, 0.3, 'sawtooth'); tone(97, 48, 0.9, 0.25, 'square'); noise(0.8, 0.16, 500); },
  intro: () => { notes([147, 139, 131, 98], 0.22, 0.42, 0.22, 'sawtooth'); },
  bossDown: () => { notes([392, 370, 349, 330, 262, 196], 0.12, 0.3, 0.16, 'square'); noise(1, 0.3, 500, 'lowpass', 0.5); },
  chestPop: () => notes([523, 659, 784], 0.06, 0.14, 0.14, 'triangle'),
  chest: () => notes([392, 494, 587, 784, 988], 0.08, 0.26, 0.16, 'triangle'),
  door: () => { noise(0.35, 0.16, 500); tone(90, 150, 0.32, 0.14, 'triangle'); },
  level: () => notes([523, 659, 784, 1047, 1319], 0.09, 0.35, 0.15, 'triangle'),
  item: () => notes([880, 1175], 0.07, 0.2, 0.14, 'triangle'),
  throw: () => tone(420, 820, 0.14, 0.12, 'triangle'),
  heal: () => notes([523, 659, 880], 0.08, 0.3, 0.13, 'sine'),
  ice: () => notes([1568, 1976, 2349, 2637], 0.05, 0.3, 0.08, 'sine'),
  good: () => notes([659, 880], 0.1, 0.25, 0.15, 'triangle'),
  bad: () => notes([220, 175], 0.13, 0.22, 0.17, 'square'),
  solve: () => notes([523, 659, 784, 1047], 0.12, 0.4, 0.15, 'triangle'),
  outfit: () => notes([523, 659, 784, 1047, 1319, 1568], 0.07, 0.3, 0.13, 'triangle'),
  dash: () => { noise(0.25, 0.2, 1800, 'bandpass'); tone(300, 900, 0.2, 0.1, 'triangle'); },
  down: () => notes([392, 330, 262, 196], 0.14, 0.3, 0.16, 'triangle'),
  revive: () => notes([392, 523, 659, 784, 1047], 0.08, 0.3, 0.15, 'triangle'),
  no: () => tone(200, 150, 0.12, 0.1, 'triangle'),
  shield: () => notes([784, 988, 1175, 1568], 0.05, 0.4, 0.1, 'sine'),
  splat: () => { noise(0.16, 0.22, 900); tone(260, 90, 0.12, 0.12, 'triangle'); },
  pop: () => tone(300, 1100, 0.09, 0.18, 'triangle'),
  spin: () => { noise(0.3, 0.2, 3200, 'bandpass'); tone(500, 200, 0.28, 0.07, 'triangle'); },
  bells: () => { for (let i = 0; i < 6; i++) tone(2100 + (i % 2) * 420, 2050, 0.12, 0.07, 'triangle', i * 0.09); },
  drum1: () => { tone(150, 60, 0.3, 0.4, 'sine'); noise(0.08, 0.15, 900); }, drum2: () => { tone(210, 90, 0.3, 0.4, 'sine'); noise(0.08, 0.15, 1200); }, drum3: () => { tone(290, 130, 0.3, 0.4, 'sine'); noise(0.08, 0.15, 1600); },
  wind: () => { noise(0.9, 0.1, 420); noise(0.95, 0.12, 600, 'lowpass', 0.6); noise(0.95, 0.1, 380, 'lowpass', 1.3); tone(55, 49, 3.4, 0.16, 'sine'); },
  thunder: () => { noise(0.9, 0.4, 340); noise(0.95, 0.25, 160, 'lowpass', 0.3); tone(70, 30, 0.9, 0.3, 'sine'); },
  squeal: () => { tone(300, 1900, 1.4, 0.13, 'triangle'); tone(306, 1960, 1.4, 0.06, 'square'); },
  scream: () => { for (let i = 0; i < 14; i++) tone(420 + i * 26 + (i % 2) * 70, 400 + i * 30 + (i % 2 ? 0 : 80), 0.24, 0.075, 'sawtooth', i * 0.17); tone(160, 340, 2.5, 0.12, 'sawtooth'); noise(0.9, 0.08, 2200, 'bandpass'); noise(0.95, 0.1, 2600, 'bandpass', 0.8); noise(0.95, 0.12, 3000, 'bandpass', 1.6); },
  firework: () => { tone(500, 1500, 0.22, 0.04, 'sine'); noise(0.4, 0.13, 2400, 'bandpass', 0.22); },
  friend: () => notes([784, 988, 1319, 1568], 0.06, 0.22, 0.12, 'triangle'),
  dizzy: () => { for (let i = 0; i < 5; i++) tone(700 + (i % 2) * 260, 500 + (i % 2) * 260, 0.13, 0.08, 'sine', i * 0.1); },
  tick: () => tone(1500, 900, 0.04, 0.16, 'square'),
  purr: () => { for (let i = 0; i < 14; i++) tone(i % 7 < 4 ? 62 : 54, 48, 0.05, 0.3, 'sawtooth', i * 0.07); },
  meow: () => { tone(520, 880, 0.12, 0.12, 'triangle'); tone(880, 480, 0.28, 0.12, 'triangle', 0.12); },
  chirp: () => { tone(900, 1500, 0.07, 0.12, 'triangle'); tone(1100, 1700, 0.08, 0.12, 'triangle', 0.1); },
  growl: () => { tone(150, 90, 0.35, 0.18, 'sawtooth'); tone(300, 420, 0.2, 0.08, 'triangle', 0.3); },
  bark: () => { tone(230, 120, 0.1, 0.16, 'sawtooth'); tone(280, 110, 0.12, 0.16, 'sawtooth', 0.13); },
  howl: () => { tone(180, 430, 0.5, 0.14, 'triangle'); tone(430, 230, 0.7, 0.13, 'triangle', 0.45); },
  root: () => { noise(0.3, 0.28, 520); tone(70, 190, 0.22, 0.24, 'triangle'); },
  whisper: () => { for (let i = 0; i < 4; i++) noise(0.22, 0.07, 2600 + (i % 2) * 1300, 'bandpass', i * 0.17); tone(330, 311, 0.8, 0.025, 'sine'); },
  portal: () => { tone(90, 520, 1.1, 0.16, 'sine'); tone(95, 780, 1.1, 0.08, 'triangle'); noise(1, 0.12, 900, 'bandpass'); },
  bzzt: () => { for (let i = 0; i < 5; i++) tone(90 + i % 3 * 340, 80 + i % 2 * 500, 0.05, 0.09, 'square', i * 0.05); noise(0.22, 0.1, 3400, 'highpass'); },
  coin: () => notes([988, 1319], 0.08, 0.3, 0.12, 'square'),
  charge: () => { tone(120, 900, 1, 0.07, 'sawtooth'); },
  laser: () => { tone(1400, 120, 0.25, 0.14, 'sawtooth'); },
  zap: () => { tone(1400, 220, 0.14, 0.1, 'sawtooth'); tone(900, 1700, 0.08, 0.06, 'square'); },
  off: () => notes([784, 622, 415, 466], 0.24, 0.4, 0.14, 'triangle'),
  click: () => { tone(2400, 1200, 0.03, 0.1, 'square'); setTimeout(() => tone(1500, 700, 0.05, 0.08, 'square'), 70); },
  menu: () => tone(660, 720, 0.06, 0.07, 'triangle'),
  magic: () => { tone(300, 1200, 0.3, 0.12, 'sine'); tone(310, 900, 0.3, 0.08, 'sawtooth'); },
};
let silent = false;
export const silence = on => { silent = on; };          // when fights go by very fast, nobody wants to hear them
export function sfx(name) { if (!silent) SOUNDS[name]?.(); }

// ------------------------------------------------------- the two voices ---
// The only sound files in the game. If one cannot be loaded, the words on the screen still tell the story.
const voices = {}; let voice = null, turn = 0;
// They are big, so they come last (see quietly in later.js), or when they are needed soon. A voice that did not come is tried again.
const files = {}, fetchVoice = n => files[n] ??= fetch(new URL(`../sound/${n}.wav`, import.meta.url), { priority: 'low' }).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).catch(e => { delete files[n]; throw e; });
export const VOICES = [...Array.from({ length: 11 }, (_, i) => `santa-${i + 1}`), ...Array.from({ length: 13 }, (_, i) => `krampus-${i + 1}`)].map(n => () => fetchVoice(n));
export function loadVoices(names) {
  if (!ctx) return;
  for (const n of names) voices[n] ??= fetchVoice(n).then(b => new Promise((ok, no) => ctx.decodeAudioData(b.slice(0), ok, no))).catch(() => { delete voices[n]; return null; });
}
export async function say(name) {
  hush(); loadVoices([name]); const mine = ++turn, asked = performance.now(), sound = await voices[name];
  if (!sound || mine !== turn || ctx.state !== 'running' || performance.now() - asked > 700) return;
  const g = ctx.createGain(); g.gain.value = 0.75; voice = ctx.createBufferSource(); voice.buffer = sound; voice.connect(g).connect(master); voice.start(ctx.currentTime);
}
export function hush() { turn++; try { voice?.stop(ctx.currentTime); } catch { /* already finished */ } voice = null; }

// ------------------------------------------------------------------ music ---
// Notes are [name, beats]. "-" is a rest.
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, B: 11, Eb: 3 };
const freq = n => { const m = /^([A-G][#b]?)(\d)$/.exec(n); return m ? 440 * 2 ** ((N[m[1]] + (m[2] - 4) * 12 - 9) / 12) : 0; };
const parse = s => s.trim().split(/\s+/).map(x => { const [n, b] = x.split(':'); return [n, Number(b || 1)]; });

const JINGLE = 'B4 B4 B4:2 B4 B4 B4:2 B4 D5 G4:1.5 A4:0.5 B4:4 C5 C5 C5:1.5 C5:0.5 C5 B4 B4 B4:0.5 B4:0.5 B4 A4 A4 B4 A4:2 D5:2 ' +
  'B4 B4 B4:2 B4 B4 B4:2 B4 D5 G4:1.5 A4:0.5 B4:4 C5 C5 C5:1.5 C5:0.5 C5 B4 B4 B4:0.5 B4:0.5 D5 D5 C5 A4 G4:4';
const HALLS = 'C5:1.5 Bb4:0.5 A4 G4 F4 G4 A4 F4 G4:0.5 A4:0.5 Bb4:0.5 G4:0.5 A4:1.5 G4:0.5 F4 E4 F4:2 '.repeat(2) +
  'G4:1.5 A4:0.5 Bb4 G4 A4:1.5 Bb4:0.5 C5 G4 A4:0.5 B4:0.5 C5 D5:0.5 E5:0.5 F5 E5 D5 C5:2 C5:1.5 Bb4:0.5 A4 G4 F4 G4 A4 F4 D5:0.5 D5:0.5 D5:0.5 D5:0.5 C5:1.5 Bb4:0.5 A4 G4 F4:2 ';
const EMMANUEL = 'E4 G4 B4 B4 B4 A4 C5 B4 A4 G4:3 A4 B4 G4 E4 G4 A4 F#4 E4 D4 E4:3 A4 E4 E4 F#4 G4 F#4 E4 D4:3 G4 A4 B4 B4 B4 A4 C5 B4 A4 G4:3 D5:3 B4:3 B4 B4 A4 C5 B4 A4 G4:3 A4 B4 G4 E4 G4 A4 F#4 E4 D4 E4:3';
const JOY = 'D5:2 C#5:1.5 B4:0.5 A4:3 G4 F#4:2 E4:2 D4:3 A4 B4:3 B4 C#5:3 C#5 D5:4 D5 D5 C#5 B4 A4 A4:1.5 G4:0.5 F#4 D5 D5 C#5 B4 A4 A4:1.5 G4:0.5 F#4';
// Not a carol: a slow, creeping tune made up for the Tanglewood.
const CREEP = 'D4:1.5 F4:0.5 E4 A3 C4:1.5 Bb3:0.5 A3:2 D4 E4 F4 G#4 A4:3 -:1 Bb4:1.5 A4:0.5 F4 D4 E4:1.5 F4:0.5 C#4:2 D4 A3 F4 E4 D4:3 -:1';
// Made up for the Spanish world: four steps down, the way a guitar player from the south likes it.
const OLE = 'E5:0.5 F5:0.5 E5 D5:0.5 C5:0.5 A4:2 A4:0.5 B4:0.5 C5 B4:0.5 A4:0.5 G4:2 F4:0.5 G4:0.5 A4 C5:0.5 B4:0.5 A4 G4 G#4:0.5 A4:0.5 B4 G#4 E4:2 E5:0.5 E5:0.5 G5 F5:0.5 E5:0.5 F5 E5 D5:0.5 E5:0.5 F5 E5:0.5 D5:0.5 E5 D5 C5:0.5 D5:0.5 E5 D5:0.5 C5:0.5 D5 C5 B4:0.5 C5:0.5 D5 C5:0.5 B4:0.5 E4:2';
// Silent Night, as slow as somebody falling asleep
const SILENT = 'G4:1.5 A4:0.5 G4 E4:3 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 ' + 'A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 '.repeat(2) + 'D5:2 D5 F5:1.5 D5:0.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:0.5 D4 C4:3 -:3';
const SONGS = {
  night:   { tune: parse(SILENT), bass: parse(('C3 G3 E3 '.repeat(4) + 'G2 D3 B3 '.repeat(2) + 'C3 G3 E3 '.repeat(2) + ('F2 C3 A3 '.repeat(2) + 'C3 G3 E3 '.repeat(2)).repeat(2) + 'G2 D3 B3 '.repeat(2) + 'C3 G3 E3 '.repeat(3) + 'G2 D3 B3 ' + 'C3 G3 E3 '.repeat(2))), beat: 0.56, wave: 'triangle' },
  spain:   { tune: parse(OLE), bass: parse('A2 E3:0.5 E3:0.5 A2 E3 G2 D3:0.5 D3:0.5 G2 D3 F2 C3:0.5 C3:0.5 F2 C3 E2 B2:0.5 B2:0.5 E2 G#2'), beat: 0.33, wave: 'triangle' },
  // Made up for the Christmas dinner: a fat, happy tune that bounces like a plate of sprouts
  dinner:  { tune: parse('C5 E5:0.5 E5:0.5 G5 E5 F5 D5:0.5 D5:0.5 B4:2 C5 E5:0.5 E5:0.5 G5 A5 G5:0.5 F5:0.5 E5:0.5 D5:0.5 C5:2 A4 C5:0.5 C5:0.5 F5 A5 G5 E5:0.5 E5:0.5 C5:2 D5 D5:0.5 E5:0.5 F5 D5 G5:0.5 A5:0.5 G5:0.5 F5:0.5 D5 B4 C5 G4 E4 G4 C5:2 -:2'), bass: parse('C3 G3 C3 G3 D3 G3 G2 G3 C3 G3 E3 G3 G2 G3 C3 G3 F2 C3 F3 C3 C3 G3 E3 G3 D3 A3 D3 A3 G2 D3 G3 D3 C3 G3 C3 G3 C3:2 G2:2'), beat: 0.3, wave: 'triangle' },
  // Made up for the dungeon: a march for very brave people with very short legs
  dungeons: { tune: parse('D4:1.5 D4:0.5 F4 A4 G4:1.5 F4:0.5 E4:2 D4:1.5 D4:0.5 F4 A4 D5:3 C5 Bb4:1.5 A4:0.5 G4 Bb4 A4:1.5 G4:0.5 F4:2 E4:1.5 F4:0.5 G4 E4 A4:3 -:1 D5:1.5 C5:0.5 Bb4 D5 C5:1.5 Bb4:0.5 A4:2 G4:1.5 A4:0.5 Bb4 G4 A4:2 F4 E4 D4:1.5 D4:0.5 F4 A4 G4 E4 C#4 E4 D4:3 -:1'), bass: parse('D2 D3 A2 D3 C3 G2 C3 G2 D2 D3 A2 D3 Bb2 F2 Bb2 C3 G2 D3 G2 D3 F2 C3 F2 C3 C3 G2 C3 G2 A2 E3 A2 C#3'), beat: 0.36, wave: 'triangle' },
  // Made up for the Number Kingdom: it counts up, and then it counts down again
  numbers: { tune: parse('C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4 C5 B4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:2 D4:0.5 E4:0.5 F4:0.5 G4:0.5 A4 D5 C5:0.5 B4:0.5 A4:0.5 B4:0.5 G4:2 E4:0.5 F4:0.5 G4:0.5 A4:0.5 B4 E5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 G4:2 F4 A4 G4:0.5 F4:0.5 E4:0.5 D4:0.5 C4 G4 C4 -'), bass: parse('C3 G3 C3 G3 C3 G3 C3 E3 D3 A3 D3 A3 G2 D3 G2 B2 E3 B3 E3 B3 C3 G3 E3 C3 F3 C3 G3 G2 C3 G2 C3 G2'), beat: 0.34, wave: 'triangle' },
  // And for the casino: somebody in the corner has a piano, and plenty of time
  casino: { tune: parse('E5:0.75 D5:0.25 C5 A4 C5 G4:0.75 A4:0.25 C5 E5:2 D5:0.75 C5:0.25 A4 C5 D5 G#4:0.75 A4:0.25 C5 D5:2 E5:0.75 F5:0.25 F#5 G5 E5 C5:0.75 A4:0.25 G4 C5:2 A4:0.75 C5:0.25 D5 E5 D5 C5:0.75 A4:0.25 C5 -:2'), bass: parse('C3 E3 G3 A3 Bb3 A3 G3 E3 D3 F#3 A3 C4 G2 B2 D3 F3 C3 E3 G3 A3 F3 A3 G3 E3 D3 F3 G3 B3 C3 G2 C3 G2'), beat: 0.36, wave: 'triangle' },
  // Jingle Bells, but somebody has dropped it
  glitch:  { tune: parse(JINGLE.replace(/B4/g, 'Bb4').replace(/E5/g, 'Eb5').replace(/A4/g, 'G#4')), bass: parse('G2:0.5 G3:0.5 G2:0.5 G3:0.5 G2:0.5 G3:0.5 F2:0.5 F3:0.5 Eb2:0.5 Eb3:0.5 Eb2:0.5 Eb3:0.5 D2:0.5 D3:0.5 D2:0.5 F#3:0.5'), beat: 0.24, wave: 'square' },
  // The Carol of the Bells, by candlelight
  ghost:   { tune: parse(('Bb4 A4:0.5 Bb4:0.5 G4 '.repeat(4) + 'Bb5 A5:0.5 Bb5:0.5 G5 Bb5 A5:0.5 Bb5:0.5 G5 D5 D5:0.5 C5:0.5 Bb4 D5 C5:0.5 A4:0.5 G4 G4:0.5 A4:0.5 Bb4:0.5 C5:0.5 D5 G4:0.5 A4:0.5 Bb4:0.5 C5:0.5 D5 Bb4 A4:0.5 Bb4:0.5 G4 -:3 ')), bass: parse('G3:3 F3:3 Eb3:3 D3:3 G2:3 Bb2:3 Eb3:3 D3:3 C3:3 D3:3 G2:3 G2:3'), beat: 0.36, wave: 'triangle' },
  dark:    { tune: parse(CREEP), bass: parse('D2:2 D3 A2 Bb2:2 A2:2 D2:2 F2 G#2 A2:4 G2:2 D2:2 A2:2 A2:2 D2:2 A2:2 D2:4'), beat: 0.42, wave: 'triangle' },
  title:   { tune: parse(JINGLE), bass: parse('G2 D3 G2 D3 G2 D3 G2 D3 C3 G3 G2 D3 A2 E3 D3 D3 G2 D3 G2 D3 G2 D3 G2 D3 C3 G3 G2 D3 D3 A2 G2 G2'.replace(/(\S+)/g, '$1:2')), beat: 0.27, wave: 'triangle' },
  dungeon: { tune: parse(HALLS), bass: parse('F2 C3 F3 C3 F2 C3 F3 C3 C3 F3 C3 E3 F2 C3 F2:2'), beat: 0.34, wave: 'triangle' },
  boss:    { tune: parse(EMMANUEL), bass: parse('E2:0.5 E2:0.5 E3 E2:0.5 E2:0.5 E3 A2:0.5 A2:0.5 A3 D2:0.5 D2:0.5 D3'), beat: 0.3, wave: 'square' },
  victory: { tune: parse(JOY), bass: parse('D3:2 A2:2 D3:2 A2:2 G2:2 A2:2 D3:4'), beat: 0.34, wave: 'triangle' },
};
let song = null, songName = '';
export function music(name) {
  if (name === songName || silent) return;
  songName = name;
  const s = SONGS[name];
  song = s ? { ...s, i: 0, j: 0, t: 0, u: 0, begun: false } : null;
}
// Called every frame: queue any notes due in the next 0.15 seconds.
export function tickMusic() {
  if (!song || !ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (!song.begun || song.t < now - 1) { song.t = song.u = now + 0.1; song.i = song.j = 0; song.begun = true; }
  while (song.t < now + 0.15) {
    const [n, b] = song.tune[song.i++ % song.tune.length], f = freq(n);
    if (f) tone(f, f, b * song.beat * 0.95, song.wave === 'square' ? 0.16 : 0.34, song.wave, Math.max(0, song.t - now), musicBus);
    song.t += b * song.beat;
  }
  while (song.u < now + 0.15) {
    const [n, b] = song.bass[song.j++ % song.bass.length], f = freq(n);
    if (f) tone(f, f, Math.min(0.5, b * song.beat), 0.3, 'triangle', Math.max(0, song.u - now), musicBus);
    song.u += b * song.beat;
  }
}
