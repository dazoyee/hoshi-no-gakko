import { describe, expect, it } from 'vitest';
import { games } from '../../src/games';
import { OPEN_STEPS, type Game } from '../../src/games/game';
import { createJourney, currentStep, isOpen, SECTION } from '../../src/games/journey';
import { emptyProgress, INTERVALS, isLearned, itemKey, type Progress } from '../../src/lib/progress';
import { range } from '../../src/lib/random';

const gameOf = (id: string) => games.find((game) => game.id === id)!;
const last = (game: Game) => game.steps.length - 1;

interface Options {
  target?: Game | null;
  beyond?: boolean;
  progress?: Progress;
  today?: number;
  answers: (index: number) => boolean;
}

/** count 問を続けて解き、出た問題と記録を返す。 */
function play(count: number, { target = null, beyond = true, progress = emptyProgress(), today = 100, answers }: Options) {
  const journey = createJourney(target, beyond, () => today);
  let current = progress;
  const asked = range(0, count - 1).map((index) => {
    const turn = journey.next(current);
    const step = currentStep(current, turn.game, beyond);
    const result = journey.answer(current, turn, answers(index));
    current = result.progress;
    return { ...turn, step, id: itemKey(turn.game.id, turn.round.key), news: result.news };
  });
  return { asked, progress: current };
}

const always = () => true;
const never = () => false;

describe('「ずっと」の出題', () => {
  it('4 つの星を順に回り、どの遊びも出る', () => {
    const { asked } = play(80, { answers: always });
    expect(asked.slice(0, 4).map(({ game }) => game.planet)).toEqual(['sansu', 'kokugo', 'eigo', 'meirei']);
    const open = games.filter((game) => isOpen(game, emptyProgress(), true)).map(({ id }) => id);
    expect(new Set(asked.map(({ game }) => game.id))).toEqual(new Set(open));
  });

  it('どの遊びも、いちばん上の段階に着いたあとも問題が尽きず、同じ問題がすぐには続かない', () => {
    for (const game of games) {
      const { asked } = play(120, {
        target: game,
        progress: { ...emptyProgress(), climbs: { [game.id]: { step: last(game), run: 0 } } },
        answers: always,
      });
      expect(asked).toHaveLength(120);
      if (!game.facts) continue;
      asked.forEach(({ id }, i) => expect(asked.slice(Math.max(0, i - 3), i).map((turn) => turn.id)).not.toContain(id));
    }
  });

  it('できるようになると 2 年生の内容へ進み、いちばん上まで届く', () => {
    for (const id of ['addition', 'words', 'kanji-reading', 'listening']) {
      const game = gameOf(id);
      const { asked, progress } = play(900, { target: game, answers: always });
      expect(asked[0]!.step).toBe(0);
      expect(currentStep(progress, game, true), id).toBe(last(game));
      const steps = asked.map(({ step }) => step);
      expect(steps).toEqual(steps.toSorted((a, b) => a - b));
    }
  });

  it('覚える遊びでは、ほとんど覚えるまで次の段階へ進まない', () => {
    const game = gameOf('kanji-reading');
    const facts = game.facts!(0);
    const { asked } = play(200, { target: game, answers: always });
    const before = asked.filter(({ step }) => step === 0);
    expect(new Set(before.map(({ id }) => id)).size).toBeGreaterThanOrEqual(Math.ceil(facts.length * 0.8));
  });

  it('続けて間違えると、前の段階へ戻る', () => {
    const game = gameOf('subtraction');
    const progress = { ...emptyProgress(), climbs: { subtraction: { step: 2, run: 0 } } };
    const after = play(12, { target: game, progress, answers: never }).progress;
    expect(currentStep(after, game, true)).toBeLessThan(2);
  });

  it('先の内容を出さない設定では、1 年生の段階にとどまる', () => {
    for (const game of games) {
      if (!isOpen(game, emptyProgress(), false)) continue;
      const progress = { ...emptyProgress(), climbs: { [game.id]: { step: last(game), run: 0 } } };
      const { asked } = play(150, { target: game, beyond: false, progress, answers: always });
      const allowed = game.facts && new Set(range(0, OPEN_STEPS - 1).flatMap((step) => game.facts!(step)));
      for (const { step, round } of asked) {
        expect(step).toBeLessThan(OPEN_STEPS);
        if (allowed) expect(allowed.has(round.key), round.key).toBe(true);
      }
    }
  });

  it('段階を選ぶ遊びで取った星を見て、始める段階を決める', () => {
    const game = gameOf('words');
    const progress = { ...emptyProgress(), best: { 'words:1': 3, 'words:2': 3, 'words:3': 2 } };
    expect(currentStep(progress, game, true)).toBe(1);
  });
});

