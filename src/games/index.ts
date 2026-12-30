import type { PlanetId } from '../art/planets';
import { additionGame, subtractionGame } from './arithmetic';
import { clockGame } from './clock';
import { letterStarsGame, numberStarsGame } from './constellation';
import type { Game } from './game';
import { kanjiCardsGame } from './kanji-cards';
import { kanjiReadingGame } from './kanji-reading';
import { listeningGame } from './listening';
import { multiplicationGame } from './multiplication';
import { robotGame } from './robot';
import { sortingGame } from './sorting';
import { wordsGame } from './words';

/** 遊びを増やすときは、ここに足す。星ごとに、この順で並ぶ。 */
export const games: readonly Game[] = [
  additionGame,
  subtractionGame,
  multiplicationGame,
  clockGame,
  numberStarsGame,
  wordsGame,
  kanjiReadingGame,
  kanjiCardsGame,
  listeningGame,
  letterStarsGame,
  robotGame,
  sortingGame,
];

export interface Planet {
  id: PlanetId;
  title: string;
  /** 「ずっと」で、星の画面から選べる段階より先へ進んだときに伝える言葉。 */
  beyond: string;
}

export const planets: readonly Planet[] = [
  { id: 'sansu', title: 'さんすう', beyond: '2年生の もんだいに ちょうせん！' },
  { id: 'kokugo', title: 'こくご', beyond: '2年生の もんだいに ちょうせん！' },
  { id: 'eigo', title: 'えいご', beyond: 'あたらしい えいごに ちょうせん！' },
  { id: 'meirei', title: 'めいれい', beyond: 'もっと むずかしい めいれいに ちょうせん！' },
];
