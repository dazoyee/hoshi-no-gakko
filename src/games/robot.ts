import { friendArt, friendAt, type Mood } from '../art/friends';
import { arrowIcon, eraseIcon, playIcon } from '../art/icons';
import { makeCourse } from '../content/robot-courses';
import { robotLevels, runProgram, sameCell, type Cell, type Direction, type RobotStage } from '../content/robot-stages';
import { button, centerOf, el } from '../lib/dom';
import { player } from '../lib/player';
import { onRelease } from '../lib/press';
import { pick } from '../lib/random';
import { sound } from '../lib/sound';
import { after } from '../lib/time';
import { ja } from '../lib/voice';
import type { Game, Round } from './game';

const STEP_MS = 420;
const DIRECTIONS: Record<Direction, { name: string; degrees: number }> = {
  left: { name: 'ひだり', degrees: 180 },
  up: { name: 'うえ', degrees: 270 },
  down: { name: 'した', degrees: 90 },
  right: { name: 'みぎ', degrees: 0 },
};

const art = (body: string) => `
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <g stroke="#23264f" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${body}</g>
  </svg>`;
const ROCK = art(
  '<path d="M5 33L9 16L20 7L32 13L36 33Z" fill="#8d8fb3"/><path d="M14 18L20 13" stroke="#fff" stroke-width="3"/>',
);
const GEM = art('<path d="M12 9H28L35 18L20 34L5 18Z" fill="#5fd0e8"/><path d="M5 18H35M14 18L20 33L26 18" fill="none"/>');
const FLAG = art('<path d="M12 36V5" fill="none" stroke-width="3.5"/><path d="M13 6H35L29 13L35 20H13Z" fill="#ffc83d"/>');

/** 命令を並べて、相棒をゴールまで動かす。失敗しても命令は残り、直してやり直せる。 */
function round(course: RobotStage): Round {
  const repeats = course.repeat > 1;
  const partner = (mood: Mood) => friendArt(friendAt(player.progress.partner), mood);
  return {
    kind: 'play',
    key: course.name,
    allowance: 2,
    mount(stage) {
      const goal = course.gems.length > 0 ? 'ほうせきを とって、 はたまで いこう' : 'はたまで いこう';
      if (repeats) {
        stage.ask(
          `ぜんぶを ${course.repeat}かい くりかえすよ`,
          ja(`ならべた めいれいを、ぜんぶで ${course.repeat}かい くりかえすよ。${goal}`),
        );
      } else {
        stage.ask(goal, ja(`やじるしを ならべて、${goal}`));
      }

      const grid = el('div', 'grid');
      grid.style.setProperty('--size', String(course.size));
      const place = (node: HTMLElement, { x, y }: Cell) => {
        node.style.setProperty('--x', String(x));
        node.style.setProperty('--y', String(y));
      };
      const put = (className: string, markup: string, cell: Cell) => {
        const node = el('div', `on-grid ${className}`, markup);
        place(node, cell);
        grid.append(node);
        return node;
      };
      put('flag', FLAG, course.goal);
      for (const rock of course.rocks) put('rock', ROCK, rock);
      const gems = course.gems.map((cell) => ({ cell, node: put('gem', GEM, cell) }));
      const robot = put('robot', partner('normal'), course.start);
      stage.board.append(grid);

      const program: Direction[] = [];
      let running = false;
      const row = el('ol', 'program');
      row.setAttribute('aria-label', 'ならべた めいれい');
      const render = (mark = -1, state = 'is-active') => {
        const commands = Array.from({ length: course.slots }, (_, i) => {
          const direction = program[i] && DIRECTIONS[program[i]];
          const slot = el('li', 'command', direction ? arrowIcon(direction.degrees) : '');
          if (direction) slot.setAttribute('aria-label', direction.name);
          if (i === mark) slot.classList.add(state);
          return slot;
        });
        row.replaceChildren(...commands, ...(repeats ? [el('li', 'repeat', `×${course.repeat}`)] : []));
      };

      const panel = el('div', 'robot-panel');
      const setRunning = (value: boolean) => {
        running = value;
        panel.classList.toggle('is-running', value);
      };
      const returnToStart = () => {
        place(robot, course.start);
        for (const { node } of gems) node.classList.remove('is-taken');
      };

      const run = () => {
        if (running || program.length === 0) return;
        setRunning(true);
        returnToStart();
        const { outcome, steps, gemsLeft } = runProgram(course, program);

        const finish = () => {
          if (outcome === 'goal') {
            robot.innerHTML = partner('happy');
            stage.solve(centerOf(robot), ja('ゴール！'));
            return;
          }
          render(steps.at(-1)!.index, 'is-failed');
          stage.miss(robot);
          const hint =
            outcome === 'bump'
              ? 'ぶつかっちゃった。どこを なおす？'
              : gemsLeft > 0
                ? 'ほうせきが のこっているよ'
                : 'もうすこし！ めいれいを なおそう';
          stage.ask(hint, ja(hint));
          after(900, stage.signal, () => {
            returnToStart();
            setRunning(false);
          });
        };
        const show = (i: number) => {
          const step = steps[i];
          if (!step) return finish();
          render(step.index);
          if (step.bumped) sound.bump();
          else sound.step(i);
          place(robot, step.cell);
          for (const { cell, node } of gems) if (sameCell(cell, step.cell)) node.classList.add('is-taken');
          after(STEP_MS, stage.signal, () => show(i + 1));
        };
        after(150, stage.signal, () => show(0));
      };

      const arrows = el('div', 'arrows');
      for (const direction of ['left', 'up', 'down', 'right'] as const) {
        const { name, degrees } = DIRECTIONS[direction];
        const key = button('key', name, arrowIcon(degrees));
        onRelease(key, stage.signal, () => {
          if (running || program.length >= course.slots) return;
          program.push(direction);
          sound.tap();
          render();
        });
        arrows.append(key);
      }
      const erase = button('key key-sub', 'ひとつ けす', eraseIcon);
      onRelease(erase, stage.signal, () => {
        if (running || program.length === 0) return;
        program.pop();
        sound.flip();
        render();
      });
      arrows.append(erase);
      const start = button('key key-main', 'スタート', `${playIcon}<span>スタート</span>`);
      onRelease(start, stage.signal, run);
      render();
      panel.append(row, arrows, start);
      stage.controls.append(panel);
    },
  };
}

export const robotGame: Game = {
  id: 'robot',
  title: 'めいれい たんけん',
  planet: 'meirei',
  icon: `<span class="icon-robot">${arrowIcon(0)}${FLAG}</span>`,
  steps: ['じゅんばん', 'いわを よける', 'くりかえし', 'ひろい めいろ', 'ながい くりかえし'],
  rounds(step) {
    const fixed = robotLevels[step];
    return [fixed ? pick(fixed) : makeCourse(step), makeCourse(step), makeCourse(step)].map(round);
  },
};
