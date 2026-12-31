import { friendArt, friendAt } from '../art/friends';
import { bookIcon, endlessIcon, starIcon } from '../art/icons';
import { planetArt } from '../art/planets';
import { planets } from '../games';
import { go, type Screen } from '../lib/app';
import { button, el, replay } from '../lib/dom';
import { isInstalled } from '../lib/install';
import { player } from '../lib/player';
import { onHold, onRelease } from '../lib/press';
import { changeSetting, settings } from '../lib/settings';
import { sound } from '../lib/sound';
import { applyUpdate } from '../lib/update';
import { ja, say } from '../lib/voice';
import { endlessScreen } from './endless';
import { createParentDialog } from './parent';
import { planetScreen } from './planet';
import { zukanScreen } from './zukan';

const HOLD_MS = 1200;

/** ホーム画面に追加する前に遊ぶと星を引き継げないため、遊び始める前に保護者へ知らせる。 */
function installNotice(open: () => void, signal: AbortSignal): HTMLElement {
  const notice = el(
    'aside',
    'install-notice for-parent',
    '<p><b>おうちの方へ</b>遊び始める前に、ホーム画面に追加してください。集めた星が消えにくくなります。</p>',
  );
  const how = button('notice-how', '追加のしかたを見る', '追加のしかた');
  const close = button('notice-close', 'この案内を閉じる', '閉じる');
  onRelease(how, signal, open);
  onRelease(close, signal, () => {
    changeSetting('installNotice', false);
    notice.remove();
  });
  notice.append(how, close);
  return notice;
}

export const homeScreen: Screen = (signal) => {
  const screen = el('main', 'home night');
  screen.setAttribute('aria-label', 'ほしの がっこう');
  const dialog = createParentDialog(signal, () => go(homeScreen));
  dialog.addEventListener('close', applyUpdate, { signal });

  const parent = button('parent-button for-parent', 'おうちの方へ（長押しで開く）', '<span>おうちのひと</span>');
  onHold(parent, HOLD_MS, signal, () => dialog.showModal());
  const header = el('header', 'home-header', '<h1>ほしの がっこう</h1>');
  header.append(parent);

  const space = el('div', 'space');
  for (const planet of planets) {
    const node = button('planet-button', `${planet.title}の ほし`, `${planetArt[planet.id]}<b>${planet.title}</b>`);
    node.classList.add(`planet-${planet.id}`);
    onRelease(node, signal, (at) => {
      sound.whoosh();
      go(planetScreen(planet.id), at);
    });
    space.append(node);
  }

  const endless = button('key key-main endless-all', 'ずっと あそぶ', `${endlessIcon}<span>ずっと あそぶ</span>`);
  onRelease(endless, signal, (at) => {
    sound.whoosh();
    go(endlessScreen(null), at);
  });

  const partner = friendAt(player.progress.partner);
  const buddy = button('home-buddy', partner.name, friendArt(partner));
  onRelease(buddy, signal, () => {
    sound.tap();
    buddy.innerHTML = friendArt(partner, 'happy');
    replay(buddy, 'is-jumping');
    say(ja(`${partner.name}だよ。どの ほしに いく？`));
  });
  const count = el('p', 'star-count', `${starIcon}<b>${player.progress.stars}</b>`);
  count.setAttribute('aria-label', `あつめた ほし ${player.progress.stars}こ`);
  const zukan = button(
    'key zukan-button',
    'ほしのこ ずかん',
    `${bookIcon}<span>ずかん<small>なかま ${player.progress.friends}</small></span>`,
  );
  onRelease(zukan, signal, (at) => go(zukanScreen, at));
  const ground = el('footer', 'ground');
  ground.append(count, buddy, zukan);

  screen.append(header);
  if (settings.installNotice && !isInstalled()) screen.append(installNotice(() => dialog.showModal(), signal));
  screen.append(space, endless, ground, dialog);
  return screen;
};
