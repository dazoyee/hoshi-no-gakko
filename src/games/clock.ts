import {
  addMinutes,
  handAngles,
  laterChoices,
  minuteSteps,
  passedSpeech,
  passedText,
  randomLater,
  randomTime,
  sameTime,
  timeChoices,
  timeSpeech,
  timeText,
  wrapHour,
  type Later,
  type Time,
} from '../content/clock';
import { arrowIcon } from '../art/icons';
import { button, centerOf, el, type Point } from '../lib/dom';
import { onRelease, onTouch } from '../lib/press';
import { range } from '../lib/random';
import { sound } from '../lib/sound';
import { ja } from '../lib/voice';
import { showChoices, type Choice, type Line } from './choices';
import { ROUNDS, type Game, type Round, type Stage } from './game';

function clockArt(): string {
  const at = (index: number, count: number, radius: number) => {
    const angle = (index / count) * Math.PI * 2;
    return { x: 100 + Math.sin(angle) * radius, y: 100 - Math.cos(angle) * radius };
  };
  const ticks = range(0, 59).map((i) => {
    const from = at(i, 60, i % 5 ? 85 : 82);
    const to = at(i, 60, 89);
    return `<path d="M${from.x.toFixed(1)} ${from.y.toFixed(1)}L${to.x.toFixed(1)} ${to.y.toFixed(1)}" stroke-width="${i % 5 ? 1.2 : 3}"/>`;
  });
  const numbers = range(1, 12).map((n) => {
    const { x, y } = at(n, 12, 69);
    return `<text x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}">${n}</text>`;
  });
  return `
    <svg class="clock-face" viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="96" fill="#fff" stroke="#23264f" stroke-width="6"/>
      <g stroke="#23264f" stroke-linecap="round">${ticks.join('')}</g>
      <g fill="#23264f" font-size="20" font-weight="900" text-anchor="middle">${numbers.join('')}</g>
      <g class="hand hand-minute"><path d="M100 108V28" stroke="#38a3ea" stroke-width="7" stroke-linecap="round"/></g>
      <g class="hand hand-hour"><path d="M100 106V56" stroke="#d9502f" stroke-width="11" stroke-linecap="round"/></g>
      <circle cx="100" cy="100" r="7" fill="#23264f"/>
    </svg>`;
}

function createClock(): { node: HTMLElement; show: (time: Time) => void } {
  const node = el('div', 'clock', clockArt());
  const hour = node.querySelector<SVGGElement>('.hand-hour')!;
  const minute = node.querySelector<SVGGElement>('.hand-minute')!;
  return {
    node,
    show(time) {
      const angles = handAngles(time);
      hour.setAttribute('transform', `rotate(${angles.hour} 100 100)`);
      minute.setAttribute('transform', `rotate(${angles.minute} 100 100)`);
    },
  };
}

const toChoice =
  (answer: Time) =>
  (time: Time): Choice => ({ markup: timeText(time), name: timeText(time), right: sameTime(time, answer) });

const line = (text: string): Line => ({ text, speeches: [ja(text)] });
const answerLine = (time: Time): Line => ({
  text: `こたえは ${timeText(time)} だよ`,
  speeches: [ja(`こたえは、${timeSpeech(time)}だよ`)],
});

function read(time: Time, step: number): Round {
  return {
    kind: 'quiz',
    key: timeText(time),
    mount(stage) {
      stage.ask('なんじ かな？', ja('とけいは、なんじ かな？'));
      const clock = createClock();
      clock.show(time);
      stage.board.append(clock.node);
      const times = timeChoices(time, step);
      showChoices(stage, times.map(toChoice(time)), {
        className: 'is-time',
        praise: [ja(timeSpeech(time))],
        hint({ name }) {
          const chosen = times.find((other) => timeText(other) === name);
          // 何時かが合っていれば、分の針に目を向けてもらう。
          if (chosen?.hour === time.hour) {
            return line(step < 2 ? 'あおい はりを みよう' : 'あおい はりの めもりを かぞえよう');
          }
          return line(step === 0 ? 'あかい はりを みよう' : 'あかい はりは どこを すぎた？');
        },
        teach: () => answerLine(time),
      });
    },
  };
}

/** 時計を見て、何分か後の時刻を選ぶ。 */
function later(question: Later): Round {
  const { from, passed } = question;
  const answer = addMinutes(from, passed);
  const after = `${passedText(passed)}ご`;
  return {
    kind: 'quiz',
    key: `${timeText(from)}の ${after}`,
    mount(stage) {
      stage.ask(`${after}は なんじ？`, ja(`とけいの じかんから、${passedSpeech(passed)}ごは、なんじ？`));
      const clock = createClock();
      clock.show(from);
      stage.board.append(clock.node);
      showChoices(stage, laterChoices(question).map(toChoice(answer)), {
        className: 'is-time',
        praise: [ja(timeSpeech(answer))],
        hint: () => ({
          text: `いまは ${timeText(from)}。 はりを すすめよう`,
          speeches: [ja(`いまは、${timeSpeech(from)}。はりを、${passedSpeech(passed)} すすめて、かんがえよう`)],
        }),
        teach() {
          clock.show(answer);
          return answerLine(answer);
        },
        onSolve: () => clock.show(answer),
      });
    },
  };
}

type Hand = 'hour' | 'minute';

