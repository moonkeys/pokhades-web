import { moveSfx, sfx } from '../../audio/audio';
import { dirFromVector } from '../../entities/actor';
import type { InputSample } from '../../input/input';
import { DRAGON_ART, TILE } from '../../world/tiles';
import { drawPointer } from '../../render/marker';
import { onIsle, SKY_DECK } from '../../world/trialrooms';
import { blit, clamp, dist, drawIcon, Game, rand, ring, shade, type Pt, type View } from './kit';

// Le jeu du Nid du dragon (22 décembre 2026, quatrième retour du joueur : les œufs à rapporter, « c'est chiant » ; « il
// t'emporte dans le ciel, plein de colonnes qui volent, une plateforme avec un peu ruine »). Drattak nous emporte
// (run/habitattrial.ts, CARRY), nous pose, et charge. On ne le bat pas de face : la ligne rouge dit où il va passer ; une
// colonne sur son chemin, il s'y assomme, et c'est là qu'on le frappe. Les colonnes tombées repoussent.
//
// Deuxième passe, le même jour, après son essai (« on voit pas le Drattak », « le but, c'est de casser toutes les lignes, c'est
// ça ? », « on sait pas ce qu'elles font », « rendre ça plus intéressant ») : sa vie se lit au-dessus de lui, une flèche montre la
// colonne où se cacher puis Drattak à frapper ; chaque colonne brisée laisse une écaille (un cœur, ou du temps) ; et le duel a
// trois temps : il charge ; blessé deux fois, il fait pleuvoir des comètes ; quatre fois, ses charges laissent du feu.

/** L'annonce d'une charge (s), à la première puis à la dernière ; sa vitesse (cases/s) ; ce qu'il reste sonné. */
const WIND = [1.1, 0.72] as const;
const SPEED = 21;
const DIZZY = 3.2;
/** Une colonne brisée se relève au bout de tant de secondes. */
const MEND = 11;
/** Le demi-couloir de la charge : ce qui nous touche, ce qui prend une colonne. */
const WIDE = 0.95;
const STONE = ['#c8d4f0', '#8a9ac8', '#e8c870'];

interface Pillar extends Pt {
  /** Debout (0), ou brisée depuis tant de secondes. */
  down: number;
  pop: number;
}
type Act = 'fly' | 'aim' | 'dash' | 'dizzy' | 'rain';
/** Les comètes : le temps qu'elles mettent à tomber, leur souffle (cases), et combien de temps il en appelle. */
const FALL = 1.15;
const CRASH = 1.35;
const RAIN = 2.8;
/** Le feu qu'il laisse derrière lui (s), et ce qui y brûle (cases). */
const FIRE = 2.4;
const BURN = 0.7;
/** À combien de touches le duel change : la pluie, puis le feu. */
const STAGES = [2, 4] as const;

export class Ciel extends Game {
  mute = true;
  /** Le ciel, avant que les colonnes ne ferment leurs cases. */
  private sky = new Uint8Array(0);
  private pillars: Pillar[] = [];
  private act: Act = 'fly';
  private u = 0;
  private from: Pt = { x: 0, y: 0 };
  private way: Pt = { x: 1, y: 0 };
  private post: Pt = { x: 0, y: 0 };
  /** Charges qu'il enchaîne sans reprendre l'air. */
  private chain = 0;
  private comets: (Pt & { t: number })[] = [];
  private fires: (Pt & { t: number; seed: number })[] = [];
  /** Les écailles que laissent les colonnes : elles restent un moment, puis clignotent. */
  private scales: (Pt & { t: number })[] = [];
  private drop = 0;
  private rained = false;

