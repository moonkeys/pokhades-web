import { moveSfx, sfx } from '../audio/audio';
import { dirFromVector, type Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import { CAVE, GEMINI_ART, PROPS, TILE, TOWN_DECOR, VALLEY_ART, type SpriteDef } from '../world/tiles';

// Ce qui bouge dans la zone de l'Acier et à la Centrale (22 décembre 2026, retour du joueur : « le biome acier, il est un peu
// pas très fun là ») : le wagonnet, qui fait la navette entre la Mine de fer et le dépôt, et où l'on monte ; le tapis roulant du
// dépôt, qui emporte des bricoles à casser et qui marche dessus ; les câbles des pylônes, où court le courant.

export interface Spot {
  x: number;
  y: number;
}
type Extra = { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void };
/** Le tapis : de `x0` à `x1`, sur la rangée `y` (son milieu) ; il va vers l'est. */
export interface Belt {
  x0: number;
  x1: number;
  y: number;
}

/** Sa vitesse (cases/s), à vide puis chargé ; ce qu'il attend au bout ; d'où l'on y monte. */
const PACE = [5.5, 13] as const;
const WAIT = 7;
const REACH = 1.7;
const PULL = 3.2;
/**
 * Ce qui passe sur le tapis (22 décembre 2026, retour du joueur : « tu mets autre chose sur le tapis roulant, des petits trucs
 * qu'on peut taper, et ça les éclate, c'est tout, genre juste pour se marrer ») : un tous les GAP cases. Un coup, un dash ou [E],
 * et il vole en morceaux ; le suivant sort de la machine.
 */
const JUNK: readonly SpriteDef[] = [TOWN_DECOR.pots[1], CAVE.shards[0], PROPS.rockSmall[0], TOWN_DECOR.pots[2], ...VALLEY_ART.gems.slice(0, 3), PROPS.rockSmall[1], TOWN_DECOR.pots[0]];
// (Au premier instant, le rang de celui qui sort est négatif.)
const junkOf = (n: number): SpriteDef => JUNK[((n % JUNK.length) + JUNK.length) % JUNK.length];
const GAP = 2.5;
/** D'où l'on en casse un, et le temps d'un coup à l'autre. */
const SMASH = 1.5;
const SWING = 0.16;

export class Railway {
  private path: readonly Spot[] = [];
  private len = 0;
  /** Où il en est (cases depuis la mine), son sens, sa vitesse du moment. */
  private at = 0;
  private way: 1 | -1 = 1;
  private pace = 0;
  private wait = WAIT;
  private boarded = false;
  private t = 0;
  private clack = 0;
  /** Combien de choses sont sorties de la machine ; celles qu'on a cassées ; les morceaux en l'air. */
  private readonly broken = new Set<number>();
  private swing = 0;
  private bits: { sp: SpriteDef; q: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number }[] = [];
  private sparks: { x: number; y: number; vx: number; vy: number; t: number }[] = [];

  constructor(private readonly atlas: CanvasImageSource) {}

  get riding(): boolean {
    return this.boarded;
  }
  private set(path: readonly Spot[]): void {
    this.path = path;
    this.len = path.reduce((l, p, i) => (i ? l + Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y) : 0), 0);
    this.at = 0;
    this.way = 1;
    this.pace = 0;
    this.wait = WAIT;
    this.boarded = false;
  }
  private spot(at: number): Spot & { dx: number; dy: number } {
    let left = Math.max(0, Math.min(this.len, at));
    for (let i = 1; i < this.path.length; i++) {
      const [a, b] = [this.path[i - 1], this.path[i]];
      const l = Math.hypot(b.x - a.x, b.y - a.y);
      if (left > l && i < this.path.length - 1) {
        left -= l;
        continue;
      }
      return { x: a.x + ((b.x - a.x) * left) / l, y: a.y + ((b.y - a.y) * left) / l, dx: (b.x - a.x) / l, dy: (b.y - a.y) / l };
    }
    return { ...this.path[0], dx: 0, dy: 1 };
  }
  /** Tout s'arrête, et l'on descend (on quitte le Repaire, une épreuve commence). */
  stop(player: Actor): void {
    if (!this.boarded) return;
    this.boarded = false;
    player.perch = 0;
  }

  /** Rend l'invite à afficher. `quiet` : une épreuve est en cours, il ne roule plus et le tapis est à l'arrêt. */
  update(dt: number, input: InputSample, player: Actor, path: readonly Spot[] | null, belt: Belt | null, quiet: boolean): string {
    this.t += dt;
    for (const s of this.sparks) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += dt * 9;
    }
    this.sparks = this.sparks.filter((s) => s.t < 0.4);
    if (quiet) {
      this.stop(player);
      return '';
    }
    this.crumble(dt);
    if (belt) this.smash(dt, input, player, belt);
    if (belt && Math.abs(player.y - belt.y) < 0.95 && player.x > belt.x0 && player.x < belt.x1 && player.dashT <= 0) player.x += PULL * dt;
    if (!path?.length) return '';
    if (path !== this.path) this.set(path);
    const p = this.spot(this.at);
    const near = Math.hypot(player.x - p.x, player.y - p.y);

    if (this.boarded) {
      // On en saute d'un dash, ou de nouveau avec [E].
      if (input.dash || input.interact) return this.leave(player, p);
      return this.roll(dt, player, PACE[1]) ? 'Dash ou [E] : sauter du wagonnet' : this.leave(player, this.spot(this.at));
    }
    if (near < REACH && input.interact) {
      this.boarded = true;
      this.wait = 0;
      sfx('confirm');
      player.playAction(['Hop'], 0);
      return '';
    }
    // (Quelqu'un devant : il freine.)
    const ahead = this.spot(this.at + this.way * 1.6);
    if (Math.hypot(player.x - ahead.x, player.y - ahead.y) < 1.3 || (this.wait -= dt) > 0) this.pace = Math.max(0, this.pace - dt * 14);
    else if (!this.roll(dt, null, PACE[0])) this.turn();
    return near < REACH ? '[E] Monter dans le wagonnet' : '';
  }
  /** Ce qu'il y a sur le tapis en ce moment : son numéro de sortie, et où il en est. */
  private junk({ x0, x1 }: Belt): { n: number; x: number }[] {
    const first = Math.floor((this.t * PULL) / GAP);
    const out: { n: number; x: number }[] = [];
    for (let n = first; n > first - (x1 - x0) / GAP; n--) {
      const x = x0 + this.t * PULL - n * GAP;
      if (x > x0 && x < x1 && !this.broken.has(n)) out.push({ n, x });
    }
    return out;
  }
  private smash(dt: number, input: InputSample, player: Actor, belt: Belt): void {
    if ((this.swing -= dt) > 0 || Math.abs(player.y - belt.y) > 2 || player.x < belt.x0 - 1.5 || player.x > belt.x1 + 1.5) return;
    const press = input.move >= 0 || input.interact;
    if (!press && player.dashT <= 0) return;
    const reach = press ? SMASH : 1;
    const hit = this.junk(belt).filter((j) => Math.hypot(j.x - player.x, (belt.y + 0.3 - player.y) * 0.8) < reach);
    if (press) {
      this.swing = SWING;
      if (hit.length) player.dir = dirFromVector(hit[0].x - player.x, belt.y + 0.3 - player.y);
      player.playAction(['Attack', 'Strike', 'Charge'], 0);
    }
    for (const j of hit) {
      this.broken.add(j.n);
      const sp = junkOf(j.n);
      for (let i = 0; i < 9; i++) this.bits.push({ sp, q: i, x: j.x + ((i % 3) - 1) * 0.25, y: belt.y + 0.35, z: 0.2 + Math.floor(i / 3) * 0.25, vx: ((i % 3) - 1) * 2.4 + (Math.random() - 0.5) * 3 + (j.x - player.x), vy: (Math.random() - 0.4) * 3, vz: 3 + Math.random() * 4, t: 0 });
      sfx('hit');
    }
    if (this.broken.size > 60) for (const n of this.broken) if (n < (this.t * PULL) / GAP - 20) this.broken.delete(n);
  }
  private crumble(dt: number): void {
    for (const p of this.bits) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz -= dt * 18;
      if (p.z < 0) [p.z, p.vz, p.vx, p.vy] = [0, -p.vz * 0.35, p.vx * 0.5, p.vy * 0.5];
    }
    this.bits = this.bits.filter((p) => p.t < 0.9);
  }
  private turn(): void {
    this.way = this.way > 0 ? -1 : 1;
    this.pace = 0;
    this.wait = WAIT;
  }
  private leave(player: Actor, p: Spot & { dx: number; dy: number }): string {
    this.boarded = false;
    player.perch = 0;
    player.playAction(['Hop'], 0);
    // (Sur le bord de la voie, au sud ou à l'ouest : jamais dans la paroi.)
    [player.x, player.y] = [p.x, p.y + 0.2];
    sfx('click');
    if (this.at <= 0 || this.at >= this.len) this.turn();
    else this.wait = WAIT;
    return '';
  }
  /** Avance d'un pas ; faux au bout de la voie. */
  private roll(dt: number, rider: Actor | null, top: number): boolean {
    this.pace += Math.max(-20 * dt, Math.min(9 * dt, top - this.pace));
    this.at += this.way * this.pace * dt;
    const p = this.spot(this.at);
    if (this.pace > 8 && Math.random() < dt * 40) this.sparks.push({ x: p.x + (Math.random() - 0.5) * 0.8, y: p.y + 0.1, vx: -p.dx * this.way * 3 + (Math.random() - 0.5) * 2, vy: -1.5 - Math.random() * 1.5, t: 0 });
    if ((this.clack -= this.pace * dt) <= 0) {
      this.clack = 4;
      if (rider) moveSfx('steel', 'metal-claw');
    }
    if (rider) {
      [rider.x, rider.y] = [p.x, p.y + 0.06];
      rider.perch = 6 + Math.abs(Math.sin(this.t * this.pace * 1.4)) * 1.2;
      rider.dir = dirFromVector(p.dx * this.way, p.dy * this.way);
      rider.moving = false;
    }
    return this.at > 0 && this.at < this.len;
  }

  extras(path: readonly Spot[] | null, belt: Belt | null, wires: readonly (readonly Spot[])[], time: number): Extra[] {
    const out: Extra[] = [];
    if (path?.length && path === this.path) {
      const p = this.spot(this.at);
      const jolt = this.pace > 0.5 ? Math.abs(Math.sin(this.t * this.pace * 1.4)) * 0.05 : 0;
      out.push({ y: p.y * TILE + 2, draw: (b, camX, camY, k) => this.blit(b, camX, camY, k, GEMINI_ART.cart, p.x, p.y + 0.62 - jolt) });
      if (this.sparks.length)
        out.push({
          y: Infinity,
          draw: (b, camX, camY, k) => {
            for (const s of this.sparks) {
              b.fillStyle = s.t < 0.15 ? '#fff6c8' : '#ffa040';
              b.fillRect(Math.round((s.x * TILE - camX) * k), Math.round((s.y * TILE - camY) * k), k, k);
            }
          },
        });
    }
    if (belt) this.belt(out, belt);
    for (const w of wires) out.push({ y: Infinity, draw: (b, camX, camY, k) => cable(b, camX, camY, k, w, time) });
    return out;
  }
  private blit(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, sp: SpriteDef, x: number, y: number, alpha = 1): void {
    const [sx, sy, sw, sh] = sp.rect;
    b.globalAlpha = alpha;
    b.drawImage(this.atlas, sx, sy, sw, sh, Math.round((x * TILE - camX) * k - (sw / 2) * k), Math.round((y * TILE - camY) * k) - sp.foot * k, sw * k, sh * k);
    b.globalAlpha = 1;
  }
  /** Le tapis (ses lattes défilent), et ce qu'il emporte. */
  private belt(out: Extra[], { x0, x1, y }: Belt): void {
    out.push({
      y: -Infinity,
      draw: (b, camX, camY, k) => {
        const X = (v: number) => Math.round((v * TILE - camX) * k);
        const Y = (v: number) => Math.round((v * TILE - camY) * k);
        const r = (ax: number, ay: number, w: number, h: number, c: string) => {
          b.fillStyle = c;
          b.fillRect(X(ax), Y(ay), Math.round(w * TILE * k), Math.round(h * TILE * k));
        };
        r(x0, y - 0.94, x1 - x0, 1.88, '#20242e');
        r(x0, y - 0.75, x1 - x0, 1.5, '#4a505e');
        const shift = (this.t * PULL) % 0.75;
        for (let x = x0 + shift; x < x1 - 0.1; x += 0.75) {
          r(x, y - 0.75, 0.125, 1.5, '#31363f');
          r(x + 0.125, y - 0.75, 0.0625, 1.5, '#6a7284');
        }
        // Ses longerons d'acier, rivetés.
        for (const v of [y - 0.94, y + 0.75]) {
          r(x0, v, x1 - x0, 0.19, '#8a93a6');
          r(x0, v, x1 - x0, 0.0625, '#c8d0de');
          for (let x = x0 + 0.5; x < x1; x += 1) r(x, v + 0.0625, 0.0625, 0.0625, '#3a404c');
        }
      },
    });
    for (const { n, x } of this.junk({ x0, x1, y })) {
      const alpha = Math.min(1, (x - x0) * 1.6, (x1 - x) * 1.6);
      out.push({ y: (y + 0.4) * TILE, draw: (b, camX, camY, k) => this.blit(b, camX, camY, k, junkOf(n), x, y + 0.36, alpha) });
    }
    // Les morceaux : le dessin de la chose, coupé en neuf.
    for (const p of this.bits) {
      const [sx, sy, sw, sh] = p.sp.rect;
      const [w, h] = [sw / 3, sh / 3];
      out.push({
        y: p.y * TILE + 6,
        draw: (b, camX, camY, k) => {
          b.globalAlpha = Math.min(1, (0.9 - p.t) * 3);
          b.drawImage(this.atlas, sx + (p.q % 3) * w, sy + Math.floor(p.q / 3) * h, w, h, Math.round((p.x * TILE - w / 2 - camX) * k), Math.round(((p.y - p.z) * TILE - h - camY) * k), Math.round(w * k), Math.round(h * k));
          b.globalAlpha = 1;
        },
      });
    }
  }
}

