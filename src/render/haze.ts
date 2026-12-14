import type { AmbientZone, WorldMap } from '../world/generate';
import { TILE } from '../world/tiles';

// La fumée et la brume du vallon (14 décembre 2026, « une ambiance par zone » : le joueur a dit « on peut faire
// les trois »). Deux images d'Essentials, pas un dessin : la bouffée de ses explosions (Fogs/explosionsmoke.png),
// qui monte des cheminées de la Centrale et du cratère, et la nappe de brouillard de sa météo
// (Weather/fog_tile.png), qui glisse au ras du Cimetière et du Marais. Elles y sont faites pour un mélange
// additif (fond noir, ou opaque) : leur clarté devient ici leur transparence.

const PUFF = '/game/assets/essentials/fogs/explosionsmoke.png';
const FOG = '/game/assets/essentials/fogs/fog_tile.png';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export class Haze {
  private readonly raw: Record<'puff' | 'fog', ImageData | null> = { puff: null, fog: null };
  /** Les deux images teintées, une fois par couleur. */
  private readonly tinted = new Map<string, HTMLCanvasElement>();
  private readonly veil = document.createElement('canvas');
  private asked = false;

  /** Chargées à la première carte qui en a besoin : sans elles, rien ne fume, et rien ne plante. */
  private load(): void {
    if (this.asked) return;
    this.asked = true;
    for (const [kind, url] of [['puff', PUFF], ['fog', FOG]] as const) {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext('2d')!;
        g.drawImage(img, 0, 0);
        this.raw[kind] = g.getImageData(0, 0, c.width, c.height);
      };
      img.src = url;
    }
  }

  private tint(kind: 'puff' | 'fog', color: string): HTMLCanvasElement | null {
    const raw = this.raw[kind];
    if (!raw) return null;
    const key = kind + color;
    const known = this.tinted.get(key);
    if (known) return known;
    const [r, g, b] = rgb(color);
    const img = new ImageData(new Uint8ClampedArray(raw.data), raw.width, raw.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
      // La bouffée : du noir (rien) au blanc (son cœur). La nappe : ses creux (gris) laissent voir le sol.
      const a = kind === 'puff' ? Math.min(1, l * 1.7) : Math.max(0, (l - 0.7) / 0.26);
      const shade = kind === 'puff' ? 0.62 + 0.38 * l : 1;
      d[i] = r * shade;
      d[i + 1] = g * shade;
      d[i + 2] = b * shade;
      d[i + 3] = Math.min(255, a * 255) * (d[i + 3] / 255);
    }
    const c = document.createElement('canvas');
    c.width = raw.width;
    c.height = raw.height;
    c.getContext('2d')!.putImageData(img, 0, 0);
    this.tinted.set(key, c);
    return c;
  }

  /** Les cheminées de la carte (WorldMap.chimneys) : des bouffées qui montent, grossissent et se défont au vent. */
  smoke(b: CanvasRenderingContext2D, world: WorldMap, camX: number, camY: number, vw: number, vh: number, k: number, time: number): void {
    if (!world.chimneys?.length) return;
    this.load();
    const COUNT = 11;
    for (const [n, c] of world.chimneys.entries()) {
      if (c.x < camX - 60 || c.x > camX + vw + 40 || c.y < camY - 20 || c.y > camY + vh + 100) continue;
      const img = this.tint('puff', c.color);
      if (!img) return;
      for (let i = 0; i < COUNT; i++) {
        const u = (time / (6.4 + (n % 3) * 0.5) + i / COUNT + n * 0.37) % 1;
        const size = (9 + 24 * u) * (c.size ?? 1);
        const x = c.x + u * u * 26 + Math.sin(time * 0.7 + i * 2.1 + n) * 3 * u;
        const y = c.y - u * 62 * (c.size ?? 1);
        b.globalAlpha = Math.min(1, u * 7) * (1 - u) ** 0.6;
        const s = Math.round(size) * k;
        b.drawImage(img, Math.round((x - camX) * k - s / 2), Math.round((y - camY) * k - s / 2), s, s);
      }
    }
    b.globalAlpha = 1;
  }

  /** La brume d'une zone (AmbientZone.mist) : deux nappes qui se croisent, fondues vers les bords de son cadre. */
  mist(b: CanvasRenderingContext2D, z: AmbientZone, camX: number, camY: number, k: number, time: number): void {
    if (!z.mist) return;
    this.load();
    const img = this.tint('fog', z.mist.color);
    if (!img) return;
    const [w, h] = [Math.round(z.w * TILE), Math.round(z.h * TILE)];
    const v = this.veil;
    if (v.width !== w || v.height !== h) {
      v.width = w;
      v.height = h;
    }
    const g = v.getContext('2d')!;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    const S = img.width;
    const sheet = (dx: number, dy: number, alpha: number) => {
      g.globalAlpha = alpha;
      const ox = -(((Math.round(dx) % S) + S) % S);
      const oy = -(((Math.round(dy) % S) + S) % S);
      for (let y = oy; y < h; y += S) for (let x = ox; x < w; x += S) g.drawImage(img, x, y);
    };
    sheet(time * 7, Math.sin(time * 0.23) * 5, 1);
    sheet(-time * 4.2 + 50, 64 + Math.sin(time * 0.17) * 7, 0.6);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-in';
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(w / 2, h / 2);
    const mask = g.createRadialGradient(0, 0, 0, 0, 0, 1.15);
    mask.addColorStop(0, '#000');
    mask.addColorStop(0.6, '#000');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = mask;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
    b.globalAlpha = z.mist.alpha * (0.88 + 0.12 * Math.sin(time * 0.5));
    b.drawImage(v, Math.round((z.x * TILE - camX) * k), Math.round((z.y * TILE - camY) * k), w * k, h * k);
    b.globalAlpha = 1;
  }
}
