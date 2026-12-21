import { sfx } from '../audio/audio';
import { hint } from './hints';

// La fiche d'un jeu du vallon (21 décembre 2026, retour du joueur : « j'aime pas l'interface que tu fais pour lancer le jeu »,
// « c'est pas très clair les jeux »). Avant : trois lignes de dialogue et deux boutons. Maintenant une affiche : le référent
// en grand, le nom du jeu, l'objectif en gros, comment s'y prendre, le temps et les cœurs, le record, ce qu'on gagne ; un
// gros bouton pour partir. Entrée ou E lancent, Échap referme. Le jeu se fige derrière (main.ts, paused).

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
  hearts: number;
  /** Le record, déjà écrit ; vide : jamais gagné. */
  record: string;
  rewards: readonly { icon: string; label: string; desc?: string }[];
  start: string;
}

const el = (tag: string, cls: string, parent?: HTMLElement, text?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent?.append(e);
  return e;
};

export class TrialCard {
  private readonly root: HTMLElement;
  private go: (() => void) | null = null;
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
        else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.play();
      },
      { capture: true },
    );
  }

  get open(): boolean {
    return !this.root.hidden;
  }

  show(c: TrialCardInfo, go: () => void, onClose?: () => void): void {
    this.go = go;
    this.onClose = onClose ?? null;
    this.root.replaceChildren();
    const card = el('div', 'trial-card da-paper', this.root);
    card.style.setProperty('--accent', c.color);
    const side = el('div', 'tc-side', card);
    const img = el('img', 'tc-art', side) as HTMLImageElement;
    img.src = `/game/artwork/${c.species}.png`;
    img.alt = '';
    el('span', 'da-tape', side, c.who.toUpperCase());
    el('p', 'tc-says', side, `« ${c.says} »`);
    const body = el('div', 'tc-body', card);
    el('h2', 'tc-title', body, c.title);
    const goal = el('div', 'tc-goal', body);
    el('span', 'da-stamp', goal, 'OBJECTIF');
    el('b', '', goal, c.goal);
    const steps = el('ol', 'tc-steps', body);
    for (const s of c.steps) el('li', '', steps, s);
    const meta = el('div', 'tc-meta', body);
    el('span', '', meta, `⏱ ${c.time} s`);
    if (c.hearts) el('span', 'tc-hearts', meta, '♥'.repeat(c.hearts));
    if (c.record) el('span', 'tc-record', meta, c.record);
    if (c.rewards.length) {
      const list = el('div', 'tc-rewards', body);
      for (const r of c.rewards) {
        const row = el('div', 'talk-reward', list);
        const ico = el('img', '', row) as HTMLImageElement;
        ico.src = `/game/assets/essentials/items/${r.icon}.png`;
        ico.alt = '';
        const txt = el('div', '', row);
        el('b', '', txt, r.label);
        if (r.desc) el('small', '', txt, r.desc);
      }
    }
    const acts = el('div', 'tc-acts', body);
    const play = el('button', 'tc-play', acts, c.start) as HTMLButtonElement;
    play.addEventListener('click', () => this.play());
    const later = el('button', 'recruit-no', acts, 'Plus tard') as HTMLButtonElement;
    later.addEventListener('click', () => this.close());
    el('small', 'talk-hint', body, hint('Entrée ou E : jouer · Échap : plus tard', 'Touche à côté pour fermer'));
    sfx('menuOpen');
    this.root.hidden = false;
  }

  private play(): void {
    const go = this.go;
    this.hide();
    sfx('confirm');
    go?.();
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
