import { pick, randomInt, range, shuffle } from '../lib/random';
import { DIRECTIONS, move, runProgram, sameCell, type Cell, type Direction, type RobotStage } from './robot-stages';

interface Plan {
  name: string;
  size: number;
  rocks: readonly [number, number];
  gems: readonly [number, number];
  /** 並べる命令の数。くり返しでは、1 回分の数。 */
  commands: readonly [number, number];
  /** くり返す回数。1 ならくり返さない。 */
  repeats: readonly number[];
}

/** 段階ごとの、面の作り方。 */
const plans: readonly Plan[] = [
  { name: 'じゅんばん', size: 5, rocks: [0, 0], gems: [0, 0], commands: [3, 6], repeats: [1] },
  { name: 'いわを よける', size: 5, rocks: [4, 7], gems: [0, 2], commands: [5, 8], repeats: [1] },
  { name: 'くりかえし', size: 5, rocks: [0, 4], gems: [0, 1], commands: [1, 3], repeats: [2, 3, 4] },
  { name: 'ひろい めいろ', size: 6, rocks: [9, 13], gems: [1, 2], commands: [7, 9], repeats: [1] },
  { name: 'ながい くりかえし', size: 6, rocks: [4, 9], gems: [1, 2], commands: [3, 5], repeats: [2, 3] },
];

const between = ([min, max]: readonly [number, number]) => randomInt(min, max);
const cellsOf = (size: number): Cell[] => range(0, size - 1).flatMap((y) => range(0, size - 1).map((x) => ({ x, y })));

/** くり返しのない面の、いちばん短い解き方。解けなければ undefined。 */
export function shortestProgram(stage: RobotStage): Direction[] | undefined {
  const take = (cell: Cell, taken: number) =>
    stage.gems.reduce((mask, gem, i) => (sameCell(gem, cell) ? mask | (1 << i) : mask), taken);
  const all = (1 << stage.gems.length) - 1;
  const keyOf = (cell: Cell, taken: number) => `${cell.x},${cell.y},${taken}`;
  let edge = [{ cell: stage.start, taken: take(stage.start, 0), path: [] as Direction[] }];
  const seen = new Set(edge.map(({ cell, taken }) => keyOf(cell, taken)));
  while (edge.length > 0) {
    const next: typeof edge = [];
    for (const { cell, taken, path } of edge) {
      for (const direction of DIRECTIONS) {
        const to = move(stage, cell, direction);
        if (!to) continue;
        const state = { cell: to, taken: take(to, taken), path: [...path, direction] };
        if (state.taken === all && sameCell(to, stage.goal)) return state.path;
        const key = keyOf(to, state.taken);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(state);
      }
    }
    edge = next;
  }
  return undefined;
}

/** 物を置いてから解き、ちょうどよい長さで解ける面だけを使う。 */
function tryMaze({ name, size, rocks, gems, commands }: Plan): RobotStage | undefined {
  const [start, goal, ...rest] = shuffle(cellsOf(size));
  const rockCount = between(rocks);
  const stage: RobotStage = {
    name,
    size,
    start: start!,
    goal: goal!,
    rocks: rest.slice(0, rockCount),
    gems: rest.slice(rockCount, rockCount + between(gems)),
    slots: 0,
    repeat: 1,
  };
  const length = shortestProgram(stage)?.length ?? 0;
  if (length < commands[0] || length > commands[1]) return undefined;
  // 少し遠回りしても解けるように、1 つ余らせる。
  return { ...stage, slots: length + 1 };
}

/** 先に命令を決めて歩かせ、通らなかった場所にだけ岩を置く。 */
function tryLoop({ name, size, rocks, gems, commands, repeats }: Plan): RobotStage | undefined {
  const program = Array.from({ length: between(commands) }, () => pick(DIRECTIONS));
  const repeat = pick(repeats);
  const start = pick(cellsOf(size));
  const open: RobotStage = { name, size, start, goal: { x: -1, y: -1 }, rocks: [], gems: [], slots: program.length, repeat };
  const { outcome, steps } = runProgram(open, program);
  if (outcome === 'bump') return undefined;
  const path = steps.map(({ cell }) => cell);
  const goal = path.at(-1)!;
  // 同じ場所を 2 度通る道は、行ったり来たりになって分かりにくい。
  if (new Set([start, ...path].map(({ x, y }) => `${x},${y}`)).size <= path.length) return undefined;
  const free = cellsOf(size).filter((cell) => ![start, ...path].some((used) => sameCell(used, cell)));
  const stage: RobotStage = {
    ...open,
    goal,
    rocks: shuffle(free).slice(0, between(rocks)),
    gems: shuffle(path.slice(0, -1)).slice(0, between(gems)),
  };
  // くり返さなくても届く面は、くり返しの練習にならない。
  const direct = shortestProgram(stage);
  return direct && direct.length <= stage.slots ? undefined : stage;
}

/** その段階の面を、新しく 1 つ作る。必ず解ける。 */
export function makeCourse(step: number): RobotStage {
  const plan = plans[step]!;
  const attempt = plan.repeats.includes(1) ? tryMaze : tryLoop;
  for (;;) {
    const stage = attempt(plan);
    if (stage) return stage;
  }
}