/** Un câble qui pend d'un pylône à l'autre, et l'éclair qui y court de temps en temps. */
function cable(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, w: readonly Spot[], time: number): void {
  for (let i = 1; i < w.length; i++) {
    const [p, q] = [w[i - 1], w[i]];
    const far = Math.hypot(q.x - p.x, q.y - p.y);
    const sag = Math.min(1.6, far * 0.12);
    const at = (u: number) => [Math.round(((p.x + (q.x - p.x) * u) * TILE - camX) * k), Math.round(((p.y + (q.y - p.y) * u + Math.sin(u * Math.PI) * sag) * TILE - camY) * k)] as const;
    const n = Math.ceil(far * TILE);
    b.fillStyle = 'rgba(24,26,36,0.85)';
    for (let j = 0; j <= n; j++) b.fillRect(...at(j / n), k, k);
    const u = ((time * 0.45 + i * 0.37 + p.x * 0.1) % 1.6);
    if (u > 1) continue;
    for (let j = -2; j <= 2; j++) {
      const v = u + (j * 0.14) / far;
      if (v < 0 || v > 1) continue;
      const [x, y] = at(v);
      b.fillStyle = j ? '#ffe24a' : '#ffffff';
      b.fillRect(x, y + (j % 2 ? -k : k) * (Math.floor(time * 24) % 2), 2 * k, k);
    }
  }
}
