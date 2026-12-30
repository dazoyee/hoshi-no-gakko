import { expect, type Locator, type Page } from '@playwright/test';
import { addMinutes, sameTime, timeText, wrapHour, type Time } from '../../src/content/clock';
import { englishLevels } from '../../src/content/english';
import { kanjiLevels } from '../../src/content/kanji';
import { shortestProgram } from '../../src/content/robot-courses';
import type { Cell, Direction, RobotStage } from '../../src/content/robot-stages';
import { ruleLevels, type ColorName, type ShapeName } from '../../src/content/sorting';
import { wordLevels } from '../../src/content/words';
import { solve } from '../solver';

export const GAMES = [
  { id: 'addition', planet: 'さんすう', title: 'たしざん', rounds: 5, steps: 5 },
  { id: 'subtraction', planet: 'さんすう', title: 'ひきざん', rounds: 5, steps: 5 },
  { id: 'multiplication', planet: 'さんすう', title: 'かけざん', rounds: 5, steps: 4 },
  { id: 'clock', planet: 'さんすう', title: 'とけい', rounds: 5, steps: 5 },
  { id: 'number-stars', planet: 'さんすう', title: 'かずの せいざ', rounds: 2, steps: 6 },
  { id: 'words', planet: 'こくご', title: 'ことばづくり', rounds: 5, steps: 5 },
  { id: 'kanji-reading', planet: 'こくご', title: 'かんじクイズ', rounds: 5, steps: 9 },
  { id: 'kanji-cards', planet: 'こくご', title: 'かんじカード', rounds: 2, steps: 4 },
  { id: 'listening', planet: 'えいご', title: 'きいて タッチ', rounds: 5, steps: 6 },
  { id: 'letter-stars', planet: 'えいご', title: 'ABCの せいざ', rounds: 2, steps: 5 },
  { id: 'robot', planet: 'めいれい', title: 'めいれい たんけん', rounds: 3, steps: 5 },
  { id: 'sorting', planet: 'めいれい', title: 'もしも わけ', rounds: 3, steps: 4 },
] as const;
export type Title = (typeof GAMES)[number]['title'];

/** 画面が開く演出が終わり、前の画面が消えるまで待つ。 */
export async function settled(page: Page): Promise<void> {
  await expect(page.locator('main')).toHaveCount(1);
}

async function openPlanet(page: Page, title: Title): Promise<Locator> {
  const { planet } = GAMES.find((game) => game.title === title)!;
  await page.getByRole('button', { name: `${planet}の ほし` }).tap();
  await settled(page);
  return page.getByRole('region', { name: title, exact: true });
}

export async function openGame(page: Page, title: Title, level: number): Promise<Locator> {
  await (await openPlanet(page, title)).locator('.level').nth(level).tap();
  await settled(page);
  return page.locator('main.play');
}

/** 「ずっと」を始める。title がなければ、4 つの星を混ぜる。 */
export async function openEndless(page: Page, title?: Title): Promise<Locator> {
  if (title) await (await openPlanet(page, title)).getByRole('button', { name: `${title} ずっと` }).tap();
  else await page.getByRole('button', { name: 'ずっと あそぶ' }).tap();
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

export const savedProgress = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('hoshi-no-gakko:progress')!));

/** かけざんは、たしざんとひきざんが進むまで出ないので、開いた状態から始める。 */
export const OPENED = { climbs: { multiplication: { step: 0, run: 0 } } };

const choice = (stage: Locator, name: string) => stage.locator('.choices').getByRole('button', { name, exact: true });

