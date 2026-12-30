const KEY = 'hoshi-no-gakko:progress';
const VERSION = 1;
const MAX_WEAKNESS = 6;

/** 仲間が 1 人増えるのに要る星の数。 */
export const STARS_PER_FRIEND = 5;

/** 星の画面から選べる段階。 */
export type Level = 0 | 1 | 2;
export type Earned = 1 | 2 | 3;

export interface GameRecord {
  plays: number;
  rounds: number;
  /** 間違えずに（または許された回数以内で）できた問題の数。 */
  clean: number;
}

/** 覚えた問題を、次にいつ出すか。 */
export interface Memory {
  /** 間をあけて続けてできた回数。INTERVALS の番号になる。 */
  box: number;
  /** もう一度出す日。dayNumber の値。 */
  due: number;
}

/** 「ずっと」で、いまいる段階。 */
export interface Climb {
  step: number;
  /** 正なら続けてできた数、負なら続けて間違えた数。 */
  run: number;
}

export interface Progress {
  version: typeof VERSION;
  /** これまでに集めた星の数。 */
  stars: number;
  /** 仲間になった数。図鑑の先頭から順に増える。 */
  friends: number;
  /** いっしょに遊ぶ相棒の、図鑑での番号。 */
  partner: number;
  /** 遊びと段階ごとの、いちばん多く取った星の数。 */
  best: Record<string, number>;
  records: Record<string, GameRecord>;
  /** 間違えた問題ほど大きい。問題を選ぶときの重みに使う。 */
  weak: Record<string, number>;
  memory: Record<string, Memory>;
  climbs: Record<string, Climb>;
  /** 「ずっと」で、次の星までに自分の力でできた数。 */
  half: number;
}

export interface RoundResult {
  key: string;
  clean: boolean;
}

export interface Answer extends RoundResult {
  /** 日をあけて復習する、覚える問題か。 */
  fact: boolean;
  /** 答えを見たばかりの問題か。覚えたことにも、できた割合にも数えない。 */
  practice: boolean;
}

export function emptyProgress(): Progress {
  return {
    version: VERSION,
    stars: 0,
    friends: 1,
    partner: 0,
    best: {},
    records: {},
    weak: {},
    memory: {},
    climbs: {},
    half: 0,
  };
}

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

function entries(value: unknown): [string, unknown][] {
  return typeof value === 'object' && value !== null ? Object.entries(value) : [];
}

/** 壊れた値や知らない版は捨てて、読める分だけを使う。 */
export function parseProgress(value: unknown): Progress {
  const result = emptyProgress();
  if (typeof value !== 'object' || value === null) return result;
  const saved = value as Partial<Record<keyof Progress, unknown>>;
  if (saved.version !== VERSION) return result;
  if (isCount(saved.stars)) result.stars = saved.stars;
  // 仲間は星と引きかえに増えるので、星の数から決まる人数を超えない。
  const most = 1 + Math.floor(result.stars / STARS_PER_FRIEND);
  if (isCount(saved.friends)) result.friends = Math.min(Math.max(1, saved.friends), most);
  if (isCount(saved.partner) && saved.partner < result.friends) result.partner = saved.partner;
  if (saved.half === 1) result.half = 1;
  for (const [key, best] of entries(saved.best)) if (isCount(best) && best <= 3) result.best[key] = best;
  for (const [key, weight] of entries(saved.weak)) if (isCount(weight) && weight > 0) result.weak[key] = weight;
  for (const [key, record] of entries(saved.records)) {
    const { plays, rounds, clean } = Object.fromEntries(entries(record));
    if (isCount(plays) && isCount(rounds) && isCount(clean)) result.records[key] = { plays, rounds, clean };
  }
  for (const [key, memory] of entries(saved.memory)) {
    const { box, due } = Object.fromEntries(entries(memory));
    if (isCount(box) && box < INTERVALS.length && isCount(due)) result.memory[key] = { box, due };
  }
  for (const [key, climb] of entries(saved.climbs)) {
    const { step, run } = Object.fromEntries(entries(climb));
    if (isCount(step) && Number.isInteger(run)) result.climbs[key] = { step, run: run as number };
  }
  return result;
}

/** 端末の時刻で数えた、日の通し番号。 */
export function dayNumber(now: Date = new Date()): number {
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
}

/** できた問題を、次に出すまでの日数。続けてできるほど間をあける。 */
export const INTERVALS = [1, 3, 7, 14, 30, 60] as const;

