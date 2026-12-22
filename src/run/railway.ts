import { moveSfx, sfx } from '../audio/audio';
import { dirFromVector, type Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import { TILE, TOWN_DECOR, type SpriteDef } from '../world/tiles';

// Ce qui bouge dans la zone de l'Acier et à la Centrale (22 décembre 2026, retour du joueur : « le biome acier, il est un peu
// pas très fun là ») : le wagonnet, qui fait la navette entre la Mine de fer et le dépôt, et où l'on monte ; le tapis roulant du
// dépôt, qui emporte les caisses et qui marche dessus ; les câbles des pylônes, où court le courant.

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
      out.push({ y: p.y * TILE + 2, draw: (b, camX, camY, k) => this.blit(b, camX, camY, k, TOWN_DECOR.crates, p.x, p.y + 0.62 - jolt) });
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
  /** Le tapis (ses lattes défilent), et les caisses qu'il emporte. */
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
    const gap = 4.5;
    for (let i = 0; i < Math.floor((x1 - x0) / gap); i++) {
      const u = (i * gap + this.t * PULL) % (Math.floor((x1 - x0) / gap) * gap);
      const x = x0 + 0.6 + u;
      const alpha = Math.min(1, u * 1.4, (x1 - 0.4 - x) * 1.4);
      if (alpha > 0) out.push({ y: (y + 0.4) * TILE, draw: (b, camX, camY, k) => this.blit(b, camX, camY, k, TOWN_DECOR.crates, x, y + 0.42, alpha) });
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
