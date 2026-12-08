// ── Le dehors de l'arène en vraies tuiles (8 décembre 2026) ─────────────────────────────────────
// Retour du joueur sur le mur de l'arène du gardien : « quand c'est de la lave, tu mets vraiment les
// sprites de lave qu'on a ; pour l'eau, avec les tornades, tu mets vraiment les sprites d'eau. […]
// Dans la délimitation du rond, là où on peut être, t'as mis des espèces de ronds tout moches : tu
// mets un truc plus crédible. » Le voile brun et sa rangée de ronds sombres font place au terrain du
// jeu lui-même : la lave du Volcan et sa berge rocheuse, la mare et sa berge de terre, la glace de la
// Montagne glacée, le massif de roche des grottes. Les cases dont le centre sort du cercle prennent
// ce terrain, et ses bords se posent comme ceux d'un lac (blobTile, la même règle que les cartes) :
// l'arène devient une île au milieu de la lave. Le contact, lui, reste au cercle (Combat.touchWall) ;
// le seuil TERRAIN_INSET met la berge là où le Pokémon est arrêté.
//
// Les cases se dessinent dans un calque à la taille de la carte, à la demande : seulement celles qui
// sont à l'écran et qui ont changé (l'arène qui se resserre en libère quelques-unes par seconde).

import { hash2 } from '../core/rng';
import { TERRAIN, type WallStyle } from '../combat/arenawall';
import { blobTile, useGrid, type WorldMap } from '../world/generate';
import { CAVE, PROPS, TILE, type SpriteDef } from '../world/tiles';

/** Une case prend le terrain quand son centre est à plus de `r − TERRAIN_INSET` du centre de l'arène. */
const TERRAIN_INSET = 0.15;

/**
 * Ce qui se dresse sur la berge, pour que le terrain se lise comme un mur : les cristaux de la
 * Montagne glacée sur la glace (sans eux, une patinoire), les rochers des grottes sur la roche (sans
 * eux, un sol de terre). `rate` : la part des cases de la berge qui en ont un.
 */
const RIM: Partial<Record<WallStyle, { sprites: readonly SpriteDef[]; rate: number }>> = {
  ice: { sprites: [PROPS.iceCrystals[0], PROPS.iceCrystals[0], PROPS.iceCrystals[1]], rate: 0.6 },
  rock: { sprites: [...PROPS.rockSmall, ...CAVE.rocks], rate: 0.55 },
};

/** Halo de lave (rayon en pixels du tileset). */
const HALO = 30;

export class ArenaTerrain {
  private readonly layer = document.createElement('canvas');
  private readonly g = this.layer.getContext('2d')!;
  private mask = new Uint8Array(0);
  private next = new Uint8Array(0);
  /** Cases à redessiner dans le calque (changées, ou pas encore dessinées). */
  private stale = new Uint8Array(0);
  private world: WorldMap | null = null;
  private style: WallStyle | null = null;
  private readonly halo = ArenaTerrain.makeHalo();

  constructor(private readonly tileset: CanvasImageSource) {
    this.g.imageSmoothingEnabled = false;
  }

  /**
   * Le terrain couvre-t-il ce point (pixels du tileset) ? Les fleurs, les touffes et l'herbe haute
   * qui y poussaient ne se dessinent plus : pas de fleurs sur la lave.
   */
  covers(px: number, py: number): boolean {
    const w = this.world;
    if (!w) return false;
    const x = Math.floor(px / TILE);
    const y = Math.floor(py / TILE);
    return x >= 0 && y >= 0 && x < w.w && y < w.h && this.mask[y * w.w + x] === 1;
  }

