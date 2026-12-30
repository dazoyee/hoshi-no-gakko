import { friendArt, friendAt, friendShadow } from '../art/friends';
import { backIcon } from '../art/icons';
import { go, type Screen } from '../lib/app';
import { button, centerOf, el, replay } from '../lib/dom';
import { starBurst } from '../lib/effects';
import { player } from '../lib/player';
import { onRelease } from '../lib/press';
import { range } from '../lib/random';
import { sound } from '../lib/sound';
import { ja, say } from '../lib/voice';
import { homeScreen } from './home';

/** まだ会っていない仲間の影を、少なくともこの数だけ見せて、続きがあることを伝える。 */
const SHADOWS = 3;
/** 仲間が少ないあいだも、図鑑がさびしくならないように並べる数。 */
const FEWEST = 24;

/** 仲間になった「ほしのこ」を見て、相棒を選ぶ。 */
export const zukanScreen: Screen = (signal) => {
  const screen = el('main', 'zukan');
  screen.setAttribute('aria-label', 'ほしのこ ずかん');
  const back = button('round-button back', 'もどる', backIcon);
  onRelease(back, signal, (at) => go(homeScreen, at));
  const bar = el('header', 'bar');
  bar.append(back, el('h1', '', 'ほしのこ ずかん'));
  const note = el('p', 'zukan-note', 'さわると あいぼうに なるよ');

  const list = el('div', 'friend-list scroll');
  const total = Math.max(FEWEST, player.progress.friends + SHADOWS);
  const nodes = range(0, total - 1).map((index) => {
    const friend = friendAt(index);
    if (index >= player.progress.friends) {
      const node = el('div', 'friend-card is-unknown', `${friendShadow(friend)}<b>？？？</b>`);
      node.setAttribute('role', 'img');
      node.setAttribute('aria-label', 'まだ あっていない なかま');
      return node;
    }
    const node = button('friend-card', friend.name, `${friendArt(friend)}<b>${friend.name}</b>`);
    // 一覧を指でスクロールできるよう、離したときの click で選ぶ。
    node.addEventListener(
      'click',
      () => {
        player.update({ ...player.progress, partner: index });
        sound.step(4);
        say(ja(`${friend.name}と、いっしょに いこう`));
        starBurst(screen, centerOf(node));
        replay(node, 'is-jumping');
        mark();
      },
      { signal },
    );
    return node;
  });
  const mark = () =>
    nodes.forEach((node, index) => {
      const chosen = index === player.progress.partner;
      node.classList.toggle('is-partner', chosen);
      if (index < player.progress.friends) node.setAttribute('aria-pressed', String(chosen));
    });
  mark();
  list.append(...nodes);
  screen.append(bar, note, list);
  return screen;
};
