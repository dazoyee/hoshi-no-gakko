import { chantOf, productAnswers, productLevels, productText, type Product } from '../content/multiplication';
import { el } from '../lib/dom';
import { weightedSample } from '../lib/random';
import { ja } from '../lib/voice';
import { showChoices } from './choices';
import { ROUNDS, type Game, type Round } from './game';

const COUNTS = ['ひとつ', 'ふたつ', 'みっつ', 'よっつ', 'いつつ', 'むっつ', 'ななつ', 'やっつ', 'ここのつ'];

/** a 個のまとまりを、b 段に並べた絵。 */
function groups({ a, b }: Product): string {
  const row = `<li>${'<i></i>'.repeat(a)}</li>`;
  return `<ol class="groups" style="--columns:${a};--rows:${b}">${row.repeat(b)}</ol>`;
}

const meaning = ({ a, b }: Product) => `${a}この まとまりが ${b}つ`;
const meaningSpeech = ({ a, b }: Product) => `${a}この まとまりが、${COUNTS[b - 1]}`;

function round(item: Product): Round {
  const text = productText(item);
  const chant = chantOf(item);
  return {
    kind: 'fact',
    key: text,
    learn(stage) {
      stage.ask(meaning(item), ja(`${meaningSpeech(item)}。${chant}`));
      stage.board.append(
        el('p', 'formula', `${text} ＝ <b class="is-filled">${item.answer}</b>`),
        el('div', 'counters', groups(item)),
        el('p', 'reveal', chant),
      );
    },
    mount(stage) {
      stage.ask('いくつに なる？', ja(`${item.a}、かける、${item.b}は？`));
      const formula = el('p', 'formula', `${text} ＝ <b>？</b>`);
      const counters = el('div', 'counters');
      stage.board.append(formula, counters);
      const fillIn = () => {
        const slot = formula.querySelector('b')!;
        slot.textContent = String(item.answer);
        slot.classList.add('is-filled');
        if (!stage.board.querySelector('.reveal')) stage.board.append(el('p', 'reveal', chant));
      };
      showChoices(
        stage,
        productAnswers(item).map((answer) => ({
          markup: String(answer),
          name: String(answer),
          right: answer === item.answer,
        })),
        {
          className: 'is-number',
          praise: [ja(chant)],
          hint() {
            counters.innerHTML = groups(item);
            return { text: meaning(item), speeches: [ja(`${meaningSpeech(item)}。ぜんぶで いくつ？`)] };
          },
          teach() {
            fillIn();
            return { text: `こたえは ${item.answer} だよ`, speeches: [ja(chant)] };
          },
          onSolve: fillIn,
        },
      );
    },
  };
}

export const multiplicationGame: Game = {
  id: 'multiplication',
  title: 'かけざん',
  planet: 'sansu',
  icon: '<span class="icon-sum">2<b>×</b>3</span>',
  steps: ['2・5のだん', '3・4のだん', '6・7のだん', '8・9・1のだん'],
  rounds: (step, weigh) =>
    weightedSample(productLevels[step]!, ROUNDS, (item) => weigh(productText(item))).map(round),
  facts: (step) => productLevels[step]!.map(productText),
  recall(key) {
    const item = productLevels.flat().find((candidate) => productText(candidate) === key);
    return item && round(item);
  },
  after: ['addition', 'subtraction'],
};
