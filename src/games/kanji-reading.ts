import { kanjiKey, kanjiLevels, lookalikesFirst, similarReadings, type Kanji } from '../content/kanji';
import { el } from '../lib/dom';
import { shuffle, weightedSample } from '../lib/random';
import { ja } from '../lib/voice';
import { showChoices } from './choices';
import { ROUNDS, type Game, type Round } from './game';

/** 言葉のうち、学ぶ漢字だけに色を付ける。 */
const wordMarkup = ({ char, word }: Kanji) => `<span class="kanji">${word.replace(char, `<em>${char}</em>`)}</span>`;

function question(text: string, markup: string, className = ''): HTMLElement {
  const node = el('p', `question ${className}`, markup);
  node.style.setProperty('--letters', String(text.length));
  return node;
}

function reveal(board: HTMLElement, item: Kanji): void {
  board.append(el('p', 'reveal', `<span>${item.picture}</span>${item.reading}`));
}

/** 漢字を見て、読みを選ぶ。 */
function read(item: Kanji, pool: readonly Kanji[]): Round {
  return {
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
        { className: 'is-reading', praise: [ja(item.reading)], onSolve: () => reveal(stage.board, item) },
      );
    },
  };
}

/** 読みを見て、漢字を選ぶ。 */
function find(item: Kanji, pool: readonly Kanji[]): Round {
  return {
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
        { className: 'is-kanji', praise: [ja(item.reading)], onSolve: () => reveal(stage.board, item) },
      );
    },
  };
}

export const kanjiReadingGame: Game = {
  id: 'kanji-reading',
  title: 'かんじクイズ',
  planet: 'kokugo',
  icon: '<span class="icon-kanji">山</span>',
  levels: ['一 山 日', '犬 赤 車', '学 音 町'],
  rounds(level, weigh) {
    const pool = kanjiLevels[level];
    const items = weightedSample(pool, ROUNDS, (item) => weigh(kanjiKey(item)));
    return items.map((item, i) => (i % 2 ? find(item, pool) : read(item, pool)));
  },
};
