// Planches PMD SpriteCollab (data/pmd/NNNN/), lues directement depuis le
// dépôt du jeu : AnimData.xml, Walk-Anim.png et les actions de combat
// (Attack, Shoot, Charge, Hurt) que scripts/import-assets.ts a copiées.
//
// Format : une colonne par frame, une ligne par direction, dans l'ordre
// bas, bas-droite, droite, haut-droite, haut, haut-gauche, gauche, bas-gauche.
// Comme PMDSprites.gd, on calcule une fois par espèce la ligne des pieds
// (pixel opaque le plus bas sur toute la planche) et le centre horizontal
// opaque de la première frame de face : c'est ce qui ancre le sprite au sol.

import { fetchJson } from './json';
import { track } from '../ui/loader';

/** Une planche : l'image chargée, ou sa copie repeinte (chromatique). */
export type SheetImage = HTMLImageElement | HTMLCanvasElement;

export interface PmdSheet {
  id: number;
  image: SheetImage;
  fw: number;
  fh: number;
  frames: number;
  rows: number;
  /** Images par seconde : 60 / première durée, comme PMDSprites.gd:473-478 (choix de parité). */
  fps: number;
  /** Ligne du pixel opaque le plus bas, dans le repère d'une frame. */
  footRow: number;
  /** Centre horizontal des pixels opaques de la frame de face. */
  centerCol: number;
  /** Largeur opaque de la frame de face (sert à dimensionner l'ombre). */
  bodyWidth: number;
  /** Ligne du pixel opaque le plus haut de la frame de face : le sommet de la tête. */
  topRow: number;
  /** Actions de combat chargées, par nom PMD (Attack, Shoot…). */
  actions: Map<string, ActionAnim>;
  /** Planches repeintes aux couleurs chromatiques (meta/shiny.ts). */
  shiny: boolean;
}

/**
 * Action jouée une fois. Ses cases n'ont pas la taille de la marche : on
 * aligne les centres de case, qui marquent le même point du corps dans
 * toutes les planches SpriteCollab.
 */
export interface ActionAnim {
  /** Nom PMD de l'action (Attack, Sleep…). */
  name: string;
  image: SheetImage;
  fw: number;
  fh: number;
  rows: number;
  /** Durée de chaque frame, en secondes (les durées PMD sont en 1/60 s). */
  durations: number[];
  total: number;
}

/** Actions de combat : le joueur a les quatre, les sauvages seulement Hurt (cf. import-assets). */
export const PLAYER_ACTIONS = ['Attack', 'Shoot', 'Charge', 'Hurt', 'Sleep'] as const;
export const WILD_ACTIONS = ['Hurt'] as const;

export interface SpeciesInfo {
  id: number;
  name: string;
  heightM: number;
  weightKg: number;
}

const sheetCache = new Map<string, Promise<PmdSheet | null>>();
const infoCache = new Map<number, Promise<SpeciesInfo>>();