/** 針を指で回して、言われた時刻に合わせる。 */
function set(target: Time, level: number): Round {
  return {
    kind: 'quiz',
    key: timeText(target),
    allowance: 1,
    mount(stage) {
      const wanted = timeText(target);
      stage.ask(`${wanted}に しよう`, ja(`とけいの はりを うごかして、${timeSpeech(target)}に しよう`));
      const step = minuteSteps[level]!;
      let time: Time = { hour: 12, minute: 0 };
      let misses = 0;
      const clock = createClock();
      clock.node.classList.add('is-movable');
      const change = (next: Time) => {
        if (sameTime(next, time)) return;
        time = next;
        clock.show(time);
        sound.tap();
      };
      clock.show(time);
      stage.board.append(clock.node);
      followFinger(stage, clock.node, level, () => time, change);

      const panel = el('div', 'clock-panel');
      const turner = (hand: Hand, label: string) => {
        const row = el('div', `turner turner-${hand}`, `<span>${label}</span>`);
        const turn = (amount: 1 | -1) =>
          change(
            hand === 'hour'
              ? { ...time, hour: wrapHour(time.hour + amount) }
              : { ...time, minute: (time.minute + amount * step + 60) % 60 },
          );
        const less = button('key', `${label}を もどす`, arrowIcon(180));
        const more = button('key', `${label}を すすめる`, arrowIcon(0));
        onTouch(less, stage.signal, () => turn(-1));
        onTouch(more, stage.signal, () => turn(1));
        row.prepend(less);
        row.append(more);
        return row;
      };
      panel.append(turner('hour', 'みじかい はり'));
      if (level > 0) panel.append(turner('minute', 'ながい はり'));
      const done = button('key key-main', 'できた', '<span>できた！</span>');
      onRelease(done, stage.signal, () => {
        if (sameTime(time, target)) {
          panel.inert = true;
          clock.node.inert = true;
          stage.solve(centerOf(clock.node), ja(timeSpeech(target)));
          return;
        }
        misses += 1;
        stage.wrong(done, () => {
          if (misses < 2) {
            stage.ask(
              `いまは ${timeText(time)}。 ${wanted}に しよう`,
              ja(`いまは、${timeSpeech(time)}。${timeSpeech(target)}に しよう`),
            );
            return;
          }
          // 直す針と、合わせる場所を教える。
          const { text, speeches } = line(
            time.hour === target.hour
              ? `ながい はりを ${target.minute / 5 || 12}に あわせよう`
              : `みじかい はりを ${target.hour}の ところに しよう`,
          );
          stage.ask(text, ...speeches);
        });
      });
      panel.append(done);
      stage.controls.append(panel);
    },
  };
}

function followFinger(
  stage: Stage,
  node: HTMLElement,
  level: number,
  current: () => Time,
  change: (time: Time) => void,
): void {
  const step = minuteSteps[level]!;
  let held: Hand | null = null;
  const polar = (event: PointerEvent) => {
    const center: Point = centerOf(node);
    const x = event.clientX - center.x;
    const y = event.clientY - center.y;
    const degrees = (Math.atan2(x, -y) * 180) / Math.PI;
    return { degrees: (degrees + 360) % 360, radius: Math.hypot(x, y) / (node.clientWidth / 2) };
  };
  const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

  /** 近い方の針をつかむ。2 本が重なっているときは、外側なら長い針とみなす。 */
  const choose = (degrees: number, radius: number): Hand => {
    if (level === 0) return 'hour';
    const angles = handAngles(current());
    const toHour = gap(degrees, angles.hour);
    const toMinute = gap(degrees, angles.minute);
    if (Math.abs(toHour - toMinute) < 25) return radius > 0.5 ? 'minute' : 'hour';
    return toHour < toMinute ? 'hour' : 'minute';
  };
  const move = (degrees: number) => {
    const time = current();
    if (held === 'hour') change({ ...time, hour: wrapHour(Math.round((degrees - time.minute / 2) / 30)) });
    else change({ ...time, minute: (Math.round(degrees / 6 / step) * step) % 60 });
  };
  node.addEventListener(
    'pointerdown',
    (event) => {
      const { degrees, radius } = polar(event);
      held = choose(degrees, radius);
      node.setPointerCapture(event.pointerId);
    },
    { signal: stage.signal },
  );
  node.addEventListener('pointermove', (event) => held && move(polar(event).degrees), { signal: stage.signal });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    node.addEventListener(type, () => (held = null), { signal: stage.signal });
  }
}

export const clockGame: Game = {
  id: 'clock',
  title: 'とけい',
  planet: 'sansu',
  icon: `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26" fill="#fff" stroke="#23264f" stroke-width="4"/><path d="M30 31V12" stroke="#38a3ea" stroke-width="5" stroke-linecap="round"/><path d="M30 30L41 36" stroke="#d9502f" stroke-width="6" stroke-linecap="round"/></svg>`,
  steps: ['なんじ', 'なんじはん', 'なんぷん', '1ぷんずつ', 'なんぷんご'],
  rounds(step, weigh) {
    if (step === 4) {
      const made = new Map<string, Round>();
      while (made.size < ROUNDS) {
        const item = later(randomLater());
        made.set(item.key, item);
      }
      return [...made.values()];
    }
    // 同じ時刻が続かないように選び、読む問題と合わせる問題を交互に出す。
    const times: Time[] = [];
    const candidates = Array.from({ length: 60 }, () => randomTime(step)).sort(
      (a, b) => weigh(timeText(b)) - weigh(timeText(a)),
    );
    for (const time of candidates) {
      if (times.length < ROUNDS && !times.some((other) => sameTime(other, time))) times.push(time);
    }
    // 1 分ずつ合わせるのは手間がかかるだけなので、読む問題だけにする。
    return times.map((time, i) => (i % 2 && step < 3 ? set(time, step) : read(time, step)));
  },
};
