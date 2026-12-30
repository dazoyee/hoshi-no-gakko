export function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** min 以上 max 以下の整数。 */
export function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function range(from: number, to: number): number[] {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
}

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** 重複なしで count 個を選ぶ。 */
export function sample<T>(items: readonly T[], count: number): T[] {
  return shuffle(items).slice(0, count);
}

export function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

/** 重みの大きいものほど選ばれやすくして、重複なしで count 個を選ぶ。 */
export function weightedSample<T>(items: readonly T[], count: number, weigh: (item: T) => number): T[] {
  return items
    .map((item) => ({ item, order: Math.random() ** (1 / weigh(item)) }))
    .sort((a, b) => b.order - a.order)
    .slice(0, count)
    .map(({ item }) => item);
}
