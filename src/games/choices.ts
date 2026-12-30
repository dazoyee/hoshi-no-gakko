import { button, centerOf, el } from '../lib/dom';
import { onRelease } from '../lib/press';
import type { Speech } from '../lib/voice';
import type { Stage } from './game';

export interface Choice {
  markup: string;
  /** 読み上げ支援に渡す名前。 */
  name: string;
  right: boolean;
}

/** 相棒のせりふ。 */
export interface Line {
  text: string;
  speeches: readonly Speech[];
}

interface Options {
  className?: string;
  praise?: readonly Speech[];
  /** 1 回目の間違いのあとに、考え方を見せる。 */
  hint: (choice: Choice) => Line;
  /** 2 回目の間違いのあとに、正しい答えを見せる。 */
  teach: () => Line;
  onSolve?: () => void;
}

/** ヒントを見てもう一度考える回数。これを過ぎたら答えを見せて、消去法で当てることがないようにする。 */
const TRIES = 2;

/** 選択肢を並べる。1 回目の間違いではヒントを、2 回目では答えを見せる。 */
export function showChoices(stage: Stage, choices: readonly Choice[], options: Options): void {
  const { className = '', praise = [], hint, teach, onSolve } = options;
  const list = el('div', `choices ${className}`);
  let tries = 0;
  let solved = false;
  const nodes = choices.map((choice) => {
    const node = button('key choice', choice.name, `<span>${choice.markup}</span>`);
    onRelease(node, stage.signal, () => {
      if (solved || node.disabled || stage.controls.inert) return;
      if (choice.right) {
        solved = true;
        list.inert = true;
        node.classList.remove('is-answer');
        node.classList.add('is-right');
        onSolve?.();
        stage.solve(centerOf(node), ...praise);
        return;
      }
      tries += 1;
      node.disabled = true;
      stage.wrong(node, () => {
        const { text, speeches } = tries < TRIES ? hint(choice) : teach();
        stage.ask(text, ...speeches);
        if (tries < TRIES) return;
        choices.forEach(({ right }, i) => {
          if (right) nodes[i]!.classList.add('is-answer');
          else nodes[i]!.disabled = true;
        });
      });
    });
    return node;
  });
  list.append(...nodes);
  stage.controls.append(list);
}
