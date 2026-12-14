import { hash2 } from '../core/rng';
import type { WorldMap } from '../world/generate';
import { TILE } from '../world/tiles';

// La lave qui vit (14 décembre 2026, retour du joueur : « même le magma, faut l'animer ; du coup, faut
// animer les cascades de lave »). Le tileset n'a qu'une image de lave, cuite dans le sol. On garde ses
// berges et son liseré orange, et l'on remplace, à l'écran, ses seuls pixels rouges par une surface qui
// bout : un bruit lissé, périodique, ramené aux couleurs de la lave du tileset (ses rouges, et l'orange
// et le jaune de ses tuiles en fusion), qui change lentement, en boucle. Par-dessus, des bulles
// qui crèvent, des flammèches, et une lueur qui respire. Sert au vallon (WorldMap.lava) et au Volcan.

/** Côté (px) du motif, nombre d'images de la boucle, images par seconde. */
const SIZE = 128;
// (Cinq fois plus lente depuis le 14 décembre 2026, « moins de mouvement pour la lave » : elle se plisse, elle ne dérive
// plus, et ses bulles se font rares.)
const FRAMES = 48;
const FPS = 3;
const HALO = 30;
/** Du plus sombre au plus vif, et la part de la surface sous laquelle chaque teinte s'arrête. */
const TONES = [
  [0.2, [176, 28, 12]],
  [0.5, [200, 32, 14]],
  [0.78, [228, 46, 16]],
  [0.91, [246, 84, 28]],
  [0.975, [255, 132, 40]],
  [1, [255, 188, 72]],
] as const;

/** Les images du motif, peintes une à une à la première boucle (toutes d'un coup, l'arrivée au vallon accrochait). */
const frames: (HTMLCanvasElement | undefined)[] = [];
function lavaFrame(f: number): HTMLCanvasElement {
  const ready = frames[f];
  if (ready) return ready;
  // Deux grilles de bruit (mailles de 8 et 16 px), à six instants de la boucle.
  const KEYS = 6;
  const value = (x: number, y: number, t: number, cell: number, salt: number) => {
    const n = SIZE / cell;
    const s = (v: number) => v * v * (3 - 2 * v);
    const at = (a: number, b: number, c: number) => hash2(((a % n) + n) % n, ((b % n) + n) % n, salt + (c % KEYS) * 31);
    const [ix, iy, it] = [Math.floor(x / cell), Math.floor(y / cell), Math.floor(t)];
    const [fx, fy, ft] = [s(x / cell - ix), s(y / cell - iy), s(t - it)];
    const plane = (c: number) => (at(ix, iy, c) * (1 - fx) + at(ix + 1, iy, c) * fx) * (1 - fy) + (at(ix, iy + 1, c) * (1 - fx) + at(ix + 1, iy + 1, c) * fx) * fy;
    return plane(it) * (1 - ft) + plane(it + 1) * ft;
  };
  const paint = () => {
    const t = (f / FRAMES) * KEYS;
    const v = new Float32Array(SIZE * SIZE);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) v[y * SIZE + x] = value(x, y, t, 16, 701) * 0.55 + value(x, y, t, 8, 907) * 0.35 + value(x, y, t, 4, 113) * 0.1;
    const sorted = v.slice().sort();
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const g = c.getContext('2d')!;
    const img = g.createImageData(SIZE, SIZE);
    const cuts = TONES.map(([part]) => sorted[Math.min(sorted.length - 1, Math.floor(part * sorted.length))]);
    v.forEach((n, i) => {
      const tone = TONES[Math.max(0, cuts.findIndex((cut) => n <= cut))][1];
      img.data.set([tone[0], tone[1], tone[2], 255], i * 4);
    });
    g.putImageData(img, 0, 0);
    return c;
  };
  return (frames[f] = paint());
}

export class LavaFlow {
  /** Les pixels de lave de la carte (son rectangle de cases seulement), ou null : pas de lave. */
  private mask: HTMLCanvasElement | null = null;
  private cells: Uint8Array | null = null;
  private w = 0;
  /** Le rectangle (cases) qui contient toute la lave. */
  private box = { x0: 0, y0: 0, x1: 0, y1: 0 };
  /** Ce que `tmp` tient à l'écran (px de la carte), pour `glow`. */
  private shown: { x: number; y: number; w: number; h: number } | null = null;
  private readonly tmp = document.createElement('canvas');
  private readonly halo = document.createElement('canvas');

