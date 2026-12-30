const KEY = 'hoshi-no-gakko:progress';
const VERSION = 1;
const MAX_WEAKNESS = 6;

/** 仲間が 1 人増えるのに要る星の数。 */
export const STARS_PER_FRIEND = 5;

export type Level = 0 | 1 | 2;
export type Earned = 1 | 2 | 3;

export interface GameRecord {
  plays: number;
  rounds: number;
  /** 間違えずに（または許された回数以内で）できた問題の数。 */
  clean: number;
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
}

export interface RoundResult {
  key: string;
  clean: boolean;
}

export function emptyProgress(): Progress {
  return { version: VERSION, stars: 0, friends: 1, partner: 0, best: {}, records: {}, weak: {} };
}

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

function entries(value: unknown): [string, unknown][] {
  return typeof value === 'object' && value !== null ? Object.entries(value) : [];
}

/** 壊れた値や知らない版は捨てて、読める分だけを使う。 */
export function parseProgress(value: unknown, friendTotal: number): Progress {
  const result = emptyProgress();
  if (typeof value !== 'object' || value === null) return result;
  const saved = value as Partial<Record<keyof Progress, unknown>>;
  if (saved.version !== VERSION) return result;
  if (isCount(saved.stars)) result.stars = saved.stars;
  if (isCount(saved.friends)) result.friends = Math.min(Math.max(1, saved.friends), friendTotal);
  if (isCount(saved.partner) && saved.partner < result.friends) result.partner = saved.partner;
  for (const [key, best] of entries(saved.best)) if (isCount(best) && best <= 3) result.best[key] = best;
  for (const [key, weight] of entries(saved.weak)) if (isCount(weight) && weight > 0) result.weak[key] = weight;
  for (const [key, record] of entries(saved.records)) {
    const { plays, rounds, clean } = Object.fromEntries(entries(record));
    if (isCount(plays) && isCount(rounds) && isCount(clean)) result.records[key] = { plays, rounds, clean };
  }
  return result;
}

/** 最後まで遊べば必ず 1 つはもらえる。 */
export function earnedStars(results: readonly RoundResult[]): Earned {
  const rate = results.filter((result) => result.clean).length / Math.max(1, results.length);
  return rate >= 0.8 ? 3 : rate >= 0.5 ? 2 : 1;
}

export const levelKey = (game: string, level: Level) => `${game}:${level + 1}`;
const weakKey = (game: string, key: string) => `${game}/${key}`;

export function applyPlay(
  progress: Progress,
  game: string,
  level: Level,
  results: readonly RoundResult[],
): { progress: Progress; earned: Earned } {
  const earned = earnedStars(results);
  const best = levelKey(game, level);
  const record = progress.records[game] ?? { plays: 0, rounds: 0, clean: 0 };
  const weak = { ...progress.weak };
  for (const { key, clean } of results) {
    const id = weakKey(game, key);
    const weight = Math.min(MAX_WEAKNESS, (weak[id] ?? 0) + (clean ? -1 : 2));
    if (weight > 0) weak[id] = weight;
    else delete weak[id];
  }
  return {
    earned,
    progress: {
      ...progress,
      stars: progress.stars + earned,
      best: { ...progress.best, [best]: Math.max(progress.best[best] ?? 0, earned) },
      records: {
        ...progress.records,
        [game]: {
          plays: record.plays + 1,
          rounds: record.rounds + results.length,
          clean: record.clean + results.filter((result) => result.clean).length,
        },
      },
      weak,
    },
  };
}

/** 次の仲間のために集まっている星の数。 */
export function starsTowardFriend(progress: Progress): number {
  return progress.stars - (progress.friends - 1) * STARS_PER_FRIEND;
}

export function canMeetFriend(progress: Progress, friendTotal: number): boolean {
  return progress.friends < friendTotal && starsTowardFriend(progress) >= STARS_PER_FRIEND;
}

/** 重みの大きい順に、保護者へ見せる「にがて」の一覧を返す。 */
export function weakItems(progress: Progress, game: string, limit: number): string[] {
  const prefix = weakKey(game, '');
  return Object.entries(progress.weak)
    .filter(([key]) => key.startsWith(prefix))
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([key]) => key.slice(prefix.length));
}

export function weightOf(progress: Progress, game: string): (key: string) => number {
  return (key) => 1 + 2 * (progress.weak[weakKey(game, key)] ?? 0);
}

export function readProgress(friendTotal: number): Progress {
  try {
    return parseProgress(JSON.parse(localStorage.getItem(KEY) ?? 'null'), friendTotal);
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
