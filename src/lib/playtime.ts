/** これより長く答えがない時間は、遊んでいた時間に数えない。 */
const LONGEST_ANSWER_MS = 120_000;
/** これだけ間があいたら、休んだとみなして数え直す。 */
const BREAK_MS = 600_000;
/** 続けて遊ぶ時間の目安。過ぎたら、次の区切りで休むように伝える。 */
export const ENOUGH_MS = 1_200_000;

export interface Playtime {
  /** 答えるたびに呼ぶ。 */
  mark: (now?: number) => void;
  /** 続けて遊んだ時間が、目安を過ぎたか。 */
  isEnough: () => boolean;
}

export function createPlaytime(): Playtime {
  let total = 0;
  let last: number | null = null;
  return {
    mark(now = Date.now()) {
      const passed = last === null ? 0 : Math.max(0, now - last);
      total = passed >= BREAK_MS ? 0 : total + Math.min(passed, LONGEST_ANSWER_MS);
      last = now;
    },
    isEnough: () => total >= ENOUGH_MS,
  };
}

/** アプリを開いてからの、遊んだ時間。どの遊びも合わせて数える。 */
export const playtime = createPlaytime();
