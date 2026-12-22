// Entrées clavier + manette, lues une fois par pas de simulation.
//
// Le clavier passe par KeyboardEvent.code (position physique) : KeyA, KeyW,
// KeyS, KeyD sont les touches Q, Z, S, D d'un clavier AZERTY, sans table par
// disposition. Comme Controls.gd, les flèches déplacent et ces quatre touches
// (ou 1 à 4) lancent les capacités.
// Dash et capacités sont des fronts montants mémorisés jusqu'au prochain pas :
// si deux pas tombent dans la même frame, ils ne se déclenchent qu'une fois
// (cf. le double saut parasite documenté dans PlatformMotion.gd:88-101).

import { actionOf, keyLabel, keysOf, type Action } from './bindings';

// Les touches de chaque action vivent dans bindings.ts : le joueur peut les
// réassigner (Échap → Commandes) ; par défaut, celles de Controls.CATALOG.
const MOVES: readonly Action[] = ['move1', 'move2', 'move3', 'move4'];

/** Zone morte du stick, reprise de PlayerInput.STICK_DEADZONE. */
const STICK_DEADZONE = 0.22;
/** Bouton « B / Cercle » en mapping standard de la Gamepad API (dash dans le jeu). */
const PAD_DASH = 1;
/** Capacités à la manette : X, Y, LB, RB (Controls.CATALOG). */
const PAD_MOVES = [2, 3, 4, 5];
/** Le dernier appareil utilisé est la manette : son nom ('' sinon), pour écrire ses boutons à l'écran. */
let padId = '';
/** Joue-t-on à la manette ? */
export const onPad = (): boolean => !!padId;
/** Le bouton du dash à la manette. */
export const padDash = (): string => (/054c|sony|dualsense|dualshock|playstation/i.test(padId) ? '○' : 'B');
/** Ce qu'on presse pour l'attaque de l'emplacement `slot` : la manette si on joue avec, sinon ses touches. */
export function moveKeys(slot: number): string {
  if (padId) return (/054c|sony|dualsense|dualshock|playstation/i.test(padId) ? ['□', '△', 'L1', 'R1'] : ['X', 'Y', 'LB', 'RB'])[slot];
  return keysOf(MOVES[slot]).slice(0, 2).map(keyLabel).join(' · ');
}
/** Interagir à la manette : A / Croix. */
const PAD_INTERACT = 0;
/** Ultime à la manette : gâchette droite. */
const PAD_ULT = 7;
/** Changer de Pokémon à la manette : clic du stick droit. */
const PAD_SWAP = 11;
/**
 * Potion de la tour et Méga (ou évolution de la tour) à la manette (9 décembre 2026, A-FAIRE : « pas
 * fait : la potion à la manette ») : gâchette gauche et clic du stick gauche, les deux encore libres.
 * Au clavier, X et F passent par main.ts (leurs propres écouteurs).
 */
const PAD_POTION = 6;
const PAD_MEGA = 10;

export interface InputSample {
  mx: number;
  my: number;
  dash: boolean;
  /** Emplacement de capacité pressé ce pas (0 à 3), ou -1. Un seul par pas, comme le jeu. */
  move: number;
  /**
   * Emplacement maintenu (le dernier pressé, encore enfoncé), ou -1 : l'attaque repart seule dès
   * qu'elle est prête (Combat.update).
   */
  hold?: number;
  interact: boolean;
  ult: boolean;
  /** Passer au Pokémon suivant de l'équipe. */
  swap: boolean;
  /**
   * Visée au stick droit de la manette (de -1 à 1), 0 sans manette : la visée de la tour
   * (Combat.aimed, retour du 8 décembre 2026). Au clavier et au tactile, on vise où l'on marche.
   */
  ax?: number;
  ay?: number;
  /** Manette seule (PAD_POTION, PAD_MEGA) : boire une potion de la tour, méga-évoluer. */
  potion?: boolean;
  mega?: boolean;
}

function isFormField(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement;
}

export class Input {
  private readonly held = new Set<string>();
  private dashQueued = false;
  private padDashWasDown = false;
  private moveQueued = -1;
  /** Capacités encore enfoncées, la dernière pressée en queue : la relâcher rend la main à la précédente. */
  private movesDown: number[] = [];
  private interactQueued = false;
  private padInteractWasDown = false;
  private ultQueued = false;
  private padUltWasDown = false;
  private swapQueued = false;
  private padSwapWasDown = false;
  private padMovesWereDown = [false, false, false, false];
  private padPotionWasDown = false;
  private padMegaWasDown = false;
  /** Stick virtuel des commandes tactiles (src/input/touch.ts), déjà normé. */
  private stickX = 0;
  private stickY = 0;

