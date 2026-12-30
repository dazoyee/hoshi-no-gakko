import { describe, expect, it } from 'vitest';
import { friendAt } from '../../src/art/friends';
import { kanaCharacters, kanjiCharacters, secondGradeKanji } from '../../src/content/characters';
import { constellations } from '../../src/content/constellations';
import { confusable, englishLevels } from '../../src/content/english';
import { cardPool, kanjiLevels, lookalikesFirst, similarReadings } from '../../src/content/kanji';
import { chantOf, productAnswers, productLevels } from '../../src/content/multiplication';
import { makeCourse, shortestProgram } from '../../src/content/robot-courses';
import { robotLevels, runProgram } from '../../src/content/robot-stages';
import { letterSequence, numberSequence } from '../../src/content/sequences';
import { items, itemsFor, ruleLevels } from '../../src/content/sorting';
import { decoysFor, wordLevels } from '../../src/content/words';
import { games } from '../../src/games';
import { range } from '../../src/lib/random';
import { solve } from '../solver';

const unique = <T>(values: readonly T[]) => new Set(values).size === values.length;

describe('漢字', () => {
  const all = kanjiLevels.flat();
  const charsOf = (levels: typeof kanjiLevels) => levels.flat().map(({ char }) => char);

  it('学年別漢字配当表の第 1 学年の 80 字と第 2 学年の 160 字を、過不足なく 1 回ずつ扱う', () => {
    expect([...kanjiCharacters]).toHaveLength(80);
    expect([...secondGradeKanji]).toHaveLength(160);
    expect(charsOf(kanjiLevels.slice(0, 3)).toSorted()).toEqual([...kanjiCharacters].toSorted());
    expect(charsOf(kanjiLevels.slice(3)).toSorted()).toEqual([...secondGradeKanji].toSorted());
  });

  it('学ぶ字は言葉に含まれ、ほかの字も、第 1 学年の漢字か、同じ段階までに習う字だけを使う', () => {
    kanjiLevels.forEach((items, step) => {
      const known = kanaCharacters + kanjiCharacters + charsOf(kanjiLevels.slice(0, step + 1)).join('');
      for (const { char, word, reading } of items) {
        expect(word).toContain(char);
        for (const letter of word) expect(known, word).toContain(letter);
        expect(reading).toMatch(/^[ぁ-ゖ]+$/);
      }
    });
  });

  it('送りがなは、言葉と読みで同じになる', () => {
    for (const { word, reading } of all) {
      const ending = /[ぁ-ゖ]*$/.exec(word)![0];
      const beginning = /^[ぁ-ゖ]*/.exec(word)![0];
      expect(reading.endsWith(ending), word).toBe(true);
      expect(reading.startsWith(beginning), word).toBe(true);
      expect(reading.length, word).toBeGreaterThan(ending.length + beginning.length);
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
    [3, 4, 6, 6].forEach((pairs, step) => {
      const pool = cardPool(step);
      expect(unique(pool.map(({ picture }) => picture))).toBe(true);
      expect(pool.length).toBeGreaterThanOrEqual(pairs * 2);
    });
  });
});

describe('言葉', () => {
  it('ひらがなの段階はひらがな、カタカナの段階はカタカナだけで、画面に収まる 7 文字までにする', () => {
    const [plain = [], small = [], katakana = [], longHiragana = [], longKatakana = []] = wordLevels;
    expect(wordLevels).toHaveLength(5);
    for (const { text } of plain) expect(text).toMatch(/^[あ-ん]{2,7}$/);
    for (const { text } of plain) expect(text).not.toMatch(/[っゃゅょ]/);
    for (const { text } of [...small, ...longHiragana]) expect(text).toMatch(/^[ぁ-ん]{2,7}$/);
    for (const { text } of [...katakana, ...longKatakana]) expect(text).toMatch(/^[ァ-ヶー]{2,7}$/);
  });

  it('言葉はどの段階とも重ならず、同じ段階では絵も重ならない', () => {
    expect(unique(wordLevels.flat().map(({ text }) => text))).toBe(true);
    for (const words of wordLevels) {
      expect(unique(words.map(({ picture }) => picture))).toBe(true);
    }
  });

  it('混ぜる字は、答えに出てこない字だけにする', () => {
    wordLevels.forEach((words, step) => {
      for (const { text } of words) {
        const decoys = decoysFor(text, 2, step);
        expect(decoys).toHaveLength(2);
        for (const decoy of decoys) expect(text).not.toContain(decoy);
      }
    });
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
        expect(word).toMatch(/^[a-z]+( [a-z]+)?$/);
        expect(kana).toMatch(/^[ァ-ヶー ]+$/);
        expect(meaning).toMatch(/^[ぁ-んァ-ヶー]+( \d[ひび]き)?$/);
      }
    }
  });

  it('言葉は、どの段階とも重ならない', () => {
    expect(unique(englishLevels.flat(2).map(({ word }) => word))).toBe(true);
  });

  it('選択肢には、同じ仲間から違うものを 3 つ混ぜる', () => {
    for (const group of englishLevels.flat()) {
      for (const item of group) {
        const others = confusable(item, group);
        expect(others).toHaveLength(3);
        expect(unique([item, ...others])).toBe(true);
      }
    }
  });

  it('数と動物を組み合わせた言い方は、両方を聞き取らないと選べない', () => {
    for (const item of englishLevels[5]!.flat()) {
      const [count, animal] = item.word.split(' ');
      const others = confusable(item, englishLevels[5]!.flat()).map(({ word }) => word.split(' '));
      expect(others.some(([other]) => other === count)).toBe(true);
      expect(others.some(([, other]) => other === animal)).toBe(true);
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

  it('数の並びは同じ幅で変わり、先頭の 3 段階は 120 まで、その先も 3 けたまでに収まる', () => {
    for (const { points } of constellations) {
      for (const step of range(0, 5)) {
        for (let i = 0; i < 40; i++) {
          const numbers = numberSequence(step, points.length).labels.map(Number);
          expect(numbers).toHaveLength(points.length);
          expect(Math.min(...numbers)).toBeGreaterThanOrEqual(1);
          expect(Math.max(...numbers)).toBeLessThanOrEqual(step < 3 ? 120 : 999);
          expect(new Set(numbers.slice(1).map((n, j) => n - numbers[j]!)).size).toBe(1);
        }
      }
    }
  });

  it('アルファベットは Z までに収まる', () => {
    for (const { points } of constellations) {
      for (const step of range(0, 4)) {
        for (let i = 0; i < 40; i++) {
          const { labels } = letterSequence(step, points.length);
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
    for (const stage of robotLevels[2]!) {
      expect(stage.repeat).toBeGreaterThan(1);
      expect(solve({ ...stage, repeat: 1 }), stage.name).toBeUndefined();
    }
  });

  it('ぶつかる・届かない・宝石を残す、を見分ける', () => {
    const [straight] = robotLevels[0]!;
    expect(runProgram(straight!, ['right', 'right', 'right']).outcome).toBe('goal');
    expect(runProgram(straight!, ['right']).outcome).toBe('short');
    expect(runProgram(straight!, ['left', 'left']).outcome).toBe('bump');
    const corner = robotLevels[1]!.find(({ name }) => name === 'かどの ほうせき')!;
    const skipped = runProgram(corner, ['right', 'right', 'right', 'right', 'up', 'up', 'up']);
    expect(skipped).toMatchObject({ outcome: 'short', gemsLeft: 1 });
  });

  it('自動で作る面も、並べられる数の中で必ず解け、物が重ならない', () => {
    for (const step of range(0, 4)) {
      for (let i = 0; i < 60; i++) {
        const stage = makeCourse(step);
        const cells = [stage.start, stage.goal, ...stage.rocks, ...stage.gems].map(({ x, y }) => `${x},${y}`);
        expect(unique(cells), JSON.stringify(stage)).toBe(true);
        // くり返しのない面は短い解き方を直に求め、くり返す面は命令を総当たりで試す。
        const program = stage.repeat === 1 ? shortestProgram(stage) : solve(stage);
        expect(program, JSON.stringify(stage)).toBeDefined();
        expect(program!.length).toBeLessThanOrEqual(stage.slots);
        expect(stage.slots).toBeLessThanOrEqual(10);
        expect(runProgram(stage, program!).outcome).toBe('goal');
        if (stage.repeat > 1) expect(shortestProgram(stage)?.length ?? 99).toBeGreaterThan(stage.slots);
      }
    }
  });
});

describe('かけざん', () => {
  const all = productLevels.flat();
  const units = ['', 'いち', 'に', 'さん', 'し', 'ご', 'ろく', 'しち', 'はち', 'く'];
  const reading = (n: number) =>
    `${n >= 20 ? units[Math.floor(n / 10)] : ''}${n >= 10 ? 'じゅう' : ''}${units[n % 10]}`;

  it('九九の 81 個を、過不足なく扱う', () => {
    expect(all).toHaveLength(81);
    expect(unique(all.map(({ a, b }) => `${a}×${b}`))).toBe(true);
    for (const { a, b, answer } of all) expect(answer).toBe(a * b);
  });

  it('唱え方の終わりは答えの読みで、同じ唱え方はない', () => {
    expect(unique(all.map(chantOf))).toBe(true);
    for (const item of all) {
      const [, said] = chantOf(item).split(' ');
      expect(said, `${item.a} × ${item.b}`).toBe(reading(item.answer));
      // 答えが 1 けたの九九だけ、「が」を入れて唱える。
      expect(chantOf(item).split(' ')[0]!.endsWith('が'), chantOf(item)).toBe(item.answer < 10);
    }
  });

  it('選択肢は 4 つで、正解を 1 つだけ含む', () => {
    for (const item of all) {
      const answers = productAnswers(item);
      expect(new Set(answers).size).toBe(4);
      expect(answers).toContain(item.answer);
      expect(Math.min(...answers)).toBeGreaterThan(0);
    }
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
  const friends = range(0, 999).map(friendAt);

  it('何人目になっても、名前も見た目も重ならない', () => {
    expect(unique(friends.map(({ name }) => name))).toBe(true);
    expect(unique(friends.map(({ body, topper, pattern, color }) => `${body}-${topper}-${pattern}-${color}`))).toBe(true);
    for (const { name } of friends) expect(name).toMatch(/^[ぁ-んァ-ヶー]+( \d+ごう)?$/);
  });

  it('番号と姿の対応は変えない。変えると、もう会った仲間が別の姿になってしまう', () => {
    expect([0, 1, 23, 24, 25, 100, 283, 284].map((index) => friends[index])).toMatchSnapshot();
  });
});

describe('遊びの一覧', () => {
  it('どの段階でも問題を作れ、覚える問題は key から作り直せる', () => {
    for (const game of games) {
      game.steps.forEach((_, step) => {
        const rounds = game.rounds(step, () => 1);
        expect(rounds.length, `${game.id} ${step}`).toBeGreaterThanOrEqual(2);
        for (const { kind, key } of rounds) if (kind === 'fact') expect(game.recall!(key)?.key).toBe(key);
        for (const key of game.facts?.(step) ?? []) expect(game.recall!(key)?.key).toBe(key);
      });
    }
  });
});
