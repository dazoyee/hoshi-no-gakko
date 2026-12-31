import { isCalm } from './effects';
import type { Point } from './dom';
import { applyUpdate } from './update';
import { hush } from './voice';

/** 画面を組み立てる。signal が中断されたら、その画面の処理をすべて止める。 */
export type Screen = (signal: AbortSignal) => HTMLElement;

const root = () => document.querySelector<HTMLElement>('#app')!;
let current: { node: HTMLElement; controller: AbortController } | null = null;

/** 触れた場所から広がるように、次の画面へ切り替える。 */
export function go(screen: Screen, at?: Point): void {
  const previous = current;
  previous?.controller.abort();
  hush();

  const controller = new AbortController();
  const node = screen(controller.signal);
  node.tabIndex = -1;
  current = { node, controller };
  root().append(node);
  node.focus({ preventScroll: true });
  applyUpdate();
  if (!previous) return;

  previous.node.inert = true;
  const spot = at ? `${at.x}px ${at.y}px` : '50% 50%';
  const frames = isCalm()
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [{ clipPath: `circle(0% at ${spot})` }, { clipPath: `circle(150% at ${spot})` }];
  const remove = () => previous.node.remove();
  node.animate(frames, { duration: isCalm() ? 150 : 420, easing: 'cubic-bezier(.4,0,.2,1)' }).finished.then(
    remove,
    remove,
  );
}
