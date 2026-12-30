import { describe, expect, it } from 'vitest';
import { answersFor, findFact, problemsFor, speechOf, textOf } from '../../src/content/arithmetic';
import {
  addMinutes,
  laterChoices,
  minuteSpeech,
  randomLater,
  randomTime,
  sameTime,
  timeChoices,
  timeSpeech,
  timeText,
} from '../../src/content/clock';
import { range } from '../../src/lib/random';

const even = () => 1;
const many = (kind: 'add' | 'subtract', step: number) =>
  range(1, 60).flatMap(() => problemsFor(kind, step, 5, even));

describe('計算', () => {
  it('1 段階目は、答えが 10 まで', () => {
    for (const { terms, answer } of many('add', 0)) {
      expect(terms).toHaveLength(2);
      expect(answer).toBeLessThanOrEqual(10);
    }
    for (const { terms, answer } of many('subtract', 0)) {
      expect(terms[0]).toBeLessThanOrEqual(10);
      expect(answer).toBeGreaterThanOrEqual(1);
    }
  });

  it('2 段階目は、必ずくり上がるか、くり下がる', () => {
    for (const { terms, answer } of many('add', 1)) {
      expect(answer).toBeGreaterThan(10);
      expect(Math.max(...terms)).toBeLessThan(10);
    }
    for (const { terms, answer } of many('subtract', 1)) {
      expect(terms[0]! % 10).toBeLessThan(-terms[1]!);
      expect(answer).toBeGreaterThan(0);
      expect(answer).toBeLessThan(10);
    }
  });

  it('3 段階目は、1 年生の範囲に収まり、途中で 0 を下回らない', () => {
    for (const kind of ['add', 'subtract'] as const) {
      for (const { terms, answer } of many(kind, 2)) {
        expect(answer).toBeGreaterThan(0);
        expect(answer).toBeLessThanOrEqual(100);
        terms.reduce((sum, term) => {
          expect(sum + term).toBeGreaterThanOrEqual(0);
          return sum + term;
        }, 0);
        // 2 けたの計算では、位をまたがない。
        const [a = 0] = terms;
        if (terms.length === 2 && a % 10 !== 0) expect(Math.floor(answer / 10)).toBe(Math.floor(a / 10));
      }
    }
  });

  it('4 段階目は 2 けたどうしで、一の位でくり上がるか、くり下がる', () => {
    for (const { terms, answer } of many('add', 3)) {
      expect(answer).toBeLessThanOrEqual(100);
      expect((terms[0]! % 10) + (terms[1]! % 10)).toBeGreaterThanOrEqual(10);
    }
    for (const { terms, answer } of many('subtract', 3)) {
      expect(terms[0]).toBeLessThan(100);
      expect(terms[0]! % 10).toBeLessThan(-terms[1]! % 10);
      expect(answer).toBeGreaterThan(0);
    }
  });

  it('5 段階目は、100 をこえる計算と、何百の計算', () => {
    for (const { terms, answer } of [...many('add', 4), ...many('subtract', 4)]) {
      expect(answer).toBeGreaterThan(0);
      expect(Math.max(answer, ...terms)).toBeGreaterThan(100);
      expect(Math.max(answer, ...terms)).toBeLessThan(1000);
    }
  });

  it('覚える計算は、式から探せる', () => {
    expect(findFact('add', '8 ＋ 7')).toEqual({ item: { terms: [8, 7], answer: 15 }, step: 1 });
    expect(findFact('subtract', '5 － 2')).toEqual({ item: { terms: [5, -2], answer: 3 }, step: 0 });
    expect(findFact('add', '5 － 2')).toBeUndefined();
  });

  it('1 回の遊びの中で、同じ問題は出さない', () => {
    for (const kind of ['add', 'subtract'] as const) {
      for (const level of range(0, 4)) {
        for (let i = 0; i < 50; i++) {
          const texts = problemsFor(kind, level, 5, even).map(textOf);
          expect(new Set(texts).size).toBe(5);
        }
      }
    }
  });

  it('選択肢は 4 つで、正解を 1 つだけ含み、小さい順に並ぶ', () => {
    for (const problem of range(0, 4).flatMap((step) => [...many('add', step), ...many('subtract', step)])) {
      const answers = answersFor(problem);
      expect(new Set(answers).size).toBe(4);
      expect(answers).toContain(problem.answer);
      expect(answers).toEqual(answers.toSorted((a, b) => a - b));
      expect(answers[0]).toBeGreaterThanOrEqual(0);
    }
  });

  it('にがてな問題ほど出やすい', () => {
    const weigh = (key: string) => (key === '3 ＋ 4' ? 13 : 1);
    const count = range(1, 300).filter(() => problemsFor('add', 0, 5, weigh).some((p) => textOf(p) === '3 ＋ 4'));
    expect(count.length).toBeGreaterThan(120);
  });

  it('式を文字と声に直す', () => {
    const problem = { terms: [10, -3, 2], answer: 9 };
    expect(textOf(problem)).toBe('10 － 3 ＋ 2');
    expect(speechOf(problem)).toBe('10、ひく、3、たす、2');
  });
});

describe('時計', () => {
  it('時刻を、間違えやすい読み方も含めて正しく読む', () => {
    expect(timeSpeech({ hour: 4, minute: 0 })).toBe('よじ');
    expect(timeSpeech({ hour: 7, minute: 30 })).toBe('しちじはん');
    expect(timeSpeech({ hour: 9, minute: 10 })).toBe('くじ、じゅっぷん');
    expect(timeText({ hour: 9, minute: 10 })).toBe('9じ 10ぷん');
    expect(timeText({ hour: 9, minute: 15 })).toBe('9じ 15ふん');
  });

  it('選択肢は 4 つで、同じ時刻がなく、どれも読める', () => {
    for (const level of range(0, 3)) {
      for (let i = 0; i < 200; i++) {
        const time = randomTime(level);
        const choices = timeChoices(time, level);
        expect(new Set(choices.map(timeText)).size).toBe(4);
        expect(choices.some((choice) => sameTime(choice, time))).toBe(true);
        for (const choice of choices) {
          expect(choice.hour).toBeGreaterThanOrEqual(1);
          expect(choice.hour).toBeLessThanOrEqual(12);
          expect(timeSpeech(choice)).not.toContain('undefined');
        }
      }
    }
  });

  it('1 分ずつの読み方は、数で「ふん」と「ぷん」が変わる', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(minuteSpeech)).toEqual([
      'いっぷん', 'にふん', 'さんぷん', 'よんぷん', 'ごふん', 'ろっぷん', 'ななふん', 'はっぷん', 'きゅうふん', 'じゅっぷん',
    ]);
    expect(minuteSpeech(43)).toBe('よんじゅうさんぷん');
    expect(timeText({ hour: 1, minute: 43 })).toBe('1じ 43ぷん');
    expect(timeText({ hour: 1, minute: 47 })).toBe('1じ 47ふん');
  });

  it('何分か後の時刻は、時と、12 時をまたいでも正しい', () => {
    expect(addMinutes({ hour: 3, minute: 50 }, 20)).toEqual({ hour: 4, minute: 10 });
    expect(addMinutes({ hour: 12, minute: 40 }, 60)).toEqual({ hour: 1, minute: 40 });
    for (let i = 0; i < 300; i++) {
      const question = randomLater();
      const choices = laterChoices(question);
      expect(new Set(choices.map(timeText)).size).toBe(4);
      const answer = addMinutes(question.from, question.passed);
      expect(choices.filter((choice) => sameTime(choice, answer))).toHaveLength(1);
    }
  });
});
