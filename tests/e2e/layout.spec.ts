import { expect, test, type Page } from '@playwright/test';
import { kanaCharacters, kanjiCharacters, secondGradeKanji } from '../../src/content/characters';
import {
  GAMES,
  missChoice,
  OPENED,
  openEndless,
  openGame,
  rested,
  seedProgress,
  settled,
  type Title,
} from './helpers';

/** 画面に出ているものが、はみ出さず、重ならず、ボタンは指で押せる大きさかを確かめる。 */
async function checkLayout(page: Page, where: string): Promise<void> {
  const problems = await page.evaluate(() => {
    const found: string[] = [];
    const boxes = [...document.querySelectorAll<HTMLElement>('main button')]
      .filter((node) => node.checkVisibility({ visibilityProperty: true }) && !node.closest('dialog, .scroll'))
      .map((node) => ({ name: node.getAttribute('aria-label') ?? '', node, box: node.getBoundingClientRect() }));
    const outside = ({ left, top, right, bottom }: DOMRect) =>
      left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1;
    for (const { name, node, box } of boxes) {
      if (outside(box)) found.push(`画面の外: ${name}`);
      if (Math.min(box.width, box.height) < 36) found.push(`小さい: ${name} ${box.width}x${box.height}`);
      const range = document.createRange();
      range.selectNodeContents(node.querySelector('b, span') ?? node);
      const text = range.getBoundingClientRect();
      if (text.left < box.left || text.right > box.right) found.push(`文字があふれる: ${name}`);
    }
    boxes.forEach((a, i) => {
      for (const b of boxes.slice(i + 1)) {
        const width = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
        const height = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
        if (width > 6 && height > 6) found.push(`重なり: ${a.name} と ${b.name}`);
      }
    });
    const sky = document.querySelector('.sky')?.getBoundingClientRect();
    for (const star of document.querySelectorAll('.sky-star')) {
      const box = star.querySelector('path')!.getBoundingClientRect();
      const label = star.querySelector('b')!;
      const inSky = box.left >= sky!.left && box.right <= sky!.right && box.top >= sky!.top && box.bottom <= sky!.bottom;
      if (!inSky) found.push(`星が夜空の外: ${label.textContent}`);
      if (label.getBoundingClientRect().width > box.width * 0.75) found.push(`文字が星より大きい: ${label.textContent}`);
    }
    const board = document.querySelector('.board')?.getBoundingClientRect();
    for (const node of document.querySelectorAll('.board > *')) {
      const box = node.getBoundingClientRect();
      if (box.width === 0) continue;
      if (outside(box)) found.push(`問題が画面の外: ${node.className}`);
      if (board && (box.top < board.top - 3 || box.bottom > board.bottom + 3)) {
        found.push(`問題がはみ出す: ${node.className}`);
      }
    }
    return found;
  });
  expect(problems, where).toEqual([]);
}

/** 子ども向けの画面に、1 年生で習わない漢字がないかを確かめる。2 年生の漢字の問題では、その字も許す。 */
async function checkLetters(page: Page, where: string, more = ''): Promise<void> {
  const text = await page.evaluate(() => {
    const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
    let all = '';
    while (walker.nextNode()) {
      const { parentElement, nodeValue } = walker.currentNode;
      if (!parentElement!.closest('.for-parent')) all += nodeValue;
    }
    return all;
  });
  const letters = [...text].filter((letter) => !/[\s\p{Extended_Pictographic}\p{Emoji_Component}]/u.test(letter));
  const known = kanaCharacters + kanjiCharacters + more;
  expect(letters.filter((letter) => !known.includes(letter)), where).toEqual([]);
}

const sizes = [
  { width: 375, height: 553 },
  { width: 430, height: 932 },
  { width: 667, height: 331 },
];

test('最初の画面と星の画面が、小さい画面や横向きでも収まる', async ({ page }) => {
  test.slow();
  await seedProgress(page, OPENED);
  for (const size of [page.viewportSize()!, ...sizes]) {
    await page.setViewportSize(size);
    await page.goto('./');
    await checkLayout(page, `最初 ${size.width}x${size.height}`);
    await checkLetters(page, '最初');
    for (const planet of new Set(GAMES.map((game) => game.planet))) {
      await page.goto('./');
      await page.getByRole('button', { name: `${planet}の ほし` }).tap();
      await settled(page);
      await checkLayout(page, `${planet} ${size.width}x${size.height}`);
      await checkLetters(page, planet);
    }
  }
});

for (const { title } of GAMES) {
  test(`${title}: 小さい画面や横向きでも収まり、習わない漢字が出ない`, async ({ page }) => {
    test.slow();
    await seedProgress(page, OPENED);
    for (const size of [page.viewportSize()!, ...sizes]) {
      await page.setViewportSize(size);
      for (const level of [0, 1, 2]) {
        await page.goto('./');
        await openGame(page, title, level);
        await page.waitForTimeout(400);
        await checkLayout(page, `${title} ${level + 1} ${size.width}x${size.height}`);
        await checkLetters(page, title);
      }
    }
  });
}

/** いまの段階から「ずっと」を始める。 */
async function openStep(page: Page, id: string, title: Title, step: number) {
  await page.goto('./');
  await page.evaluate((climbs) => {
    const progress = { version: 1, stars: 0, friends: 1, partner: 0, best: {}, records: {}, weak: {}, climbs };
    localStorage.setItem('hoshi-no-gakko:progress', JSON.stringify(progress));
  }, { [id]: { step, run: 0 } });
  await page.reload();
  return openEndless(page, title);
}

for (const { id, title, steps } of GAMES) {
  test(`${title}: 「ずっと」の先の段階と、ヒントや答えを見せた画面も収まる`, async ({ page }) => {
    test.setTimeout(300_000);
    const more = id.startsWith('kanji') ? secondGradeKanji : '';
    for (const size of sizes) {
      await page.setViewportSize(size);
      for (let step = Math.min(3, steps - 1); step < steps; step++) {
        const where = `${title} ${step + 1} ${size.width}x${size.height}`;
        const stage = await openStep(page, id, title, step);
        const check = async (state: string) => {
          await page.waitForTimeout(400);
          await checkLayout(page, `${where} ${state}`);
          await checkLetters(page, where, more);
        };
        await check('問題');
        const learned = stage.getByRole('button', { name: 'おぼえた' });
        if ((await learned.count()) > 0) {
          await learned.tap();
          await check('見せたあと');
        }
        if ((await stage.locator('.choice').count()) === 0) continue;
        await missChoice(stage);
        await rested(stage);
        await check('ヒント');
        if ((await stage.locator('.clock').count()) > 0) continue;
        await missChoice(stage);
        await rested(stage);
        await check('答え');
        await stage.locator('.is-answer').tap();
        await check('できたあと');
      }
    }
  });
}

test('図鑑は、仲間が増え続けても最後までスクロールして見られ、次の仲間の影が続く', async ({ page }) => {
  await seedProgress(page, { stars: 300, friends: 61, partner: 60 });
  await page.goto('./');
  await page.getByRole('button', { name: 'ほしのこ ずかん' }).tap();
  await settled(page);
  const cards = page.locator('button.friend-card');
  await expect(cards).toHaveCount(61);
  await expect(page.locator('.friend-card.is-unknown')).toHaveCount(3);
  await cards.last().scrollIntoViewIfNeeded();
  await expect(cards.last()).toBeInViewport();
  await expect(cards.last()).toHaveAttribute('aria-pressed', 'true');
  await checkLetters(page, '図鑑');
});
