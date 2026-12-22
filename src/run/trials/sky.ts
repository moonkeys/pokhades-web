import { moveSfx, sfx } from '../../audio/audio';
import { dirFromVector } from '../../entities/actor';
import type { InputSample } from '../../input/input';
import { DRAGON_ART, TILE } from '../../world/tiles';
import { SKY_DECK } from '../../world/trialrooms';
import { blit, clamp, dist, Game, rand, ring, shade, type Pt, type View } from './kit';

// Le jeu du Nid du dragon (22 décembre 2026, quatrième retour du joueur : les œufs à rapporter, « c'est chiant » ; « il
// t'emporte dans le ciel, plein de colonnes qui volent, une plateforme avec un peu ruine »). Drattak nous emporte
// (run/habitattrial.ts, CARRY), nous pose, et charge. On ne le bat pas de face : la ligne rouge dit où il va passer ; une
// colonne sur son chemin, il s'y assomme, et c'est là qu'on le frappe. Les colonnes tombées repoussent.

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
type Act = 'fly' | 'aim' | 'dash' | 'dizzy';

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

  begin(): void {
    const { mid, columns } = SKY_DECK;
    const { world } = this.s;
    // (Sans la tranche de la dalle, deux cases sous elle : les nuages passent dessous, pas devant.)
    this.sky = world.solid.map((v, i) => (v && !(i >= world.w && !world.solid[i - world.w]) && !(i >= world.w * 2 && !world.solid[i - world.w * 2]) ? 1 : 0));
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
    this.ask = this.act === 'dizzy' ? 'Il est sonné : frappe-le !' : 'Mets une colonne entre lui et toi';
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
      if (far < 0.3 && this.u > 0.7) this.aim(1 + (this.s.score > 1 && Math.random() < 0.5 ? 1 : 0));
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
      // Sur sa route, entre deux pas (il fait près d'une demi-case par image).
      const [mx, my] = [this.me.x - was.x, this.me.y - was.y];
      const along = clamp(mx * this.way.x + my * this.way.y, 0, dist(was, d));
      if (Math.hypot(mx - this.way.x * along, my - this.way.y * along) < WIDE && this.me.dashT <= 0 && this.hurt('#ff7a2a')) this.burst(this.me, ['#ff7a2a', '#ffffff'], 16);
      if (gone < end) return;
      if (hit) {
        hit.down = 0.01;
        this.wall(hit, 0);
        this.burst(hit, STONE, 30, 1.7);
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
  }

  floor(v: View): void {
    clouds(v, this.s.world.w, this.s.world.h, this.sky, this.t);
    for (const p of this.pillars) shade(v, p.x, p.y - 0.1, 0.8, p.down ? 0.12 : 0.3);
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
    return this.pillars.map((p) => ({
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
    }));
  }
  glow(v: View): void {
    if (this.act === 'dizzy') ring(v, this.s.keeper.x, this.s.keeper.y, 1.5 + 0.2 * Math.sin(this.t * 9), '#ffe27a', 2, 1 - this.u / DIZZY);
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
  for (const [s, speed, alpha] of [[2, 6, 0.5], [3, 14, 0.7]] as const) {
    // (Des pas entiers : au demi-pixel, deux nappes voisines laissaient un trait clair entre elles.)
    const [sw, sh] = [Math.round(sheet.width * s * k), Math.round(sheet.height * s * k)];
    const ox = (Math.round((t * speed - camX) * k) % sw) - sw;
    const oy = (Math.round(-camY * k) % sh) - sh;
    b.globalAlpha = alpha;
    for (let y = oy; y < b.canvas.height; y += sh) for (let x = ox; x < b.canvas.width; x += sw) b.drawImage(sheet, x, y, sw, sh);
  }
  b.restore();
}
