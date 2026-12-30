export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Cell {
  x: number;
  y: number;
}

export interface RobotStage {
  name: string;
  size: number;
  start: Cell;
  goal: Cell;
  rocks: readonly Cell[];
  gems: readonly Cell[];
  /** 並べられる命令の数。 */
  slots: number;
  /** 並べた命令ぜんぶを、何回くり返すか。 */
  repeat: number;
}

export type Outcome = 'goal' | 'bump' | 'short';

export interface Step {
  /** 並べた命令のうち、何番目を実行したか。 */
  index: number;
  cell: Cell;
  bumped: boolean;
}

export interface Run {
  outcome: Outcome;
  steps: readonly Step[];
  /** 拾えなかった宝石の数。 */
  gemsLeft: number;
}

const MOVES: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

export const sameCell = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

/** 1 マス進んだ先。外や岩にぶつかるなら undefined。 */
export function move({ size, rocks }: RobotStage, from: Cell, direction: Direction): Cell | undefined {
  const step = MOVES[direction];
  const to = { x: from.x + step.x, y: from.y + step.y };
  const outside = to.x < 0 || to.y < 0 || to.x >= size || to.y >= size;
  return outside || rocks.some((rock) => sameCell(rock, to)) ? undefined : to;
}

/** S: はじめ、G: ゴール、#: いわ、*: 宝石、.: 床。 */
function stage(name: string, map: string, slots: number, repeat = 1): RobotStage {
  const rows = map.trim().split(/\s+/);
  const find = (mark: string) =>
    rows.flatMap((row, y) => [...row].flatMap((cell, x) => (cell === mark ? [{ x, y }] : [])));
  return {
    name,
    size: rows.length,
    start: find('S')[0]!,
    goal: find('G')[0]!,
    rocks: find('#'),
    gems: find('*'),
    slots,
    repeat,
  };
}

/** 命令を順に実行する。宝石をすべて拾ってゴールに着いたら、そこで終わる。 */
export function runProgram(stage: RobotStage, program: readonly Direction[]): Run {
  const steps: Step[] = [];
  let cell = stage.start;
  let gems = stage.gems.filter((gem) => !sameCell(gem, cell));
  for (let round = 0; round < stage.repeat; round++) {
    for (const [index, direction] of program.entries()) {
      const next = move(stage, cell, direction);
      if (!next) {
        steps.push({ index, cell, bumped: true });
        return { outcome: 'bump', steps, gemsLeft: gems.length };
      }
      cell = next;
      gems = gems.filter((gem) => !sameCell(gem, next));
      steps.push({ index, cell, bumped: false });
      if (gems.length === 0 && sameCell(cell, stage.goal)) return { outcome: 'goal', steps, gemsLeft: 0 };
    }
  }
  return { outcome: 'short', steps, gemsLeft: gems.length };
}

/** 手で作った面。1: 順番に進む、2: いわをよけて宝石も拾う、3: くり返しを使う。 */
export const robotLevels: readonly (readonly RobotStage[])[] = [
  [
    stage('まっすぐ', '..... ..... .S..G ..... .....', 6),
    stage('まがりかど', '..... ...G. ..... .S... .....', 6),
    stage('うえと ひだり', '..G.. ..... ..... ....S .....', 6),
    stage('したへ', 'S.... ..... ..... ..G.. .....', 6),
    stage('とおまわり', '..... ....G ..... ..... ..S..', 6),
    stage('ひだりした', '...S. ..... ..... G.... .....', 6),
  ],
  [
    stage('いわを よける', '..... ..... S.#.G ..... .....', 7),
    stage('おおきな かべ', '..G.. .###. ..... ..S.. .....', 8),
    stage('かどの ほうせき', '*...G ..... ..... S.... .....', 8),
    stage('ほうせきの みち', 'S.*#. .#... ...#. .#.G. .....', 7),
    stage('いったり きたり', '#S.#. ...*. .#.#. .G... ..#..', 8),
    stage('いわの めいろ', '...#G .#... .*.#. #.... S.#..', 9),
  ],
  [
    stage('まっすぐ くりかえす', '..... ..... S...G ..... .....', 1, 4),
    stage('かいだん', '....G ..... ..... ..... S....', 2, 4),
    stage('ながい かいだん', '..... ....G ..... S.... .....', 3, 2),
    stage('くだりざか', 'S#... ..#.. ...#. ...G. .....', 2, 3),
    stage('やまを こえて', '..... .*.*. S...G ..... .....', 4, 2),
    stage('おおきな かいだん', 'S##.. .##.. ....# ##..# ##..G', 4, 2),
  ],
];