describe('間違えた問題と、初めての問題', () => {
  it('間違えた問題は、3 問あとにもう一度出し、できるまで数えない', () => {
    const { asked } = play(5, { target: gameOf('words'), answers: (index) => index !== 0 });
    expect(asked[4]).toMatchObject({ id: asked[0]!.id, retry: true });
    expect(asked.slice(1, 4).every(({ retry }) => !retry)).toBe(true);
  });

  it('間違え続けても、同じ問題ばかりにはならない', () => {
    const { asked } = play(60, { target: gameOf('words'), answers: never });
    expect(asked.filter(({ retry }) => !retry).length).toBeGreaterThan(15);
  });

  it('2 年生の漢字は先に見せ、少しあとにもう一度聞いてできたら、覚えたことにする', () => {
    const game = gameOf('kanji-reading');
    const facts = range(0, 2).flatMap((step) => game.facts!(step));
    const progress = {
      ...emptyProgress(),
      climbs: { [game.id]: { step: 3, run: 0 } },
      memory: Object.fromEntries(facts.map((key) => [itemKey(game.id, key), { box: 5, due: 999 }])),
    };
    const first = play(1, { target: game, progress, answers: always });
    const { id, fresh, round } = first.asked[0]!;
    expect(fresh).toBe(true);
    expect(round.learn).toBeDefined();
    expect(isLearned(first.progress, game.id, round.key)).toBe(false);

    const { asked, progress: after } = play(5, { target: game, progress, answers: always });
    expect(asked[4]).toMatchObject({ id: asked[0]!.id, fresh: false, retry: false });
    expect(isLearned(after, game.id, asked[0]!.round.key)).toBe(true);
    expect(id).toContain('kanji-reading/');
  });
});

describe('復習', () => {
  it('期限の来た問題を、10 問に 3 問まで混ぜる', () => {
    const game = gameOf('words');
    const facts = [0, 1].flatMap((step) => game.facts!(step));
    const memory = Object.fromEntries(facts.map((key) => [itemKey(game.id, key), { box: 0, due: 100 }]));
    const progress = { ...emptyProgress(), memory, climbs: { words: { step: 2, run: 0 } } };
    const { asked } = play(SECTION, { target: game, progress, answers: always });
    const reviewed = asked.filter(({ round }) => facts.includes(round.key));
    expect(reviewed).toHaveLength(3);
  });

  it('復習でできると、次の予定が先へのびる', () => {
    const game = gameOf('words');
    const key = game.facts!(0)[0]!;
    const id = itemKey('words', key);
    const progress = {
      ...emptyProgress(),
      memory: { [id]: { box: 0, due: 90 } },
      climbs: { words: { step: 1, run: 0 } },
    };
    const { asked, progress: after } = play(3, { target: game, progress, answers: always });
    expect(asked[2]!.id).toBe(id);
    expect(after.memory[id]).toEqual({ box: 1, due: 100 + INTERVALS[1] });
  });
});

describe('かけざん', () => {
  const game = gameOf('multiplication');

  it('たしざんとひきざんの両方が 2 けたの計算まで進むと開き、そのあとは閉じない', () => {
    const progress = emptyProgress();
    expect(isOpen(game, progress, true)).toBe(false);
    const half = { ...progress, climbs: { addition: { step: 3, run: 0 } } };
    expect(isOpen(game, half, true)).toBe(false);
    const near = { ...progress, climbs: { addition: { step: 3, run: 0 }, subtraction: { step: 2, run: 2 } } };
    const { asked, progress: after } = play(12, { target: gameOf('subtraction'), progress: near, answers: always });
    expect(asked.some(({ news }) => news?.includes('かけざん'))).toBe(true);
    expect(after.climbs.multiplication).toEqual({ step: 0, run: 0 });
    const back = { ...after, climbs: { ...after.climbs, addition: { step: 0, run: 0 } } };
    expect(isOpen(game, back, true)).toBe(true);
    expect(isOpen(game, back, false)).toBe(false);
  });
});
