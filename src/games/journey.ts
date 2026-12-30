import type { PlanetId } from '../art/planets';
import {
  applyAnswer,
  dayNumber,
  dueItems,
  isLearned,
  itemKey,
  levelKey,
  weightOf,
  type Progress,
} from '../lib/progress';
import { pick, randomInt, range, shuffle } from '../lib/random';
import { OPEN_STEPS, type Game, type Round } from './game';
import { games, planets } from './index';

/** 「ずっと」で、ひとやすみするまでの問題の数。 */
export const SECTION = 10;
/** 続けてこれだけできたら、次の段階へ進む。 */
const UP = 3;
/** 続けてこれだけ間違えたら、前の段階へ戻る。 */
const DOWN = 2;
/** 覚える遊びでは、この割合を覚えるまで次の段階へ進まない。 */
const READY = 0.8;
/** 間違えた問題を、何問あとにもう一度出すか。 */
const RETRY_AFTER = 3;
/** もう一度の挑戦でも間違えたら、この回数までは続けて出す。 */
const MAX_RETRIES = 2;
/** 同じ問題を、これだけの間は出さない。 */
const RECENT = 6;

const NEWS = ['レベルアップ！', 'つぎの だんかいへ！'];

export interface Turn {
  game: Game;
  round: Round;
  /** 初めて出る問題で、先に答えを見せてから聞くか。 */
  fresh: boolean;
  /** 間違えた問題への、もう一度の挑戦か。 */
  retry: boolean;
}

interface JourneyTurn extends Turn {
  /** いまの段階の問題か。段階を上げ下げする判断に使う。 */
  current: boolean;
  retries: number;
}

/** 初めて出る、先に見せて覚えてもらう問題か。 */
export function isFresh(progress: Progress, game: Game, { learn, key }: Round): boolean {
  const id = itemKey(game.id, key);
  return learn !== undefined && !(id in progress.memory) && !(id in progress.weak);
}

const topStep = (game: Game, beyond: boolean) => (beyond ? game.steps.length : OPEN_STEPS) - 1;

/** 星の画面と「ずっと」に出してよい遊びか。 */
export function isOpen(game: Game, progress: Progress, beyond: boolean): boolean {
  if (!game.after) return true;
  if (!beyond) return false;
  return game.id in progress.climbs || game.after.every((id) => (progress.climbs[id]?.step ?? 0) >= OPEN_STEPS);
}

/** 「ずっと」でいまいる段階。初めてなら、星を 3 つ取ったいちばん上の段階から始める。 */
export function currentStep(progress: Progress, game: Game, beyond: boolean): number {
  const climb = progress.climbs[game.id];
  if (climb) return Math.min(climb.step, topStep(game, beyond));
  return Math.max(0, range(0, OPEN_STEPS - 1).findLastIndex((step) => progress.best[levelKey(game.id, step)] === 3));
}

function isReady(progress: Progress, game: Game, step: number): boolean {
  const facts = game.facts?.(step) ?? [];
  const learned = facts.filter((key) => isLearned(progress, game.id, key)).length;
  return learned >= facts.length * READY;
}

function climb(progress: Progress, game: Game, clean: boolean, beyond: boolean): Progress {
  const step = currentStep(progress, game, beyond);
  const before = progress.climbs[game.id]?.run ?? 0;
  const run = clean ? Math.max(0, before) + 1 : Math.min(0, before) - 1;
  let next = { step, run };
  if (run >= UP && step < topStep(game, beyond) && isReady(progress, game, step)) next = { step: step + 1, run: 0 };
  else if (run <= -DOWN && step > 0) next = { step: step - 1, run: 0 };
  return { ...progress, climbs: { ...progress.climbs, [game.id]: next } };
}

export interface Journey {
  /** 次の問題を決める。 */
  next: (progress: Progress) => JourneyTurn;
  /** 結果を記録する。段階が上がったときなどは、news に伝える言葉が入る。 */
  answer: (progress: Progress, turn: JourneyTurn, clean: boolean) => { progress: Progress; news?: string };
}

