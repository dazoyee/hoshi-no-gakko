import { answersFor, problemsFor, speechOf, textOf, type Problem } from '../content/arithmetic';
import { el } from '../lib/dom';
import { ja } from '../lib/voice';
import type { Level } from '../lib/progress';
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

/** 10 の棒と 1 の粒で数を表す。引く分は薄くする。 */
function placeBlocks({ terms }: Problem): string {
  const blocks = (value: number, gone: number) => {
    const part = (count: number, faded: number, name: string) =>
      Array.from({ length: count }, (_, i) => `<i class="${name}${i >= count - faded ? ' gone' : ''}"></i>`).join('');
    const bars = part(Math.floor(value / 10), Math.floor(gone / 10), 'bar');
    return `<div class="blocks">${bars}<span>${part(value % 10, gone % 10, 'cube')}</span></div>`;
  };
  const [first = 0, second = 0] = terms;
  return second < 0 ? blocks(first, -second) : blocks(first, 0) + blocks(second, 0);
}

/** 数の絵。hinted のときは、10 のまとまりを使った考え方まで見せる。 */
function picture(problem: Problem, level: Level, hinted: boolean): string {
  const { terms, answer } = problem;
  if (terms.some((term) => Math.abs(term) > 18)) return hinted ? placeBlocks(problem) : '';
  if (level === 2 && !hinted) return '';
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

function hintFor({ terms, answer }: Problem, level: Level): string {
  if (level === 1) return terms[1]! > 0 ? '10の まとまりを つくろう' : '10から とって みよう';
  if (level === 2) return 'えを みて かんがえよう';
  return answer <= 10 ? 'まるを かぞえて みよう' : 'もういちど';
}

function round(problem: Problem, level: Level): Round {
  return {
    key: textOf(problem),
    mount(stage) {
      stage.ask('いくつに なる？', ja(`${speechOf(problem)}は？`));
      const text = textOf(problem);
      const formula = el('p', 'formula', `${text} ＝ <b>？</b>`);
      const counters = el('div', 'counters', picture(problem, level, false));
      stage.board.append(formula, counters);
      let hinted = false;
      showChoices(
        stage,
        answersFor(problem).map((answer) => ({
          markup: String(answer),
          name: String(answer),
          right: answer === problem.answer,
        })),
        {
          className: 'is-number',
          praise: [ja(`${speechOf(problem)}は、${problem.answer}`)],
          onMiss() {
            if (hinted) return;
            hinted = true;
            const hint = hintFor(problem, level);
            stage.ask(hint, ja(hint));
            counters.innerHTML = picture(problem, level, true);
          },
          onSolve() {
            const slot = formula.querySelector('b')!;
            slot.textContent = String(problem.answer);
            slot.classList.add('is-filled');
          },
        },
      );
    },
  };
}

const game = (kind: 'add' | 'subtract', fields: Pick<Game, 'id' | 'title' | 'icon' | 'levels'>): Game => ({
  ...fields,
  planet: 'sansu',
  rounds: (level, weigh) => problemsFor(kind, level, ROUNDS, weigh).map((item) => round(item, level)),
});

export const additionGame = game('add', {
  id: 'addition',
  title: 'たしざん',
  icon: '<span class="icon-sum">2<b>＋</b>3</span>',
  levels: ['10まで', 'くりあがり', 'いろいろ'],
});

export const subtractionGame = game('subtract', {
  id: 'subtraction',
  title: 'ひきざん',
  icon: '<span class="icon-sum">5<b>－</b>2</span>',
  levels: ['10まで', 'くりさがり', 'いろいろ'],
});
