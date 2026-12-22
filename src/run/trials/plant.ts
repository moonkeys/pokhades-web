import { loadImage } from '../../assets/pmd';
import { moveSfx, sfx } from '../../audio/audio';
import { POWER_PLANT, TILE } from '../../world/tiles';
import { PLANT, plantDeck } from '../../world/trialrooms';
import { blit, dist, Game, pick, rand, ring, shade, tinted, type Pt, type View } from './kit';
import type { Actor } from '../../entities/actor';

// Électrik : les téléporteurs de la Centrale (21 décembre 2026, quatrième retour du joueur : les bornes à fouiller, « c'est
// pas du tout ce que je demande… illisible », « j'aimerais juste qu'on rentre dans la centrale et qu'il y a un truc avec les
// téléporteurs et tout pour faire un espèce de jeu »).
//
// Six passerelles dans le noir (world/trialrooms.ts, plantRoom), que rien ne relie que des dalles de téléportation. Deux dalles
// de la même couleur vont ensemble : ça se voit, il n'y a rien à lire. Un générateur éteint sur chaque passerelle, sauf celle
// d'Élekable ; on le touche, il repart. Des Voltorbe rôdent. Le branchement change à chaque partie.

/** Les couleurs des paires : franches, et loin les unes des autres. */
const HUES = ['#ffe14a', '#4ad0ff', '#ff5a5a', '#6aff6a', '#c07aff', '#f4f4ff'] as const;
const BOLT = ['#fffbe0', '#ffe85a', '#ffc21a'];
/** Où se posent les dalles sur une passerelle : ses quatre coins, depuis le sien. */
const SLOTS: readonly Pt[] = [
  { x: 2, y: 3 },
  { x: PLANT.w - 2, y: 3 },
  { x: 2, y: PLANT.h - 1.4 },
  { x: PLANT.w - 2, y: PLANT.h - 1.4 },
];
/** À quelle distance du milieu d'une dalle on part ; et de combien il faut s'en écarter pour qu'elle reprenne. */
const TAKE = 0.6;
const REARM = 1.05;

interface Pad extends Pt {
  deck: number;
  hue: number;
  /** Sa jumelle. */
  to: number;
  /** L'éclat, quand on vient d'y passer. */
  flash: number;
}
interface Plant extends Pt {
  lit: boolean;
  t: number;
}

/** La dalle des arènes d'Essentials (Gyms interior.png, colonne 7, rangée 50), repeinte à la couleur de sa paire. */
const PADS = new Map<string, HTMLCanvasElement>();
let sheet: HTMLImageElement | null = null;
const loadPads = () => {
  if (!sheet) void loadImage('/game/assets/essentials/tilesets/Gyms interior.png').then((i) => (sheet = i), () => {});
};
function padArt(color: string): HTMLCanvasElement | null {
  const had = PADS.get(color);
  if (had || !sheet) return had ?? null;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const draw = () => g.drawImage(sheet!, 224, 1600, 32, 32, 0, 0, 32, 32);
  g.filter = 'grayscale(1) brightness(1.35)';
  draw();
  g.filter = 'none';
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, 32, 32);
  g.globalCompositeOperation = 'destination-in';
  draw();
  PADS.set(color, c);
  return c;
}

export class Relais extends Game {
  private pads: Pad[] = [];
  private plants: Plant[] = [];
  private mags: { a: Actor; vx: number; vy: number; turn: number }[] = [];
  /** On vient d'arriver sur une dalle : elle ne nous renvoie pas tant qu'on n'en est pas descendu. */
  private armed = true;

