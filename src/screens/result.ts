import { friendArt, friends } from '../art/friends';
import { eggArt, starIcon } from '../art/icons';
import type { Game } from '../games/game';
import { go, type Screen } from '../lib/app';
import { button, centerOf, el } from '../lib/dom';
import { confetti, starBurst } from '../lib/effects';
import { player } from '../lib/player';
import { onRelease } from '../lib/press';
import {
  applyPlay,
  canMeetFriend,
  STARS_PER_FRIEND,
  starsTowardFriend,
  type Level,
  type RoundResult,
} from '../lib/progress';
import { sound } from '../lib/sound';
import { after } from '../lib/time';
import { ja, say } from '../lib/voice';
import { planetScreen } from './planet';
import { playScreen } from './play';

const MESSAGES = {
  1: 'さいごまで できたね！',
  2: 'いい ちょうし！',
  3: 'かんぺき！',
} as const;

/** もらった星を見せて記録する。星がたまっていれば、新しい仲間に会える。 */
export function resultScreen(game: Game, level: Level, results: readonly RoundResult[]): Screen {
  const { progress, earned } = applyPlay(player.progress, game.id, level, results);
  player.update(progress);

  return (signal) => {
    const screen = el('main', 'result night');
    screen.setAttribute('aria-label', 'けっか');
    const partner = friends[player.progress.partner]!;
    const stars = el('div', 'result-stars');
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', `ほし ${earned}こ`);
    for (let i = 0; i < 3; i++) stars.append(el('i', i < earned ? 'is-earned' : '', starIcon));
    const hero = el('div', 'result-friend', friendArt(partner, 'happy'));
    const message = el('h1', 'result-message', MESSAGES[earned]);
    const gauge = el('div', 'gauge');
    const actions = el('div', 'result-actions');
    screen.append(stars, hero, message, gauge, actions);

    const showGauge = () => {
      if (player.progress.friends >= friends.length) {
        gauge.textContent = 'なかまが ぜんいん そろったよ！';
        return;
      }
      const have = Math.min(STARS_PER_FRIEND, starsTowardFriend(player.progress));
      gauge.innerHTML = `<span>つぎの なかままで</span><span class="gauge-stars">${Array.from(
        { length: STARS_PER_FRIEND },
        (_, i) => `<i class="${i < have ? 'is-on' : ''}">${starIcon}</i>`,
      ).join('')}</span>`;
    };

    const showActions = () => {
      const again = button('key', 'もういちど', '<span>もういちど</span>');
      onRelease(again, signal, (at) => go(playScreen(game, level), at));
      const close = button('key', 'おわる', '<span>おわる</span>');
      onRelease(close, signal, (at) => go(planetScreen(game.planet), at));
      actions.replaceChildren(again, close);
      if (earned === 3 && level < 2) {
        const next = button('key key-main', 'つぎの むずかしさ', '<span>つぎの むずかしさ</span>');
        onRelease(next, signal, (at) => go(playScreen(game, (level + 1) as Level), at));
        actions.prepend(next);
      }
    };

    const meet = () => {
      const index = player.progress.friends;
      const friend = friends[index]!;
      player.update({ ...player.progress, friends: index + 1 });
      hero.innerHTML = friendArt(friend, 'happy');
      hero.classList.add('is-new');
      message.textContent = `${friend.name}が なかまに なった！`;
      stars.hidden = true;
      sound.friend();
      confetti(screen);
      starBurst(screen, centerOf(hero));
      say(ja(`${friend.name}が、なかまに なったよ`));
      showGauge();

      const join = button('key key-main', 'あいぼうに する', '<span>あいぼうに する</span>');
      onRelease(join, signal, () => {
        player.update({ ...player.progress, partner: index });
        sound.tap();
        message.textContent = `${friend.name}と いっしょに いこう！`;
        say(ja(`${friend.name}と、いっしょに いこう`));
        join.remove();
      });
      showActions();
      actions.prepend(join);
    };

    showGauge();
    [...stars.children].slice(0, earned).forEach((star, i) => {
      after(450 + i * 350, signal, () => {
        star.classList.add('is-shown');
        sound.star(i);
      });
    });
    after(450 + earned * 350, signal, () => {
      sound.cheer();
      if (earned === 3) confetti(screen);
      say(ja(`${MESSAGES[earned]} ほしを ${earned}こ もらったよ`));
    });

    if (canMeetFriend(player.progress, friends.length)) {
      const open = button('egg', 'あたらしい なかまに あう', `${eggArt}<span>あたらしい なかまが きたよ！</span>`);
      onRelease(open, signal, meet);
      actions.append(open);
    } else {
      showActions();
    }
    return screen;
  };
}
