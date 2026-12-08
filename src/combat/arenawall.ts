// ── Le bord de l'arène du gardien, à son type (8 décembre 2026) ─────────────────────────────────
// Retour du joueur sur l'arène qui se resserre : « si c'est un Pokémon électrique, tu fais un champ
// électrique qui touche l'extérieur, du coup ça fait perdre des dégâts et ça fait reculer le Pokémon
// s'il touche. Et tu peux mettre de l'eau avec des typhons pour le Pokémon eau, de la lave pour
// Pokémon feu. En fonction des types de Pokémon. » Le cercle rose (on brûlait dehors, sans plus) fait
// place à un mur qu'on ne franchit pas : tout le dehors est pris par l'élément du gardien (champ
// électrique d'Électhor, lave de Sulfura et d'Ho-Oh, glace d'Artikodin, Courant-Delta de Rayquaza,
// eaux en furie et leurs typhons pour un gardien Eau). Le toucher coûte WALL_SHARE des PV max et
// rejette le Pokémon vers le centre ; même un dash n'y passe pas. Quand l'arène se resserre, le mur
// pousse devant lui. Il se dessine ici ; Combat.updateArena le fait toucher.

import { BLOB, type Blob } from '../world/tiles';
import { drawTwister } from './fury';

/** Ce qui ferme l'arène. */
export type WallStyle = 'electric' | 'lava' | 'ice' | 'water' | 'wind' | 'rock';

/** Le mur selon le premier type du gardien qui en a un (Électhor : Électrik avant Vol). */
const STYLE_OF: Record<string, WallStyle> = { electric: 'electric', fire: 'lava', ice: 'ice', water: 'water', dragon: 'wind', flying: 'wind' };

export function wallStyle(types: readonly string[]): WallStyle {
  return types.map((t) => STYLE_OF[t]).find(Boolean) ?? 'rock';
}

/** Son nom (annoncé quand l'arène se ferme), son type (le son du contact), sa couleur (l'éclat du contact). */
export const WALLS: Record<WallStyle, { call: string; type: string; color: string }> = {
  electric: { call: 'Un champ électrique ferme l’arène !', type: 'electric', color: '#fff27a' },
  lava: { call: 'La lave encercle l’arène !', type: 'fire', color: '#ff8a30' },
  ice: { call: 'Un mur de glace ferme l’arène !', type: 'ice', color: '#d8f4ff' },
  water: { call: 'Les eaux en furie encerclent l’arène !', type: 'water', color: '#6fb8ff' },
  wind: { call: 'Le Courant-Delta ferme l’arène !', type: 'flying', color: '#b8ffd8' },
  rock: { call: 'Des rochers ferment l’arène !', type: 'rock', color: '#c8a878' },
};

/**
 * Les murs qui sont un terrain (8 décembre 2026, « quand c'est de la lave, tu mets vraiment les
 * sprites de lave qu'on a ; pour l'eau, vraiment les sprites d'eau ») : le dehors prend les tuiles
 * du jeu, posées par render/arenaterrain.ts. La lave du Volcan et sa berge rocheuse, la mare et sa
 * berge de terre, la glace de la Montagne glacée hérissée de ses cristaux (sans eux, elle se lisait comme un sol où
 * glisser, pas comme un mur), le massif de roche des grottes. Le champ
 * électrique et le Courant-Delta ne sont pas des terrains : ils se dessinent ici, en cercle.
 */
export const TERRAIN: Partial<Record<WallStyle, Blob>> = {
  lava: BLOB.lava,
  water: BLOB.pond,
  ice: BLOB.ice,
  rock: BLOB.caveRock,
};

/** Le contact (Combat.updateArena) : à moins de WALL_BODY du bord, WALL_SHARE des PV max au plus une fois par WALL_EVERY s, rejeté à WALL_PUSH cases/s. */
export const WALL_BODY = 0.4;
export const WALL_SHARE = 0.08;
export const WALL_EVERY = 0.6;
export const WALL_PUSH = 11;
export const WALL_PUSH_T = 0.3;

/** Petit hasard stable : un nombre dans [0, 1) pour (i, j). */
const hash = (i: number, j = 0) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Le dehors de l'arène, pris par son élément, et le bord : (px, py, R) en pixels de tampon, `k` le
 * zoom, `closing` quand elle se resserre (tout bat plus fort), `time` en secondes. Un mur qui est un
 * terrain (TERRAIN) a déjà ses tuiles, posées avant (render/arenaterrain.ts) : ici, seulement les
 * typhons des eaux en furie. Le champ électrique et le Courant-Delta se dessinent en entier.
 */
