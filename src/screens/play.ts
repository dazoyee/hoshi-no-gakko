import { friendArt, friends, type Mood } from '../art/friends';
import { backIcon, rocketArt, speakerIcon } from '../art/icons';
import type { Game, Stage } from '../games/game';
import { go, type Screen } from '../lib/app';
import { button, centerOf, el, replay, type Point } from '../lib/dom';
import { starBurst } from '../lib/effects';
import { player } from '../lib/player';
import { onRelease } from '../lib/press';
import { weightOf, type Level, type RoundResult } from '../lib/progress';
import { pick } from '../lib/random';
import { sound } from '../lib/sound';
import { after } from '../lib/time';
import { say, type Speech } from '../lib/voice';
import { keepAwake } from '../lib/wake-lock';
import { planetScreen } from './planet';
import { resultScreen } from './result';

const NEXT_MS = 1900;
const PRAISE = ['せいかい！', 'すごい！', 'やったね！', 'ばっちり！'];

/** 1 回分の遊び。問題を順に出し、ぜんぶ終わったら結果の画面へ進む。 */
export function playScreen(game: Game, level: Level): Screen {
  return (signal) => {
    const screen = el('main', `play planet-${game.planet}`);
    screen.setAttribute('aria-label', game.title);
    const partner = friends[player.progress.partner]!;

    const back = button('round-button back', 'もどる', backIcon);
    onRelease(back, signal, (at) => go(planetScreen(game.planet), at));
    const track = el('div', 'track', `<i class="track-line"></i><i class="track-goal"></i><i class="rocket">${rocketArt}</i>`);
    const bar = el('header', 'bar');
    bar.append(back, track);

    const buddy = el('div', 'buddy', friendArt(partner));
    const bubble = button('bubble', 'もういちど きく', `<span></span>${speakerIcon}`);
    const line = bubble.querySelector('span')!;
    const talk = el('div', 'talk');
    talk.append(buddy, bubble);

    const board = el('section', 'board');
    const controls = el('section', 'controls');
    screen.append(bar, talk, board, controls);
    keepAwake(screen, signal);

    let speeches: Speech[] = [];
    onRelease(bubble, signal, () => {
      sound.tap();
      say(...speeches);
    });
    const setMood = (mood: Mood) => {
      buddy.innerHTML = friendArt(partner, mood);
      buddy.dataset.mood = mood;
    };

    const rounds = game.rounds(level, weightOf(player.progress, game.id));
    const results: RoundResult[] = [];
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', 'すすみぐあい');
    track.setAttribute('aria-valuemax', String(rounds.length));

    function start(index: number): void {
      track.style.setProperty('--progress', String(index / rounds.length));
      track.setAttribute('aria-valuenow', String(index));
      const round = rounds[index];
      if (!round) {
        go(resultScreen(game, level, results), centerOf(track));
        return;
      }
      const controller = new AbortController();
      const stop = () => controller.abort();
      signal.addEventListener('abort', stop, { once: true });
      board.replaceChildren();
      controls.replaceChildren();
      setMood('normal');

      let misses = 0;
      let solved = false;
      const stage: Stage = {
        board,
        controls,
        signal: controller.signal,
        ask(text, ...next) {
          line.textContent = text;
          speeches = next;
          say(...next);
        },
        miss(target) {
          if (solved) return;
          misses += 1;
          sound.wrong();
          setMood('sad');
          after(900, controller.signal, () => !solved && setMood('normal'));
          if (target) replay(target, 'is-shaking');
        },
        solve(at: Point, ...praise) {
          if (solved) return;
          solved = true;
          const clean = misses <= (round.allowance ?? 0);
          results.push({ key: round.key, clean });
          sound.right();
          setMood('happy');
          starBurst(screen, at);
          line.textContent = misses === 0 ? pick(PRAISE) : 'できたね！';
          track.style.setProperty('--progress', String((index + 1) / rounds.length));
          speeches = praise;
          // 効果音と重ならないよう、少し待ってから読み上げる。
          after(350, controller.signal, () => say(...praise));
          after(NEXT_MS, controller.signal, () => {
            signal.removeEventListener('abort', stop);
            stop();
            start(index + 1);
          });
        },
      };
      round.mount(stage);
      replay(board, 'is-entering');
      controls.hidden = controls.childElementCount === 0;
    }

    start(0);
    return screen;
  };
}