export async function formulaAnswer(stage: Locator): Promise<number> {
  const text = (await stage.locator('.formula').textContent())!.replace(/＝.*$/, '');
  const product = /(\d+) × (\d+)/.exec(text);
  if (product) return Number(product[1]) * Number(product[2]);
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

/** 選択肢の問題の正解を、画面に出ているものだけから求める。 */
export async function rightChoice(stage: Locator): Promise<string> {
  if ((await stage.locator('.formula').count()) > 0) return String(await formulaAnswer(stage));
  if ((await stage.locator('.clock').count()) > 0) {
    const asked = (await stage.locator('.bubble').textContent())!;
    const [, hours, minutes] = /(?:(\d+)じかん|(\d+)[ふぷ]ん)ご/.exec(asked) ?? [];
    return timeText(addMinutes(await shownTime(stage), Number(hours ?? 0) * 60 + Number(minutes ?? 0)));
  }
  if ((await stage.locator('.listening').count()) > 0) {
    const word = await stage.locator('.english b').textContent();
    return englishLevels.flat(2).find((candidate) => candidate.word === word)!.meaning;
  }
  const text = await stage.locator('.question').textContent();
  const item = kanjiLevels.flat().find(({ word, reading }) => word === text || reading === text)!;
  return item.word === text ? item.reading : item.word;
}

async function solveClockSet(stage: Locator): Promise<void> {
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

/** 画面に置かれた物から面を読み取り、命令の並びを求める。 */
export async function robotProgram(stage: Locator): Promise<Direction[]> {
  const cellsOf = (selector: string): Promise<Cell[]> =>
    stage.locator(selector).evaluateAll((nodes) =>
      nodes.map((node) => {
        const { style } = node as HTMLElement;
        return { x: Number(style.getPropertyValue('--x')), y: Number(style.getPropertyValue('--y')) };
      }),
    );
  const [start] = await cellsOf('.robot');
  const [goal] = await cellsOf('.flag');
  const repeat = stage.locator('.repeat');
  const course: RobotStage = {
    name: '',
    size: await stage
      .locator('.grid')
      .evaluate((node) => Number((node as HTMLElement).style.getPropertyValue('--size'))),
    start: start!,
    goal: goal!,
    rocks: await cellsOf('.rock'),
    gems: await cellsOf('.gem'),
    slots: await stage.locator('.command').count(),
    repeat: (await repeat.count()) > 0 ? Number((await repeat.textContent())!.slice(1)) : 1,
  };
  return (course.repeat === 1 ? shortestProgram(course) : solve(course))!;
}

export const ARROWS: Record<Direction, string> = { left: 'ひだり', up: 'うえ', down: 'した', right: 'みぎ' };

async function solveRobot(stage: Locator): Promise<void> {
  for (const direction of await robotProgram(stage)) {
    await stage.locator('.arrows').getByRole('button', { name: ARROWS[direction] }).tap();
  }
  await stage.getByRole('button', { name: 'スタート' }).tap();
}

export async function sortingAnswer(stage: Locator): Promise<'はい' | 'いいえ'> {
  const condition = await stage.locator('.gate b').textContent();
  const [color, shape] = (await stage.locator('.belt-item').getAttribute('aria-label'))!.split('の ');
  const rule = ruleLevels.flat().find((candidate) => candidate.condition === condition)!;
  return rule.test({ color: color as ColorName, shape: shape as ShapeName }) ? 'はい' : 'いいえ';
}

async function solveSorting(stage: Locator): Promise<void> {
  const total = await stage.locator('.pips li').count();
  for (let done = await stage.locator('.pips .is-done').count(); done < total; done++) {
    await stage.getByRole('button', { name: await sortingAnswer(stage), exact: true }).tap();
    await expect(stage.locator('.pips .is-done')).toHaveCount(done + 1);
    // 次の物が流れてくるまで待つ。
    if (done + 1 < total) await stage.page().waitForTimeout(550);
  }
}

/** いま出ている問題を、画面に出ているものから種類を見分けて解く。 */
export async function answerRound(stage: Locator): Promise<void> {
  const has = async (selector: string) => (await stage.locator(selector).count()) > 0;
  const learned = stage.getByRole('button', { name: 'おぼえた' });
  if ((await learned.count()) > 0) {
    await learned.tap();
    await expect(learned).toHaveCount(0);
  }
  if (await has('.sky')) for (const star of await stage.locator('.sky-star').all()) await star.tap();
  else if (await has('.tiles')) await solveWords(stage);
  else if (await has('.card')) {
    for (const pair of await cardPairs(stage)) for (const index of pair) await stage.locator('.card').nth(index).tap();
  } else if (await has('.grid')) await solveRobot(stage);
  else if (await has('.belt')) await solveSorting(stage);
  else if (await has('.clock-panel')) await solveClockSet(stage);
  else await choice(stage, await rightChoice(stage)).tap();
}

/** 選択肢の問題で、わざと間違える。まだ押せる違う答えを 1 つ押す。 */
export async function missChoice(stage: Locator): Promise<Locator> {
  const right = await rightChoice(stage);
  const names = await stage
    .locator('.choice:not(:disabled)')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')!));
  const wrong = choice(stage, names.find((name) => name !== right)!);
  await wrong.tap();
  return wrong;
}

/** 間違えたことを伝える間が終わり、また押せるようになるまで待つ。 */
export async function rested(stage: Locator): Promise<void> {
  await expect(stage.locator('.controls')).toHaveJSProperty('inert', false);
}

/** いま出ている問題を 1 つ解いて、次の問題か、終わりの画面が出るまで待つ。 */
export async function solveRound(page: Page, index: number, total: number): Promise<void> {
  const stage = page.locator('main.play');
  const progress = stage.getByRole('progressbar');
  await expect(progress).toHaveAttribute('aria-valuenow', String(index));
  await answerRound(stage);
  if (index + 1 < total) {
    await expect(progress).toHaveAttribute('aria-valuenow', String(index + 1), { timeout: 12_000 });
  } else {
    await expect(page.locator('main.result')).toBeVisible({ timeout: 12_000 });
    await settled(page);
  }
}

/** from 問目から、最後まで解く。 */
export async function playThrough(page: Page, total: number, from = 0): Promise<void> {
  for (let i = from; i < total; i++) await solveRound(page, i, total);
}
