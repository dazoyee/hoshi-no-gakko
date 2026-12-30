import { constellations, type Constellation } from '../content/constellations';
import { letterSequence, numberSequence, type Sequence } from '../content/sequences';
import { button, centerOf, el } from '../lib/dom';
import { onTouch } from '../lib/press';
import { sample } from '../lib/random';
import { sound } from '../lib/sound';
import { whenIdle } from '../lib/time';
import { ja, say, type Language } from '../lib/voice';
import type { Game, Round } from './game';

const STAR = `
  <svg viewBox="0 0 60 60" aria-hidden="true">
    <path d="M30 4l7.8 15.8 17.4 2.5-12.6 12.3 3 17.4L30 43.8 14.4 52l3-17.4L4.8 22.3l17.4-2.5Z"
      fill="currentColor" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/>
  </svg>`;

/** 星を順番どおりに触って、星座をつなぐ。guide のときは、正しい並びを見本として見せる。 */
function round(shape: Constellation, sequence: Sequence, language: Language, guide: boolean): Round {
  const { points, closeTo } = shape;
  return {
    kind: 'play',
    key: sequence.key,
    allowance: 1,
    mount(stage) {
      stage.ask(sequence.rule, ja(sequence.rule));
      const path = points.map(([x, y]) => `${x} ${y}`);
      const sky = el(
        'div',
        'sky',
        `<svg class="sky-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path class="sky-shape" d="M${path.slice(closeTo).join('L')}Z"/>
          <polyline points=""/>
        </svg>`,
      );
      const line = sky.querySelector('polyline')!;
      const field = el('div', 'sky-field');
      const strip = el('ol', 'letter-strip');
      let next = 0;
      let slips = 0;

      const nodes = points.map(([x, y], i) => {
        const label = sequence.labels[i]!;
        const node = button('sky-star', label, `${STAR}<b>${label}</b>`);
        node.style.left = `${x}%`;
        node.style.top = `${y}%`;
        node.classList.toggle('is-long', label.length > 2);
        onTouch(node, stage.signal, () => touch(i, node));
        return node;
      });
      const mark = () => {
        for (const node of nodes) node.classList.remove('is-hint');
        [...strip.children].forEach((item, i) => item.classList.toggle('is-next', i === next));
      };
      const hint = () => nodes[next]?.classList.add('is-hint');

      function touch(i: number, node: HTMLElement): void {
        if (i < next || next >= nodes.length) return;
        if (i !== next) {
          stage.miss(node);
          if (++slips >= 2) hint();
          return;
        }
        slips = 0;
        sound.step(next);
        say({ text: sequence.labels[i]!, language });
        node.classList.add('is-lit');
        next += 1;
        mark();
        line.setAttribute('points', path.slice(0, next).join(' '));
        if (next < nodes.length) return;
        line.setAttribute('points', [...path, path[closeTo]].join(' '));
        sky.classList.add('is-done');
        sky.append(el('p', 'sky-name', `<span>${shape.picture}</span>${shape.name}ざ`));
        stage.solve(centerOf(sky), ja(`${shape.name}ざ、できあがり`));
      }

      field.append(sky.querySelector('.sky-lines')!, ...nodes);
      sky.append(field);
      stage.board.append(sky);
      if (guide) {
        strip.append(...sequence.labels.map((label) => el('li', '', label)));
        stage.controls.append(strip);
      }
      mark();
      hint();
      whenIdle(sky, 7000, stage.signal, hint);
    },
  };
}

export const numberStarsGame: Game = {
  id: 'number-stars',
  title: 'かずの せいざ',
  planet: 'sansu',
  icon: '<span class="icon-sky">1<i></i>2<i></i>3</span>',
  steps: ['1ずつ', 'とばして', '120まで', '3・4ずつ', '6〜9ずつ', '3けた'],
  rounds: (step) =>
    sample(constellations, 2).map((shape) => round(shape, numberSequence(step, shape.points.length), 'ja', false)),
};

export const letterStarsGame: Game = {
  id: 'letter-stars',
  title: 'ABCの せいざ',
  planet: 'eigo',
  icon: '<span class="icon-sky">A<i></i>B<i></i>C</span>',
  steps: ['Aから', 'とちゅうから', 'こもじ', 'こもじの とちゅう', 'みほん なし'],
  rounds: (step) =>
    sample(constellations, 2).map((shape) => round(shape, letterSequence(step, shape.points.length), 'en', step < 4)),
};
