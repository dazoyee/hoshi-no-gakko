import { describe, expect, it } from 'vitest';
import { answersFor, problemsFor, speechOf, textOf } from '../../src/content/arithmetic';
import { randomTime, sameTime, timeChoices, timeSpeech, timeText } from '../../src/content/clock';
import type { Level } from '../../src/lib/progress';
import { range } from '../../src/lib/random';

const even = () => 1;
const many = (kind: 'add' | 'subtract', level: Level) =>
  range(1, 60).flatMap(() => problemsFor(kind, level, 5, even));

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

  it('1 回の遊びの中で、同じ問題は出さない', () => {
    for (const kind of ['add', 'subtract'] as const) {
      for (const level of [0, 1, 2] as const) {
        for (let i = 0; i < 50; i++) {
          const texts = problemsFor(kind, level, 5, even).map(textOf);
          expect(new Set(texts).size).toBe(5);
        }
      }
    }
  });

  it('選択肢は 4 つで、正解を 1 つだけ含み、小さい順に並ぶ', () => {
    for (const problem of [...many('add', 0), ...many('add', 2), ...many('subtract', 0), ...many('subtract', 2)]) {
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
    for (const level of [0, 1, 2] as const) {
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
});