  begin(): void {
    loadPads();
    const { world, field } = this.s;
    // (Le terrain part du référent, et rien ne relie les passerelles : on les ajoute toutes.)
    const decks = Array.from({ length: PLANT.cols * PLANT.rows }, (_, i) => i);
    const others = decks.filter((i) => i !== PLANT.start).sort(() => Math.random() - 0.5);
    for (const i of others) {
      const d = plantDeck(i);
      const g = { x: d.x + PLANT.w / 2, y: d.y + PLANT.h / 2 + 1.4 };
      this.plants.push({ ...g, lit: false, t: 0 });
      // Il barre, sur ses deux cases : on le contourne.
      for (const dx of [-1, 0]) {
        const k = Math.floor(g.y - 0.1) * world.w + Math.floor(g.x + dx + 0.5);
        world.blocked[k] = world.solid[k] = 1;
      }
      for (let y = d.y; y < d.y + PLANT.h; y++) for (let x = d.x; x < d.x + PLANT.w; x++) if (!world.blocked[y * world.w + x]) field.add(y * world.w + x);
    }
    this.wire(others);
    // Un Voltorbe sur trois des cinq : les deux plus proches de l'arrivée dans le branchement n'en ont pas toujours.
    // (Des Magnéti jusqu'au 22 décembre 2026 : ils n'ont pas de planche chez PMD, ils piquaient sans qu'on les voie.)
    for (const i of others.slice(0, 3)) {
      const d = plantDeck(i);
      const a = this.cast(100, { x: d.x + PLANT.w / 2 + 2.6, y: d.y + PLANT.h / 2 }, 0);
      const way = rand(0, Math.PI * 2);
      this.mags.push({ a, vx: Math.cos(way), vy: Math.sin(way), turn: rand(1.5, 3) });
    }
  }

  /** Le branchement : un arbre au hasard (on va partout), et une paire de plus, qui fait un raccourci. */
  private wire(others: readonly number[]): void {
    const free = new Map<number, number[]>();
    for (let i = 0; i < PLANT.cols * PLANT.rows; i++) free.set(i, [0, 1, 2, 3].sort(() => Math.random() - 0.5));
    const hues = HUES.map((_, i) => i).sort(() => Math.random() - 0.5);
    const add = (deck: number, hue: number, to: number) => {
      const s = SLOTS[free.get(deck)!.pop()!];
      const d = plantDeck(deck);
      this.pads.push({ x: d.x + s.x, y: d.y + s.y, deck, hue, to, flash: 0 });
    };
    const join = (a: number, b: number) => {
      const hue = hues.pop()!;
      const n = this.pads.length;
      add(a, hue, n + 1);
      add(b, hue, n);
    };
    const on = [PLANT.start as number];
    for (const [n, i] of others.entries()) {
      // (Deux chemins au moins partent d'Élekable : dès le départ, on choisit.)
      const from = n < 2 ? PLANT.start : pick(on.filter((j) => free.get(j)!.length > 1));
      join(from, i);
      on.push(i);
    }
    const linked = (a: number, b: number) => this.pads.some((p) => p.deck === a && this.pads[p.to].deck === b);
    const spare = others.flatMap((a) => others.filter((b) => a < b && !linked(a, b) && free.get(a)!.length && free.get(b)!.length).map((b) => [a, b] as const));
    if (spare.length) join(...pick(spare));
  }

  step(dt: number): void {
    const { me } = this;
    this.ask = 'Même couleur, même passage';
    for (const p of this.pads) p.flash = Math.max(0, p.flash - dt * 2.2);
    if (!this.armed && this.pads.every((p) => dist(p, me) > REARM)) this.armed = true;
    const on = this.armed ? this.pads.find((p) => dist(p, me) < TAKE) : undefined;
    if (on) this.warp(on);

    for (const g of this.plants) {
      if (g.lit) {
        g.t += dt;
        if (Math.random() < dt * 1.4) this.burst({ x: g.x + rand(-0.7, 0.7), y: g.y - rand(0.4, 1.6) }, BOLT, 3, 0.5);
        continue;
      }
      if (dist({ x: g.x, y: g.y - 0.3 }, me) > 1.7) continue;
      g.lit = true;
      this.gain(g);
      this.burst(g, BOLT, 26, 1.4);
      this.s.fx.attackAnim('electric', g.x, g.y);
      this.s.shake(0.12);
    }

    for (const m of this.mags) {
      m.turn -= dt;
      if (this.walk(m.a, m.vx * 2.1 * dt, m.vy * 1.8 * dt) || m.turn <= 0) {
        const way = rand(0, Math.PI * 2);
        [m.vx, m.vy, m.turn] = [Math.cos(way), Math.sin(way), rand(1.5, 3)];
      }
      if (Math.random() < dt * 2) this.burst({ x: m.a.x, y: m.a.y - 0.4 }, BOLT, 2, 0.4);
      if (dist(m.a, me) < 0.75 && this.hurt('#ffe85a')) this.burst(me, BOLT, 14);
    }
  }

