import { friendArt, friendAt } from '../art/friends';
import { eggArt, starIcon } from '../art/icons';
import type { Screen } from '../lib/app';
import { button, centerOf, el } from '../lib/dom';
import { confetti, starBurst } from '../lib/effects';
import { player } from '../lib/player';
import { onRelease } from '../lib/press';
import { canMeetFriend, STARS_PER_FRIEND, starsTowardFriend } from '../lib/progress';
import { range } from '../lib/random';
import { sound } from '../lib/sound';
import { after } from '../lib/time';
import { ja, say } from '../lib/voice';

interface Reward {
  label: string;
  /** もらった星の数と、もらえる星の数。 */
  earned: number;
  total: number;
  message: string;
  speech: string;
  buttons: (signal: AbortSignal) => HTMLButtonElement[];
}

/** もらった星を見せる。星がたまっていれば、新しい仲間に会える。 */
export function rewardScreen({ label, earned, total, message, speech, buttons }: Reward): Screen {
  return (signal) => {
    const screen = el('main', 'result night');
    screen.setAttribute('aria-label', label);
    const stars = el('div', `result-stars ${total > 3 ? 'is-many' : ''}`);
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', `ほし ${earned}こ`);
    for (const i of range(0, total - 1)) stars.append(el('i', i < earned ? 'is-earned' : '', starIcon));
    const hero = el('div', 'result-friend', friendArt(friendAt(player.progress.partner), 'happy'));
    const title = el('h1', 'result-message', message);
    const gauge = el('div', 'gauge');
    const actions = el('div', 'result-actions');
    screen.append(stars, hero, title, gauge, actions);

    const showGauge = () => {
      const have = Math.min(STARS_PER_FRIEND, starsTowardFriend(player.progress));
      const marks = range(0, STARS_PER_FRIEND - 1).map((i) => `<i class="${i < have ? 'is-on' : ''}">${starIcon}</i>`);
      gauge.innerHTML = `<span>つぎの なかままで</span><span class="gauge-stars">${marks.join('')}</span>`;
    };

    /** 会える仲間がいるあいだは、たまごを出す。 */
    const showActions = () => {
      if (!canMeetFriend(player.progress)) {
        actions.replaceChildren(...buttons(signal));
        return;
      }
      const open = button('egg', 'あたらしい なかまに あう', `${eggArt}<span>あたらしい なかまが きたよ！</span>`);
      onRelease(open, signal, meet);
      actions.replaceChildren(open);
    };

    const meet = () => {
      const index = player.progress.friends;
      const friend = friendAt(index);
      player.update({ ...player.progress, friends: index + 1 });
      hero.innerHTML = friendArt(friend, 'happy');
      hero.classList.add('is-new');
      title.textContent = `${friend.name}が なかまに なった！`;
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
        title.textContent = `${friend.name}と いっしょに いこう！`;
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
      if (earned === total) confetti(screen);
      say(ja(speech));
    });
    showActions();
    return screen;
  };
}
