import { expect, type Locator, type Page } from '@playwright/test';
import { sameTime, timeText, wrapHour, type Time } from '../../src/content/clock';
import { englishLevels } from '../../src/content/english';
import { kanjiLevels } from '../../src/content/kanji';
import { robotLevels, type Cell, type Direction } from '../../src/content/robot-stages';
import { ruleLevels, type ColorName, type ShapeName } from '../../src/content/sorting';
import { wordLevels } from '../../src/content/words';
import { solve } from '../solver';

export const GAMES = [
  { planet: 'さんすう', title: 'たしざん', rounds: 5 },
  { planet: 'さんすう', title: 'ひきざん', rounds: 5 },
  { planet: 'さんすう', title: 'とけい', rounds: 5 },
  { planet: 'さんすう', title: 'かずの せいざ', rounds: 2 },
  { planet: 'こくご', title: 'ことばづくり', rounds: 5 },
  { planet: 'こくご', title: 'かんじクイズ', rounds: 5 },
  { planet: 'こくご', title: 'かんじカード', rounds: 2 },
  { planet: 'えいご', title: 'きいて タッチ', rounds: 5 },
  { planet: 'えいご', title: 'ABCの せいざ', rounds: 2 },
  { planet: 'めいれい', title: 'めいれい たんけん', rounds: 3 },
  { planet: 'めいれい', title: 'もしも わけ', rounds: 3 },
] as const;
export type Title = (typeof GAMES)[number]['title'];

/** 画面が開く演出が終わり、前の画面が消えるまで待つ。 */
export async function settled(page: Page): Promise<void> {
  await expect(page.locator('main')).toHaveCount(1);
}

export async function openGame(page: Page, title: Title, level: number): Promise<Locator> {
  const { planet } = GAMES.find((game) => game.title === title)!;
  await page.getByRole('button', { name: `${planet}の ほし` }).tap();
  await settled(page);
  await page.getByRole('region', { name: title, exact: true }).locator('.level').nth(level).tap();
  await settled(page);
  return page.locator('main.play');
}

export async function seedProgress(page: Page, progress: Record<string, unknown>): Promise<void> {
  const seed = { version: 1, stars: 0, friends: 1, partner: 0, best: {}, records: {}, weak: {}, ...progress };
  await page.addInitScript((value) => {
    const key = 'hoshi-no-gakko:progress';
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value));
  }, seed);
}

const choice = (stage: Locator, name: string) => stage.locator('.choices').getByRole('button', { name, exact: true });

export async function formulaAnswer(stage: Locator): Promise<number> {
  const text = (await stage.locator('.formula').textContent())!.replace(/＝.*$/, '');
  return [...text.matchAll(/([＋－]?)\s*(\d+)/g)].reduce(
    (sum, [, sign, digits]) => sum + (sign === '－' ? -1 : 1) * Number(digits),
    0,
  );
}