/** 終わりのない出題。target がなければ、4 つの星を順に回って遊びを選ぶ。 */
export function createJourney(target: Game | null, beyond: boolean, today: () => number = dayNumber): Journey {
  let asked = 0;
  let trips = 0;
  /** 少しあとにもう一度出す問題。 */
  const waiting: { turn: JourneyTurn; at: number }[] = [];
  const queues = new Map<string, { step: number; rounds: Round[] }>();
  const bags = new Map<PlanetId, Game[]>();
  const recent: string[] = [];

  const isRecent = (game: Game, key: string) => recent.includes(itemKey(game.id, key));
  const remember = (turn: JourneyTurn): JourneyTurn => {
    recent.push(itemKey(turn.game.id, turn.round.key));
    if (recent.length > RECENT) recent.shift();
    return turn;
  };

  /** その星の遊びを、ひと回りするまで重ならないように選ぶ。 */
  function draw(planet: PlanetId, open: readonly Game[]): Game {
    const bag = (bags.get(planet) ?? []).filter((game) => open.includes(game));
    // 覚えることのある遊びは、量が多いので 2 倍出す。
    if (bag.length === 0) bag.push(...shuffle(open.flatMap((game) => (game.facts ? [game, game] : [game]))));
    const game = bag.shift()!;
    bags.set(planet, bag);
    return game;
  }

  /** 覚えたことを忘れたころの復習か、前の段階で覚え残した問題。 */
  function review(progress: Progress, choices: readonly Game[]): JourneyTurn | undefined {
    for (const game of shuffle(choices)) {
      if (!game.recall) continue;
      const step = currentStep(progress, game, beyond);
      const factsBelow = (end: number) => range(0, end - 1).flatMap((lower) => game.facts?.(lower) ?? []);
      const allowed = beyond || !game.facts ? undefined : new Set(factsBelow(OPEN_STEPS));
      const due = dueItems(progress, game.id, today()).filter((key) => !allowed || allowed.has(key));
      const left = shuffle(factsBelow(step)).filter((key) => !(itemKey(game.id, key) in progress.memory));
      for (const key of [...due, ...left]) {
        if (isRecent(game, key)) continue;
        const round = game.recall(key);
        if (!round) continue;
        return { game, round, fresh: isFresh(progress, game, round), retry: false, current: false, retries: 0 };
      }
    }
    return undefined;
  }

  function ask(progress: Progress, game: Game): JourneyTurn {
    const now = currentStep(progress, game, beyond);
    // いちばん上の段階に着いたら、少し前の段階も混ぜて、同じ形の問題が続かないようにする。
    const wander = now > 0 && now === topStep(game, beyond) && Math.random() < 0.4;
    const step = wander ? randomInt(Math.max(0, now - 3), now - 1) : now;
    let queue = queues.get(game.id);
    if (!queue || queue.step !== step || queue.rounds.length === 0) {
      const weigh = weightOf(progress, game.id);
      queue = {
        step,
        // まだ出ていない問題を先に出し、覚えた問題は復習の日まで控える。
        rounds: game.rounds(step, (key) => {
          const id = itemKey(game.id, key);
          return id in progress.weak ? weigh(key) : id in progress.memory ? 0.2 : 2;
        }),
      };
      queues.set(game.id, queue);
    }
    const index = queue.rounds.findIndex(({ key }) => !isRecent(game, key));
    const round = queue.rounds.splice(Math.max(0, index), 1)[0]!;
    return { game, round, fresh: isFresh(progress, game, round), retry: false, current: step === now, retries: 0 };
  }

  return {
    next(progress) {
      const index = asked++;
      const ready = waiting.findIndex(({ at }) => at <= index);
      if (ready >= 0) {
        return remember(waiting.splice(ready, 1)[0]!.turn);
      }
      const planet = planets[trips++ % planets.length]!;
      const open = target
        ? [target]
        : games.filter((game) => game.planet === planet.id && isOpen(game, progress, beyond));
      // 復習は、ひとやすみまでの 10 問に 3 問まで。
      const reviewed = index % SECTION % 3 === 2 ? review(progress, open) : undefined;
      return remember(reviewed ?? ask(progress, target ?? draw(planet.id, open)));
    },

    answer(progress, turn, clean) {
      const { game, round, fresh, retries } = turn;
      const practice = fresh || turn.retry;
      const at = asked + RETRY_AFTER;
      if (!clean && round.kind !== 'play' && retries < MAX_RETRIES) {
        waiting.push({ turn: { ...turn, fresh: false, retry: true, current: false, retries: retries + 1 }, at });
      } else if (clean && fresh) {
        // 見せた直後にできても、覚えたとは限らない。少しあとにもう一度聞いて、できたら数える。
        waiting.push({ turn: { ...turn, fresh: false }, at });
      }
      const before = currentStep(progress, game, beyond);
      const locked = games.filter((other) => !isOpen(other, progress, beyond));
      let after = applyAnswer(progress, game.id, { key: round.key, clean, fact: round.kind === 'fact', practice }, today());
      if (turn.current && !practice) after = climb(after, game, clean, beyond);
      const opened = locked.find((other) => isOpen(other, after, beyond));
      if (opened) {
        after = { ...after, climbs: { ...after.climbs, [opened.id]: { step: 0, run: 0 } } };
        return { progress: after, news: `「${opened.title}」が ひらいたよ！` };
      }
      const step = currentStep(after, game, beyond);
      if (step <= before) return { progress: after };
      const { beyond: farther } = planets.find(({ id }) => id === game.planet)!;
      return { progress: after, news: step === OPEN_STEPS && !game.after ? farther : pick(NEWS) };
    },
  };
}