function remember(memory: Memory | undefined, clean: boolean, today: number): Memory {
  if (!clean || !memory) return { box: 0, due: today + INTERVALS[0] };
  // 予定の日より前にできても、間はのばさない。
  if (memory.due > today) return memory;
  const box = Math.min(memory.box + 1, INTERVALS.length - 1);
  return { box, due: today + INTERVALS[box]! };
}

export const levelKey = (game: string, level: number) => `${game}:${level + 1}`;
export const itemKey = (game: string, key: string) => `${game}/${key}`;

/** 1 問の結果を記録する。途中でやめても残るよう、1 問ごとに呼ぶ。 */
export function applyAnswer(progress: Progress, game: string, answer: Answer, today: number): Progress {
  const { key, clean, fact, practice } = answer;
  const id = itemKey(game, key);
  const weak = { ...progress.weak };
  const weight = Math.min(MAX_WEAKNESS, (weak[id] ?? 0) + (clean ? -1 : 2));
  if (weight > 0) weak[id] = weight;
  else delete weak[id];
  if (practice) return { ...progress, weak };
  const record = progress.records[game] ?? { plays: 0, rounds: 0, clean: 0 };
  return {
    ...progress,
    weak,
    records: {
      ...progress.records,
      [game]: { ...record, rounds: record.rounds + 1, clean: record.clean + (clean ? 1 : 0) },
    },
    memory: fact ? { ...progress.memory, [id]: remember(progress.memory[id], clean, today) } : progress.memory,
  };
}

/** 最後まで遊べば必ず 1 つはもらえる。 */
export function earnedStars(results: readonly RoundResult[]): Earned {
  const rate = results.filter((result) => result.clean).length / Math.max(1, results.length);
  return rate >= 0.8 ? 3 : rate >= 0.5 ? 2 : 1;
}

/** 1 回分を最後まで遊んだときの星を加える。 */
export function applyPlay(
  progress: Progress,
  game: string,
  level: Level,
  results: readonly RoundResult[],
): { progress: Progress; earned: Earned } {
  const earned = earnedStars(results);
  const best = levelKey(game, level);
  const record = progress.records[game] ?? { plays: 0, rounds: 0, clean: 0 };
  return {
    earned,
    progress: {
      ...progress,
      stars: progress.stars + earned,
      best: { ...progress.best, [best]: Math.max(progress.best[best] ?? 0, earned) },
      records: { ...progress.records, [game]: { ...record, plays: record.plays + 1 } },
    },
  };
}

/** 「ずっと」で 1 問できるたびに呼ぶ。2 問できると星が 1 つ増える。 */
export function applyHalfStar(progress: Progress): { progress: Progress; earned: boolean } {
  const earned = progress.half === 1;
  return { earned, progress: { ...progress, half: earned ? 0 : 1, stars: progress.stars + (earned ? 1 : 0) } };
}

/** 次の仲間のために集まっている星の数。 */
export function starsTowardFriend(progress: Progress): number {
  return progress.stars - (progress.friends - 1) * STARS_PER_FRIEND;
}

export function canMeetFriend(progress: Progress): boolean {
  return starsTowardFriend(progress) >= STARS_PER_FRIEND;
}

/** 重みの大きい順に、保護者へ見せる「にがて」の一覧を返す。 */
export function weakItems(progress: Progress, game: string, limit: number): string[] {
  const prefix = itemKey(game, '');
  return Object.entries(progress.weak)
    .filter(([key]) => key.startsWith(prefix))
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([key]) => key.slice(prefix.length));
}

export function weightOf(progress: Progress, game: string): (key: string) => number {
  return (key) => 1 + 2 * (progress.weak[itemKey(game, key)] ?? 0);
}

/** 復習の予定日が来た問題を、予定の古い順に返す。 */
export function dueItems(progress: Progress, game: string, today: number): string[] {
  const prefix = itemKey(game, '');
  return Object.entries(progress.memory)
    .filter(([key, { due }]) => due <= today && key.startsWith(prefix))
    .sort(([, a], [, b]) => a.due - b.due)
    .map(([key]) => key.slice(prefix.length));
}

/** 自分の力で解けて、にがてにも残っていないか。 */
export function isLearned(progress: Progress, game: string, key: string): boolean {
  const id = itemKey(game, key);
  return id in progress.memory && !(id in progress.weak);
}

export function readProgress(): Progress {
  try {
    return parseProgress(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return emptyProgress();
  }
}

export function writeProgress(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // 保存できない環境でも、起動中は遊び続けられる。
  }
}
