// La bande des épreuves du vallon, en haut de l'écran (`.trial-hud`, da.css) : des signes à gauche (cœurs, étapes), le nom
// de l'épreuve, le score, et une jauge. Le dojo et l'Envers la partagent ; l'Éruption a la sienne, faite avant elle.
export interface TrialHud {
  root: HTMLElement;
  marks: HTMLElement;
  count: HTMLElement;
  bar: HTMLElement;
  /** L'invite [E] de l'épreuve, en bas comme celles du camp. Vide : masquée. */
  ask(text: string): void;
}

export function trialHud(parent: HTMLElement, name: string): TrialHud {
  const el = (tag: string, cls: string, to: HTMLElement, text = '') => {
    const e = document.createElement(tag);
    e.className = cls;
    e.textContent = text;
    to.append(e);
    return e;
  };
  const root = el('div', 'trial-hud', parent);
  root.hidden = true;
  const who = el('div', 'who', root);
  const marks = el('span', 'trial-hearts', who);
  el('span', 'da-tape', who, name);
  const count = el('span', 'da-stamp', who);
  const bar = el('b', '', el('div', 'da-gauge', root));
  const prompt = el('div', 'shop-prompt da-paper', parent);
  prompt.hidden = true;
  const hint = el('div', 'shop-hint', prompt);
  return {
    root,
    marks,
    count,
    bar,
    ask: (text) => {
      prompt.hidden = !text;
      if (text && hint.textContent !== text) hint.textContent = text;
    },
  };
}