  constructor() {
    this.halo.width = this.halo.height = HALO * 2;
    const g = this.halo.getContext('2d')!;
    const grad = g.createRadialGradient(HALO, HALO, 0, HALO, HALO, HALO);
    grad.addColorStop(0, 'rgba(255, 130, 40, 0.3)');
    grad.addColorStop(1, 'rgba(255, 80, 20, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, HALO * 2, HALO * 2);
  }

  /** Relève les pixels de lave du sol cuit (`ground`). */
  bake(world: WorldMap, ground: HTMLCanvasElement): void {
    this.mask = null;
    const cells = world.lava ?? (world.biome.ambiance.lavaGlow && world.biome.water ? world.water : null);
    this.cells = null;
    this.w = world.w;
    if (!cells) return;
    // Les cases où la lave se voit vraiment : ni bulles ni flammèches sur le tablier du pont.
    const seen = new Uint8Array(cells.length);
    this.cells = seen;
    const box = { x0: world.w, y0: world.h, x1: 0, y1: 0 };
    for (let i = 0; i < cells.length; i++) {
      if (!cells[i]) continue;
      const [x, y] = [i % world.w, Math.floor(i / world.w)];
      box.x0 = Math.min(box.x0, x);
      box.y0 = Math.min(box.y0, y);
      box.x1 = Math.max(box.x1, x + 1);
      box.y1 = Math.max(box.y1, y + 1);
    }
    if (box.x1 <= box.x0) return;
    this.box = box;
    const c = document.createElement('canvas');
    c.width = (box.x1 - box.x0) * TILE;
    c.height = (box.y1 - box.y0) * TILE;
    const g = c.getContext('2d')!;
    g.drawImage(ground, -box.x0 * TILE, -box.y0 * TILE);
    const img = g.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let p = 0, i = 0; i < d.length; i += 4, p++) {
      const cell = (Math.floor(p / c.width / TILE) + box.y0) * world.w + Math.floor((p % c.width) / TILE) + box.x0;
      // Les rouges seulement : le liseré orange, la berge de pierre et le pont restent ceux du sol.
      const lava = cells[cell] && d[i] > 130 && d[i + 1] < d[i] * 0.42 && d[i + 2] < 80;
      d[i + 3] = lava ? 255 : 0;
      if (lava) seen[cell] = 1;
    }
    g.putImageData(img, 0, 0);
    this.mask = c;
  }

  /** La nuit, la lave éclaire : sa surface (celle que draw vient de peindre), rajoutée par-dessus l'obscurité. */
  glow(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, night: number): void {
    const s = this.shown;
    if (!s || night <= 0) return;
    b.save();
    b.globalCompositeOperation = 'lighter';
    // (Léger : elle passe aussi sur le cactus ou la cime qui se tient devant.)
    b.globalAlpha = night * 0.24;
    b.drawImage(this.tmp, 0, 0, s.w, s.h, (s.x - camX) * k, (s.y - camY) * k, s.w * k, s.h * k);
    b.restore();
  }

