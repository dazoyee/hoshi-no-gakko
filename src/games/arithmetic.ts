import { answersFor, findFact, problemsFor, speechOf, textOf, type Kind, type Problem } from '../content/arithmetic';
import { el } from '../lib/dom';
import { ja } from '../lib/voice';
import { showChoices } from './choices';
import { ROUNDS, type Game, type Round } from './game';

type Cell = 'a' | 'b' | 'c' | 'gone' | '';

/** 5 個ずつ 2 段の、10 のまとまりの箱。 */
function tenFrames(cells: readonly Cell[]): string {
  const frames = Math.max(1, Math.ceil(cells.length / 10));
  return Array.from({ length: frames }, (_, frame) => {
    const items = Array.from({ length: 10 }, (_, i) => `<i class="${cells[frame * 10 + i] || 'empty'}"></i>`);
    return `<div class="ten-frame">${items.join('')}</div>`;
  }).join('');
}

const fill = (cell: Cell, count: number): Cell[] => Array.from({ length: count }, () => cell);

/** 100 の板と 10 の棒と 1 の粒で数を表す。引く分は薄くし、粒が足りなければ棒を 1 本くずす。 */
function placeBlocks({ terms }: Problem): string {
  const blocks = (value: number, gone: number) => {
    const part = (count: number, faded: number, name: string, label = '') =>
      Array.from({ length: count }, (_, i) => `<i class="${name}${i >= count - faded ? ' gone' : ''}">${label}</i>`).join('');
    if (value % 100 === 0) return `<div class="blocks">${part(value / 100, gone / 100, 'plate', '100')}</div>`;
    const broken = value % 10 < gone % 10 ? 1 : 0;
    const bars = part(Math.floor(value / 10) - broken, Math.floor(gone / 10), 'bar');
    const cubes = part((value % 10) + broken * 10, gone % 10, 'cube');
    return `<div class="blocks">${bars}<span>${cubes}</span></div>`;
  };
  const [first = 0, second = 0] = terms;
  return second < 0 ? blocks(first, -second) : blocks(first, 0) + blocks(second, 0);
}

/** 数の絵。hinted のときは、10 のまとまりを使った考え方まで見せる。 */
function picture(problem: Problem, step: number, hinted: boolean): string {
  const { terms, answer } = problem;
  if (terms.some((term) => Math.abs(term) > 18)) return hinted ? placeBlocks(problem) : '';
  if (step >= 2 && !hinted) return '';
  const [a = 0, b = 0, c = 0] = terms;
  if (terms.every((term) => term > 0)) {
    const all = [...fill('a', a), ...fill('b', b), ...fill('c', c)];
    if (answer <= 10 || hinted) return tenFrames(all);
    return tenFrames([...fill('a', a), ...fill('', 10 - a), ...fill('b', b)]);
  }
  const added = Math.max(0, c);
  const gone = -b - Math.min(0, c);
  if (a <= 10) return tenFrames([...fill('a', a - gone), ...fill('gone', gone), ...fill('b', added)]);
  // 10 のまとまりから引いて、残りとばらを合わせる。
  return hinted
    ? tenFrames([...fill('a', 10 - gone), ...fill('gone', gone), ...fill('b', a - 10)])
    : tenFrames([...fill('a', 10), ...fill('b', a - 10)]);
}

function hintFor({ terms, answer }: Problem, step: number): string {
  if (step === 1) return terms[1]! > 0 ? '10の まとまりを つくろう' : '10から とって みよう';
  if (step >= 2) return 'えを みて かんがえよう';
  return answer <= 10 ? 'まるを かぞえて みよう' : 'もういちど';
}

function round(problem: Problem, step: number): Round {
  return {
    kind: step < 2 ? 'fact' : 'quiz',
    key: textOf(problem),
    mount(stage) {
      stage.ask('いくつに なる？', ja(`${speechOf(problem)}は？`));
      const text = textOf(problem);
      const formula = el('p', `formula ${text.length > 8 ? 'is-long' : ''}`, `${text} ＝ <b>？</b>`);
      const counters = el('div', 'counters', picture(problem, step, false));
      stage.board.append(formula, counters);
      const fillIn = () => {
        const slot = formula.querySelector('b')!;
        slot.textContent = String(problem.answer);
        slot.classList.add('is-filled');
      };
      const solution = ja(`${speechOf(problem)}は、${problem.answer}`);
      showChoices(
        stage,
        answersFor(problem).map((answer) => ({
          markup: String(answer),
          name: String(answer),
          right: answer === problem.answer,
        })),
        {
          className: 'is-number',
          praise: [solution],
          hint() {
            const hint = hintFor(problem, step);
            counters.innerHTML = picture(problem, step, true);
            return { text: hint, speeches: [ja(hint)] };
          },
          teach() {
            fillIn();
            return { text: `こたえは ${problem.answer} だよ`, speeches: [solution] };
          },
          onSolve: fillIn,
        },
      );
    },
  };
}

const game = (kind: Kind, fields: Pick<Game, 'id' | 'title' | 'icon' | 'steps'>): Game => ({
  ...fields,
  planet: 'sansu',
  rounds: (step, weigh) => problemsFor(kind, step, ROUNDS, weigh).map((item) => round(item, step)),
  recall(key) {
    const fact = findFact(kind, key);
    return fact && round(fact.item, fact.step);
  },
});

export const additionGame = game('add', {
  id: 'addition',
  title: 'たしざん',
  icon: '<span class="icon-sum">2<b>＋</b>3</span>',
  steps: ['10まで', 'くりあがり', 'いろいろ', '2けた', '3けた'],
});

export const subtractionGame = game('subtract', {
  id: 'subtraction',
  title: 'ひきざん',
  icon: '<span class="icon-sum">5<b>－</b>2</span>',
  steps: ['10まで', 'くりさがり', 'いろいろ', '2けた', '3けた'],
});
