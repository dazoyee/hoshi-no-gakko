import type { PlanetId } from '../art/planets';
import type { Point } from '../lib/dom';
import type { Level } from '../lib/progress';
import type { Speech } from '../lib/voice';

/** 1 問のあいだ、遊びが使える道具。 */
export interface Stage {
  /** 問題を置く場所。 */
  board: HTMLElement;
  /** 答えるためのボタンを置く場所。使わなければ board が広がる。 */
  controls: HTMLElement;
  /** 問題が替わるか、画面を閉じると中断される。 */
  signal: AbortSignal;
  /** 相棒のせりふとして問題を出し、読み上げる。せりふに触ると、もう一度読み上げる。 */
  ask: (text: string, ...speeches: Speech[]) => void;
  /** 間違いを数える。target を渡すと、その要素を揺らす。 */
  miss: (target?: HTMLElement) => void;
  /** できたことを伝えて、次の問題へ進む。 */
  solve: (at: Point, ...praise: Speech[]) => void;
}

export interface Round {
  /** にがての記録に使う名前。保護者向けの画面にもそのまま出す。 */
  key: string;
  /** この回数までの間違いは、試しながら進む遊びとして数えない。 */
  allowance?: number;
  mount: (stage: Stage) => void;
}

export interface Game {
  id: string;
  /** 画面と読み上げの両方に使う名前。 */
  title: string;
  planet: PlanetId;
  icon: string;
  levels: readonly [string, string, string];
  /** 1 回分の問題を作る。weigh は、にがてな問題ほど大きい値を返す。 */
  rounds: (level: Level, weigh: (key: string) => number) => Round[];
}

export const ROUNDS = 5;
