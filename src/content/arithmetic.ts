import type { Level } from '../lib/progress';
import { pick, randomInt, range, sample, weightedSample } from '../lib/random';

export interface Problem {
  /** 足す数は正、引く数は負で表す。先頭は必ず正。 */
  terms: readonly number[];
  answer: number;
}

const problem = (...terms: number[]): Problem => ({ terms, answer: terms.reduce((sum, term) => sum + term, 0) });

export function textOf({ terms }: Problem): string {
  return terms.map((term, i) => (i === 0 ? `${term}` : term < 0 ? `－ ${-term}` : `＋ ${term}`)).join(' ');
}

export function speechOf({ terms }: Problem): string {
  return terms.map((term, i) => (i === 0 ? `${term}` : term < 0 ? `ひく、${-term}` : `たす、${term}`)).join('、');
}

const pairs = (as: readonly number[], bs: readonly number[]) => as.flatMap((a) => bs.map((b) => [a, b] as const));
const digits = range(1, 9);

/** 答えが 10 までのたし算。 */
const sumsWithin10 = pairs(digits, digits)
  .filter(([a, b]) => a + b <= 10)
  .map(([a, b]) => problem(a, b));
/** くり上がりのあるたし算。 */
const sumsOver10 = pairs(digits, digits)
  .filter(([a, b]) => a + b > 10)
  .map(([a, b]) => problem(a, b));
/** 答えが 10 までのひき算。 */
const differencesWithin10 = pairs(range(2, 10), digits)
  .filter(([a, b]) => a > b)
  .map(([a, b]) => problem(a, -b));
/** くり下がりのあるひき算。 */
const differencesOver10 = pairs(range(11, 18), digits)
  .filter(([a, b]) => a - b < 10)
  .map(([a, b]) => problem(a, -b));

const tens = range(1, 9).map((n) => n * 10);

const threeSums = pairs(digits, digits).flatMap(([a, b]) =>
  digits.filter((c) => a + b === 10 || a + b + c <= 10).map((c) => problem(a, b, c)),
);
const threeMixed = pairs(range(3, 10), digits).flatMap(([a, b]) =>
  digits
    .flatMap((c) => [problem(a, -b, -c), problem(a, -b, c)])
    .filter(({ answer, terms: [first = 0, second = 0] }) => first + second > 0 && answer > 0 && answer <= 10),
);

/** くり上がりもくり下がりもない、2 けたの計算。 */
function twoDigit(sign: 1 | -1): Problem {
  const ten = pick(range(2, 9)) * 10;
  if (sign > 0) {
    const one = randomInt(1, 8);
    return problem(ten + one, randomInt(1, 9 - one));
  }
  const one = randomInt(2, 9);
  return problem(ten + one, -randomInt(1, one));
}

function wholeTens(sign: 1 | -1): Problem {
  const [a, b] = pick(pairs(tens, tens).filter(([x, y]) => (sign > 0 ? x + y <= 100 : x > y)));
  return problem(a, sign * b);
}

const POOLS = { add: [sumsWithin10, sumsOver10], subtract: [differencesWithin10, differencesOver10] } as const;

export function problemsFor(
  kind: 'add' | 'subtract',
  level: Level,
  count: number,
  weigh: (key: string) => number,
): Problem[] {
  if (level < 2) return weightedSample(POOLS[kind][level as 0 | 1], count, (item) => weigh(textOf(item)));
  const sign = kind === 'add' ? 1 : -1;
  const threes = weightedSample(kind === 'add' ? threeSums : threeMixed, count - 3, (item) => weigh(textOf(item)));
  const large = [twoDigit(sign), wholeTens(sign)];
  let other = twoDigit(sign);
  while (textOf(other) === textOf(large[0]!)) other = twoDigit(sign);
  return [...threes, ...large, other];
}

/** 正しい答えに、まちがえやすい数を混ぜて、小さい順に並べる。 */
export function answersFor({ terms, answer }: Problem, count = 4): number[] {
  const near = [answer - 1, answer + 1, answer - 2, answer + 2, answer + 3, answer + 4];
  // 2 けたの計算では、位の取り違えを混ぜる。
  const far = answer >= 20 ? [answer - 10, answer + 10] : [];
  // たすとひくの取り違え。
  const flipped = terms.length === 2 ? [Math.abs(terms[0]! - terms[1]!)] : [];
  const likely = [...new Set([...far, ...flipped, ...near.slice(0, 2)])];
  const valid = (n: number) => n >= 0 && n <= 120 && n !== answer;
  const wrong = [...new Set([...sample(likely.filter(valid), 3), ...near.filter(valid)])].slice(0, count - 1);
  return [answer, ...wrong].sort((a, b) => a - b);
}