  begin(): void {
    const { mid, columns } = SKY_DECK;
    const { world } = this.s;
    // (Sans la tranche de la dalle, deux cases sous elle : les nuages passent dessous, pas devant.)
    this.sky = world.solid.map((v, i) => (v && ![0, 1, 2].some((d) => onIsle(i % world.w, Math.floor(i / world.w) - d)) && !(i >= world.w && !world.solid[i - world.w]) && !(i >= world.w * 2 && !world.solid[i - world.w * 2]) ? 1 : 0));
    this.pillars = columns.map((c) => ({ x: mid.x + c.x, y: mid.y + c.y, down: 0, pop: 1 }));
    for (const p of this.pillars) this.wall(p, 1);
    this.perch();
  }
  private wall(p: Pt, shut: 0 | 1): void {
    const { world } = this.s;
    for (const dx of [-0.5, 0.5]) {
      const i = Math.floor(p.y - 0.1) * world.w + Math.floor(p.x + dx);
      world.blocked[i] = world.solid[i] = shut;
    }
  }
  /** Il regagne le bord de la plateforme : loin de nous, où il voit tout. */
  private perch(): void {
    const { mid, rx, ry } = SKY_DECK;
    const a = Math.atan2(mid.y - this.me.y, mid.x - this.me.x) + rand(-0.9, 0.9);
    this.post = { x: mid.x + Math.cos(a) * (rx + 0.6), y: mid.y + Math.sin(a) * (ry - 0.4) };
    this.act = 'fly';
    this.u = 0;
  }
  /** Jusqu'où il ira tout droit : la première colonne debout sur sa route, ou l'autre bout. */
  private path(): { end: number; hit: Pillar | null } {
    let end = 27;
    let hit: Pillar | null = null;
    for (const p of this.pillars) {
      if (p.down) continue;
      const [dx, dy] = [p.x - this.from.x, p.y - 0.4 - this.from.y];
      const along = dx * this.way.x + dy * this.way.y;
      if (along > 0.8 && along < end && Math.abs(dx * this.way.y - dy * this.way.x) < WIDE) [end, hit] = [along - 0.6, p];
    }
    return { end, hit };
  }

