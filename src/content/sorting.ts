import { pick, shuffle } from '../lib/random';

export const COLORS = { あか: '#f0472e', あお: '#1f6fe0', きいろ: '#ffd21f' } as const;
export const SHAPES = ['まる', 'さんかく', 'しかく'] as const;
export type ColorName = keyof typeof COLORS;
export type ShapeName = (typeof SHAPES)[number];

export interface Item {
  color: ColorName;
  shape: ShapeName;
}

export interface Rule {
  /** 「もし 〜 なら」の 〜 に入る言葉。 */
  condition: string;
  test: (item: Item) => boolean;
}

const colorNames = Object.keys(COLORS) as ColorName[];
export const items: readonly Item[] = colorNames.flatMap((color) => SHAPES.map((shape) => ({ color, shape })));

const names = [...colorNames, ...SHAPES];
const has =
  (name: ColorName | ShapeName) =>
  ({ color, shape }: Item) =>
    color === name || shape === name;

/** 1: 条件が 1 つ、2: 〜じゃない、3: 2 つの条件の組み合わせ、4: 組み合わせと「ない」。 */
export const ruleLevels: readonly (readonly Rule[])[] = [
  names.map((name) => ({ condition: name, test: has(name) })),
  names.map((name) => ({ condition: `${name} じゃない`, test: (item) => !has(name)(item) })),
  items.flatMap(({ color, shape }) => [
    { condition: `${color}で ${shape}`, test: (item: Item) => has(color)(item) && has(shape)(item) },
    { condition: `${color} または ${shape}`, test: (item: Item) => has(color)(item) || has(shape)(item) },
  ]),
  items.flatMap(({ color, shape }) => [
    { condition: `${color}で、${shape} じゃない`, test: (item: Item) => has(color)(item) && !has(shape)(item) },
    { condition: `${color}でも ${shape}でも ない`, test: (item: Item) => !has(color)(item) && !has(shape)(item) },
  ]),
];

/** 「はい」と「いいえ」の片方に偏らないように、流れてくる物を選ぶ。 */
export function itemsFor({ test }: Rule, count: number): Item[] {
  const draw = (from: readonly Item[], n: number) => {
    const drawn: Item[] = [];
    while (drawn.length < n) drawn.push(...shuffle(from).slice(0, n - drawn.length));
    return drawn;
  };
  const yes = Math.floor(count / 2) + pick([-1, 0, 1]);
  return shuffle([...draw(items.filter(test), yes), ...draw(items.filter((item) => !test(item)), count - yes)]);
}
