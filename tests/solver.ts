import { runProgram, type Direction, type RobotStage } from '../src/content/robot-stages';

const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

/** 命令を短いものから順に試し、最初に見つかった解き方を返す。 */
export function solve(stage: RobotStage): Direction[] | undefined {
  let programs: Direction[][] = [[]];
  for (let length = 1; length <= stage.slots; length++) {
    const next: Direction[][] = [];
    for (const program of programs) {
      for (const direction of DIRECTIONS) {
        const candidate = [...program, direction];
        const { outcome, steps } = runProgram(stage, candidate);
        if (outcome === 'goal') return candidate;
        // 1 周目でぶつかる並びは、後ろに何を足しても解けない。
        if (outcome === 'bump' && steps.length <= candidate.length) continue;
        next.push(candidate);
      }
    }
    programs = next;
  }
  return undefined;
}
