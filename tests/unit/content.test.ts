import { describe, expect, it } from 'vitest';
import { kanaCharacters, kanjiCharacters } from '../../src/content/characters';
import { constellations } from '../../src/content/constellations';
import { englishLevels } from '../../src/content/english';
import { cardPool, kanjiLevels, lookalikesFirst, similarReadings } from '../../src/content/kanji';
import { robotLevels, runProgram } from '../../src/content/robot-stages';
import { letterSequence, numberSequence } from '../../src/content/sequences';
import { items, itemsFor, ruleLevels } from '../../src/content/sorting';
import { decoysFor, wordLevels } from '../../src/content/words';
import { friends } from '../../src/art/friends';
import type { Level } from '../../src/lib/progress';
import { solve } from '../solver';

const LEVELS: readonly Level[] = [0, 1, 2];
const unique = <T>(values: readonly T[]) => new Set(values).size === values.length;

describe('漢字', () => {
  const all = kanjiLevels.flat();

  it('学年別漢字配当表の第 1 学年の 80 字を、過不足なく 1 回ずつ扱う', () => {
    expect([...kanjiCharacters]).toHaveLength(80);
    expect(all.map(({ char }) => char).toSorted()).toEqual([...kanjiCharacters].toSorted());
  });

  it('学ぶ字は言葉に含まれ、ほかの字も第 1 学年の漢字とかなだけを使う', () => {
    for (const { char, word, reading } of all) {
      expect(word).toContain(char);
      for (const letter of word) expect(kanjiCharacters + kanaCharacters).toContain(letter);
      expect(reading).toMatch(/^[ぁ-ゖ]+$/);
    }
  });

  it('言葉も読みも重ならず、選択肢の中の正解は必ず 1 つになる', () => {
    expect(unique(all.map(({ word }) => word))).toBe(true);
    expect(unique(all.map(({ reading }) => reading))).toBe(true);
    for (const pool of kanjiLevels) {
      for (const item of pool) {
        for (const others of [similarReadings(item, pool), lookalikesFirst(item, pool)]) {
          expect(others).toHaveLength(3);
          expect(unique([item, ...others])).toBe(true);
        }
      }
    }
  });

  it('絵合わせの絵は重ならず、どの段階でも 2 問分の組が足りる', () => {
    expect(unique(cardPool(2).map(({ picture }) => picture))).toBe(true);
    [3, 4, 6].forEach((pairs, level) => expect(cardPool(level as Level).length).toBeGreaterThanOrEqual(pairs * 2));
  });
});

describe('言葉', () => {
  it('ひらがなの段階はひらがな、カタカナの段階はカタカナだけで、画面に収まる 7 文字までにする', () => {
    const [plain, small, katakana] = wordLevels;
    for (const { text } of plain) expect(text).toMatch(/^[あ-ん]{2,7}$/);
    for (const { text } of plain) expect(text).not.toMatch(/[っゃゅょ]/);
    for (const { text } of small) expect(text).toMatch(/^[ぁ-ん]{2,7}$/);
    for (const { text } of katakana) expect(text).toMatch(/^[ァ-ヶー]{2,7}$/);
  });

  it('同じ段階で、言葉も絵も重ならない', () => {
    for (const words of wordLevels) {
      expect(unique(words.map(({ text }) => text))).toBe(true);
      expect(unique(words.map(({ picture }) => picture))).toBe(true);
    }
  });

  it('混ぜる字は、答えに出てこない字だけにする', () => {
    for (const level of LEVELS) {
      for (const { text } of wordLevels[level]) {
        const decoys = decoysFor(text, 2, level);
        expect(decoys).toHaveLength(2);
        for (const decoy of decoys) expect(text).not.toContain(decoy);
      }
    }
  });
});

