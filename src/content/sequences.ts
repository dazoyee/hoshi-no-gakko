import { pick, randomInt, range } from '../lib/random';

export interface Sequence {
  key: string;
  labels: readonly string[];
  /** 問題のせりふ。 */
  rule: string;
}

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

/** 先頭の 3 段階は、1 年生で扱う 120 までの数。その先は、九九の段と、3 けたの数。 */
export function numberSequence(step: number, length: number): Sequence {
  const by = (width: number, start: number, key: string, rule: string): Sequence => ({
    key,
    rule,
    labels: Array.from({ length }, (_, i) => String(start + width * i)),
  });
  const skip = (width: number) => by(width, width, `${width}ずつ ふえる`, `${width}ずつ ふえるよ。 ${width}から つなごう`);
  if (step === 0) {
    const start = pick([1, 1, randomInt(2, 20 - length)]);
    return by(1, start, `${start}から 1ずつ`, `${start}から じゅんばんに つなごう`);
  }
  if (step === 1) return skip(pick([2, 5, 10]));
  if (step === 3) return skip(pick([3, 4]));
  if (step === 4) return skip(pick([6, 7, 8, 9]));
  if (step === 5) {
    const width = pick([1, 10]);
    // 百の位が変わるところをまたぐ並びにする。
    const start = pick(range(2, 8)) * 100 - width * randomInt(2, length - 3);
    return by(width, start, `${start}から ${width}ずつ`, `${width}ずつ ふえるよ。 ${start}から つなごう`);
  }
  if (pick([true, false])) {
    const start = randomInt(length + 5, 30);
    return by(-1, start, `${start}から 1ずつ へる`, `${start}から 1ずつ へるよ`);
  }
  // 100 をまたぐ並びにする。
  const start = randomInt(100 - length + 3, 99);
  return by(1, start, `${start}から 1ずつ`, `${start}から じゅんばんに つなごう`);
}

/** 1: A から、2: 途中から、3: 小文字、4: 小文字を途中から、5: 大文字と小文字を途中から（見本なし）。 */
export function letterSequence(step: number, length: number): Sequence {
  const from = step === 1 || step >= 3 ? randomInt(4, LETTERS.length - length) : 0;
  const small = step === 2 || step === 3 || (step === 4 && pick([true, false]));
  const letters = LETTERS.slice(from, from + length).map((letter) => (small ? letter.toLowerCase() : letter));
  const first = letters[0]!;
  return {
    key: `${first}〜${letters.at(-1)}`,
    labels: letters,
    rule: `${first}から じゅんばんに つなごう`,
  };
}