  draw(b: CanvasRenderingContext2D, camX: number, camY: number, viewW: number, viewH: number, k: number, time: number): void {
    const { mask, cells, box, w } = this;
    this.shown = null;
    if (!mask || !cells) return;
    const cx0 = Math.max(box.x0, Math.floor(camX / TILE));
    const cy0 = Math.max(box.y0, Math.floor(camY / TILE));
    const cx1 = Math.min(box.x1 - 1, Math.floor((camX + viewW) / TILE));
    const cy1 = Math.min(box.y1 - 1, Math.floor((camY + viewH) / TILE));
    if (cx1 < cx0 || cy1 < cy0) return;
    // La surface : le motif du moment, qui dérive, découpé aux pixels de lave.
    const [x0, y0] = [cx0 * TILE, cy0 * TILE];
    const [pw, ph] = [(cx1 - cx0 + 1) * TILE, (cy1 - cy0 + 1) * TILE];
    if (this.tmp.width < pw || this.tmp.height < ph) {
      this.tmp.width = Math.max(this.tmp.width, pw);
      this.tmp.height = Math.max(this.tmp.height, ph);
    }
    const g = this.tmp.getContext('2d')!;
    g.globalCompositeOperation = 'copy';
    g.drawImage(mask, x0 - box.x0 * TILE, y0 - box.y0 * TILE, pw, ph, 0, 0, pw, ph);
    g.globalCompositeOperation = 'source-in';
    const frame = lavaFrame(Math.floor(time * FPS) % FRAMES);
    const pattern = g.createPattern(frame, 'repeat')!;
    const [ox, oy] = [-(x0 % SIZE), -(y0 % SIZE)];
    g.setTransform(1, 0, 0, 1, ox, oy);
    g.fillStyle = pattern;
    g.fillRect(-ox, -oy, pw, ph);
    g.setTransform(1, 0, 0, 1, 0, 0);
    b.drawImage(this.tmp, 0, 0, pw, ph, (x0 - camX) * k, (y0 - camY) * k, pw * k, ph * k);
    this.shown = { x: x0, y: y0, w: pw, h: ph };

    // Ce qui vit dessus : la lueur, les bulles, les flammèches.
    const each = (fn: (x: number, y: number) => void) => {
      for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) if (cells[y * w + x]) fn(x, y);
    };
    const dot = (px: number, py: number, dw = 1, dh = 1) => b.fillRect(Math.round((px - camX) * k), Math.round((py - camY) * k), dw * k, dh * k);
    b.save();
    b.globalCompositeOperation = 'lighter';
    each((x, y) => {
      if (hash2(x, y, 77) > 0.3) return;
      b.globalAlpha = 0.5 + 0.2 * Math.sin(time * 0.6 + hash2(x, y, 78) * 6.28);
      b.drawImage(this.halo, (x * TILE + TILE / 2 - HALO - camX) * k, (y * TILE + TILE / 2 - HALO - camY) * k, HALO * 2 * k, HALO * 2 * k);
    });
    b.restore();
    each((x, y) => {
      // Une bulle : un point qui gonfle, puis un anneau qui s'ouvre. Loin des berges (une case pleine autour).
      const life = time * 0.45 + hash2(x, y, 83);
      const n = Math.floor(life);
      if (hash2(x, y, n + 400) < 0.045 && cells[y * w + x - 1] && cells[y * w + x + 1] && cells[(y - 1) * w + x] && cells[(y + 1) * w + x]) {
        const u = life - n;
        const bx = Math.floor(x * TILE + 4 + hash2(x, n, 84) * 8);
        const by = Math.floor(y * TILE + 4 + hash2(y, n, 85) * 8);
        if (u < 0.55) {
          const r = u < 0.25 ? 1 : 2;
          b.fillStyle = '#ff9a38';
          dot(bx - r, by - r, r * 2, r * 2);
          b.fillStyle = '#ffe08a';
          dot(bx - r, by - r);
        } else if (u < 0.75) {
          const r = u < 0.65 ? 3 : 4;
          b.fillStyle = '#ffb04a';
          dot(bx - r + 1, by - r, r * 2 - 2);
          dot(bx - r + 1, by + r - 1, r * 2 - 2);
          dot(bx - r, by - r + 1, 1, r * 2 - 2);
          dot(bx + r - 1, by - r + 1, 1, r * 2 - 2);
        }
      }
      const rise = time * 0.7 + hash2(x, y, 79);
      if (hash2(x, y, Math.floor(rise)) > 0.025) return;
      const u = rise % 1;
      b.fillStyle = u < 0.6 ? '#ffd27a' : '#ff7a30';
      b.globalAlpha = 1 - u;
      dot(x * TILE + 3 + hash2(x, y, 80) * 10 + Math.sin(u * 9) * 1.5, y * TILE + 12 - u * 18);
      b.globalAlpha = 1;
    });
  }
}

/** Hauteur (px) du motif d'une cascade, et la rangée de son image où il commence, hors du haut et du bas. */
const FALL_PERIOD = 16;
const FALL_FROM = 18;
/** L'écume en fusion, au pied. */
const FALL_FOOT = 15;

/**
 * Une cascade de lave (SpriteDef.flow) : le milieu de son image se répète toutes les seize rangées, il coule donc
 * sans raccord ; l'écume du pied reste en place et tressaute, des gouttes en jaillissent.
 */
export function drawLavaFall(b: CanvasRenderingContext2D, atlas: CanvasImageSource, rect: readonly [number, number, number, number], dx: number, dy: number, k: number, time: number): void {
  const [sx, sy, sw, sh] = rect;
  const body = sh - FALL_FOOT;
  const off = Math.floor(time * 9) % FALL_PERIOD;
  for (let y = off - FALL_PERIOD; y < body; y += FALL_PERIOD) {
    const top = Math.max(0, y);
    const bottom = Math.min(body, y + FALL_PERIOD);
    if (bottom > top) b.drawImage(atlas, sx, sy + FALL_FROM + top - y, sw, bottom - top, dx, dy + top * k, sw * k, (bottom - top) * k);
  }
  const bob = Math.floor(time * 2) % 2;
  b.drawImage(atlas, sx, sy + body, sw, FALL_FOOT, dx + (Math.floor(time) % 2) * k, dy + (body - bob) * k, sw * k, FALL_FOOT * k);
  for (let i = 0; i < 3; i++) {
    const life = time * 0.8 + i * 0.37;
    const u = life % 1;
    const n = Math.floor(life);
    const px = 4 + hash2(i, n, 91) * (sw - 8) + (hash2(i, n, 92) - 0.5) * 14 * u;
    const py = sh - 9 - Math.sin(u * Math.PI) * (6 + hash2(i, n, 93) * 9);
    b.fillStyle = u < 0.5 ? '#ffd98a' : '#ff8a34';
    b.fillRect(dx + Math.round(px) * k, dy + Math.round(py) * k, k, k);
  }
}
