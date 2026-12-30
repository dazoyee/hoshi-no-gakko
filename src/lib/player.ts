import { friends } from '../art/friends';
import { emptyProgress, readProgress, writeProgress, type Progress } from './progress';

/** 遊んでいる子の記録。変えるときは update を通して、そのつど保存する。 */
export const player = {
  progress: readProgress(friends.length),
  update(progress: Progress): void {
    player.progress = progress;
    writeProgress(progress);
  },
  reset(): void {
    player.update(emptyProgress());
  },
};