  /** Un halo orangé, dessiné une fois (il se pose en mode additif sur la lave). */
  private static makeHalo(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = c.height = HALO * 2;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(HALO, HALO, 0, HALO, HALO, HALO);
    grad.addColorStop(0, 'rgba(255, 130, 40, 0.42)');
    grad.addColorStop(1, 'rgba(255, 80, 20, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, HALO * 2, HALO * 2);
    return c;
  }

  /**
   * Le terrain du dehors, sous les Pokémon : `arena` celle du combat (null : rien), (camX, camY) le
   * coin de la vue et (viewW, viewH) sa taille, en pixels du tileset ; `k` le zoom, `time` en secondes.
   */
  draw(
    b: CanvasRenderingContext2D,
    arena: { x: number; y: number; r: number; style: WallStyle | null } | null,
    world: WorldMap,
    camX: number,
    camY: number,
    viewW: number,
    viewH: number,
    k: number,
    time: number,
    closing: boolean,
  ): void {
    const style = arena?.style;
    const blob = style ? TERRAIN[style] : undefined;
    if (!arena || !style || !blob) {
      this.world = null;
      return;
    }
    const { w, h } = world;
    if (this.world !== world || this.style !== style) {
      this.world = world;
      this.style = style;
      this.layer.width = w * TILE;
      this.layer.height = h * TILE;
      this.g.imageSmoothingEnabled = false;
      this.mask = new Uint8Array(w * h);
      this.next = new Uint8Array(w * h);
      this.stale = new Uint8Array(w * h).fill(1);
    }
    // Le masque du jour : les cases hors du cercle. Une case qui change salit aussi ses voisines
    // (leur bord dépend d'elle).
    const r = arena.r - TERRAIN_INSET;
    const { mask, next, stale } = this;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        next[i] = Math.hypot(x + 0.5 - arena.x, y + 0.5 - arena.y) > r ? 1 : 0;
        if (next[i] === mask[i]) continue;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < w && ny < h) stale[ny * w + nx] = 1;
          }
        }
      }
    }
    mask.set(next);
    // Les cases à l'écran : on redessine celles qui sont sales.
    const cx0 = Math.max(0, Math.floor(camX / TILE));
    const cy0 = Math.max(0, Math.floor(camY / TILE));
    const cx1 = Math.min(w - 1, Math.floor((camX + viewW) / TILE));
    const cy1 = Math.min(h - 1, Math.floor((camY + viewH) / TILE));
    useGrid(w, h);
    const put = (t: readonly [number, number], x: number, y: number) =>
      this.g.drawImage(this.tileset, t[0] * TILE, t[1] * TILE, TILE, TILE, x * TILE, y * TILE, TILE, TILE);
    for (let y = cy0; y <= cy1; y++) {
      for (let x = cx0; x <= cx1; x++) {
        const i = y * w + x;
        if (!stale[i]) continue;
        stale[i] = 0;
        this.g.clearRect(x * TILE, y * TILE, TILE, TILE);
        if (!mask[i]) continue;
        if (blob.fill) put(blob.fill, x, y);
        put(blobTile(mask, x, y, blob), x, y);
      }
    }
    b.drawImage(this.layer, camX, camY, viewW, viewH, 0, 0, viewW * k, viewH * k);

    // Ce qui vit dessus, case par case.
    const at = (px: number, py: number) => [(px - camX) * k, (py - camY) * k] as const;
    if (style === 'lava') {
      // Des halos qui respirent (plus vite quand l'arène se resserre), et des flammèches qui montent.
      b.save();
      b.globalCompositeOperation = 'lighter';
      const pace = closing ? 3.2 : 1.6;
      for (let y = cy0; y <= cy1; y++) {
        for (let x = cx0; x <= cx1; x++) {
          if (!mask[y * w + x] || hash2(x, y, 77) > 0.4) continue;
          b.globalAlpha = 0.55 + 0.35 * Math.sin(time * pace + hash2(x, y, 78) * 6.28);
          const [sx, sy] = at(x * TILE + TILE / 2 - HALO, y * TILE + TILE / 2 - HALO);
          b.drawImage(this.halo, sx, sy, HALO * 2 * k, HALO * 2 * k);
        }
      }
      b.restore();
      for (let y = cy0; y <= cy1; y++) {
        for (let x = cx0; x <= cx1; x++) {
          if (!mask[y * w + x]) continue;
          const life = time * 0.7 + hash2(x, y, 79);
          if (hash2(x, y, Math.floor(life)) > 0.12) continue;
          const u = life % 1;
          const [sx, sy] = at(x * TILE + 3 + hash2(x, y, 80) * 10 + Math.sin(u * 9) * 1.5, y * TILE + 12 - u * 14);
          b.fillStyle = u < 0.6 ? '#ffd27a' : '#ff7a30';
          b.globalAlpha = 1 - u;
          b.fillRect(Math.round(sx), Math.round(sy), Math.max(1, k), Math.max(1, k));
        }
      }
      b.globalAlpha = 1;
    }
    const rim = RIM[style];
    if (rim) {
      // Sur la berge, un cristal ou un rocher une case sur deux à peu près : c'est un mur, pas un sol.
      for (let y = cy0; y <= Math.min(h - 1, cy1 + 2); y++) {
        for (let x = cx0; x <= cx1; x++) {
          const i = y * w + x;
          if (!mask[i] || hash2(x, y, 81) > rim.rate) continue;
          const edge = (x > 0 && !mask[i - 1]) || (x < w - 1 && !mask[i + 1]) || (y > 0 && !mask[i - w]) || (y < h - 1 && !mask[i + w]);
          if (!edge) continue;
          const sp = rim.sprites[Math.floor(hash2(x, y, 82) * rim.sprites.length)];
          const [sx, sy, sw, sh] = sp.rect;
          const [dx, dy] = at(x * TILE + TILE / 2 - sw / 2, (y + 1) * TILE - 1 - sp.foot);
          b.drawImage(this.tileset, sx, sy, sw, sh, Math.round(dx), Math.round(dy), sw * k, sh * k);
        }
      }
    }
    if (style === 'water' || style === 'ice') {
      // Des reflets qui scintillent, comme sur les mares des cartes.
      const tick = Math.floor(time * 3);
      b.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let y = cy0; y <= cy1; y++) {
        for (let x = cx0; x <= cx1; x++) {
          if (!mask[y * w + x] || hash2(x, y, tick) > (style === 'ice' ? 0.06 : 0.12)) continue;
          const [sx, sy] = at(x * TILE + 3 + Math.floor(hash2(x, y, tick + 1) * 10), y * TILE + 3 + Math.floor(hash2(x, y, tick + 2) * 10));
          b.fillRect(Math.round(sx), Math.round(sy), (style === 'ice' ? 1 : 2) * k, k);
        }
      }
    }
  }
}
