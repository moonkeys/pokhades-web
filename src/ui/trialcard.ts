import { sfx } from '../audio/audio';
import { hint } from './hints';

// La fiche d'un jeu du vallon (21 décembre 2026, retour du joueur : « j'aime pas l'interface que tu fais pour lancer le jeu »,
// « c'est pas très clair les jeux »). Avant : trois lignes de dialogue et deux boutons. Maintenant une affiche : le référent
// en grand, le nom du jeu, l'objectif en gros, comment s'y prendre, le temps et les cœurs, le record, ce qu'on gagne ; un
// gros bouton pour partir. Entrée ou E lancent, Échap referme. Le jeu se fige derrière (main.ts, paused).
// Refaite le soir même (« je vois plus le dessin du Pokémon sur le côté, et après, sur un autre conteneur, ce qu'il faut
// faire ; et mettre plus en avant le temps et récompense ») : trois cadres séparés. Le référent dans le sien, sur la couleur
// de son type ; la mission sur sa feuille ; le temps et les récompenses en deux blocs, en gros. Le bouton n'envoie plus
// nulle part : il ouvre le passage (main.ts, openGate), et l'on y entre à pied.

export interface TrialCardInfo {
  /** L'espèce du référent (son illustration), son nom, ce qu'il dit. */
  species: number;
  who: string;
  says: string;
  title: string;
  /** La couleur du type (TYPE_COLORS, une couleur CSS). */
  color: string;
  goal: string;
  steps: readonly string[];
  time: number;
  /** Sans temps (`time` 0) : ce qui limite à la place, son nom et sa valeur (« COUPS », « 49 »). */
  limit?: readonly [string, string];
  hearts: number;
  /** Le record, déjà écrit ; vide : jamais gagné. */
  record: string;
  rewards: readonly { icon: string; label: string; desc?: string }[];
  start: string;
  /** Plusieurs parcours (les circuits de la course, 22 décembre 2026) : on en choisit un, le temps et le record suivent. */
  choices?: readonly TrialChoice[];
  /** Ce que valent les objets de la règle, icône à l'appui (la course, 22 décembre 2026 : « tu peux mettre tous les icônes, à quoi servent tous ces objets »). */
  legend?: readonly { icon: string; name: string; desc: string }[];
  /** Ce que le référent vend à côté (une hutte de plus dans son habitat) ; `no` : pourquoi on ne peut pas. */
  extra?: { label: string; desc: string; no?: string; act: () => void };
  /** Un second bouton (remonter d'une salle, 21 décembre 2026 : « pour pouvoir sortir aussi »). */
  leave?: { label: string; act: () => void };
}

export interface TrialChoice {
  id: string;
  name: string;
  desc: string;
  time: number;
  record: string;
  map: HTMLCanvasElement;
}

const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

const el = (tag: string, cls: string, parent?: HTMLElement, text?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent?.append(e);
  return e;
};

