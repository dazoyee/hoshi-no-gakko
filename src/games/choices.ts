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

interface Options {
  className?: string;
  praise?: readonly Speech[];
  onMiss?: (choice: Choice) => void;
  onSolve?: () => void;
}

/** 選択肢を並べる。間違えた選択肢は消えて、残りから選び直せる。 */
export function showChoices(stage: Stage, choices: readonly Choice[], options: Options = {}): void {
  const { className = '', praise = [], onMiss, onSolve } = options;
  const list = el('div', `choices ${className}`);
  for (const choice of choices) {
    const node = button('key choice', choice.name, `<span>${choice.markup}</span>`);
    onRelease(node, stage.signal, () => {
      if (list.inert || node.disabled) return;
      if (choice.right) {
        list.inert = true;
        node.classList.add('is-right');
        onSolve?.();
        stage.solve(centerOf(node), ...praise);
      } else {
        node.disabled = true;
        stage.miss(node);
        onMiss?.(choice);
      }
    });
    list.append(node);
  }
  stage.controls.append(list);
}
