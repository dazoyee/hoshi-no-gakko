import { el, type Point } from './dom';
import { randomBetween } from './random';

const PAPER = ['#ff7f5c', '#ffc83d', '#38a3ea', '#34b27b', '#ffffff', '#e76bb0'];
/** 端末の「視差効果を減らす」が入っているか。 */
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function fly(parent: HTMLElement, node: HTMLElement, frames: Keyframe[], ms: number, easing = 'ease-out'): void {
  parent.append(node);
  node.animate(frames, { duration: ms, easing, fill: 'forwards' }).finished.then(
    () => node.remove(),
    () => node.remove(),
  );
}

const STAR = `
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 3l5.2 10.7 11.8 1.7-8.5 8.3 2 11.7L20 29.9 9.5 35.4l2-11.7L3 15.4l11.8-1.7Z"
      fill="#ffc83d" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/>
  </svg>`;

/** 正解した場所から星が飛び散る。 */
export function starBurst(parent: HTMLElement, at: Point): void {
  const count = isCalm() ? 4 : 9;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + randomBetween(-0.2, 0.2);
    const reach = randomBetween(60, 120);
    const node = el('i', 'burst-star', STAR);
    node.style.left = `${at.x}px`;
    node.style.top = `${at.y}px`;
    fly(
      parent,
      node,
      [
        { translate: '0 0', scale: 0.4, rotate: '0deg', opacity: 1 },
        { scale: 1.1, opacity: 1, offset: 0.5 },
        {
          translate: `${Math.cos(angle) * reach}px ${Math.sin(angle) * reach}px`,
          scale: 0.5,
          rotate: `${randomBetween(-160, 160)}deg`,
          opacity: 0,
        },
      ],
      720,
    );
  }
}

export function confetti(parent: HTMLElement): void {
  const count = isCalm() ? 8 : 40;
  for (let i = 0; i < count; i++) {
    const node = el('i', i % 2 ? 'scrap' : 'scrap scrap-square');
    node.style.left = `${randomBetween(0, 100)}%`;
    node.style.background = PAPER[i % PAPER.length]!;
    fly(
      parent,
      node,
      [
        { translate: '0 0', rotate: '0deg' },
        {
          translate: `${randomBetween(-60, 60)}px ${parent.clientHeight + 60}px`,
          rotate: `${randomBetween(-540, 540)}deg`,
        },
      ],
      randomBetween(1500, 2600),
      'cubic-bezier(.3,.2,.7,1)',
    );
  }
}