  step(dt: number, raw: InputSample): void {
    const { keeper: d } = this.s;
    this.u += dt;
    for (const p of this.pillars) {
      p.pop = Math.min(1, p.pop + dt * 2.5);
      if (!p.down || (p.down += dt) < MEND || dist(p, this.me) < 1.6) continue;
      p.down = p.pop = 0;
      this.wall(p, 1);
      this.burst(p, STONE, 10);
    }
    this.ask = this.act === 'dizzy' ? 'Il est sonné : cours le frapper !' : this.act === 'rain' ? 'Des comètes : sors des cercles' : 'Cache-toi derrière une colonne : il s’assommera dessus';
    this.hail(dt);
    const lift = (to: number) => (d.perch += (to - d.perch) * Math.min(1, dt * 6));
    d.aloft = true;

    if (this.act === 'fly') {
      const far = dist(d, this.post);
      const v = Math.min(far, 13 * dt);
      if (far > 0.05) {
        d.dir = dirFromVector(this.post.x - d.x, this.post.y - d.y);
        d.x += ((this.post.x - d.x) / far) * v;
        d.y += ((this.post.y - d.y) / far) * v;
      }
      d.moving = far > 0.3;
      lift(22);
      if (far >= 0.3 || this.u <= 0.7) return;
      // (Une pluie, puis une charge : jamais deux pluies de suite.)
      if (this.s.score >= STAGES[0] && !this.rained) {
        this.rained = true;
        this.act = 'rain';
        this.u = this.drop = 0;
        d.dir = dirFromVector(this.me.x - d.x, this.me.y - d.y);
        d.playAction(['Charge', 'Shoot'], 0);
        moveSfx('dragon', 'draco-meteor');
        this.say(d, 'Comètes !', '#ffb04a');
        return;
      }
      this.rained = false;
      return this.aim(1 + (this.s.score > 1 && Math.random() < 0.5 ? 1 : 0));
    }
    if (this.act === 'rain') {
      lift(24);
      d.moving = false;
      if ((this.drop -= dt) <= 0 && this.u < RAIN - FALL * 0.4) {
        this.drop = 0.3;
        // Une sur nous, une à côté : rester sur place ne va pas, courir tout droit non plus.
        const near = Math.random() < 0.5;
        const a = rand(0, Math.PI * 2);
        const far = near ? 0 : rand(1.8, 4.6);
        const at = { x: this.me.x + Math.cos(a) * far, y: this.me.y + Math.sin(a) * far * 0.8 };
        if (this.onDeck(at)) this.comets.push({ ...at, t: 0 });
      }
      if (this.u > RAIN) this.aim(1);
      return;
    }
    if (this.act === 'aim') {
      const wind = WIND[0] + (WIND[1] - WIND[0]) * clamp(this.s.score / 4, 0, 1);
      // Il suit du regard, puis se fige : le dernier tiers est pour s'écarter.
      if (this.u < wind * 0.62) this.lock();
      d.dir = dirFromVector(this.way.x, this.way.y);
      d.moving = false;
      lift(8);
      if (this.u < wind) return;
      this.act = 'dash';
      this.u = 0;
      d.playAction(['Attack'], 0);
      moveSfx('dragon', 'dragon-rush');
      this.s.shake(0.1);
      return;
    }
    if (this.act === 'dash') {
      const { end, hit } = this.path();
      const gone = Math.min(this.u * SPEED, end);
      const was = { x: d.x, y: d.y };
      d.x = this.from.x + this.way.x * gone;
      d.y = this.from.y + this.way.y * gone;
      d.moving = true;
      this.burst(d, ['#ff7a2a', '#ffd24a', '#b45aff'], 2, 0.6);
      const last = this.fires[this.fires.length - 1];
      if (this.s.score >= STAGES[1] && this.onDeck(d) && (!last || last.t > 0.3 || dist(last, d) > 1.1)) this.fires.push({ x: d.x, y: d.y, t: 0, seed: Math.random() * 9 });
      // Sur sa route, entre deux pas (il fait près d'une demi-case par image).
      const [mx, my] = [this.me.x - was.x, this.me.y - was.y];
      const along = clamp(mx * this.way.x + my * this.way.y, 0, dist(was, d));
      if (Math.hypot(mx - this.way.x * along, my - this.way.y * along) < WIDE && this.me.dashT <= 0 && this.hurt('#ff7a2a')) this.burst(this.me, ['#ff7a2a', '#ffffff'], 16);
      if (gone < end) return;
      if (hit) {
        hit.down = 0.01;
        this.wall(hit, 0);
        this.burst(hit, STONE, 30, 1.7);
        this.scales.push({ x: hit.x + this.way.y * 1.5, y: hit.y - this.way.x * 1.5, t: 0 });
        if (!this.onDeck(this.scales[this.scales.length - 1])) Object.assign(this.scales[this.scales.length - 1], { x: hit.x, y: hit.y + 0.6 });
        this.s.shake(0.35);
        moveSfx('rock', 'rock-slide');
        this.act = 'dizzy';
        this.u = 0;
        this.chain = 0;
        d.playAction(['Hurt'], 0);
        this.say(d, '@_@', '#ffe27a');
        return;
      }
      if (--this.chain > 0) return this.aim(this.chain);
      return this.perch();
    }
    // Sonné, au sol : une attaque, [E], ou lui rentrer dedans.
    lift(0);
    d.aloft = false;
    d.moving = false;
    const near = dist(d, this.me);
    if (near < 1.25 || (near < 2.6 && (raw.move >= 0 || raw.interact))) {
      this.gain(d, 1);
      if (this.s.score === STAGES[0]) this.s.toast('Il s’énerve : gare aux comètes !');
      else if (this.s.score === STAGES[1]) this.s.toast('Il s’embrase : ne marche pas dans le feu !');
      this.burst(d, ['#ffffff', '#ffe27a', '#b45aff'], 26, 1.6);
      d.flash = { color: '#ffffff', t: 0.2, dur: 0.2, alpha: 0.9 };
      d.playAction(['Hurt'], 0);
      this.s.fx.attackAnim('fighting', d.x, d.y);
      this.s.shake(0.2);
      this.mercy = Math.max(this.mercy, 0.8);
      return this.perch();
    }
    if (this.u > DIZZY) {
      sfx('buzzer');
      this.perch();
    }
  }
  /** Sur la dalle, là où l'on marche. */
  private onDeck(p: Pt): boolean {
    const { world } = this.s;
    return world.solid[Math.floor(p.y - 0.1) * world.w + Math.floor(p.x)] === 0;
  }
  /** Ce qui tombe, ce qui brûle, ce qu'on ramasse. */
  private hail(dt: number): void {
    const { me } = this;
    for (const c of [...this.comets]) {
      if ((c.t += dt) < FALL) continue;
      this.comets.splice(this.comets.indexOf(c), 1);
      this.burst(c, ['#ffb04a', '#ff5a2a', '#fff0c0', '#b45aff'], 22, 1.5);
      this.s.shake(0.12);
      moveSfx('rock', 'rock-throw');
      if (dist(c, me) < CRASH && me.dashT <= 0) this.hurt('#ff7a2a');
    }
    for (const f of this.fires) {
      f.t += dt;
      if (Math.random() < dt * 14) this.burst({ x: f.x + rand(-0.3, 0.3), y: f.y }, ['#ffd24a', '#ff7a2a', '#ff4a2a'], 1, 0.5);
      if (f.t > 0.25 && f.t < FIRE && dist(f, me) < BURN && me.dashT <= 0) this.hurt('#ff7a2a');
    }
    this.fires = this.fires.filter((f) => f.t < FIRE);
    for (const s of [...this.scales]) {
      s.t += dt;
      const got = dist(s, me) < 0.95;
      if (!got && s.t < 9) continue;
      this.scales.splice(this.scales.indexOf(s), 1);
      if (!got) continue;
      this.burst(s, ['#8ae0ff', '#ffffff', '#b45aff'], 14);
      sfx('loot');
      if (this.s.hearts < this.s.sheet.hearts) {
        this.s.hearts++;
        this.say(s, '+1 cœur', '#ff8a7a');
      } else {
        this.s.left += 5;
        this.say(s, '+5 s', '#8ae0ff');
      }
    }
  }
  private lock(): void {
    const { keeper: d } = this.s;
    const [dx, dy] = [this.me.x - d.x, this.me.y - d.y];
    const l = Math.max(0.1, Math.hypot(dx, dy));
    this.way = { x: dx / l, y: dy / l };
    this.from = { x: d.x, y: d.y };
  }
  private aim(chain: number): void {
    this.chain = chain;
    this.act = 'aim';
    this.u = 0;
    this.lock();
    this.s.keeper.playAction(['Charge', 'Idle'], 0);
    sfx('alert');
  }
  end(): void {
    const { keeper: d } = this.s;
    d.perch = 0;
    d.aloft = false;
    this.comets = [];
    this.fires = [];
  }

