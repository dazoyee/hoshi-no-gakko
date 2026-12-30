import type { Game } from '../games/game';
import { createJourney, SECTION, type Journey } from '../games/journey';
import { go, type Screen } from '../lib/app';
import { button, type Point } from '../lib/dom';
import { player } from '../lib/player';
import { playtime } from '../lib/playtime';
import { onRelease } from '../lib/press';
import { applyHalfStar } from '../lib/progress';
import { settings } from '../lib/settings';
import { homeScreen } from './home';
import { planetScreen } from './planet';
import { rewardScreen } from './reward';
import { runScreen } from './run';

/** ひとやすみまでにもらえる星の数。自分の力で 2 問できるごとに 1 つ増える。 */
const STARS = SECTION / 2;

/** 終わりを決めずに続ける遊び。target がなければ、4 つの星の遊びを混ぜる。 */
export function endlessScreen(target: Game | null): Screen {
  return sectionScreen(createJourney(target, settings.beyond), target);
}

const leave = (target: Game | null) => (at: Point) => go(target ? planetScreen(target.planet) : homeScreen, at);

/** ひとやすみまでの 10 問。いつやめても、集めた星は残る。 */
function sectionScreen(journey: Journey, target: Game | null): Screen {
  return (signal) => {
    let stars = 0;
    return runScreen({
      label: target ? `ずっと ${target.title}` : 'ずっと あそぶ',
      length: () => SECTION,
      turn: () => journey.next(player.progress),
      answer(turn, clean) {
        const { progress, news } = journey.answer(player.progress, turn, clean);
        const counted = clean ? applyHalfStar(progress) : { progress, earned: false };
        if (counted.earned) stars += 1;
        player.update(counted.progress);
        return news;
      },
      stars: () => stars,
      back: leave(target),
      end(at) {
        // 間違いが多くても、10 問やりとげたら必ず 1 つはもらえる。
        if (stars === 0) {
          stars = 1;
          player.update({ ...player.progress, stars: player.progress.stars + 1 });
        }
        go(restScreen(journey, target, stars), at);
      },
    })(signal);
  };
}

/** 続けるか、おわるかを選ぶ。勝手に次へは進まない。 */
function restScreen(journey: Journey, target: Game | null, earned: number): Screen {
  const enough = playtime.isEnough();
  const message = enough ? 'きょうは たくさん がんばったね。 また あした！' : `${SECTION}もん できたね！`;
  return rewardScreen({
    label: 'ひとやすみ',
    earned: Math.min(earned, STARS),
    total: STARS,
    message,
    speech: enough ? message : `${message} ほしを ${earned}こ もらったよ。ひとやすみ しよう`,
    buttons(signal) {
      const more = button('key', 'つづける', '<span>つづける</span>');
      onRelease(more, signal, (at) => go(sectionScreen(journey, target), at));
      const close = button('key', 'おわる', '<span>おわる</span>');
      onRelease(close, signal, leave(target));
      return enough ? [close, more] : [more, close];
    },
  });
}
