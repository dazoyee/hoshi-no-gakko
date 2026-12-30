import type { PlanetId } from '../art/planets';
import type { Point } from '../lib/dom';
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
  /**
   * 答えの間違いを、×印と言葉ではっきり伝える。
   * 続けて押せないように少し間を置いてから、then で考え方や答えを見せる。
   */
  wrong: (target: HTMLElement, then: () => void) => void;
  /** できたことを伝えて、次の問題へ進む。 */
  solve: (at: Point, ...praise: Speech[]) => void;
}

/**
 * fact: 覚える問題。間違えたら少しあとにもう一度出し、できたら日をあけて復習する。
 * quiz: 考えて答える問題。間違えたら、少しあとにもう一度出す。
 * play: 試しながら進む遊び。
 */
export type RoundKind = 'fact' | 'quiz' | 'play';

export interface Round {
  kind: RoundKind;
  /** にがての記録に使う名前。保護者向けの画面にもそのまま出す。 */
  key: string;
  /** この回数までの間違いは、試しながら進む遊びとして数えない。 */
  allowance?: number;
  /** 初めて出る問題で、先に見せて覚えてもらう内容。 */
  learn?: (stage: Stage) => void;
  mount: (stage: Stage) => void;
}

/** 星の画面から選べる段階の数。その先の段階は「ずっと」でだけ出る。 */
export const OPEN_STEPS = 3;

export interface Game {
  id: string;
  /** 画面と読み上げの両方に使う名前。 */
  title: string;
  planet: PlanetId;
  icon: string;
  /** 段階の名前。先頭の OPEN_STEPS 個は、星の画面から選べる。 */
  steps: readonly string[];
  /** 1 回分の問題を作る。weigh は、にがてな問題ほど大きい値を返す。 */
  rounds: (step: number, weigh: (key: string) => number) => Round[];
  /** その段階で覚えることの一覧。ある遊びは、ほとんど覚えるまで次の段階へ進まない。 */
  facts?: (step: number) => readonly string[];
  /** key から、覚える問題を作り直す。 */
  recall?: (key: string) => Round | undefined;
  /** ここに挙げた遊びがどれも 2 年生の内容に進むまで、星の画面にも「ずっと」にも出さない。 */
  after?: readonly string[];
}

export const ROUNDS = 5;
