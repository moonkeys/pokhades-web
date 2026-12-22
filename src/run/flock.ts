import { loadSheet } from '../assets/pmd';
import { Actor, dirFromVector } from '../entities/actor';

// Une volée de Piafabec qui passe au-dessus de la montagne (22 décembre 2026, quatrième retour du joueur, sur les Vol : « pas
// très vivant »). En V, haut dans le ciel, leur ombre au sol ; personne ne leur parle, ils ne font que passer.

const BIRD = 21;
const V = [[0, 0], [-1.3, -1], [-1.3, 1], [-2.6, -2], [-2.6, 2]] as const;
const HIGH = 78;
const SPEED = 5.2;

export class Flock {
  readonly npcs: Actor[] = [];
  private wait = 3;
  private way = { x: 1, y: 0 };
  private left = 0;

  /** `box` : ce qu'ils survolent, en cases de la carte ; null : pas de montagne ici. */
  update(dt: number, box: { x: number; y: number; w: number; h: number } | null): void {
    if (!box) return void (this.npcs.length = 0);
    if (!this.npcs.length) {
      if ((this.wait -= dt) > 0) return;
      const side = Math.random() < 0.5 ? 1 : -1;
      const a = (Math.random() - 0.5) * 0.7;
      this.way = { x: Math.cos(a) * side, y: Math.sin(a) };
      const far = box.w / 2 + 10;
      const [cx, cy] = [box.x + box.w / 2, box.y + box.h * (0.35 + Math.random() * 0.4)];
      this.left = (far * 2) / SPEED;
      for (const [back, wide] of V) {
        const b = new Actor(BIRD, cx - this.way.x * (far - back) - this.way.y * wide, cy - this.way.y * (far - back) + this.way.x * wide);
        b.aloft = b.moving = true;
        b.perch = HIGH;
        b.dir = dirFromVector(this.way.x, this.way.y);
        b.animT = Math.random();
        void loadSheet(BIRD, ['Idle', 'Walk']).then((s) => (b.sheet = s));
        this.npcs.push(b);
      }
    }
    this.left -= dt;
    for (const [i, b] of this.npcs.entries()) {
      [b.prevX, b.prevY] = [b.x, b.y];
      b.x += this.way.x * SPEED * dt;
      b.y += this.way.y * SPEED * dt;
      b.animT += dt;
      b.perch = HIGH + Math.sin(b.animT * 2 + i) * 3;
      b.veil = Math.min(1, this.left, (((box.w / 2 + 10) * 2) / SPEED - this.left) * 1);
    }
    if (this.left > 0) return;
    this.npcs.length = 0;
    this.wait = 7 + Math.random() * 9;
  }
}
