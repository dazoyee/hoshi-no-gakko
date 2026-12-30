import { friendArt, friendAt, type Mood } from '../art/friends';
import { backIcon, rocketArt, speakerIcon, starIcon } from '../art/icons';
import type { Stage } from '../games/game';
import type { Turn } from '../games/journey';
import type { Screen } from '../lib/app';
import { button, centerOf, el, replay, type Point } from '../lib/dom';
import { starBurst } from '../lib/effects';
import { player } from '../lib/player';
import { playtime } from '../lib/playtime';
import { onRelease } from '../lib/press';
import { pick } from '../lib/random';
import { sound } from '../lib/sound';
import { after } from '../lib/time';
import { ja, say, type Speech } from '../lib/voice';
import { keepAwake } from '../lib/wake-lock';

const NEXT_MS = 1900;
/** 知らせることがあるときは、読む時間を長めに取る。 */
const NEWS_MS = 2700;
/** 間違えたことを見せて、続けて押せないようにする時間。 */
const WRONG_MS = 1400;
const PRAISE = ['せいかい！', 'すごい！', 'やったね！', 'ばっちり！'];

/** 問題を順に出す画面の、遊び方ごとの違い。 */
export interface Course<T extends Turn> {
  label: string;
  /** 終わりまでの問題の数。間違えた問題が後ろに加わると増える。 */
  length: () => number;
  turn: (index: number) => T;
  /** 1 問解き終えるたびに記録する。返した言葉は、ほめ言葉の代わりに見せる。 */
  answer: (turn: T, clean: boolean) => string | undefined;
  /** 遊んでいるあいだに集めた星の数。なければ出さない。 */
  stars?: () => number;
  back: (at: Point) => void;
  end: (at: Point) => void;
}

/** 問題を 1 つずつ出し、ぜんぶ終わったら course.end を呼ぶ。 */
export function runScreen<T extends Turn>(course: Course<T>): Screen {
  return (signal) => {
    const screen = el('main', 'play');
    screen.setAttribute('aria-label', course.label);
    const partner = friendAt(player.progress.partner);

    const back = button('round-button back', 'もどる', backIcon);
    onRelease(back, signal, course.back);
    const track = el('div', 'track', `<i class="track-line"></i><i class="track-goal"></i><i class="rocket">${rocketArt}</i>`);
    const bar = el('header', 'bar');
    bar.append(back, track);
    const tally = el('p', 'tally', `${starIcon}<b>0</b>`);
    if (course.stars) bar.append(tally);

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
    const tell = (text: string, ...next: Speech[]) => {
      line.textContent = text;
      speeches = next;
      say(...next);
    };
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', 'すすみぐあい');

    function start(index: number): void {
      track.style.setProperty('--progress', String(index / course.length()));
      track.setAttribute('aria-valuemax', String(course.length()));
      track.setAttribute('aria-valuenow', String(index));
      if (index >= course.length()) {
        course.end(centerOf(track));
        return;
      }
      const turn = course.turn(index);
      const { round, retry } = turn;
      screen.className = `play planet-${turn.game.planet}`;
      screen.dataset.game = turn.game.id;
      const controller = new AbortController();
      const stop = () => controller.abort();
      signal.addEventListener('abort', stop, { once: true });
      const clear = () => {
        board.replaceChildren();
        controls.replaceChildren();
        controls.inert = false;
      };
      clear();
      setMood('normal');

      let misses = 0;
      let solved = false;
      let asked = false;
      const stage: Stage = {
        board,
        controls,
        signal: controller.signal,
        ask(text, ...next) {
          if (retry && !asked) tell(`もういちど！ ${text}`, ja('もういちど、ちょうせん'), ...next);
          else tell(text, ...next);
          asked = true;
        },
        miss(target) {
          if (solved) return;
          misses += 1;
          sound.wrong();
          setMood('sad');
          after(900, controller.signal, () => !solved && setMood('normal'));
          if (target) replay(target, 'is-shaking');
        },
        wrong(target, then) {
          if (solved) return;
          stage.miss(target);
          target.classList.add('is-wrong');
          controls.inert = true;
          line.textContent = 'おしい！ ちがうよ';
          // 効果音と重ならないよう、少し待ってから読み上げる。
          after(400, controller.signal, () => say(ja('ちがうよ')));
          after(WRONG_MS, controller.signal, () => {
            controls.inert = false;
            // もう押せない選択肢には、×印を残す。
            if (!target.matches(':disabled')) target.classList.remove('is-wrong');
            then();
          });
        },
        solve(at: Point, ...praise) {
          if (solved) return;
          solved = true;
          playtime.mark();
          const clean = misses <= (round.allowance ?? 0);
          const before = course.stars?.() ?? 0;
          const news = course.answer(turn, clean);
          const missed = !clean && round.kind !== 'play';
          if (missed) {
            // 自分の力で解けたときと、はっきり違う終わり方にする。
            sound.settled();
            setMood(misses >= 2 ? 'normal' : 'happy');
            line.textContent = retry ? 'だんだん わかって きたね' : 'あとで もういちど やってみよう';
          } else {
            sound.right();
            setMood('happy');
            starBurst(screen, at);
            line.textContent = misses === 0 ? pick(PRAISE) : 'できたね！';
          }
          speeches = praise;
          const stars = course.stars?.() ?? 0;
          if (stars > before) {
            tally.querySelector('b')!.textContent = String(stars);
            after(500, controller.signal, () => {
              replay(tally, 'is-earned');
              sound.star(Math.min(stars - 1, 4));
            });
          }
          if (news) {
            line.textContent = news;
            speeches = [...praise, ja(news.replace(/[「」]/g, ''))];
          }
          track.style.setProperty('--progress', String((index + 1) / course.length()));
          after(350, controller.signal, () => say(...speeches));
          after(news || missed ? NEWS_MS : NEXT_MS, controller.signal, () => {
            signal.removeEventListener('abort', stop);
            stop();
            start(index + 1);
          });
        },
      };

      const show = (draw: (stage: Stage) => void) => {
        clear();
        draw(stage);
        replay(board, 'is-entering');
        controls.hidden = controls.childElementCount === 0;
      };
      if (!turn.fresh || !round.learn) {
        show(round.mount);
        return;
      }
      const { learn } = round;
      show(() => {
        learn(stage);
        const done = button('key key-main got-it', 'おぼえた', '<span>おぼえた！</span>');
        onRelease(done, controller.signal, () => {
          sound.tap();
          show(round.mount);
        });
        controls.append(done);
      });
    }

    start(0);
    return screen;
  };
}
