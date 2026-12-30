import { OPEN_STEPS, type Game } from '../games/game';
import { isFresh, type Turn } from '../games/journey';
import { go, type Screen } from '../lib/app';
import { button } from '../lib/dom';
import { player } from '../lib/player';
import { onRelease } from '../lib/press';
import { applyAnswer, applyPlay, dayNumber, weightOf, type Level, type RoundResult } from '../lib/progress';
import { planetScreen } from './planet';
import { rewardScreen } from './reward';
import { runScreen } from './run';

const MESSAGES = {
  1: 'さいごまで できたね！',
  2: 'いい ちょうし！',
  3: 'かんぺき！',
} as const;

/** 段階を選んで遊ぶ、1 回分の遊び。間違えた問題は、最後にもう一度出す。 */
export function playScreen(game: Game, level: Level): Screen {
  return (signal) => {
    const turns: Turn[] = game
      .rounds(level, weightOf(player.progress, game.id))
      .map((round) => ({ game, round, fresh: isFresh(player.progress, game, round), retry: false }));
    const results: RoundResult[] = [];
    return runScreen<Turn>({
      label: game.title,
      length: () => turns.length,
      turn: (index) => turns[index]!,
      answer(turn, clean) {
        const { round, fresh, retry } = turn;
        const answer = { key: round.key, clean, fact: round.kind === 'fact', practice: fresh || retry };
        player.update(applyAnswer(player.progress, game.id, answer, dayNumber()));
        if (retry) return undefined;
        results.push(answer);
        if (!clean && round.kind !== 'play') turns.push({ ...turn, fresh: false, retry: true });
        return undefined;
      },
      back: (at) => go(planetScreen(game.planet), at),
      end: (at) => go(resultScreen(game, level, results), at),
    })(signal);
  };
}

/** もらった星を記録して見せる。 */
function resultScreen(game: Game, level: Level, results: readonly RoundResult[]): Screen {
  const { progress, earned } = applyPlay(player.progress, game.id, level, results);
  player.update(progress);
  return rewardScreen({
    label: 'けっか',
    earned,
    total: 3,
    message: MESSAGES[earned],
    speech: `${MESSAGES[earned]} ほしを ${earned}こ もらったよ`,
    buttons(signal) {
      const again = button('key', 'もういちど', '<span>もういちど</span>');
      onRelease(again, signal, (at) => go(playScreen(game, level), at));
      const close = button('key', 'おわる', '<span>おわる</span>');
      onRelease(close, signal, (at) => go(planetScreen(game.planet), at));
      if (earned < 3 || level + 1 >= OPEN_STEPS) return [again, close];
      const next = button('key key-main', 'つぎの むずかしさ', '<span>つぎの むずかしさ</span>');
      onRelease(next, signal, (at) => go(playScreen(game, (level + 1) as Level), at));
      return [next, again, close];
    },
  });
}
