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
  /** Un second bouton (remonter d'une salle, 21 décembre 2026 : « pour pouvoir sortir aussi »). */
  leave?: { label: string; act: () => void };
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
    const card = el('div', 'trial-card', this.root);
    card.style.setProperty('--accent', c.color);
    // Le référent, dans son cadre à lui : l'illustration en grand sur la couleur du type, son nom, ce qu'il dit.
    const who = el('div', 'tc-who', card);
    const img = el('img', 'tc-art', who) as HTMLImageElement;
    img.src = `/game/artwork/${c.species}.png`;
    img.alt = '';
    el('span', 'da-tape', who, c.who.toUpperCase());
    el('p', 'tc-says', who, c.says);
    const right = el('div', 'tc-right', card);
    // Ce qu'il faut faire, sur sa feuille.
    const mission = el('div', 'tc-mission da-paper', right);
    el('h2', 'tc-title', mission, c.title);
    const goal = el('div', 'tc-goal', mission);
    el('span', 'da-stamp', goal, 'OBJECTIF');
    el('b', '', goal, c.goal);
    const steps = el('ol', 'tc-steps', mission);
    for (const s of c.steps) el('li', '', steps, s);
    // Le temps et ce qu'on gagne, chacun son bloc, en gros (« mettre plus en avant le temps et récompense »).
    const stats = el('div', 'tc-stats', right);
    const time = el('div', 'tc-time da-paper', stats);
    // (Sans chrono, la fouille : on compte les coups.)
    el('span', 'tc-label', time, c.time ? 'TEMPS' : c.limit ? c.limit[0] : 'TEMPS');
    el('b', 'tc-clock', time, c.time ? `${Math.floor(c.time / 60)}:${String(c.time % 60).padStart(2, '0')}` : (c.limit?.[1] ?? '∞'));
    if (c.hearts) el('span', 'tc-hearts', time, `${'♥'.repeat(c.hearts)}  ${c.hearts} cœurs`);
    if (c.record) el('small', 'tc-record', time, c.record);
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
