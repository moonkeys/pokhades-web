import { TILE } from '../world/tiles';

// Le passage d'un jeu du vallon (21 décembre 2026, retour du joueur : « j'aime pas le fait de se téléporter comme ça », « tu
// parles au Pokémon, après il ouvre le portail, et après t'as juste à te téléporter », comme l'arche d'Ectoplasma). Un
// tourbillon posé au sol, aux couleurs du type, en pixels du décor : fermé, un anneau éteint qui dit où est le jeu ; ouvert,
// il tourne, et l'on marche dedans. Le même, à l'arrivée, pour repartir.

/** `open` : de 0 (éteint) à 1 (grand ouvert) ; `color` : la couleur du type (#rrggbb). */
export function drawPortal(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, x: number, y: number, open: number, color: string, time: number): void {
  const [r, g, bl] = rgb(color);
  const shade = (f: number, a = 1) => `rgba(${Math.round(r * f)},${Math.round(g * f)},${Math.round(bl * f)},${a})`;
  const light = (f: number, a = 1) => `rgba(${Math.round(r + (255 - r) * f)},${Math.round(g + (255 - g) * f)},${Math.round(bl + (255 - bl) * f)},${a})`;
  // Un carré par pixel du décor, comme le tourbillon de l'arche (run/ghosttrial.ts, drawGate).
  const px = (cx: number, cy: number, c: string) => {
    b.fillStyle = c;
    b.fillRect(Math.round((x * TILE + cx - camX) * k), Math.round((y * TILE + cy - camY) * k), Math.ceil(k), Math.ceil(k));
  };
  const [RX, RY] = [17, 8];
  // L'anneau de pierre, toujours là : on le voit de loin, même fermé.
  for (let a = 0; a < 96; a++) {
    const t = (a / 96) * Math.PI * 2;
    const [cx, cy] = [Math.round(Math.cos(t) * RX), Math.round(Math.sin(t) * RY)];
    px(cx, cy, Math.sin(t) > 0 ? '#3a3448' : '#6a6478');
    px(cx, cy - 1, open > 0.05 ? light(0.4, 0.5 + 0.5 * open) : shade(0.55, 0.7));
  }
  if (open <= 0.02) {
    // Éteint : une lueur qui respire à peine.
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2 + time * 0.4;
      px(Math.round(Math.cos(t) * (RX - 3)), Math.round(Math.sin(t) * (RY - 2)), shade(0.8, 0.25 + 0.15 * Math.sin(time * 2 + a)));
    }
    return;
  }
  // Une lueur posée sur le sol, et une colonne de lumière qui monte : on le voit de loin, et l'on comprend qu'on y entre.
  const [sx, sy] = [(x * TILE - camX) * k, (y * TILE - camY) * k];
  b.save();
  b.globalCompositeOperation = 'lighter';
  const glow = b.createRadialGradient(sx, sy, 0, sx, sy, RX * 1.6 * k);
  glow.addColorStop(0, light(0.3, 0.45 * open));
  glow.addColorStop(1, light(0.3, 0));
  b.fillStyle = glow;
  b.beginPath();
  b.ellipse(sx, sy, RX * 1.6 * k, RY * 1.6 * k, 0, 0, Math.PI * 2);
  b.fill();
  const beam = b.createLinearGradient(0, sy, 0, sy - 46 * k);
  beam.addColorStop(0, light(0.5, (0.32 + 0.08 * Math.sin(time * 3)) * open));
  beam.addColorStop(1, light(0.5, 0));
  b.fillStyle = beam;
  b.fillRect(sx - (RX - 4) * open * k, sy - 46 * k, (RX - 4) * 2 * open * k, 46 * k);
  b.restore();
  const [rx, ry] = [(RX - 2) * open, (RY - 1) * open];
  for (let cy = -Math.ceil(ry); cy <= ry; cy++)
    for (let cx = -Math.ceil(rx); cx <= rx; cx++) {
      const d = Math.hypot(cx / rx, cy / ry);
      if (d > 1) continue;
      // Deux bras qui s'enroulent vers le centre.
      const s = Math.sin(Math.atan2(cy / ry, cx / rx) * 2 + d * 7 - time * 3);
      px(cx, cy, s > 0.55 ? (d < 0.35 ? light(0.9) : light(0.55)) : s > -0.1 ? light(0.15) : d < 0.3 ? shade(0.6) : shade(0.4));
    }
  // Des étincelles qui montent.
  for (let i = 0; i < 10; i++) {
    const u = (time * 0.6 + i / 10) % 1;
    const a = i * 2.4 + time * 0.3;
    px(Math.round(Math.cos(a) * rx * 0.75), Math.round(Math.sin(a) * ry * 0.75 - u * 40), light(0.8, (1 - u) * open));
  }
}

function rgb(c: string): [number, number, number] {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(c.trim());
  if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  const n = c.match(/\d+/g)?.map(Number) ?? [200, 200, 200];
  return [n[0], n[1], n[2]];
}