  constructor() {
    addEventListener('keydown', (e) => {
      if (isFormField(e.target)) return;
      padId = '';
      const act = actionOf(e.code);
      if (act && !e.metaKey && !e.ctrlKey) e.preventDefault();
      if (!this.held.has(e.code)) {
        if (act === 'dash') this.dashQueued = true;
        const slot = act ? MOVES.indexOf(act) : -1;
        if (slot >= 0 && this.moveQueued < 0) this.moveQueued = slot;
        // Répétition du système (touche restée enfoncée derrière un écran, flush) : pas un nouvel appui.
        if (slot >= 0 && !e.repeat) this.pressMove(slot);
        if (act === 'interact') this.interactQueued = true;
        if (act === 'ult') this.ultQueued = true;
        if (act === 'swap') this.swapQueued = true;
      }
      this.held.add(e.code);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    // Fenêtre qui perd le focus : on relâche tout, sinon le joueur continue de marcher seul.
    addEventListener('blur', () => this.held.clear());
  }

  private pressMove(slot: number): void {
    this.movesDown = [...this.movesDown.filter((s) => s !== slot), slot];
  }

  private any(a: Action): boolean {
    return keysOf(a).some((c) => this.held.has(c));
  }

  sample(): InputSample {
    let mx = (this.any('right') ? 1 : 0) - (this.any('left') ? 1 : 0);
    let my = (this.any('down') ? 1 : 0) - (this.any('up') ? 1 : 0);
    let dash = this.dashQueued;
    this.dashQueued = false;
    let move = this.moveQueued;
    this.moveQueued = -1;
    let interact = this.interactQueued;
    this.interactQueued = false;
    let ult = this.ultQueued;
    this.ultQueued = false;
    let swap = this.swapQueued;
    this.swapQueued = false;

    if (this.stickX || this.stickY) {
      mx = this.stickX;
      my = this.stickY;
    }

    let aimX = 0;
    let aimY = 0;
    let potion = false;
    let mega = false;
    const pad = navigator.getGamepads?.().find((p) => p && p.connected);
    if (pad) {
      if (pad.buttons.some((b) => b.pressed) || pad.axes.slice(0, 2).some((v) => Math.abs(v) > 0.5)) padId = pad.id || 'pad';
      // Stick droit : la visée, indépendante de la marche (comme un jeu à deux sticks).
      const rx = pad.axes[2] ?? 0;
      const ry = pad.axes[3] ?? 0;
      if (Math.hypot(rx, ry) > STICK_DEADZONE) [aimX, aimY] = [rx, ry];
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (Math.hypot(ax, ay) > STICK_DEADZONE) {
        mx = ax;
        my = ay;
      } else {
        const b = (i: number) => pad.buttons[i]?.pressed ?? false;
        mx += (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
        my += (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
      }
      const dashDown = pad.buttons[PAD_DASH]?.pressed ?? false;
      if (dashDown && !this.padDashWasDown) dash = true;
      this.padDashWasDown = dashDown;
      const interactDown = pad.buttons[PAD_INTERACT]?.pressed ?? false;
      if (interactDown && !this.padInteractWasDown) interact = true;
      this.padInteractWasDown = interactDown;
      const ultDown = pad.buttons[PAD_ULT]?.pressed ?? false;
      if (ultDown && !this.padUltWasDown) ult = true;
      this.padUltWasDown = ultDown;
      const swapDown = pad.buttons[PAD_SWAP]?.pressed ?? false;
      if (swapDown && !this.padSwapWasDown) swap = true;
      this.padSwapWasDown = swapDown;
      const potionDown = pad.buttons[PAD_POTION]?.pressed ?? false;
      if (potionDown && !this.padPotionWasDown) potion = true;
      this.padPotionWasDown = potionDown;
      const megaDown = pad.buttons[PAD_MEGA]?.pressed ?? false;
      if (megaDown && !this.padMegaWasDown) mega = true;
      this.padMegaWasDown = megaDown;
      PAD_MOVES.forEach((button, slot) => {
        const down = pad.buttons[button]?.pressed ?? false;
        if (down && !this.padMovesWereDown[slot]) {
          if (move < 0) move = slot;
          this.pressMove(slot);
        }
        this.padMovesWereDown[slot] = down;
      });
    }

    this.movesDown = this.movesDown.filter((s) => this.any(MOVES[s]) || (!!pad && this.padMovesWereDown[s]));
    const hold = this.movesDown.at(-1) ?? -1;

    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    return { mx, my, dash, move, hold, interact, ult, swap, ax: aimX, ay: aimY, potion, mega };
  }

  /** Position du stick tactile, de -1 à 1 sur chaque axe. */
  setStick(x: number, y: number): void {
    this.stickX = x;
    this.stickY = y;
  }

  /** Oublie les appuis en attente (un écran de choix vient de se fermer : Entrée ne doit pas dasher). */
  flush(): void {
    this.dashQueued = this.interactQueued = this.ultQueued = this.swapQueued = false;
    this.moveQueued = -1;
    this.movesDown = [];
    this.held.clear();
  }
}