  floor(v: View): void {
    clouds(v, this.s.world.w, this.s.world.h, this.sky, this.t);
    for (const p of this.pillars) shade(v, p.x, p.y - 0.1, 0.8, p.down ? 0.12 : 0.3);
    for (const c of this.comets) {
      const u = clamp(c.t / FALL, 0, 1);
      shade(v, c.x, c.y, CRASH * (0.35 + 0.65 * u), 0.22 + 0.25 * u);
      ring(v, c.x, c.y, CRASH, 'rgba(255,90,50,0.95)', 1.5);
      ring(v, c.x, c.y, CRASH * u, '#ffd24a', 1);
    }
    for (const f of this.fires) flame(v, f, this.t);
    if (this.act !== 'aim') return;
    // Le couloir de sa charge ; il s'arrête à la colonne qu'il va prendre, cerclée d'or.
    const { b, camX, camY, k } = v;
    const { end, hit } = this.path();
    const u = clamp(this.u / WIND[0], 0, 1);
    b.save();
    b.translate((this.from.x * TILE - camX) * k, (this.from.y * TILE - camY) * k);
    b.rotate(Math.atan2(this.way.y, this.way.x));
    const w = WIDE * TILE * k;
    b.fillStyle = 'rgba(255,70,50,0.2)';
    b.fillRect(0, -w, end * TILE * k, w * 2);
    b.fillStyle = 'rgba(255,90,50,0.34)';
    b.fillRect(0, -w, end * TILE * k * u, w * 2);
    b.strokeStyle = 'rgba(255,56,38,0.9)';
    b.lineWidth = Math.max(1, k);
    b.strokeRect(0, -w, end * TILE * k, w * 2);
    b.restore();
    if (hit) ring(v, hit.x, hit.y - 0.1, 1.3 + 0.12 * Math.sin(this.t * 16), '#ffe27a', 2);
  }
  things(): { y: number; draw(v: View): void }[] {
    const { column, broken } = DRAGON_ART;
    const more = [
      ...this.scales.filter((s) => s.t < 6.5 || Math.floor(s.t * 8) % 2).map((s) => ({ y: s.y, draw: (v: View) => drawIcon(v, 'DRAGONSCALE', s.x, s.y, 0.2 + 0.12 * Math.sin(this.t * 4), 1) })),
      ...this.comets.map((c) => ({ y: c.y + 0.1, draw: (v: View) => drawIcon(v, 'COMETSHARD', c.x + (1 - c.t / FALL) * 5, c.y, (1 - c.t / FALL) * 13, 1.5) })),
    ];
    return this.pillars.map((p): { y: number; draw(v: View): void } => ({
      y: p.y,
      draw: (v: View) => {
        // Brisée : ses morceaux, qui s'effacent ; relevée, elle remonte du sol.
        if (p.down) {
          v.b.globalAlpha = clamp(1.4 - p.down * 1.6, 0, 1);
          blit(v, this.s.atlas, broken, p.x, p.y + p.down * 0.4);
          v.b.globalAlpha = 1;
          return;
        }
        v.b.globalAlpha = p.pop;
        blit(v, this.s.atlas, column, p.x, p.y + (1 - p.pop) * 0.6);
        v.b.globalAlpha = 1;
      },
    })).concat(more);
  }
  glow(v: View): void {
    const { keeper: d } = this.s;
    const { b, camX, camY, k } = v;
    const head = d.sheet ? (d.sheet.footRow + 1 - d.sheet.topRow) / TILE : 2;
    const top = d.y - head - d.perch / TILE - 0.5;
    if (this.act === 'dizzy') {
      ring(v, d.x, d.y, 1.5 + 0.2 * Math.sin(this.t * 9), '#ffe27a', 2, 1 - this.u / DIZZY);
      drawPointer(b, camX, camY, k, d.x, top - 0.6, this.t, '#ffe27a');
    } else if (this.act === 'aim' && !this.path().hit) {
      // Rien ne l'arrête : la colonne debout la plus proche de nous, où courir.
      const p = this.pillars.filter((q) => !q.down).sort((a, c) => dist(a, this.me) - dist(c, this.me))[0];
      if (p) drawPointer(b, camX, camY, k, p.x, p.y - 4.8, this.t, '#ffe27a');
    }
    // Sa vie, au-dessus de lui : un losange par touche qu'il encaisse encore.
    const { goal } = this.s.sheet;
    for (let i = 0; i < goal; i++) {
      const [x, y] = [Math.round(((d.x + (i - (goal - 1) / 2) * 0.66) * TILE - camX) * k), Math.round((top * TILE - camY) * k)];
      const full = i < goal - this.s.score;
      for (const [r, c] of [[5.5, '#17131f'], [3.8, full ? '#ff5a4a' : '#5a5468']] as const) {
        b.fillStyle = c;
        b.beginPath();
        b.moveTo(x, y - r * k);
        b.lineTo(x + r * k, y);
        b.lineTo(x, y + r * k);
        b.lineTo(x - r * k, y);
        b.fill();
      }
    }
  }
}