export async function shownTime(stage: Locator): Promise<Time> {
  const angle = async (hand: string) =>
    Number(/rotate\(([\d.]+)/.exec((await stage.locator(hand).getAttribute('transform'))!)![1]);
  return {
    hour: wrapHour(Math.floor((await angle('.hand-hour')) / 30)),
    minute: Math.round((await angle('.hand-minute')) / 6),
  };
}

async function solveClock(stage: Locator): Promise<void> {
  if ((await stage.locator('.choices').count()) > 0) {
    await choice(stage, timeText(await shownTime(stage))).tap();
    return;
  }
  const asked = (await stage.locator('.bubble').textContent())!;
  const [, hour, half, minute] = /(\d+)じ(はん)?(?: (\d+)[ふぷ]ん)?に/.exec(asked)!;
  const target: Time = { hour: Number(hour), minute: half ? 30 : Number(minute ?? 0) };
  for (let i = 0; i < 24; i++) {
    const now = await shownTime(stage);
    if (sameTime(now, target)) break;
    const hand = now.hour === target.hour ? 'ながい はり' : 'みじかい はり';
    await stage.getByRole('button', { name: `${hand}を すすめる` }).tap();
  }
  await stage.getByRole('button', { name: 'できた' }).tap();
}

async function solveStars(stage: Locator): Promise<void> {
  for (const star of await stage.locator('.sky-star').all()) await star.tap();
}

async function solveWords(stage: Locator): Promise<void> {
  const picture = await stage.locator('.picture').textContent();
  const slots = await stage.locator('.slot').count();
  const tiles = await stage.locator('.tile').allTextContents();
  const { text } = wordLevels
    .flat()
    .find((word) => word.picture === picture && word.text.length === slots && [...word.text].every((l) => tiles.includes(l)))!;
  for (const letter of text) {
    const tile = stage.locator('.tile:not(.is-used)').and(stage.getByRole('button', { name: letter, exact: true }));
    await tile.first().tap();
  }
}

async function solveKanji(stage: Locator): Promise<void> {
  const text = await stage.locator('.question').textContent();
  const item = kanjiLevels.flat().find(({ word, reading }) => word === text || reading === text)!;
  await choice(stage, item.word === text ? item.reading : item.word).tap();
}

/** そろう組を、カードの番号（漢字・絵）で返す。 */
export async function cardPairs(stage: Locator): Promise<[number, number][]> {
  const faces = await stage.locator('.card').evaluateAll((cards) =>
    cards.map((card) => ({
      word: card.querySelector('.kanji')?.textContent ?? null,
      reading: card.querySelector('small')?.textContent ?? null,
    })),
  );
  return faces.flatMap(({ word }, i): [number, number][] => {
    if (!word) return [];
    const { reading } = kanjiLevels.flat().find((item) => item.word === word)!;
    return [[i, faces.findIndex((face) => face.reading === reading)]];
  });
}

async function solveCards(stage: Locator): Promise<void> {
  const cards = stage.locator('.card');
  for (const pair of await cardPairs(stage)) for (const index of pair) await cards.nth(index).tap();
}

async function solveListening(stage: Locator): Promise<void> {
  const word = await stage.locator('.english b').textContent();
  const item = englishLevels.flat(2).find((candidate) => candidate.word === word)!;
  await choice(stage, item.meaning).tap();
}

export async function robotProgram(stage: Locator): Promise<Direction[]> {
  const cellsOf = (selector: string) =>
    stage.locator(selector).evaluateAll((nodes) =>
      nodes.map((node) => {
        const { style } = node as HTMLElement;
        return `${style.getPropertyValue('--x')},${style.getPropertyValue('--y')}`;
      }),
    );
  const text = (cells: readonly Cell[]) => cells.map(({ x, y }) => `${x},${y}`);
  const shown = [await cellsOf('.robot'), await cellsOf('.flag'), await cellsOf('.rock'), await cellsOf('.gem')];
  const slots = await stage.locator('.command').count();
  const course = robotLevels
    .flat()
    .find(
      (item) =>
        item.slots === slots &&
        JSON.stringify([text([item.start]), text([item.goal]), text(item.rocks), text(item.gems)]) ===
          JSON.stringify(shown),
    )!;
  return solve(course)!;
}

export const ARROWS: Record<Direction, string> = { left: 'ひだり', up: 'うえ', down: 'した', right: 'みぎ' };

async function solveRobot(stage: Locator): Promise<void> {
  for (const direction of await robotProgram(stage)) {
    await stage.locator('.arrows').getByRole('button', { name: ARROWS[direction] }).tap();
  }
  await stage.getByRole('button', { name: 'スタート' }).tap();
}

async function sortingAnswer(stage: Locator): Promise<'はい' | 'いいえ'> {
  const condition = await stage.locator('.gate b').textContent();
  const [color, shape] = (await stage.locator('.belt-item').getAttribute('aria-label'))!.split('の ');
  const rule = ruleLevels.flat().find((candidate) => candidate.condition === condition)!;
  return rule.test({ color: color as ColorName, shape: shape as ShapeName }) ? 'はい' : 'いいえ';
}

async function solveSorting(stage: Locator): Promise<void> {
  for (let i = 0; i < 6; i++) {
    await stage.getByRole('button', { name: await sortingAnswer(stage), exact: true }).tap();
    await expect(stage.locator('.pips .is-done')).toHaveCount(i + 1);
    // 次の物が流れてくるまで待つ。
    if (i < 5) await stage.page().waitForTimeout(550);
  }
}

const solvers: Record<Title, (stage: Locator) => Promise<void>> = {
  たしざん: async (stage) => choice(stage, String(await formulaAnswer(stage))).tap(),
  ひきざん: async (stage) => choice(stage, String(await formulaAnswer(stage))).tap(),
  とけい: solveClock,
  'かずの せいざ': solveStars,
  ことばづくり: solveWords,
  かんじクイズ: solveKanji,
  かんじカード: solveCards,
  'きいて タッチ': solveListening,
  'ABCの せいざ': solveStars,
  'めいれい たんけん': solveRobot,
  'もしも わけ': solveSorting,
};

/** いま出ている問題を 1 つ解いて、次の問題か結果の画面が出るまで待つ。 */
export async function solveRound(page: Page, title: Title, index: number): Promise<void> {
  const stage = page.locator('main.play');
  const { rounds } = GAMES.find((game) => game.title === title)!;
  await expect(stage.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(index));
  await solvers[title](stage);
  await expect(stage.locator('.buddy')).toHaveAttribute('data-mood', 'happy', { timeout: 9000 });
  if (index + 1 < rounds) {
    await expect(stage.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(index + 1));
  } else {
    await expect(page.getByRole('main', { name: 'けっか' })).toBeVisible();
    await settled(page);
  }
}

export async function playThrough(page: Page, title: Title): Promise<void> {
  const { rounds } = GAMES.find((game) => game.title === title)!;
  for (let i = 0; i < rounds; i++) await solveRound(page, title, i);
}
