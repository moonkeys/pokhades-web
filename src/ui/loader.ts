// Le petit signe de chargement (22 décembre 2026, retour du joueur : « il y a plein d'endroits où ça
// charge, c'est lent ; faut mettre un petit loader ») : une Poké Ball qui tourne, en bas à droite, dès
// qu'un chargement dure. Les fiches et les planches (assets/json.ts, assets/pmd.ts) s'y comptent d'elles-
// mêmes ; un écran qui se prépare peut aussi s'y inscrire (ui/campscreen.ts).

/** Avant ce délai (ms), on ne montre rien : un signe qui clignote à chaque clic gêne plus qu'il n'aide. */
const SHOW_AFTER = 180;
/** Une fois montré, il reste au moins ce temps (ms). */
const STAY = 350;

let pending = 0;
let node: HTMLElement | null = null;
let timer = 0;
let shownAt = 0;

function show(): void {
  if (!node) {
    node = document.createElement('div');
    node.className = 'loader';
    node.setAttribute('role', 'status');
    node.innerHTML = '<i class="ball-spin"></i><span>Chargement…</span>';
    document.body.append(node);
  }
  shownAt = performance.now();
  node.classList.add('on');
}

function sync(): void {
  clearTimeout(timer);
  const on = !!node?.classList.contains('on');
  if (pending > 0 && !on) timer = window.setTimeout(show, SHOW_AFTER);
  else if (pending === 0 && on) timer = window.setTimeout(() => node?.classList.remove('on'), Math.max(0, STAY - (performance.now() - shownAt)));
}

/** Compte `p` parmi les chargements en cours, et le rend tel quel. */
export function track<T>(p: Promise<T>): Promise<T> {
  if (++pending === 1) sync();
  const done = () => {
    if (--pending === 0) sync();
  };
  p.then(done, done);
  return p;
}