export class TrialCard {
  private readonly root: HTMLElement;
  private go: ((choice: string) => void) | null = null;
  /** Le parcours choisi, et de quoi passer au voisin (flèches, Q et D). */
  private choice = '';
  private turn: ((by: number) => void) | null = null;
  private onClose: (() => void) | null = null;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'stats trial-card-back', parent);
    this.root.hidden = true;
    this.root.addEventListener('mousedown', (e) => {
      if (e.target === this.root) this.close();
    });
    addEventListener(
      'keydown',
      (e) => {
        if (this.root.hidden) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (e.code === 'Escape') this.close();
        else if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.turn?.(-1);
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.turn?.(1);
        else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.play();
      },
      { capture: true },
    );
  }

  get open(): boolean {
    return !this.root.hidden;
  }

  show(c: TrialCardInfo, go: (choice: string) => void, onClose?: () => void): void {
    this.go = go;
    this.onClose = onClose ?? null;
    this.root.replaceChildren();
    const card = el('div', 'trial-card', this.root);
    card.style.setProperty('--accent', c.color);
    // Le référent, dans son cadre à lui : l'illustration en grand sur la couleur du type, son nom, ce qu'il dit.
    const who = el('div', 'tc-who', card);
    const img = el('img', 'tc-art', who) as HTMLImageElement;
    img.src = `/game/artwork/${c.species}.png`;
    img.alt = '';
    el('span', 'da-tape', who, c.who.toUpperCase());
    el('p', 'tc-says', who, c.says);
    // (Sous le référent : à droite, la fiche dépassait l'écran et cachait son bouton.)
    if (c.legend?.length) {
      card.classList.add('tc-long');
      const list = el('div', 'tc-legend da-paper', who);
      el('span', 'tc-label', list, 'LES OBJETS DE LA PISTE');
      for (const i of c.legend) {
        const row = el('div', '', list);
        const ico = el('img', '', row) as HTMLImageElement;
        ico.src = `/game/assets/essentials/items/${i.icon}.png`;
        ico.alt = '';
        const txt = el('p', '', row);
        el('b', '', txt, i.name);
        txt.append(` ${i.desc}`);
      }
    }
    const right = el('div', 'tc-right', card);
    // Ce qu'il faut faire, sur sa feuille.
    const mission = el('div', 'tc-mission da-paper', right);
    el('h2', 'tc-title', mission, c.title);
    const goal = el('div', 'tc-goal', mission);
    el('span', 'da-stamp', goal, 'OBJECTIF');
    el('b', '', goal, c.goal);
    const steps = el('ol', 'tc-steps', mission);
    for (const s of c.steps) el('li', '', steps, s);
    const tracks = c.choices?.length ? el('div', 'tc-tracks', right) : null;
    // Le temps et ce qu'on gagne, chacun son bloc, en gros (« mettre plus en avant le temps et récompense »).
    const stats = el('div', 'tc-stats', right);
    const time = el('div', 'tc-time da-paper', stats);
    // (Sans chrono, la fouille : on compte les coups.)
    el('span', 'tc-label', time, c.time ? 'TEMPS' : c.limit ? c.limit[0] : 'TEMPS');
    const clock = el('b', 'tc-clock', time, c.time ? mmss(c.time) : (c.limit?.[1] ?? '∞'));
    if (c.hearts) el('span', 'tc-hearts', time, `${'♥'.repeat(c.hearts)}  ${c.hearts} cœurs`);
    const record = el('small', 'tc-record', time, c.record);
    // Les parcours : un bouton chacun, son plan dessus. (Le dernier choisi reste choisi.)
    this.turn = null;
    if (tracks && c.choices) {
      const list = c.choices;
      const buttons = list.map((o) => {
        const b = el('button', 'tc-track', tracks) as HTMLButtonElement;
        b.append(o.map);
        const txt = el('div', '', b);
        el('b', '', txt, o.name);
        el('small', '', txt, o.desc);
        b.addEventListener('click', () => pick(o));
        return b;
      });
      const pick = (o: TrialChoice, quiet = false) => {
        this.choice = o.id;
        buttons.forEach((b, i) => b.classList.toggle('on', list[i] === o));
        clock.textContent = mmss(o.time);
        record.textContent = o.record;
        if (!quiet) sfx('click');
      };
      const at = () => Math.max(0, list.findIndex((o) => o.id === this.choice));
      this.turn = (by) => pick(list[(at() + by + list.length) % list.length]);
      pick(list[at()], true);
    }
    const prize = el('div', 'tc-prize da-paper', stats);
    el('span', 'tc-label', prize, 'RÉCOMPENSES');
    if (!c.rewards.length) el('p', 'tc-none', prize, 'Déjà gagnées pour cette run. Pour le plaisir, et le record.');
    for (const r of c.rewards) {
      const row = el('div', 'tc-reward', prize);
      const ico = el('img', '', row) as HTMLImageElement;
      ico.src = `/game/assets/essentials/items/${r.icon}.png`;
      ico.alt = '';
      const txt = el('div', '', row);
      el('b', '', txt, r.label);
      if (r.desc) el('small', '', txt, r.desc);
    }
    if (c.extra) {
      const { act, no } = c.extra;
      const row = el('div', 'tc-extra da-paper', right);
      const txt = el('div', '', row);
      el('b', '', txt, c.extra.label);
      el('small', '', txt, no ?? c.extra.desc);
      const b = el('button', '', row, 'Bâtir') as HTMLButtonElement;
      b.disabled = !!no;
      b.addEventListener('click', () => {
        this.hide();
        act();
      });
    }
    const acts = el('div', 'tc-acts', right);
    const play = el('button', 'tc-play', acts, c.start) as HTMLButtonElement;
    play.addEventListener('click', () => this.play());
    if (c.leave) {
      const { act } = c.leave;
      const out = el('button', 'tc-play tc-leave', acts, c.leave.label) as HTMLButtonElement;
      out.addEventListener('click', () => {
        this.hide();
        sfx('confirm');
        act();
      });
    }
    const later = el('button', 'recruit-no', acts, 'Plus tard') as HTMLButtonElement;
    later.addEventListener('click', () => this.close());
    el('small', 'talk-hint', acts, hint('Entrée ou E · Échap : plus tard', 'Touche à côté pour fermer'));
    sfx('menuOpen');
    this.root.hidden = false;
  }

  private play(): void {
    const go = this.go;
    this.hide();
    sfx('confirm');
    go?.(this.choice);
  }

  private hide(): void {
    this.root.hidden = true;
    this.root.replaceChildren();
    this.go = null;
    this.onClose = null;
  }

  close(): void {
    if (this.root.hidden) return;
    const cb = this.onClose;
    this.hide();
    sfx('menuClose');
    cb?.();
  }
}
