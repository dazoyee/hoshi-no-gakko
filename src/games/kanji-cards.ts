import { cardPool, kanjiKey, kanjiLevels, type Kanji } from '../content/kanji';
import { button, centerOf, el } from '../lib/dom';
import { onRelease } from '../lib/press';
import { shuffle, weightedSample } from '../lib/random';
import { sound } from '../lib/sound';
import { after } from '../lib/time';
import { ja, say } from '../lib/voice';
import type { Game, Round } from './game';

const PAIRS: readonly number[] = [3, 4, 6, 6];
const PEEK_MS = 1100;
const FACE_DOWN = 'うらがえしの カード';

interface Card {
  item: Kanji;
  node: HTMLButtonElement;
}

/** 漢字と絵の組を、めくって探す。 */
function round(items: readonly Kanji[]): Round {
  return {
    kind: 'play',
    key: items.map(kanjiKey).join('・'),
    // 覚えるまでの「はずれ」は、遊びの一部として数えない。
    allowance: items.length * 2,
    mount(stage) {
      stage.ask('かんじと えを そろえよう', ja('おなじ なかまの、かんじと えを そろえよう'));
      const table = el('div', `card-table pairs-${items.length}`);
      let open: Card[] = [];
      let found = 0;

      function make(item: Kanji, side: 'kanji' | 'picture'): Card {
        const front =
          side === 'kanji'
            ? `<span class="kanji" style="--letters:${item.word.length}">${item.word}</span>`
            : `<span class="card-picture">${item.picture}</span><small>${item.reading}</small>`;
        const node = button('card', FACE_DOWN, `<i class="card-back"></i><span class="card-front">${front}</span>`);
        const card = { item, node };
        onRelease(node, stage.signal, () => flip(card, side === 'kanji' ? item.word : item.reading));
        return card;
      }

      function flip(card: Card, name: string): void {
        if (open.length >= 2 || card.node.classList.contains('is-open')) return;
        card.node.classList.add('is-open');
        card.node.setAttribute('aria-label', name);
        sound.flip();
        say(ja(card.item.reading));
        open.push(card);
        const [first, second] = open;
        if (!first || !second) return;
        if (first.item === second.item) {
          open = [];
          found += 1;
          for (const { node } of [first, second]) node.classList.add('is-found');
          sound.step(found + 1);
          if (found === items.length) stage.solve(centerOf(table), ja(card.item.reading));
          return;
        }
        after(PEEK_MS, stage.signal, () => {
          open = [];
          stage.miss();
          for (const { node } of [first, second]) {
            node.classList.remove('is-open');
            node.setAttribute('aria-label', FACE_DOWN);
          }
        });
      }

      const cards = shuffle(items.flatMap((item) => [make(item, 'kanji'), make(item, 'picture')]));
      table.append(...cards.map((card) => card.node));
      stage.board.append(table);
    },
  };
}

export const kanjiCardsGame: Game = {
  id: 'kanji-cards',
  title: 'かんじカード',
  planet: 'kokugo',
  icon: '<span class="icon-cards"><i>木</i><i>🌳</i></span>',
  steps: ['3くみ', '4くみ', '6くみ', '2年の かんじ'],
  rounds(step) {
    const count = PAIRS[step]!;
    // その段階で新しく習う字を出やすくする。
    const items = weightedSample(cardPool(step), count * 2, (item) => (kanjiLevels[step]!.includes(item) ? 3 : 1));
    return [round(items.slice(0, count)), round(items.slice(count))];
  },
};
