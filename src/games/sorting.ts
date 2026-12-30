import { COLORS, itemsFor, ruleLevels, type Item, type Rule, type ShapeName } from '../content/sorting';
import { button, centerOf, el } from '../lib/dom';
import { calm } from '../lib/effects';
import { onRelease } from '../lib/press';
import { sample } from '../lib/random';
import { sound } from '../lib/sound';
import { ja } from '../lib/voice';
import type { Game, Round } from './game';

const COUNT = 6;
const PATHS: Record<ShapeName, string> = {
  まる: 'M50 12a38 38 0 1 1 0 76a38 38 0 1 1 0-76Z',
  さんかく: 'M50 14L90 84H10Z',
  しかく: 'M16 16H84V84H16Z',
};

const itemArt = ({ color, shape }: Item) => `
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="${PATHS[shape]}" fill="${COLORS[color]}" stroke="#23264f" stroke-width="6" stroke-linejoin="round"/>
    <g fill="#23264f"><circle cx="40" cy="58" r="5"/><circle cx="60" cy="58" r="5"/></g>
    <path d="M44 68Q50 74 56 68" fill="none" stroke="#23264f" stroke-width="4" stroke-linecap="round"/>
  </svg>`;

/** 流れてくる物が条件に合うかを見て、「はい」と「いいえ」に分ける。 */
function round(rule: Rule): Round {
  return {
    key: `もし ${rule.condition}`,
    allowance: 1,
    mount(stage) {
      const items = itemsFor(rule, COUNT);
      stage.ask('あてはまるかな？', ja(`もし、${rule.condition} なら、はい。ちがう なら、いいえ`));
      const holder = el('div', 'belt-item');
      holder.setAttribute('role', 'img');
      const pips = el('ol', 'pips');
      pips.append(...items.map(() => el('li')));
      const belt = el('div', 'belt');
      belt.append(
        el('p', 'gate', `<small>もし</small><b>${rule.condition}</b><small>なら 「はい」</small>`),
        holder,
        pips,
      );
      stage.board.append(belt);

      let index = 0;
      let busy = false;
      const show = () => {
        busy = false;
        const item = items[index]!;
        holder.innerHTML = itemArt(item);
        holder.setAttribute('aria-label', `${item.color}の ${item.shape}`);
        if (calm.matches) return;
        holder.animate(
          [
            { translate: '0 -50%', opacity: 0 },
            { translate: '0 0', opacity: 1 },
          ],
          { duration: 220, easing: 'ease-out' },
        );
      };
      const answer = (yes: boolean, node: HTMLElement) => {
        if (busy) return;
        if (rule.test(items[index]!) !== yes) {
          stage.miss(node);
          return;
        }
        busy = true;
        sound.step(index);
        pips.children[index]!.classList.add('is-done');
        index += 1;
        if (index === items.length) {
          stage.solve(centerOf(holder), ja('ぜんぶ わけたね'));
          return;
        }
        holder
          .animate([{ translate: '0 0' }, { translate: `${yes ? '-120%' : '120%'} 90%`, scale: 0.3, opacity: 0 }], {
            duration: calm.matches ? 60 : 240,
            easing: 'ease-in',
          })
          .finished.then(show, show);
      };

      const buttons = el('div', 'yes-no');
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
  icon: `<span class="icon-sort">${itemArt({ color: 'あか', shape: 'まる' })}<b>？</b></span>`,
  levels: ['ひとつ', 'じゃない', 'ふたつ'],
  rounds: (level) => sample(ruleLevels[level], 3).map(round),
};