/** Une flamme au sol, en gros pixels : trois langues qui dansent. */
function flame(v: View, f: Pt & { t: number; seed: number }, t: number): void {
  const { b, camX, camY, k } = v;
  const live = Math.min(1, f.t * 5, (FIRE - f.t) * 2.5);
  const [x, y] = [Math.round((f.x * TILE - camX) * k), Math.round((f.y * TILE - camY) * k)];
  shade(v, f.x, f.y, 0.6 * live, 0.3);
  for (const [w, h, c] of [[10, 13, '#c8321e'], [7, 9, '#ff8a2a'], [4, 5, '#ffe27a']] as const)
    for (let j = -w / 2; j < w / 2; j += 2) {
      const up = Math.max(1, Math.round(h * live * (1 - Math.abs(j + 1) / (w * 0.8)) * (0.75 + 0.35 * Math.sin(t * 14 + j * 1.7 + f.seed))));
      b.fillStyle = c;
      b.fillRect(x + j * k, y - up * k, 2 * k, up * k);
    }
}

/** Les nuages sous la plateforme : la nappe de brouillard d'Essentials (Weather/fog_tile.png), sa clarté pour transparence. */
let sheet: HTMLCanvasElement | null = null;
let asked = false;
function clouds(v: View, w: number, h: number, sky: Uint8Array, t: number): void {
  if (!asked) {
    asked = true;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height);
      for (let i = 0; i < d.data.length; i += 4) {
        // (Toute blanche, plus ou moins opaque, de 144 à 248 : on n'en garde que le plus épais.)
        d.data[i + 3] = 255 * clamp((d.data[i + 3] - 188) / 46, 0, 1);
      }
      g.putImageData(d, 0, 0);
      sheet = c;
    };
    img.src = '/game/assets/essentials/fogs/fog_tile.png';
  }
  if (!sheet) return;
  const { b, camX, camY, k } = v;
  b.save();
  // Partout sauf sur les dalles : le ciel, case par case.
  b.beginPath();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!sky[y * w + x]) continue;
      let n = 1;
      while (x + n < w && sky[y * w + x + n]) n++;
      b.rect(Math.floor((x * TILE - camX) * k), Math.floor((y * TILE - camY) * k), Math.ceil(n * TILE * k) + 1, Math.ceil(TILE * k) + 1);
      x += n - 1;
    }
  b.clip();
  for (const [s, speed, alpha] of [[1, 5, 0.45], [2, 11, 0.6]] as const) {
    // (Des pas entiers : au demi-pixel, deux nappes voisines laissaient un trait clair entre elles.)
    const [sw, sh] = [Math.round(sheet.width * s * k), Math.round(sheet.height * s * k)];
    const ox = (Math.round((t * speed - camX) * k) % sw) - sw;
    const oy = (Math.round(-camY * k) % sh) - sh;
    b.globalAlpha = alpha;
    for (let y = oy; y < b.canvas.height; y += sh) for (let x = ox; x < b.canvas.width; x += sw) b.drawImage(sheet, x, y, sw, sh);
  }
  b.restore();
}
