import { kanjiKey, kanjiLevels, lookalikesFirst, similarReadings, type Kanji } from '../content/kanji';
import { el } from '../lib/dom';
import { pick, shuffle, weightedSample } from '../lib/random';
import { ja } from '../lib/voice';
import { showChoices, type Line } from './choices';
import { OPEN_STEPS, ROUNDS, type Game, type Round } from './game';

/** 言葉のうち、学ぶ漢字だけに色を付ける。 */
const wordMarkup = ({ char, word }: Kanji) => `<span class="kanji">${word.replace(char, `<em>${char}</em>`)}</span>`;

function question(text: string, markup: string, className = ''): HTMLElement {
  const node = el('p', `question ${className}`, markup);
  node.style.setProperty('--letters', String(text.length));
  return node;
}

/** 絵だけを見せる。 */
function clue(board: HTMLElement, item: Kanji): void {
  if (item.picture) board.append(el('p', 'reveal', `<span>${item.picture}</span>`));
}

/** 絵と読みを見せる。 */
function reveal(board: HTMLElement, item: Kanji): void {
  board.querySelector('.reveal')?.remove();
  board.append(el('p', 'reveal', `<span>${item.picture}</span>${item.reading}`));
}

/** 絵があれば絵を、なければ読みの初めの字を、手がかりにする。 */
function readingHint(item: Kanji): Line {
  if (item.picture) return { text: 'えを みて かんがえよう', speeches: [ja('えを みて、かんがえよう')] };
  if (item.reading.length < 2) return { text: 'もういちど よく みよう', speeches: [ja('もういちど、よく みよう')] };
  const first = item.reading[0]!;
  return { text: `「${first}」から はじまるよ`, speeches: [ja(`${first}、から はじまるよ`)] };
}

const teach = (item: Kanji): Line => ({
  text: `こたえは 「${item.reading}」だよ`,
  speeches: [ja(`こたえは、${item.reading}、だよ`)],
});

/** 漢字を見て、読みを選ぶ。 */
function read(item: Kanji, pool: readonly Kanji[]): Round {
  return {
    kind: 'fact',
    key: kanjiKey(item),
    mount(stage) {
      stage.ask('なんて よむ？', ja('この かんじ、なんて よむ？'));
      stage.board.append(question(item.word, wordMarkup(item)));
      showChoices(
        stage,
        shuffle([item, ...similarReadings(item, pool)]).map((choice) => ({
          markup: choice.reading,
          name: choice.reading,
          right: choice === item,
        })),
        {
          className: 'is-reading',
          praise: [ja(item.reading)],
          hint() {
            clue(stage.board, item);
            return readingHint(item);
          },
          teach: () => teach(item),
          onSolve: () => reveal(stage.board, item),
        },
      );
    },
  };
}

/** 読みを見て、漢字を選ぶ。 */
function find(item: Kanji, pool: readonly Kanji[]): Round {
  return {
    kind: 'fact',
    key: kanjiKey(item),
    mount(stage) {
      stage.ask('かんじは どれ？', ja(`${item.reading}、の かんじは どれ？`));
      stage.board.append(question(item.reading, item.reading, 'is-kana'));
      showChoices(
        stage,
        shuffle([item, ...lookalikesFirst(item, pool)]).map((choice) => ({
          markup: wordMarkup(choice),
          name: choice.word,
          right: choice === item,
        })),
        {
          className: 'is-kanji',
          praise: [ja(item.reading)],
          // 選んだ字の読みを教えて、違いに気づいてもらう。
          hint({ name }) {
            const { reading } = pool.find(({ word }) => word === name)!;
            clue(stage.board, item);
            return {
              text: `それは 「${reading}」だよ`,
              speeches: [ja(`それは、${reading}、だよ。${item.reading}、は どれ？`)],
            };
          },
          teach: () => teach(item),
          onSolve: () => reveal(stage.board, item),
        },
      );
    },
  };
}

function round(item: Kanji, step: number, byReading: boolean): Round {
  const pool = kanjiLevels[step]!;
  const made = byReading ? find(item, pool) : read(item, pool);
  if (step < OPEN_STEPS) return made;
  return {
    ...made,
    learn(stage) {
      stage.ask('あたらしい かんじだよ', ja(`あたらしい かんじだよ。${item.reading}`));
      stage.board.append(question(item.word, wordMarkup(item)));
      reveal(stage.board, item);
    },
  };
}

export const kanjiReadingGame: Game = {
  id: 'kanji-reading',
  title: 'かんじクイズ',
  planet: 'kokugo',
  icon: '<span class="icon-kanji">山</span>',
  steps: ['一 山 日', '犬 赤 車', '学 音 町', '春 海 魚', '米 顔 家', '東 高 黒', '走 読 歌', '国 算 絵', '時 光 楽'],
  rounds(step, weigh) {
    const items = weightedSample(kanjiLevels[step]!, ROUNDS, (item) => weigh(kanjiKey(item)));
    return items.map((item, i) => round(item, step, i % 2 === 1));
  },
  facts: (step) => kanjiLevels[step]!.map(kanjiKey),
  recall(key) {
    for (const [step, pool] of kanjiLevels.entries()) {
      const item = pool.find((candidate) => kanjiKey(candidate) === key);
      if (item) return round(item, step, pick([true, false]));
    }
    return undefined;
  },
};
