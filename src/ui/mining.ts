import { sfx } from '../audio/audio';
import { BOARD_H, BOARD_W, FOSSILS, MINE_IRON, MINE_ITEMS, SEAMS, TREASURES, type MinePlaced as Placed, type MineWall, type SeamKind } from '../data/mining';
import { hint } from './hints';

// La fouille (21 décembre 2026, demande du joueur : « débloquer des Pokémon fossiles… tu as tout ce qu'il faut pour le
// refaire avec Pokémon Essentials »). Le jeu de fouille d'Essentials (Minigame_Mining, de Maruno), refait à l'identique
// sur ses propres planches (Graphics/UI/Mining) : une paroi de 13 × 10 cases, de deux à six couches de roche chacune ; la
// pioche creuse une case et effleure ses quatre voisines, le marteau tape plus large mais fissure la paroi deux fois plus.
// Au bout de 49 coups, elle s'effondre : on garde ce qui est entièrement dégagé. Le fer ne se casse pas.
//
// Clavier : flèches (ou ZQSD) pour viser, Entrée, Espace ou E pour frapper, Maj ou F pour changer d'outil, Échap pour
// refermer. Souris : on vise en survolant, on frappe en cliquant, on change d'outil en cliquant dessus.

const SHEETS = ['bg', 'cracks', 'cursor', 'hits', 'irons', 'items', 'tiles', 'toolicons', 'tools'] as const;
type Sheet = (typeof SHEETS)[number];
const HIT_FRAME = 0.05;
/** L'outil à l'image : planche, décalage ([1, 0] : levé ; [0, 2] : frappé). */
const TOOL_POSITIONS = [[1, 0], [1, 1], [1, 1], [0, 0], [0, 0], [0, 2], [0, 2], [0, 0], [0, 0], [0, 2], [0, 2]] as const;
export const COLLAPSE = 49;

/** Ce qui entoure une fouille : la paroi à reprendre, où la ranger après chaque coup, et quoi faire quand on referme avant la fin. */
export interface Dig {
  wall?: MineWall;
  keep(wall: MineWall): void;
  later(): void;
}

