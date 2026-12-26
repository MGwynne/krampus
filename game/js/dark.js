// ---------------------------------------------------------------------------
// dark.js: lights out! Only on Extreme, on the floor marked "dark" in config.js.
// A black sheet covers the room, with a round hole that follows the elf. Warnings are
// drawn on top of the sheet, so you can always see danger coming. So are glowing eyes.
//
// Somewhere in the first room a lantern is hidden behind the scenery. All you see is
// a little glint now and then. Finding it makes the hole much bigger.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { DARK } from './config.js';
import { lantern } from './models.js';
import { pick, view } from './actor.js';
import { face } from './eyes.js';
import { sfx } from './audio.js';

export class Dark {
  constructor(game, room) {
    this.game = game; this.room = room; this.time = 0; this.eyes = [];
    this.found = game.floorState.lantern?.found; this.radius = this.found ? DARK.withLantern : DARK.radius;
    this.group = new T.Group(); room.group.add(this.group);
    this.sheet = new T.Mesh(new T.PlaneGeometry(room.W + 40, room.H + 40), new T.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, uniforms: { spot: { value: new T.Vector2() }, r: { value: 1 }, dark: { value: DARK.dark } },
      vertexShader: 'varying vec2 at; void main() { vec4 w = modelMatrix * vec4(position, 1.0); at = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying vec2 at; uniform vec2 spot; uniform float r, dark; void main() { gl_FragColor = vec4(0.03, 0.02, 0.07, dark * smoothstep(r * 0.65, r, distance(at, spot))); }',
    }));
    this.sheet.rotation.x = -Math.PI / 2; this.sheet.renderOrder = 1; this.group.add(this.sheet);      // warnings use 2, eyes 3
    if (!this.found && game.roomId === game.floor.start) this.hide();
    this.update(0);
  }
  // Behind which bit of scenery? A different one each time you start the floor.
  hide() {
    const { game, room } = this, st = game.floorState;
    if (!st.lantern) {
      st.lantern = { ...pick(room.hidingSpots()), found: false };
    }
    const { x, z } = st.lantern;
    this.glint = this.game.fx.flat(new T.CircleGeometry(0.3, 4), 0xffd76a, 0, 0.5); this.glint.renderOrder = 3; this.glint.material.depthTest = false; this.glint.position.set(x + 0.25, 0.5, z); this.group.add(this.glint);
    game.things.push({ x, z, range: 1.5, get label() { return st.lantern.found ? '' : 'Search'; }, use: () => {
      if (st.lantern.found) return;
      st.lantern.found = this.found = true; this.glint.visible = false; holdLantern(game.player);
      sfx('solve'); game.fx.burst(x, 0.8, z, { n: 30, colors: [0xffd76a, 0xfff1a8], up: 5 }); game.hud.toast('An old lantern! Now you can see.', 4);
    } });
  }
  update(dt) {
    this.time += dt; const { game, time } = this, p = game.player, u = this.sheet.material.uniforms;
    this.radius += ((this.found ? DARK.withLantern : DARK.radius) - this.radius) * Math.min(1, dt * 3);
    u.spot.value.set(p.x, p.z - 0.4); u.r.value = this.radius + Math.sin(time * 9) * 0.04 + Math.sin(time * 23) * 0.03;
    // Through the elf's eyes there is no sheet with a hole: the dark itself is close.
    const { first } = view; this.sheet.visible = !first; game.scene.fog = first ? (this.fog ??= new T.Fog(0x05030c, 0.6, 5)) : null; if (first) this.fog.far = this.radius * 1.9;
    if (this.glint) face(this.glint, p, first);
    if (this.glint && !this.found) { const k = time % 5; this.glint.material.opacity = k < 0.5 ? Math.sin(k / 0.5 * Math.PI) * 0.6 : 0; this.glint.scale.setScalar(0.4 + (k < 0.5 ? Math.sin(k / 0.5 * Math.PI) : 0) * 0.6); }
    // A pair of eyes for every creature out there. A pretending pudding keeps its eyes shut.
    const awake = game.enemies.filter(e => !['hidden', 'defeated'].includes(e.state));
    while (this.eyes.length < awake.length) { const g = new T.Group(); for (const s of [-1, 1]) { const m = game.fx.flat(new T.CircleGeometry(0.09, 14), 0xffe14d, 1, 0); m.renderOrder = 3; m.material.depthTest = false; m.position.x = s * 0.15; g.add(m); } this.group.add(g); this.eyes.push(g); }
    this.eyes.forEach((g, i) => {
      const e = awake[i]; g.children.forEach(m => { m.material.fog = false; m.rotation.x = first ? 0 : -Math.PI / 2; }); g.rotation.y = first ? Math.atan2(p.x - g.position.x, p.z - g.position.z) : 0; g.visible = !!e && Math.hypot(e.x - p.x, e.z - p.z) > this.radius * (first ? 1.35 : 0.8) && (time + i * 0.7) % 3 > 0.12;       // blink
      if (e && first) { g.position.set(e.x, e.type === 'sproutling' ? 0.45 : 0.95, e.z); g.scale.setScalar(0.7); } else if (e) { g.position.set(e.x, 0.05, e.z - (e.type === 'sproutling' ? 0.35 : 0.7)); g.scale.setScalar(e.type === 'sproutling' ? 0.6 : 1); }
    });
  }
  dispose() { this.game.scene.fog = null;  this.group.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); }
}
export function holdLantern(player) { const l = lantern(); l.position.set(0.02, -0.5, 0.06); player.p.armL.add(l); }
