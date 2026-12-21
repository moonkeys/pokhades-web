import { moveSfx, sfx } from '../../audio/audio';
import { dirFromVector } from '../../entities/actor';
import { TILE } from '../../world/tiles';
import { clamp, dist, drawIcon, Game, rand, ring, type Pt, type View } from './kit';

// Le jeu du Nid du dragon (18 décembre 2026) : on rapporte les œufs un à un, et le dragon souffle sur ce qui bouge.

const EGGS = 4;
const NEST_R = 2.5;
/** Le souffle : sa portée (cases), son demi-angle, ce qu'il met à venir, ce qu'il dure. */
const REACH = 12;
const HALF = 0.3;
const WIND_UP = 0.95;
const BURN = 0.45;
const FLAME = ['#fff6d0', '#ffd24a', '#ff7a2a', '#b45aff'];

interface Egg extends Pt {
  held: boolean;
  pop: number;
}
export class Oeufs extends Game {
  roam = false;
  private eggs: Egg[] = [];
  private nest: Pt = { x: 0, y: 0 };
  private breath: { a: number; t: number } | null = null;
  private wait = 2.4;

  begin(): void {
    const { keeper } = this.s;
    // Le grand nid du décor, juste derrière lui (run/valley.ts, dragon) : on s'en approche sous son souffle.
    this.nest = { x: keeper.x - 0.5, y: keeper.y - 2.2 };
    for (let i = 0; i < EGGS; i++) this.roll();
  }
  private roll(): void {
    this.eggs.push({ ...this.s.field.spot({ from: [this.me, ...this.eggs], gap: 4, near: this.nest, min: 7.5, max: 14 }), held: false, pop: 1 });
  }
  private drop(): void {
    const e = this.eggs.find((e) => e.held);
    if (!e) return;
    e.held = false;
    e.pop = 1;
    e.x = this.me.x;
    e.y = this.me.y;
    this.s.field.slide(e, rand(-1.4, 1.4), rand(-1, 1));
  }
  step(dt: number): void {
    const held = this.eggs.find((e) => e.held);
    for (const e of this.eggs) e.pop = Math.max(0, e.pop - dt * 2);
    if (held) {
      [held.x, held.y] = [this.me.x, this.me.y];
      if (this.me.dashT > 0) {
        this.drop();
        this.say(this.me, 'Oups !', '#ffd0a0');
        sfx('buzzer');
      } else if (dist(this.me, this.nest) < NEST_R) {
        this.eggs.splice(this.eggs.indexOf(held), 1);
        this.gain(this.nest, 1, '#ffe27a');
        this.burst(this.nest, ['#fff6d0', '#ffd24a', '#ffffff'], 16);
        this.roll();
      }
    } else {
      const e = this.eggs.find((e) => e.pop <= 0 && dist(e, this.me) < 0.95);
      if (e && this.me.dashT <= 0) {
        e.held = true;
        sfx('chest');
      }
    }
    this.blow(dt);
  }
  private blow(dt: number): void {
    const { keeper } = this.s;
    const b = this.breath;
    if (!b) {
      if ((this.wait -= dt) > 0) return;
      // Il vise où l'on sera, à peu près.
      const aim = { x: this.me.x + (this.me.x - this.me.prevX) * 18, y: this.me.y + (this.me.y - this.me.prevY) * 18 };
      this.breath = { a: Math.atan2(aim.y - keeper.y, aim.x - keeper.x), t: 0 };
      keeper.playAction(['Charge', 'Idle'], 0);
      sfx('alert');
      return;
    }
    const was = b.t;
    b.t += dt;
    keeper.dir = dirFromVector(Math.cos(b.a), Math.sin(b.a));
    if (was < WIND_UP && b.t >= WIND_UP) {
      keeper.playAction(['Shoot', 'Attack'], 0);
      moveSfx('dragon', 'dragon-breath');
      this.s.shake(0.1);
    }
    if (b.t >= WIND_UP) {
      for (let i = 0; i < 3; i++) {
        const r = rand(1, REACH);
        const a = b.a + rand(-HALF, HALF);
        this.burst({ x: keeper.x + Math.cos(a) * r, y: keeper.y + Math.sin(a) * r }, FLAME, 3, 1.2);
      }
      const [dx, dy] = [this.me.x - keeper.x, this.me.y - keeper.y];
      const off = Math.abs(((Math.atan2(dy, dx) - b.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      const d = Math.hypot(dx, dy);
      if (d < REACH && (off < HALF || d * Math.sin(Math.min(off, Math.PI / 2)) < 0.35) && this.hurt('#ff7a2a')) {
        this.drop();
        this.burst(this.me, FLAME, 20, 1.5);
      }
    }
    if (b.t < WIND_UP + BURN) return;
    this.breath = null;
    this.wait = 1.7 - 1.1 * clamp(this.t / 50, 0, 1);
  }
  /** Le cône, du dragon au bout de son souffle. */
  private cone(v: View, r: number, fill: string, line?: string): void {
    const { b, camX, camY, k } = v;
    const { keeper } = this.s;
    const a = this.breath!.a;
    const [x, y] = [(keeper.x * TILE - camX) * k, ((keeper.y - 0.3) * TILE - camY) * k];
    b.beginPath();
    b.moveTo(x, y);
    b.arc(x, y, r * TILE * k, a - HALF, a + HALF);
    b.closePath();
    b.fillStyle = fill;
    b.fill();
    if (!line) return;
    b.strokeStyle = line;
    b.lineWidth = Math.max(1, k);
    b.stroke();
  }
  floor(v: View): void {
    const u = 0.5 + 0.5 * Math.sin(this.t * 4);
    const held = this.eggs.some((e) => e.held);
    // Le nid à atteindre : il appelle quand on porte un œuf.
    this.s.fx.drawMark(v.b, v.camX, v.camY, v.k, this.nest.x, this.nest.y, NEST_R, held ? 0.5 + 0.5 * u : 0.3, '#ffd24a', false);
    if (this.breath && this.breath.t < WIND_UP) {
      this.cone(v, REACH, 'rgba(255,90,40,0.16)', 'rgba(255,56,38,0.85)');
      this.cone(v, (REACH * this.breath.t) / WIND_UP, 'rgba(255,120,40,0.28)');
    }
  }
  things(): { y: number; draw(v: View): void }[] {
    return [
      // Les œufs rentrés, au creux du nid.
      { y: this.nest.y + 0.2, draw: (v) => Array.from({ length: Math.min(5, this.s.score) }, (_, i) => drawIcon(v, 'LUCKYEGG', this.nest.x + [-0.6, 0.6, 0, -0.3, 0.35][i], this.nest.y + [0, 0, -0.3, 0.35, 0.35][i], 0, 0.7)) },
      ...this.eggs.map((e) => ({
        y: e.held ? this.me.y + 0.05 : e.y,
        draw: (v: View) => drawIcon(v, 'LUCKYEGG', e.held ? this.me.x : e.x, e.held ? this.me.y : e.y, e.held ? 1.5 + 0.05 * Math.sin(this.t * 14) : e.pop * 0.8, 1),
      })),
    ];
  }
  glow(v: View): void {
    for (const e of this.eggs) if (!e.held) ring(v, e.x, e.y, 0.6 + 0.12 * Math.sin(this.t * 4 + e.x), 'rgba(255,236,170,0.7)');
    const b = this.breath;
    if (!b || b.t < WIND_UP) return;
    const u = (b.t - WIND_UP) / BURN;
    this.cone(v, REACH * Math.min(1, u * 5), `rgba(255,150,50,${0.6 * (1 - u)})`);
    this.cone(v, REACH * Math.min(1, u * 5) * 0.8, `rgba(255,240,180,${0.5 * (1 - u)})`);
  }
}