export class MiningScreen {
  private readonly root: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D;
  private readonly note: HTMLElement;
  private readonly loot: HTMLElement;
  private dig: Dig | null = null;
  private kind: SeamKind = 'fossil';
  private readonly img = new Map<Sheet, HTMLImageElement>();
  private layers: number[] = [];
  private items: Placed[] = [];
  private irons: Placed[] = [];
  private cursor = 58;
  /** 0 : la pioche ; 1 : le marteau. */
  private mode = 0;
  private hits = 0;
  private anim: { t: number; hit: number } | null = null;
  private end: { t: number; collapse: boolean } | null = null;
  private last = 0;
  private raf = 0;
  private done: ((found: string[]) => void) | null = null;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'stats mining-back';
    this.root.hidden = true;
    const card = document.createElement('div');
    card.className = 'mining-card da-paper';
    const head = document.createElement('div');
    head.className = 'mining-head';
    head.innerHTML = '<span class="da-tape">LA FOUILLE</span>';
    this.note = document.createElement('p');
    this.note.className = 'mining-note';
    head.append(this.note);
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 384;
    this.canvas.className = 'mining-canvas';
    this.g = this.canvas.getContext('2d')!;
    this.g.imageSmoothingEnabled = false;
    const foot = document.createElement('small');
    foot.className = 'talk-hint';
    foot.textContent = hint('Flèches : viser · Entrée ou E : frapper · Maj ou F : pioche ou marteau · Échap : refermer, la paroi t’attend', 'Touche une case pour frapper, un outil pour le prendre, à côté pour refermer');
    this.loot = document.createElement('div');
    this.loot.className = 'mining-loot';
    card.append(head, this.canvas, this.loot, foot);
    this.root.addEventListener('mousedown', (e) => {
      if (e.target === this.root) this.pause();
    });
    this.root.append(card);
    parent.append(this.root);
    for (const s of SHEETS) {
      const i = new Image();
      i.src = `/game/assets/essentials/mining/${s}.png`;
      this.img.set(s, i);
    }
    addEventListener('keydown', (e) => this.key(e), { capture: true });
    this.canvas.addEventListener('mousemove', (e) => {
      const c = this.cell(e);
      if (c >= 0 && c !== this.cursor && !this.anim) this.cursor = c;
    });
    this.canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const [x, y] = this.at(e);
      // Les deux outils, à droite : le marteau en haut, la pioche en bas.
      if (x >= 434) {
        const want = y < 240 ? 1 : 0;
        if (want !== this.mode) this.tool();
        return;
      }
      const c = this.cell(e);
      if (c < 0) return;
      this.cursor = c;
      this.hit();
    });
  }

  get open(): boolean {
    return !this.root.hidden;
  }

  /**
   * Une paroi, neuve ou reprise (`dig.wall`) ; `done` reçoit ce qu'on a dégagé en entier. `kind` : le filon, qui dit ce qu'on y
   * trouve le plus. (Refermer la perdait : « tu fermes le truc de fossile et […] ça casse tout, il faudrait pas », 22 décembre
   * 2026. Elle se range maintenant après chaque coup.)
   */
  show(done: (found: string[]) => void, kind: SeamKind, dig: Dig): void {
    this.done = done;
    this.dig = dig;
    this.kind = kind;
    const was = dig.wall;
    if (was) {
      this.layers = [...was.layers];
      this.items = was.items.map((p) => ({ ...p }));
      this.irons = was.irons.map((p) => ({ ...p }));
    } else {
      this.carve(kind);
    }
    this.cursor = 58;
    this.mode = 0;
    this.hits = was?.hits ?? 0;
    this.anim = this.end = null;
    this.root.hidden = false;
    const left = this.items.filter((p) => !p.found).length;
    this.say(was ? `Tu reprends la paroi : ${left} objet${left > 1 ? 's' : ''} encore cachés, ${Math.max(0, COLLAPSE - this.hits)} coups avant qu’elle cède.` : `Quelque chose brille dans la paroi ! ${left} objets repérés.`);
    this.list();
    this.save();
    sfx('minePing');
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    const loop = (now: number) => {
      if (this.root.hidden) return;
      this.tick(Math.min(0.1, (now - this.last) / 1000));
      this.last = now;
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  private carve(kind: SeamKind): void {
    this.layers = Array.from({ length: BOARD_W * BOARD_H }, () => {
      const r = Math.random() * 100;
      return r < 10 ? 2 : r < 25 ? 3 : r < 60 ? 4 : r < 85 ? 5 : 6;
    });
    this.items = [];
    this.irons = [];
    this.spread(kind);
  }
  private save(): void {
    this.dig?.keep({ layers: [...this.layers], items: this.items.map(({ i, x, y, found }) => ({ i, x, y, ...(found && { found }) })), irons: this.irons.map(({ i, x, y }) => ({ i, x, y })), hits: this.hits });
  }
  /**
   * Ce que ce filon peut cacher, du plus courant au plus rare (« est-ce qu'on est censé voir ce qu'on peut avoir ? », 22 décembre
   * 2026) ; ce qu'on y a dégagé se coche.
   */
  private list(): void {
    const odds = new Map<string, number>();
    for (const i of MINE_ITEMS) odds.set(i[0], (odds.get(i[0]) ?? 0) + i[1] * SEAMS[this.kind].rich(i[0]));
    const got = new Set(this.items.filter((p) => p.found).map((p) => MINE_ITEMS[p.i][0]));
    const label = document.createElement('span');
    label.className = 'tc-label';
    label.textContent = 'CE FILON PEUT CACHER';
    this.loot.replaceChildren(
      label,
      ...[...odds].sort((a, b) => b[1] - a[1]).map(([id]) => {
        const chip = document.createElement('span');
        chip.className = got.has(id) ? 'got' : '';
        const img = document.createElement('img');
        img.src = `/game/assets/essentials/items/${id}.png`;
        img.alt = '';
        chip.append(img, FOSSILS[id]?.name ?? TREASURES[id]?.name ?? id);
        return chip;
      }),
    );
  }

  private say(text: string): void {
    this.note.textContent = text;
  }

  // ── La paroi (pbDistributeItems, pbDistributeIron, pbCheckOverlaps) ──

  private spread(kind: SeamKind): void {
    const weight = (i: (typeof MINE_ITEMS)[number]) => i[1] * SEAMS[kind].rich(i[0]);
    const total = MINE_ITEMS.reduce((n, i) => n + weight(i), 0);
    let want = 2 + Math.floor(Math.random() * 3);
    for (let tries = 0; want > 0 && tries < 500; tries++) {
      let r = Math.random() * total;
      const i = MINE_ITEMS.findIndex((it) => (r -= weight(it)) < 0);
      if (i < 0 || !this.unique(MINE_ITEMS[i][0])) continue;
      const [, , , , w, h, pat] = MINE_ITEMS[i];
      for (let k = 0; k < 200; k++) {
        const x = Math.floor(Math.random() * (BOARD_W - w + 1));
        const y = Math.floor(Math.random() * (BOARD_H - h + 1));
        if (!this.free(false, x, y, w, h, pat)) continue;
        this.items.push({ i, x, y });
        want--;
        break;
      }
    }
    let irons = 4 + Math.floor(Math.random() * 3);
    for (let tries = 0; irons > 0 && tries < 500; tries++) {
      const i = Math.floor(Math.random() * MINE_IRON.length);
      const [, , w, h, pat] = MINE_IRON[i];
      const x = Math.floor(Math.random() * (BOARD_W - w + 1));
      const y = Math.floor(Math.random() * (BOARD_H - h + 1));
      if (!this.free(true, x, y, w, h, pat)) continue;
      this.irons.push({ i, x, y });
      irons--;
    }
  }
  /** Pas deux fois le même objet, ni deux fossiles (Écaille Cœur à part). */
  private unique(id: string): boolean {
    if (id === 'HEARTSCALE') return true;
    const fossil = (s: string) => s.endsWith('FOSSIL') || s === 'OLDAMBER';
    return this.items.every((p) => {
      const o = MINE_ITEMS[p.i][0];
      return o !== id && !(fossil(o) && fossil(id));
    });
  }
  private shapes(withIron: boolean): { x: number; y: number; w: number; pat: readonly number[] }[] {
    const out = this.items.map((p) => ({ x: p.x, y: p.y, w: MINE_ITEMS[p.i][4], pat: MINE_ITEMS[p.i][6] }));
    if (withIron) out.push(...this.irons.map((p) => ({ x: p.x, y: p.y, w: MINE_IRON[p.i][2], pat: MINE_IRON[p.i][4] })));
    return out;
  }
  private free(withIron: boolean, x: number, y: number, w: number, h: number, pat: readonly number[]): boolean {
    for (const s of this.shapes(withIron))
      for (let j = 0; j < s.pat.length; j++) {
        if (!s.pat[j]) continue;
        const [cx, cy] = [s.x + (j % s.w), s.y + Math.floor(j / s.w)];
        if (cx < x || cx >= x + w || cy < y || cy >= y + h) continue;
        if (pat[cx - x + (cy - y) * w]) return false;
      }
    return true;
  }
  private covers(list: Placed[], table: 'item' | 'iron', c: number): boolean {
    const [px, py] = [c % BOARD_W, Math.floor(c / BOARD_W)];
    return list.some((p) => {
      const [w, h, pat] = table === 'item' ? [MINE_ITEMS[p.i][4], MINE_ITEMS[p.i][5], MINE_ITEMS[p.i][6]] : [MINE_IRON[p.i][2], MINE_IRON[p.i][3], MINE_IRON[p.i][4]];
      if (px < p.x || px >= p.x + w || py < p.y || py >= p.y + h) return false;
      return pat[px - p.x + (py - p.y) * w] > 0;
    });
  }

  // ── Les coups (pbHit, pbCheckRevealed) ──

  private hit(): void {
    if (this.anim || this.end) return;
    const c = this.cursor;
    const hammer = this.mode === 1;
    const pat = hammer ? [1, 2, 1, 2, 2, 2, 1, 2, 1] : [0, 1, 0, 1, 2, 1, 0, 1, 0];
    this.hits += hammer ? 2 : 1;
    let kind = 0;
    if (this.layers[c] <= pat[4] && this.covers(this.irons, 'iron', c)) {
      this.layers[c] = Math.max(0, this.layers[c] - pat[4]);
      sfx('mineIron');
      kind = 2;
    } else {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const [x, y] = [(c % BOARD_W) + j - 1, Math.floor(c / BOARD_W) + i - 1];
          if (x < 0 || x >= BOARD_W || y < 0 || y >= BOARD_H) continue;
          const k = x + y * BOARD_W;
          this.layers[k] = Math.max(0, this.layers[k] - pat[j + i * 3]);
        }
      sfx(hammer ? 'mineHammer' : 'minePick');
    }
    const onItem = this.layers[c] === 0 && this.covers(this.items, 'item', c);
    if (onItem) kind = 1;
    this.anim = { t: 0, hit: kind };
    const fresh = this.items.filter((p) => !p.found && this.bare(p));
    for (const p of fresh) [p.found, p.flash] = [true, 0.6];
    if (fresh.length) {
      sfx('mineRevealFull');
      this.say(`${fresh.length > 1 ? 'Deux objets dégagés' : 'Un objet dégagé'} ! ${this.items.filter((p) => !p.found).length || 'Plus rien'} à trouver.`);
      this.list();
    } else if (onItem) sfx('mineReveal');
    this.save();
  }
  private bare(p: Placed): boolean {
    const [, , , , w, , pat] = MINE_ITEMS[p.i];
    return pat.every((v, j) => !v || this.layers[p.x + (j % w) + (p.y + Math.floor(j / w)) * BOARD_W] === 0);
  }
  private tool(): void {
    this.mode = 1 - this.mode;
    sfx('mineTool');
  }
  private move(dx: number, dy: number): void {
    const [x, y] = [(this.cursor % BOARD_W) + dx, Math.floor(this.cursor / BOARD_W) + dy];
    if (x < 0 || x >= BOARD_W || y < 0 || y >= BOARD_H) return;
    this.cursor = x + y * BOARD_W;
    sfx('mineCursor');
  }

  private tick(dt: number): void {
    if (this.anim && (this.anim.t += dt) >= TOOL_POSITIONS.length * HIT_FRAME) this.anim = null;
    for (const p of this.items) if (p.flash) p.flash = Math.max(0, p.flash - dt);
    if (this.end) {
      this.end.t += dt;
      if (this.end.t > (this.end.collapse ? 1.6 : 1.4)) this.finish();
      return;
    }
    if (this.anim) return;
    if (this.hits >= COLLAPSE) {
      this.end = { t: 0, collapse: true };
      sfx('mineCollapse');
      this.say('La paroi s’effondre !');
    } else if (this.items.length && this.items.every((p) => p.found)) {
      this.end = { t: 0, collapse: false };
      sfx('mineFoundAll');
      this.say('Tout est dégagé !');
    }
  }
  private finish(): void {
    const found = this.items.filter((p) => p.found).map((p) => MINE_ITEMS[p.i][0]);
    const cb = this.done;
    this.close();
    cb?.(found);
  }
  /** On referme sans finir : la paroi reste là, on la reprendra. (Déjà en train de céder : elle va au bout.) */
  private pause(): void {
    if (this.root.hidden || this.end) return;
    const { dig } = this;
    this.close();
    sfx('menuClose');
    dig?.later();
  }
  private close(): void {
    this.dig = null;
    this.root.hidden = true;
    cancelAnimationFrame(this.raf);
    this.done = null;
  }

  private key(e: KeyboardEvent): void {
    if (this.root.hidden) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (this.end) return;
    const c = e.code;
    if (c === 'Escape') return this.pause();
    if (this.anim) return;
    if (c === 'ArrowUp' || c === 'KeyW') this.move(0, -1);
    else if (c === 'ArrowDown' || c === 'KeyS') this.move(0, 1);
    else if (c === 'ArrowLeft' || c === 'KeyA') this.move(-1, 0);
    else if (c === 'ArrowRight' || c === 'KeyD') this.move(1, 0);
    else if (c === 'Enter' || c === 'Space' || c === 'KeyE') this.hit();
    else if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'Tab' || c === 'KeyF') this.tool();
  }
  private at(e: MouseEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 512, ((e.clientY - r.top) / r.height) * 384];
  }
  private cell(e: MouseEvent): number {
    const [x, y] = this.at(e);
    const [cx, cy] = [Math.floor(x / 32), Math.floor((y - 64) / 32)];
    return cx < 0 || cx >= BOARD_W || cy < 0 || cy >= BOARD_H ? -1 : cx + cy * BOARD_W;
  }

  // ── Le dessin (MiningGameScene, MiningGameCounter, MiningGameTile, MiningGameCursor) ──

  private blit(s: Sheet, sx: number, sy: number, w: number, h: number, dx: number, dy: number): void {
    const i = this.img.get(s)!;
    if (i.complete && i.naturalWidth) this.g.drawImage(i, sx, sy, w, h, dx, dy, w, h);
  }
  private draw(): void {
    const g = this.g;
    g.clearRect(0, 0, 512, 384);
    this.blit('bg', 0, 0, 512, 384, 0, 0);
    for (const p of this.items) {
      const [, , gx, gy, w, h] = MINE_ITEMS[p.i];
      this.blit('items', gx * 32, gy * 32, w * 32, h * 32, p.x * 32, 64 + p.y * 32);
    }
    for (const p of this.irons) {
      const [gx, gy, w, h] = MINE_IRON[p.i];
      this.blit('irons', gx * 32, gy * 32, w * 32, h * 32, p.x * 32, 64 + p.y * 32);
    }
    for (let c = 0; c < this.layers.length; c++) if (this.layers[c] > 0) this.blit('tiles', 0, 32 * (this.layers[c] - 1), 32, 32, (c % BOARD_W) * 32, 64 + Math.floor(c / BOARD_W) * 32);
    // L'objet qu'on vient de dégager luit un instant.
    for (const p of this.items)
      if (p.flash) {
        const [, , , , w, h, pat] = MINE_ITEMS[p.i];
        g.fillStyle = `rgba(255,255,255,${0.7 * Math.abs(Math.sin(p.flash * 15))})`;
        pat.forEach((v, j) => v && g.fillRect((p.x + (j % w)) * 32, 64 + (p.y + Math.floor(j / w)) * 32, 32, 32));
        void h;
      }
    // Les fissures, en haut : par paquets de six, de droite à gauche.
    let v = this.hits;
    let x = 416 - 48;
    while (v > 6) {
      this.blit('cracks', 0, 0, 48, 52, x, 4);
      x -= 48;
      v -= 6;
    }
    x -= 48;
    if (v > 0) this.blit('cracks', 0, v * 52, 96, 52, x, 4);
    // Les outils, à droite.
    this.blit('toolicons', this.mode * 68, 0, 68, 100, 434, 254 - 144 * this.mode);
    // Le curseur, ou l'outil qui frappe.
    const [cx, cy] = [32 * (this.cursor % BOARD_W), 32 * Math.floor(this.cursor / BOARD_W)];
    if (this.anim) {
      const f = Math.min(TOOL_POSITIONS.length - 1, Math.floor(this.anim.t / HIT_FRAME));
      const [pic, pos] = TOOL_POSITIONS[f];
      const [tx, ty] = pos === 1 ? [cx - 8, cy + 8] : pos === 2 ? [cx + 6, cy] : [cx, cy];
      this.blit('tools', 96 * pic, 96 * this.mode, 96, 96, tx, ty);
      if (f < 5 && f % 2 === 0) this.blit('hits', 160 * (this.anim.hit === 2 ? 2 : this.mode), 0, 160, 160, cx - 64, cy);
      if (this.anim.hit === 1 && f < 3) this.blit('hits', 160 * f, 160, 160, 160, cx - 64, cy);
    } else if (!this.end) this.blit('cursor', 32 * this.mode, 0, 32, 32, cx, cy + 64);
    // L'effondrement : le noir descend.
    if (this.end?.collapse) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 512, Math.min(384, (this.end.t / 0.8) * 384));
    }
  }
}
