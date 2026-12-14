import { CHATS, HOME_CHATS, MIXED_CHATS, MUSINGS, SLEEPY, TYPE_CHATS } from '../data/chatter';
import { dirFromVector, type Actor } from '../entities/actor';
import type { PokeType } from '../meta/habitats';

// Les Pokémon du Repaire discutent entre eux (14 décembre 2026, demande du joueur : « voir les Pokémon
// discuter entre eux, ajouter plein de lignes de dialogues »). Deux voisins à l'écran s'arrêtent, se tournent l'un
// vers l'autre (l'un va d'abord retrouver l'autre, s'il peut bouger), et se répondent, une bulle à la
// fois. Seul, un Pokémon marmonne parfois. Jamais celui à qui l'on parle : le joueur passe d'abord.

/** Un Pokémon qui peut bavarder. */
export interface Chatty {
  actor: Actor;
  bubble: HTMLElement;
  bubbleT: number;
  /** Ses types : ce dont il parle (data/chatter.ts). */
  types: readonly string[];
  /** Il peut aller retrouver quelqu'un (un flâneur). */
  mobile: boolean;
}

interface Chat {
  a: Chatty;
  b: Chatty;
  lines: readonly string[];
  i: number;
  /** Temps restant de la réplique en cours. */
  t: number;
  /** Il marche encore vers l'autre, depuis tant de secondes ; -1 : ils se parlent. */
  walk: number;
}

/** De si loin (cases) : on les voit et on les lit à l'écran. */
const EARSHOT = 10;
/** Deux voisins qui se parlent sans bouger ; et jusqu'où un flâneur va retrouver quelqu'un. */
const CLOSE = 3.4;
const VISIT = 7;
/** Face à face, à cette distance. */
const MEET = 1.9;
/** Deux conversations à l'écran au plus : au-delà, on ne lit plus rien. */
const MOST = 2;
/** Le repos (s) d'un bavard après une conversation. */
const REST = 14;

/** Le temps de lire une réplique (s). */
const reading = (s: string) => Math.min(5, 1.5 + s.length * 0.042);

export class Gossip {
  private chats: Chat[] = [];
  private nextChat = 2.5;
  private nextMusing = 5;
  private readonly rest = new Map<Chatty, number>();
  /** Les dernières répliques entendues : on ne les redit pas tout de suite. */
  private heard: unknown[] = [];

  /** `home` : au Repaire, où l'on parle aussi de ses gardiens et du vallon. */
  constructor(private readonly home = false) {}

  reset(): void {
    this.chats = [];
    this.rest.clear();
    this.nextChat = 2.5;
    this.nextMusing = 5;
  }

  /** Avec qui il discute (il se tourne vers lui) ; null sinon. */
  partner(f: Chatty): Actor | null {
    const c = this.of(f);
    return !c ? null : c.walk >= 0 && c.a === f ? null : c.a === f ? c.b.actor : c.a.actor;
  }
  /** Celui qu'il va retrouver, tant qu'il n'y est pas. */
  visiting(f: Chatty): Actor | null {
    const c = this.chats.find((x) => x.a === f && x.walk >= 0);
    return c ? c.b.actor : null;
  }
  /** Le joueur s'adresse à lui : il laisse là sa conversation. */
  hush(f: Chatty): void {
    const c = this.of(f);
    if (!c) return;
    this.chats = this.chats.filter((x) => x !== c);
    for (const g of [c.a, c.b]) {
      g.bubbleT = Math.min(g.bubbleT, 0);
      this.rest.set(g, REST);
    }
  }
  private of(f: Chatty): Chat | undefined {
    return this.chats.find((c) => c.a === f || c.b === f);
  }