export function drawArenaWall(b: CanvasRenderingContext2D, px: number, py: number, R: number, k: number, style: WallStyle, closing: boolean, time: number): void {
  const W = b.canvas.width;
  const H = b.canvas.height;
  // Les points du bord à dessiner : seulement ceux qui tombent à l'écran (le cercle fait 15 cases).
  const seen = (x: number, y: number, m = 60 * k) => x > -m && y > -m && x < W + m && y < H + m;
  if (style === 'water') {
    // Les typhons font le tour de l'arène, au large de la berge (retour du 8 décembre : « l'eau, avec
    // les tornades », et plus gros).
    const twisters = Math.max(4, Math.round((Math.PI * 2 * R) / (130 * k)));
    for (let i = 0; i < twisters; i++) {
      const a = (i / twisters) * Math.PI * 2 + time * 0.1;
      const x = px + Math.cos(a) * (R + 34 * k);
      const y = py + Math.sin(a) * (R + 34 * k);
      if (seen(x, y, 140 * k)) drawTwister(b, x, y, k * 1.15, time + i * 3.1, 0.95, 'water');
    }
    return;
  }
  if (style !== 'electric' && style !== 'wind') return;
  const beat = closing ? 0.85 + 0.15 * Math.sin(time * 8) : 0.75;
  const band = 30 * k;
  b.save();
  // Tout le dehors.
  b.beginPath();
  b.rect(0, 0, W, H);
  b.arc(px, py, R, 0, Math.PI * 2, true);
  b.fillStyle = FILL[style];
  b.fill();
  // La lueur de l'élément, collée au bord.
  const g = b.createRadialGradient(px, py, R, px, py, R + band);
  g.addColorStop(0, GLOW[style](beat));
  g.addColorStop(1, GLOW[style](0));
  b.beginPath();
  b.arc(px, py, R + band, 0, Math.PI * 2);
  b.arc(px, py, R, 0, Math.PI * 2, true);
  b.fillStyle = g;
  b.fill();
  // Le long du bord : un pas d'environ `step` pixels.
  const step = 9 * k;
  const n = Math.max(24, Math.ceil((Math.PI * 2 * R) / step));
  const at = (i: number, out: number) => {
    const a = (i / n) * Math.PI * 2;
    return [px + Math.cos(a) * (R + out), py + Math.sin(a) * (R + out), a] as const;
  };
  if (style === 'electric') {
    // Un arc qui court tout le long, et qui change de forme dix fois par seconde.
    const f = Math.floor(time * 10);
    for (const [w, c] of [
      [9, `rgba(255, 220, 60, ${0.3 * beat})`],
      [4, `rgba(255, 236, 110, ${0.6 * beat})`],
      [1.8, `rgba(255, 255, 230, ${beat})`],
    ] as const) {
      b.lineWidth = Math.max(1, w * k);
      b.strokeStyle = c;
      b.beginPath();
      let open = false;
      for (let i = 0; i <= n; i++) {
        const [x, y] = at(i, (hash(i % n, f) - 0.3) * 7 * k);
        if (!seen(x, y)) {
          open = false;
          continue;
        }
        if (open) b.lineTo(x, y);
        else b.moveTo(x, y);
        open = true;
      }
      b.stroke();
    }
    // Le champ : des éclairs qui zèbrent tout le dehors, et des étincelles.
    b.strokeStyle = `rgba(255, 245, 150, ${0.9 * beat})`;
    b.lineWidth = Math.max(1, 1.4 * k);
    for (let i = 0; i < n; i++) {
      if (hash(i, f) > 0.4) continue;
      let [x, y, a] = at(i, hash(i, f + 3) * band * 2.5);
      if (!seen(x, y)) continue;
      a += Math.PI / 2 + (hash(i, f + 5) - 0.5) * 2;
      b.beginPath();
      b.moveTo(x, y);
      for (let s = 1; s <= 4; s++) {
        a += (hash(i, f + s) - 0.5) * 1.4;
        x += Math.cos(a) * 9 * k;
        y += Math.sin(a) * 9 * k;
        b.lineTo(x, y);
      }
      b.stroke();
    }
    b.fillStyle = '#fffbd0';
    for (let i = 0; i < n; i += 2) {
      if (hash(i, f + 7) > 0.3) continue;
      const [x, y] = at(i, hash(i, f + 9) * band);
      if (seen(x, y)) b.fillRect(Math.round(x), Math.round(y), Math.max(1, 2 * k), Math.max(1, 2 * k));
    }
  } else {
    // Le Courant-Delta : des traînées qui tournent autour de l'arène, et des typhons qui en font le tour.
    b.lineWidth = Math.max(1, 1.5 * k);
    for (let i = 0; i < n; i += 2) {
      const out = (0.15 + hash(i, 6) * 0.85) * band;
      const a0 = (i / n) * Math.PI * 2 + time * 0.35 * (R / (R + out));
      const x = px + Math.cos(a0) * (R + out);
      const y = py + Math.sin(a0) * (R + out);
      if (!seen(x, y)) continue;
      b.strokeStyle = `rgba(210, 255, 232, ${0.85 * beat})`;
      b.beginPath();
      b.arc(px, py, R + out, a0, a0 + (14 * k) / (R + out));
      b.stroke();
    }
    const twisters = Math.max(4, Math.round((Math.PI * 2 * R) / (150 * k)));
    for (let i = 0; i < twisters; i++) {
      const a = (i / twisters) * Math.PI * 2 + time * 0.22;
      const x = px + Math.cos(a) * (R + band * 0.55);
      const y = py + Math.sin(a) * (R + band * 0.55);
      if (seen(x, y, 120 * k)) drawTwister(b, x, y, k * 0.75, time + i * 3.1, 0.9, 'dragon');
    }
  }
  b.restore();
}

/** Le dehors de l'arène, pour les murs qui ne sont pas un terrain. */
const FILL: Record<'electric' | 'wind', string> = {
  electric: 'rgba(28, 24, 105, 0.62)',
  wind: 'rgba(16, 70, 58, 0.55)',
};

/** La lueur au bord, d'opacité `a`. */
const GLOW: Record<'electric' | 'wind', (a: number) => string> = {
  electric: (a) => `rgba(255, 236, 90, ${0.7 * a})`,
  wind: (a) => `rgba(160, 255, 210, ${0.6 * a})`,
};

/** Le point du bord le plus proche de (x, y), en cases (pour l'éclat du contact). */
export function wallPoint(c: { x: number; y: number; r: number }, x: number, y: number): { x: number; y: number } {
  const d = Math.hypot(x - c.x, y - c.y) || 1;
  return { x: c.x + ((x - c.x) / d) * c.r, y: c.y + ((y - c.y) / d) * c.r };
}
