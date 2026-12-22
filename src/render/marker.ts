import { TILE } from '../world/tiles';

// Les repères de pixels du vallon (21 décembre 2026, quatrième retour du joueur) : « dans les endroits un peu rentrés, un
// petit truc pour montrer qu'on peut bien rentrer » — une flèche qui sautille sur les entrées et les sorties ; et « on sait
// pas à qui parler » — une bulle au-dessus de qui a quelque chose à dire, quand on approche. Dessinés à la grille des pixels
// du monde (k), comme le reste.

/** Une flèche vers le bas, cinq rangées. */
const ARROW = ['1111111', '1111111', '0111110', '0011100', '0001000'];
/** Une bulle de parole et ses trois points (0 : rien, 1 : contour, 2 : fond, 3 : point). */
const BUBBLE = ['011111111110', '122222222221', '122323232221', '122222222221', '011112211110', '000001210000', '000000100000'];

/** La flèche qui sautille, sa pointe en (x, y) (cases). */
export function drawPointer(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, x: number, y: number, time: number, color = '#ffffff', alpha = 1): void {
  const bob = Math.round(Math.abs(Math.sin(time * 4)) * -3);
  const px = Math.round((x * TILE - camX) * k - 3.5 * k);
  const py = Math.round((y * TILE + bob - camY) * k - 5 * k);
  b.globalAlpha = alpha;
  // (Un contour sombre d'un pixel, puis la couleur.)
  for (const [c, o] of [['#1b1426', 1], [color, 0]] as const) {
    b.fillStyle = c;
    for (const [r, row] of ARROW.entries())
      for (let i = 0; i < row.length; i++) if (row[i] === '1') b.fillRect(px + (i - o) * k, py + (r - o) * k, (1 + 2 * o) * k, (1 + 2 * o) * k);
  }
  b.fillStyle = 'rgba(255,255,255,0.7)';
  b.fillRect(px + k, py + k, k, k);
  b.globalAlpha = 1;
}

/**
 * Le jour au bout d'une grotte (22 décembre 2026, retour du joueur : « la sortie est toujours chelou, la sortie des grottes »). Une
 * arche vue de face y tenait debout au bout d'un couloir qui descend : on ne savait pas ce qu'on regardait. Le couloir s'ouvre
 * maintenant sur le dehors : le jour en bas, et sa nappe qui remonte sur le sol, de plus en plus pâle. (x, y) : le milieu du
 * bout du couloir ; `half` : sa demi-largeur, en cases.
 */
export function drawDaylight(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, x: number, y: number, half: number): void {
  const X = (v: number) => Math.round((v * TILE - camX) * k);
  const foot = Math.round((y * TILE - camY) * k);
  const STEP = 3;
  b.fillStyle = '#fff8e2';
  for (let i = 0; i < 18; i++) {
    b.globalAlpha = 0.86 * (1 - i / 18) ** 1.7;
    // (Elle se resserre en montant, d'un pixel par marche.)
    const w = half - (i * 1.1) / TILE;
    b.fillRect(X(x - w), foot - (i + 1) * STEP * k, X(x + w) - X(x - w), STEP * k);
  }
  b.globalAlpha = 1;
  b.fillRect(X(x - half), foot, X(x + half) - X(x - half), 14 * k);
  b.fillStyle = '#ffe9a8';
  b.fillRect(X(x - half), foot, X(x + half) - X(x - half), k);
  b.globalAlpha = 1;
}

/** La bulle « … » au-dessus de quelqu'un, sa pointe en (x, y) (cases). */
export function drawTalk(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, x: number, y: number, time: number, alpha = 1): void {
  const bob = Math.round(Math.sin(time * 3) * 1);
  const px = Math.round((x * TILE - camX) * k - 6 * k);
  const py = Math.round((y * TILE + bob - camY) * k - 7 * k);
  const COLORS = ['', '#1b1426', '#ffffff', '#3a3450'];
  b.globalAlpha = alpha;
  for (const [r, row] of BUBBLE.entries())
    for (let i = 0; i < row.length; i++) {
      const c = COLORS[Number(row[i])];
      if (!c) continue;
      // (Les points s'allument l'un après l'autre.)
      b.fillStyle = row[i] === '3' && Math.floor(time * 3) % 3 < Math.floor(i / 3) - 1 ? '#c8c4d8' : c;
      b.fillRect(px + i * k, py + r * k, k, k);
    }
  b.globalAlpha = 1;
}
