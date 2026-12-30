import { shapeArt } from '../art/shapes';
import { itemsFor, ruleLevels, type Item, type Rule } from '../content/sorting';
import { button, centerOf, el } from '../lib/dom';
import { isCalm } from '../lib/effects';
import { onRelease } from '../lib/press';
import { sample } from '../lib/random';
import { sound } from '../lib/sound';
import { after } from '../lib/time';
import { ja } from '../lib/voice';
import type { Game, Round } from './game';

const COUNT = 6;
/** 間違えたあと、正しい答えを見せておく時間。 */
const EXPLAIN_MS = 2600;

/**
 * 流れてくる物が条件に合うかを見て、「はい」と「いいえ」に分ける。
 * 2 択では間違えた時点で答えが分かるので、間違えた物は列の後ろに回して、もう一度考えてもらう。
 */
function round(rule: Rule): Round {
  return {
    kind: 'play',
    key: `もし ${rule.condition}`,
    allowance: 1,
    mount(stage) {
      const queue: { item: Item; misses: number }[] = itemsFor(rule, COUNT).map((item) => ({ item, misses: 0 }));
      const ask = () =>
        stage.ask('あてはまるかな？', ja(`もし、${rule.condition} なら、はい。ちがう なら、いいえ`));
      ask();
      const holder = el('div', 'belt-item');
      holder.setAttribute('role', 'img');
      const pips = el('ol', 'pips');
      pips.append(...queue.map(() => el('li')));
      const belt = el('div', 'belt');
      belt.append(
        el('p', `gate ${rule.condition.length > 9 ? 'is-long' : ''}`, `<small>もし</small><b>${rule.condition}</b><small>なら 「はい」</small>`),
        holder,
        pips,
      );
      stage.board.append(belt);
      const buttons = el('div', 'yes-no');

      let done = 0;
      let busy = false;
      const show = () => {
        busy = false;
        const { item, misses } = queue[0]!;
        // 同じ物で 2 回間違えたら、正しい方のボタンを目立たせる。
        const right = buttons.children[rule.test(item) ? 0 : 1];
        for (const node of buttons.children) node.classList.toggle('is-answer', misses >= 2 && node === right);
        holder.innerHTML = shapeArt(item);
        holder.setAttribute('aria-label', `${item.color}の ${item.shape}`);
        if (isCalm()) return;
        holder.animate(
          [
            { translate: '0 -50%', opacity: 0 },
            { translate: '0 0', opacity: 1 },
          ],
          { duration: 220, easing: 'ease-out' },
        );
      };

      const explain = (yes: boolean, node: HTMLElement) => {
        const current = queue.shift()!;
        const { color, shape } = current.item;
        const answer = yes ? 'いいえ' : 'はい';
        queue.push({ ...current, misses: current.misses + 1 });
        stage.wrong(node, () => {
          stage.ask(`${color}の ${shape}は 「${answer}」だよ`, ja(`${color}の ${shape}は、${answer}、だよ`));
          after(EXPLAIN_MS, stage.signal, () => {
            ask();
            show();
          });
        });
      };

      const answer = (yes: boolean, node: HTMLElement) => {
        if (busy) return;
        busy = true;
        if (rule.test(queue[0]!.item) !== yes) {
          explain(yes, node);
          return;
        }
        queue.shift();
        sound.step(done);
        pips.children[done]!.classList.add('is-done');
        done += 1;
        if (queue.length === 0) {
          stage.solve(centerOf(holder), ja('ぜんぶ わけたね'));
          return;
        }
        holder
          .animate([{ translate: '0 0' }, { translate: `${yes ? '-120%' : '120%'} 90%`, scale: 0.3, opacity: 0 }], {
            duration: isCalm() ? 60 : 240,
            easing: 'ease-in',
          })
          .finished.then(show, show);
      };

      for (const yes of [true, false]) {
        const label = yes ? 'はい' : 'いいえ';
        const node = button(`key ${yes ? 'key-yes' : 'key-no'}`, label, `<span>${label}</span>`);
        onRelease(node, stage.signal, () => answer(yes, node));
        buttons.append(node);
      }
      stage.controls.append(buttons);
      show();
    },
  };
}

export const sortingGame: Game = {
  id: 'sorting',
  title: 'もしも わけ',
  planet: 'meirei',
  icon: `<span class="icon-sort">${shapeArt({ color: 'あか', shape: 'まる' })}<b>？</b></span>`,
  steps: ['ひとつ', 'じゃない', 'ふたつ', 'ふたつと ない'],
  rounds: (step) => sample(ruleLevels[step]!, 3).map(round),
};
