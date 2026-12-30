import type { Level } from '../lib/progress';
import { pick, randomInt } from '../lib/random';

export interface Sequence {
  key: string;
  labels: readonly string[];
  /** 問題のせりふ。 */
  rule: string;
}

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

/** 1 年生で扱う、120 までの数の並び。 */
export function numberSequence(level: Level, length: number): Sequence {
  const by = (step: number, start: number, key: string, rule: string): Sequence => ({
    key,
    rule,
    labels: Array.from({ length }, (_, i) => String(start + step * i)),
  });
  if (level === 0) {
    const start = pick([1, 1, randomInt(2, 20 - length)]);
    return by(1, start, `${start}から 1ずつ`, `${start}から じゅんばんに つなごう`);
  }
  if (level === 1) {
    const step = pick([2, 5, 10]);
    return by(step, step, `${step}ずつ ふえる`, `${step}ずつ ふえるよ。 ${step}から つなごう`);
  }
  if (pick([true, false])) {
    const start = randomInt(length + 5, 30);
    return by(-1, start, `${start}から 1ずつ へる`, `${start}から 1ずつ へるよ`);
  }
  // 100 をまたぐ並びにする。
  const start = randomInt(100 - length + 3, 99);
  return by(1, start, `${start}から 1ずつ`, `${start}から じゅんばんに つなごう`);
}

export function letterSequence(level: Level, length: number): Sequence {
  const from = level === 1 ? randomInt(4, LETTERS.length - length) : 0;
  const letters = LETTERS.slice(from, from + length).map((letter) => (level === 2 ? letter.toLowerCase() : letter));
  const first = letters[0]!;
  return {
    key: `${first}〜${letters.at(-1)}`,
    labels: letters,
    rule: `${first}から じゅんばんに つなごう`,
  };
}