  private warp(from: Pad): void {
    const { me } = this;
    const to = this.pads[from.to];
    this.armed = false;
    from.flash = to.flash = 1;
    this.burst(from, [HUES[from.hue], '#ffffff'], 14);
    // (prevX suit : sinon on se voyait traverser le noir.)
    me.x = me.prevX = to.x;
    me.y = me.prevY = to.y;
    // Rien ne blesse à l'arrivée, le temps de voir où l'on est.
    this.mercy = Math.max(this.mercy, 0.9);
    this.burst(to, [HUES[to.hue], '#ffffff'], 18);
    moveSfx('psychic', 'Teleport');
    sfx('click');
  }

  floor(v: View): void {
    const { b, camX, camY, k } = v;
    for (const p of this.pads) {
      const art = padArt(HUES[p.hue]);
      const s = 2 * TILE * k;
      if (art) b.drawImage(art, Math.round((p.x * TILE - camX) * k - s / 2), Math.round((p.y * TILE - camY) * k - s / 2), Math.round(s), Math.round(s));
    }
  }
  things(): { y: number; draw(v: View): void }[] {
    const s = POWER_PLANT.generator;
    return this.plants.map((g) => ({
      y: g.y,
      draw: (v: View) => {
        shade(v, g.x, g.y - 0.1, 1, 0.3);
        if (g.lit) return blit(v, this.s.atlas, s, g.x, g.y);
        // Éteint : le même, gris-bleu.
        const [, , w, h] = s.rect;
        blit(v, tinted(this.s.atlas, s, '#5a6484'), { ...s, rect: [0, 0, w, h] }, g.x, g.y);
      },
    }));
  }
  glow(v: View): void {
    const { b, camX, camY, k } = v;
    const at = (p: Pt): [number, number] => [(p.x * TILE - camX) * k, (p.y * TILE - camY) * k];
    // Chaque dalle luit de sa couleur, et souffle vers le haut : c'est là qu'on marche.
    for (const p of this.pads) {
      const [x, y] = at(p);
      const u = (this.t * 0.7 + p.hue * 0.17) % 1;
      const w = TILE * k;
      b.globalAlpha = 0.16 + p.flash * 0.6;
      b.fillStyle = HUES[p.hue];
      b.fillRect(Math.round(x - w * 0.8), Math.round(y - w * (0.8 + p.flash * 2.4)), Math.round(w * 1.6), Math.round(w * (1.6 + p.flash * 2.4)));
      b.globalAlpha = 1 - u;
      ring(v, p.x, p.y - u * 0.8, 0.85, HUES[p.hue], 1);
      b.globalAlpha = 1;
    }
    for (const g of this.plants) {
      if (!g.lit) continue;
      const [x, y] = at({ x: g.x, y: g.y - 1 });
      const r = TILE * k * (3 + Math.sin(this.t * 6 + g.x) * 0.15);
      const h = b.createRadialGradient(x, y, 0, x, y, r);
      h.addColorStop(0, 'rgba(255,232,120,0.34)');
      h.addColorStop(1, 'rgba(255,232,120,0)');
      b.fillStyle = h;
      b.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
}