const pad4 = (id: number) => String(id).padStart(4, '0');

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Image introuvable : ${url}`));
    img.src = url;
  });
}

interface AnimEntry {
  fw: number;
  fh: number;
  durations: number[];
  copyOf: string | null;
}

function parseAnims(xmlText: string): Map<string, AnimEntry> {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  const anims = new Map<string, AnimEntry>();
  for (const el of doc.querySelectorAll('Anims > Anim')) {
    const name = el.querySelector('Name')?.textContent ?? '';
    const num = (tag: string) => Number(el.querySelector(tag)?.textContent ?? 0);
    anims.set(name, {
      fw: num('FrameWidth'),
      fh: num('FrameHeight'),
      durations: [...el.querySelectorAll('Durations > Duration')].map((d) => Number(d.textContent)),
      copyOf: el.querySelector('CopyOf')?.textContent ?? null,
    });
  }
  return anims;
}

function measure(image: SheetImage, fw: number, fh: number) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, image.width, image.height).data;
  const alpha = (x: number, y: number) => data[(y * image.width + x) * 4 + 3];

  // Ligne de sol : le pixel le plus bas, direction par direction (une rangée de la planche par
  // direction). Retour du 27 novembre 2026 : « l'ombre de Forgelina et de sa clique est trop basse
  // par rapport au sprite ». Le pixel le plus bas de toute la planche était parfois un accessoire
  // qui pend dans quelques directions seulement (le marteau de Ferdeter, de dos, 7 px sous ses
  // pieds ; une queue, une aile) : tout le Pokémon était dessiné trop haut au-dessus de son ombre.
  // Sur une planche à 8 directions, la ligne ne descend plus qu'à 2 px sous la 4ᵉ direction la plus
  // haute : sur 470 planches, 397 ne bougent pas, et les directions de face (un peu plus basses
  // par la perspective) gardent leurs pieds.
  const rows = Math.max(1, Math.floor(image.height / fh));
  const lowest: number[] = new Array(rows).fill(-1);
  for (let y = 0; y < image.height; y++) {
    const r = Math.min(rows - 1, Math.floor(y / fh));
    for (let x = 0; x < image.width; x++) {
      if (alpha(x, y) > 0) lowest[r] = Math.max(lowest[r], y % fh);
    }
  }
  // Une rangée vide (planche incomplète) ne compte pas.
  const sorted = lowest.filter((v) => v >= 0).sort((a, b) => a - b);
  const deepest = sorted[sorted.length - 1] ?? 0;
  const footRow = sorted.length >= 8 ? Math.min(deepest, sorted[3] + 2) : deepest;
  let minX = fw;
  let maxX = 0;
  let minY = fh;
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      if (alpha(x, y) > 0) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
      }
    }
  }
  if (minX > maxX) return { footRow: fh - 1, centerCol: fw / 2, bodyWidth: fw / 2, topRow: 0 };
  return { footRow, centerCol: (minX + maxX + 1) / 2, bodyWidth: maxX - minX + 1, topRow: minY };
}

/** Résout <CopyOf> : l'animation peut réutiliser la planche d'une autre. */
function resolve(anims: Map<string, AnimEntry>, name: string): { file: string; anim: AnimEntry } | null {
  let anim = anims.get(name);
  let file = name;
  for (let hop = 0; anim?.copyOf && hop < 4; hop++) {
    file = anim.copyOf;
    anim = anims.get(anim.copyOf);
  }
  return anim && anim.fw > 0 ? { file, anim } : null;
}

// ── Chromatiques (ajout du 4 décembre 2026, meta/shiny.ts) ─────────────────────────────────────
// SpriteCollab range la version chromatique de chaque planche à part : la même, repeinte pixel pour
// pixel. Plutôt que de doubler les 58 Mo de planches, scripts/import-shiny.ts en tire une table
// « couleur normale → couleur chromatique » par espèce (src/data/shiny.json, une douzaine de
// couleurs) : on repeint ici, au chargement, toutes les planches de l'espèce (marche, attaques,
// poses). Le fichier ne se charge qu'au premier chromatique (import dynamique : un morceau à part).
// Une douzaine d'espèces n'ont pas de chromatique chez SpriteCollab (ou l'ont redessiné) : leur
// teinte tourne, pour qu'un chromatique se voie quand même.

let shinyTables: Promise<Record<string, string>> | null = null;
/**
 * Les espèces dont la table trahirait la chromatique (9 décembre 2026 : zones repeintes à part,
 * planche redessinée) : leurs vraies planches chromatiques sont livrées dans `pmd/NNNN/shiny/`
 * (scripts/import-shiny.ts). Une planche qui n'y est pas se repeint par la table, comme les autres.
 */
let shinySheets: Promise<Record<string, string[]>> | null = null;
/** Les planches chromatiques livrées pour une espèce (noms sans « -Anim.png »), vide sinon. */
const exactShiny = (id: number): Promise<ReadonlySet<string>> => {
  shinySheets ??= import('../data/shiny-sheets.json').then((m) => m.default as Record<string, string[]>).catch(() => ({}));
  return shinySheets.then((all) => new Set(all[id] ?? []));
};

/** La table d'une espèce (couleur RVB → couleur RVB), ou null : pas de palette, la teinte tourne. */
async function shinyTable(id: number): Promise<Map<number, number> | null> {
  shinyTables ??= import('../data/shiny.json').then((m) => m.default as Record<string, string>).catch(() => ({}));
  const packed = (await shinyTables)[id];
  if (!packed) return null;
  const table = new Map<number, number>();
  // Douze chiffres hexadécimaux par couleur : six pour la normale, six pour la chromatique.
  for (let i = 0; i + 12 <= packed.length; i += 12) table.set(parseInt(packed.slice(i, i + 6), 16), parseInt(packed.slice(i + 6, i + 12), 16));
  return table;
}

/** Fait tourner la teinte d'un pixel de `turn` (0..1), sans toucher aux gris (contour, blancs). */
function rotateHue(px: Uint8ClampedArray, o: number, turn: number): void {
  const r = px[o] / 255;
  const g = px[o + 1] / 255;
  const b = px[o + 2] / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d < 0.08) return;
  const l = (max + min) / 2;
  const sat = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (((h / 6 + turn) % 1) + 1) % 1;
  // Retour en RVB (HSL).
  const c = (1 - Math.abs(2 * l - 1)) * sat;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;
  const [r1, g1, b1] = h < 1 / 6 ? [c, x, 0] : h < 2 / 6 ? [x, c, 0] : h < 3 / 6 ? [0, c, x] : h < 4 / 6 ? [0, x, c] : h < 5 / 6 ? [x, 0, c] : [c, 0, x];
  px[o] = Math.round((r1 + m) * 255);
  px[o + 1] = Math.round((g1 + m) * 255);
  px[o + 2] = Math.round((b1 + m) * 255);
}

/** Rotation de secours d'une espèce sans palette : un tiers de tour, toujours le même pour elle. */
const fallbackTurn = (id: number) => 0.28 + ((id * 0.618) % 1) * 0.44;

/** Une copie repeinte d'une planche : par la table, sinon en faisant tourner la teinte. */
function repaint(image: SheetImage, table: Map<number, number> | null, id: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  const turn = fallbackTurn(id);
  for (let o = 0; o < px.length; o += 4) {
    if (!px[o + 3]) continue;
    if (!table) {
      rotateHue(px, o, turn);
      continue;
    }
    const to = table.get((px[o] << 16) | (px[o + 1] << 8) | px[o + 2]);
    if (to === undefined) continue;
    px[o] = to >> 16;
    px[o + 1] = (to >> 8) & 255;
    px[o + 2] = to & 255;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

/** L'illustration d'une espèce (public/game/artwork), chromatique ou non. */
export const artUrl = (id: number, shiny = false): string => (shiny ? `/game/artwork/shiny/${id}.png` : `/game/artwork/${id}.png`);

/**
 * Pose l'illustration d'une espèce sur une image d'écran. Chromatique sans illustration (une forme
 * absente de PokéAPI) : l'illustration normale, teinte tournée par un filtre CSS.
 */
export function setArt(img: HTMLImageElement, id: number, shiny = false): HTMLImageElement {
  img.src = artUrl(id, shiny);
  img.style.filter = '';
  // Pas encore là : une Poké Ball tient sa place (da.css, .art-wait).
  if (!img.complete) {
    img.classList.add('art-wait');
    const ready = () => img.classList.remove('art-wait');
    img.addEventListener('load', ready, { once: true });
    if (!shiny) img.addEventListener('error', ready, { once: true });
  }
  if (shiny) {
    img.onerror = () => {
      img.onerror = null;
      img.src = artUrl(id);
      img.style.filter = `hue-rotate(${Math.round(fallbackTurn(id) * 360)}deg)`;
    };
  }
  return img;
}

/** `shiny` : les planches repeintes aux couleurs chromatiques de l'espèce. */
export function loadSheet(id: number, actions: readonly string[] = [], shiny = false): Promise<PmdSheet | null> {
  const key = `${id}:${actions.join(',')}${shiny ? ':shiny' : ''}`;
  let pending = sheetCache.get(key);
  if (!pending) {
    pending = (async () => {
      const dir = `/game/data/pmd/${pad4(id)}`;
      try {
        const res = await fetch(`${dir}/AnimData.xml`);
        if (!res.ok) throw new Error(`AnimData.xml absent pour ${id}`);
        const anims = parseAnims(await res.text());
        const found = resolve(anims, 'Walk');
        if (!found) throw new Error(`Pas d'animation Walk pour ${id}`);
        const walk = found.anim;
        const image = await loadImage(`${dir}/${found.file}-Anim.png`);
        const loaded = new Map<string, ActionAnim>();
        /** La planche d'où vient chaque image (pour prendre sa vraie chromatique, `exactShiny`). */
        const fileOf = new Map<SheetImage, string>([[image, found.file]]);
        await Promise.all(
          actions.map(async (name) => {
            const a = resolve(anims, name);
            if (!a) return;
            const img = a.file === found.file ? image : await loadImage(`${dir}/${a.file}-Anim.png`).catch(() => null);
            if (!img) return;
            fileOf.set(img, a.file);
            const durations = a.anim.durations.map((d) => d / 60);
            loaded.set(name, {
              name,
              image: img,
              fw: a.anim.fw,
              fh: a.anim.fh,
              rows: Math.max(1, Math.floor(img.height / a.anim.fh)),
              durations,
              total: durations.reduce((t, d) => t + d, 0),
            });
          }),
        );
        const frames = Math.max(1, Math.floor(image.width / walk.fw));
        const rows = Math.max(1, Math.floor(image.height / walk.fh));
        const firstDuration = walk.durations[0] || 8;
        // Chromatique : chaque planche repeinte une fois (une action peut partager celle de la marche).
        let sheetImage: SheetImage = image;
        if (shiny) {
          const table = await shinyTable(id);
          const exact = await exactShiny(id);
          const done = new Map<SheetImage, Promise<SheetImage>>();
          // La vraie planche chromatique si elle est livrée, sinon la normale repeinte.
          const paint = (img: SheetImage): Promise<SheetImage> => {
            let p = done.get(img);
            if (!p) {
              const file = fileOf.get(img);
              p = (file && exact.has(file) ? loadImage(`${dir}/shiny/${file}-Anim.png`) : Promise.reject(new Error())).catch(() => repaint(img, table, id));
              done.set(img, p);
            }
            return p;
          };
          sheetImage = await paint(image);
          for (const a of loaded.values()) a.image = await paint(a.image);
        }
        return {
          id,
          image: sheetImage,
          fw: walk.fw,
          fh: walk.fh,
          frames,
          rows,
          fps: 60 / firstDuration,
          ...measure(image, walk.fw, walk.fh),
          actions: loaded,
          shiny,
        };
      } catch (err) {
        console.warn(err);
        return null;
      }
    })();
    sheetCache.set(key, track(pending));
  }
  return pending;
}

export function loadInfo(id: number): Promise<SpeciesInfo> {
  let pending = infoCache.get(id);
  if (!pending) {
    pending = fetchJson<{ name_fr?: string; height_m?: number; weight_kg?: number }>(`/game/data/pokeapi/pokemon/${id}.json`)
      .then((d) => d ?? {})
      .then((d) => ({
        id,
        name: d.name_fr ?? `#${id}`,
        heightM: d.height_m ?? 0,
        weightKg: d.weight_kg ?? 0,
      }));
    infoCache.set(id, pending);
  }
  return pending;
}

/** Multiplicateur de taille de PokemonData.size_mult (scripts/pokemon/PokemonData.gd:59-66). */
export function sizeMult(info: SpeciesInfo): number {
  if (info.heightM <= 0) return 1;
  let effective = info.heightM;
  if (info.weightKg > 0) effective = Math.sqrt(info.heightM * Math.cbrt(info.weightKg));
  return Math.min(1.8, Math.max(0.6, Math.sqrt(effective / 1.0)));
}