  /** `near` : celui à qui le joueur peut parler ; `fill` : les mots à remplacer (chatter.ts, fillLine). */
  update(dt: number, folk: readonly Chatty[], player: { x: number; y: number }, near: unknown, fill: (line: string) => string): void {
    for (const [f, t] of this.rest) t > dt ? this.rest.set(f, t - dt) : this.rest.delete(f);
    const far = (f: Chatty) => Math.hypot(player.x - f.actor.x, (player.y - f.actor.y) * 1.4);
    const say = (f: Chatty, line: string, t: number) => {
      f.bubble.textContent = fill(line);
      f.bubble.classList.add('aside');
      f.bubbleT = t;
    };
    this.chats = this.chats.filter((c) => {
      // Le joueur s'éloigne, ou l'un d'eux se cache : la conversation s'arrête là. (Passer à côté ne l'interrompt
      // pas : on l'écoute. Parler à l'un d'eux, si : hush.)
      const over = far(c.a) > EARSHOT + 5 || c.a.actor.hidden || c.b.actor.hidden;
      const apart = Math.hypot(c.a.actor.x - c.b.actor.x, c.a.actor.y - c.b.actor.y);
      if (!over && c.walk >= 0) {
        c.walk += dt;
        if (apart <= MEET || (apart <= CLOSE && c.walk > 4)) c.walk = -1;
        else if (c.walk < 9) return true;
      } else if (!over) {
        c.t -= dt;
        if (c.t > 0) return true;
      }
      if (over || c.walk >= 0 || c.i >= c.lines.length) {
        for (const f of [c.a, c.b]) {
          if (f.bubble.classList.contains('aside')) f.bubbleT = Math.min(f.bubbleT, 0);
          this.rest.set(f, REST * (0.7 + Math.random() * 0.8));
        }
        return false;
      }
      const [who, other] = c.i % 2 ? [c.b, c.a] : [c.a, c.b];
      const line = c.lines[c.i++];
      const t = reading(line);
      other.bubbleT = Math.min(other.bubbleT, 0);
      say(who, line, t);
      who.actor.dir = dirFromVector(other.actor.x - who.actor.x, other.actor.y - who.actor.y);
      if (Math.random() < 0.45) who.actor.playAction(['Hop'], 0);
      // Un petit blanc entre deux répliques ; un plus long avant de se quitter.
      c.t = t + (c.i >= c.lines.length ? 0.2 : 0.35);
      return true;
    });

    this.nextChat -= dt;
    this.nextMusing -= dt;
    const asleep = (f: Chatty) => f.actor.pose === 'Sleep' || f.actor.pose === 'Laying';
    // (Pas deux conversations côte à côte : leurs bulles se recouvraient.)
    const quiet = (f: Chatty) => !this.chats.some((c) => Math.hypot(c.b.actor.x - f.actor.x, c.b.actor.y - f.actor.y) < 5);
    const idle = (f: Chatty) => quiet(f) && f !== near && !this.of(f) && !this.rest.has(f) && !f.actor.hidden && f.actor.veil > 0.9 && f.actor.sheet !== null && f.bubbleT <= 0;
    if (this.nextChat <= 0) {
      this.nextChat = 1.2;
      if (this.chats.length < MOST) {
        const ready = folk.filter((f) => idle(f) && !asleep(f) && far(f) < EARSHOT);
        const pairs: [Chatty, Chatty][] = [];
        for (const a of ready) {
          for (const b of ready) {
            if (a === b || a.actor.swimming !== b.actor.swimming) continue;
            const d = Math.hypot(a.actor.x - b.actor.x, a.actor.y - b.actor.y);
            if (d < CLOSE || (a.mobile && !a.actor.swimming && d < VISIT)) pairs.push([a, b]);
          }
        }
        const pair = pairs[Math.floor(Math.random() * pairs.length)];
        if (pair) {
          const [a, b] = pair;
          this.chats.push({ a, b, lines: this.topic(a, b), i: 0, t: 0, walk: a.mobile && !a.actor.swimming ? 0 : -1 });
          this.nextChat = 3 + Math.random() * 4;
        }
      }
    }
    if (this.nextMusing <= 0) {
      this.nextMusing = 5 + Math.random() * 7;
      // (Un dormeur sur quatre : à les entendre tous, on n'entendait plus qu'eux.)
      const alone = folk.filter((f) => idle(f) && far(f) < EARSHOT - 1 && (!asleep(f) || Math.random() < 0.25));
      const f = alone[Math.floor(Math.random() * alone.length)];
      if (f) {
        const line = this.fresh(asleep(f) ? SLEEPY : (MUSINGS[f.types[0] as PokeType] ?? []));
        if (line) say(f, line, reading(line));
        this.rest.set(f, 8);
      }
    }
  }

  /** De quoi ils parlent : de leurs deux types, du leur s'ils ont le même, ou de tout et de rien. */
  private topic(a: Chatty, b: Chatty): readonly string[] {
    const pools: (readonly (readonly string[])[])[] = [];
    for (const x of a.types) {
      for (const y of b.types) {
        const own = x === y ? TYPE_CHATS[x as PokeType] : MIXED_CHATS[`${x as PokeType}+${y as PokeType}`];
        if (own) pools.push(own);
      }
    }
    const own = pools.length && Math.random() < 0.55 ? this.fresh(pools.flat()) : undefined;
    return own ?? this.fresh(this.home ? [...CHATS, ...HOME_CHATS] : CHATS) ?? CHATS[0];
  }

  private fresh<T>(pool: readonly T[]): T | undefined {
    const left = pool.filter((x) => !this.heard.includes(x));
    const from = left.length ? left : pool;
    const pick = from[Math.floor(Math.random() * from.length)];
    if (pick !== undefined) this.heard.push(pick);
    if (this.heard.length > 60) this.heard.shift();
    return pick;
  }
}