describe('英語', () => {
  it('選択肢になる仲間は 4 つ以上あり、絵も意味も重ならない', () => {
    for (const group of englishLevels.flat()) {
      expect(group.length).toBeGreaterThanOrEqual(4);
      for (const key of ['word', 'meaning', 'picture'] as const) {
        expect(unique(group.map((item) => item[key]))).toBe(true);
      }
      for (const { word, kana, meaning } of group) {
        expect(word).toMatch(/^[a-z]+$/);
        expect(kana).toMatch(/^[ァ-ヶー]+$/);
        expect(meaning).toMatch(/^[ぁ-んァ-ヶー]+$/);
      }
    }
  });
});

describe('星座', () => {
  it('星どうしが重ならず、枠の中に収まる', () => {
    for (const { name, points } of constellations) {
      points.forEach(([x, y], i) => {
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(7);
        expect(Math.max(x, y)).toBeLessThanOrEqual(93);
        points.slice(i + 1).forEach(([otherX, otherY], j) => {
          const distance = Math.hypot(x - otherX, y - otherY);
          expect(distance, `${name} の ${i} と ${i + 1 + j}`).toBeGreaterThanOrEqual(16);
        });
      });
    }
  });

  it('数の並びは 1 から 120 までに収まり、同じ幅で変わる', () => {
    for (const { points } of constellations) {
      for (const level of LEVELS) {
        for (let i = 0; i < 40; i++) {
          const numbers = numberSequence(level, points.length).labels.map(Number);
          expect(numbers).toHaveLength(points.length);
          expect(Math.min(...numbers)).toBeGreaterThanOrEqual(1);
          expect(Math.max(...numbers)).toBeLessThanOrEqual(120);
          expect(new Set(numbers.slice(1).map((n, j) => n - numbers[j]!)).size).toBe(1);
        }
      }
    }
  });

  it('アルファベットは Z までに収まる', () => {
    for (const { points } of constellations) {
      for (const level of LEVELS) {
        for (let i = 0; i < 40; i++) {
          const { labels } = letterSequence(level, points.length);
          expect(labels).toHaveLength(points.length);
          expect('abcdefghijklmnopqrstuvwxyz').toContain(labels.join('').toLowerCase());
        }
      }
    }
  });
});

describe('命令', () => {
  it('すべての面が、並べられる数の中で解ける', () => {
    for (const stage of robotLevels.flat()) expect(solve(stage), stage.name).toBeDefined();
  });

  it('くり返しの面は、くり返さないと解けない', () => {
    for (const stage of robotLevels[2]) {
      expect(stage.repeat).toBeGreaterThan(1);
      expect(solve({ ...stage, repeat: 1 }), stage.name).toBeUndefined();
    }
  });

  it('ぶつかる・届かない・宝石を残す、を見分ける', () => {
    const [straight] = robotLevels[0];
    expect(runProgram(straight!, ['right', 'right', 'right']).outcome).toBe('goal');
    expect(runProgram(straight!, ['right']).outcome).toBe('short');
    expect(runProgram(straight!, ['left', 'left']).outcome).toBe('bump');
    const corner = robotLevels[1].find(({ name }) => name === 'かどの ほうせき')!;
    const skipped = runProgram(corner, ['right', 'right', 'right', 'right', 'up', 'up', 'up']);
    expect(skipped).toMatchObject({ outcome: 'short', gemsLeft: 1 });
  });
});

describe('もしも', () => {
  it('どの決まりにも「はい」と「いいえ」の両方があり、片方に偏らない', () => {
    for (const rule of ruleLevels.flat()) {
      expect(items.some(rule.test)).toBe(true);
      expect(items.every(rule.test)).toBe(false);
      for (let i = 0; i < 20; i++) {
        const drawn = itemsFor(rule, 6);
        expect(drawn).toHaveLength(6);
        const yes = drawn.filter(rule.test).length;
        expect(yes).toBeGreaterThanOrEqual(2);
        expect(yes).toBeLessThanOrEqual(4);
      }
    }
  });
});

describe('仲間', () => {
  it('24 人いて、名前も見た目も重ならない', () => {
    expect(friends).toHaveLength(24);
    expect(unique(friends.map(({ name }) => name))).toBe(true);
    expect(unique(friends.map(({ body, topper, color }) => `${body}-${topper}-${color}`))).toBe(true);
  });
});
