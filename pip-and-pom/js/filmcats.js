// ---------------------------------------------------------------------------
// filmcats.js: your cat in the three big films of the story, and the things in them that change every time you win again.
// ---------------------------------------------------------------------------
import { person } from './models.js';
import { petDesign } from './makers.js';
import { CATS, wag } from './pet.js';

export const again = (list, take) => list[take % list.length];
export class FilmCats {
  constructor(film) { this.L = film.game.stats.flatMap((s, i) => { if (!s.pet || s.petAway) return []; const m = petDesign(CATS[i]); film.scene.add(m.root); return [{ ...m, i }]; }); }
  // It sits next to its elf. scared: it ducks. joy: it jumps about. fly: it floats up too (a cat in the air is not amused).
  pose(t, elves, { scared = 0, joy = 0, fly = 0, back = 0.35 } = {}) {
    for (const { root, p, i } of this.L) {
      const e = elves[i].root.position, s = elves[i].side || 1, hop = joy * Math.abs(Math.sin(t * 6 + i * 2)) * 0.5; root.position.set(e.x + s * 0.8, hop + fly * (0.8 + Math.sin(t * 1.5) * 0.12), e.z + back); root.rotation.set(0, Math.PI * (1 - joy) + Math.sin(t * 0.8 + i) * 0.2, fly * Math.sin(t * 1.3) * 0.5); root.scale.set(1, 1 - scared * 0.28, 1); wag(p, t * (1 + joy), fly * Math.sin(t * 9) * 0.8); p.head.rotation.x = -0.25 * (1 - joy) - 0.2 * scared; p.head.rotation.z = joy * Math.sin(t * 7) * 0.2;
    }
  }
}
// Somebody new comes to the party every time.
export class Guests {
  constructor(film, take) { this.L = [[], ['reindeer'], ['snowman'], ['megaElf', 'snowThrow'], ['reindeer', 'snowman']][take ? 1 + (take - 1) % 4 : 0].map((type, i) => { const m = person(type); m.root.visible = false; m.root.scale.setScalar(type === 'snowThrow' ? 1 : 0.62); film.scene.add(m.root); return { ...m, x: i ? -2.7 : 2.7 }; }); }
  pose(t, from) { this.L.forEach((m, i) => { const k = Math.min(1, Math.max(0, (t - from - 0.6 - i * 0.5) / 0.8)); m.root.visible = k > 0; m.root.position.set(m.x + (1 - k) * m.x, Math.abs(Math.sin(t * 5 + i)) * 0.3, -1.6); m.root.rotation.set(0, -m.x * 0.12, Math.sin(t * 5) * 0.08); if (m.p.armL && m.p.armR) m.p.armL.rotation.x = m.p.armR.rotation.x = -2.6 + Math.sin(t * 9 + i) * 0.3; if (m.p.legs) wag(m.p, t, 0); }); }
}
