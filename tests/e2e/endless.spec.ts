import { expect, test, type Page } from '@playwright/test';
import {
  answerRound,
  missChoice,
  openEndless,
  rested,
  rightChoice,
  savedProgress,
  seedProgress,
  settled,
  solveRound,
} from './helpers';

const SECTION = 10;
let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const rest = (page: Page) => page.getByRole('main', { name: 'ひとやすみ' });

test('ずっと あそぶ: 4 つの星を混ぜて続き、10 問ごとに、続けるか終わるかを選べる', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('./');
  const stage = await openEndless(page);
  const planets: string[] = [];
  for (let i = 0; i < SECTION; i++) {
    planets.push(/planet-(\w+)/.exec((await stage.getAttribute('class'))!)![1]!);
    await solveRound(page, i, SECTION);
  }
  expect(planets.slice(0, 4)).toEqual(['sansu', 'kokugo', 'eigo', 'meirei']);
  await expect(rest(page).getByRole('img', { name: 'ほし 5こ' })).toBeVisible();
  // 5 つたまったので、新しい仲間に会ってから、続きを選ぶ。
  await page.getByRole('button', { name: 'あたらしい なかまに あう' }).tap();
  const more = page.getByRole('button', { name: 'つづける' });
  const close = page.getByRole('button', { name: 'おわる' });
  const [moreBox, closeBox] = [(await more.boundingBox())!, (await close.boundingBox())!];
  expect(moreBox.width).toBeCloseTo(closeBox.width, 0);
  expect(moreBox.height).toBeCloseTo(closeBox.height, 0);

  // 選ぶまで、勝手に次へは進まない。
  await page.waitForTimeout(3000);
  await expect(rest(page)).toBeVisible();
  await more.tap();
  await settled(page);
  await solveRound(page, 0, SECTION);
  await page.getByRole('button', { name: 'もどる' }).tap();
  await settled(page);
  await expect(page.getByRole('main', { name: 'ほしの がっこう' })).toBeVisible();
  expect(await savedProgress(page)).toMatchObject({ stars: 5, friends: 2, half: 1 });
});

test('途中でやめても、閉じても、集めた星と進みぐあいが残る', async ({ page }) => {
  test.slow();
  await page.goto('./');
  const stage = await openEndless(page, 'たしざん');
  for (let i = 0; i < 4; i++) await solveRound(page, i, SECTION);
  await expect(stage.locator('.tally')).toHaveText('2');
  await page.reload();
  await expect(page.locator('.star-count')).toHaveText('2');
  const saved = await savedProgress(page);
  expect(saved.records.addition).toEqual({ plays: 0, rounds: 4, clean: 4 });
  expect(Object.keys(saved.memory)).toHaveLength(4);
});

test('続けてできると段階が上がり、2 年生の内容に進んだことを伝える', async ({ page }) => {
  test.slow();
  await seedProgress(page, { climbs: { addition: { step: 2, run: 2 } } });
  await page.goto('./');
  const stage = await openEndless(page, 'たしざん');
  await answerRound(stage);
  await expect(stage.locator('.bubble')).toContainText('2年生の もんだいに ちょうせん！');
  await expect(stage.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1', { timeout: 9000 });
  await expect(stage.locator('.formula')).toHaveText(/^\d\d ＋ \d+ ＝ ？$/);
  expect((await savedProgress(page)).climbs.addition).toEqual({ step: 3, run: 0 });
});

test('間違えると、×印とヒント、次に答えを見せ、少しあとにもう一度出す', async ({ page }) => {
  test.slow();
  await page.goto('./');
  const stage = await openEndless(page, 'たしざん');
  const formula = await stage.locator('.formula').textContent();
  const right = await rightChoice(stage);

  const first = await missChoice(stage);
  await expect(first).toHaveClass(/is-wrong/);
  await expect(stage.locator('.bubble')).toContainText('ちがうよ');
  await expect(stage.locator('.buddy')).toHaveAttribute('data-mood', 'sad');
  // 伝えている間は、続けて押しても答えたことにならない。
  await stage.getByRole('button', { name: right, exact: true, includeHidden: true }).tap({ force: true });
  await expect(stage.locator('.is-right')).toHaveCount(0);
  await rested(stage);
  await expect(stage.locator('.is-answer')).toHaveCount(0);

  await missChoice(stage);
  await rested(stage);
  await expect(stage.locator('.bubble')).toContainText(`こたえは ${right} だよ`);
  await expect(stage.locator('.is-answer')).toHaveText(right);
  await expect(stage.locator('.choice:not(:disabled)')).toHaveCount(1);
  await stage.locator('.is-answer').tap();
  await expect(stage.locator('.bubble')).toContainText('あとで もういちど');
  await expect(stage.locator('.burst-star')).toHaveCount(0);

  for (let i = 1; i < 4; i++) await solveRound(page, i, SECTION);
  await expect(stage.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '4', { timeout: 9000 });
  await expect(stage.locator('.bubble')).toContainText('もういちど！');
  await expect(stage.locator('.formula')).toHaveText(formula!);
});

test('2 年生の漢字は、先に読みを見せてから問題にする', async ({ page }) => {
  test.slow();
  await seedProgress(page, { climbs: { 'kanji-reading': { step: 3, run: 0 } } });
  await page.goto('./');
  const stage = await openEndless(page, 'かんじクイズ');
  await expect(stage.locator('.bubble')).toContainText('あたらしい かんじだよ');
  await expect(stage.locator('.reveal')).toBeVisible();
  await expect(stage.locator('.choice')).toHaveCount(0);
  await stage.getByRole('button', { name: 'おぼえた' }).tap();
  await expect(stage.locator('.choice')).toHaveCount(4);
  await expect(stage.locator('.reveal')).toHaveCount(0);
  await answerRound(stage);
  await expect(stage.locator('.buddy')).toHaveAttribute('data-mood', 'happy');
  // 見せた直後にできても、覚えたとは数えない。
  expect((await savedProgress(page)).memory).toEqual({});
});

test('忘れたころに、前に覚えた問題をもう一度出す', async ({ page }) => {
  test.slow();
  await seedProgress(page, {
    climbs: { words: { step: 2, run: 0 } },
    memory: { 'words/ゆきだるま': { box: 1, due: 1 } },
  });
  await page.goto('./');
  const stage = await openEndless(page, 'ことばづくり');
  await solveRound(page, 0, SECTION);
  await solveRound(page, 1, SECTION);
  await expect(stage.locator('.picture')).toHaveText('⛄');
  await answerRound(stage);
  await expect(stage.locator('.buddy')).toHaveAttribute('data-mood', 'happy');
  expect((await savedProgress(page)).memory['words/ゆきだるま'].box).toBe(2);
});

test('たしざんとひきざんが 2 けたの計算まで進むと、かけざんが開く', async ({ page }) => {
  test.slow();
  await seedProgress(page, { climbs: { addition: { step: 3, run: 0 }, subtraction: { step: 2, run: 2 } } });
  await page.goto('./');
  const stage = await openEndless(page, 'ひきざん');
  await answerRound(stage);
  await expect(stage.locator('.bubble')).toContainText('「かけざん」が ひらいたよ！');
  await page.getByRole('button', { name: 'もどる' }).tap();
  await settled(page);
  const card = page.getByRole('region', { name: 'かけざん', exact: true });
  await card.scrollIntoViewIfNeeded();
  await card.getByRole('button', { name: 'かけざん ずっと' }).tap();
  await settled(page);
  await expect(page.locator('main.play .groups')).toBeVisible();
  await expect(page.locator('main.play .reveal')).toBeVisible();
});

test('20 分ほど続けて遊ぶと、ひとやすみの画面で、また明日と声をかける', async ({ page }) => {
  test.setTimeout(240_000);
  await page.clock.install();
  await page.goto('./');
  const stage = await openEndless(page, 'たしざん');
  const message = page.locator('.result-message');
  // 1 問に 2 分近くかけて、2 回の区切りまで遊ぶ。
  for (const expected of [`${SECTION}もん できたね！`, 'きょうは たくさん がんばったね。 また あした！']) {
    for (let i = 0; i < SECTION; i++) {
      await expect(stage.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(i));
      await page.clock.fastForward(115_000);
      await solveRound(page, i, SECTION);
    }
    await expect(message).toHaveText(expected);
    await page.getByRole('button', { name: 'あたらしい なかまに あう' }).tap();
    // 声をかけるだけで、続けることもできる。
    await expect(page.getByRole('button', { name: 'おわる' })).toBeVisible();
    await page.getByRole('button', { name: 'つづける' }).tap();
    await settled(page);
  }
});

test('保護者向けの画面で、1 年生より先の内容を出さないようにできる', async ({ page }) => {
  await seedProgress(page, {
    climbs: { addition: { step: 4, run: 0 }, multiplication: { step: 1, run: 0 } },
    records: { addition: { plays: 0, rounds: 30, clean: 27 } },
  });
  await page.goto('./');
  const opener = page.getByRole('button', { name: /おうちの方へ（長押し/ });
  const box = (await opener.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible({ timeout: 3000 });
  await page.mouse.up();
  await expect(dialog).toContainText('「ずっと」: 5／5段階目（3けた）');
  await dialog.getByRole('switch', { name: '1 年生より先の内容も出す' }).uncheck();
  await dialog.getByRole('button', { name: '閉じる' }).tap();

  await page.getByRole('button', { name: 'さんすうの ほし' }).tap();
  await settled(page);
  await expect(page.getByRole('region', { name: 'かけざん', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'たしざん ずっと' }).tap();
  await settled(page);
  const terms = (await page.locator('.formula').textContent())!.match(/\d+/g)!.map(Number);
  // 1 年生の範囲では、2 けたの数に足すときに、くり上がらない。
  if (terms.length === 2 && terms[0]! >= 10) expect((terms[0]! % 10) + (terms[1]! % 10)).toBeLessThan(10);
});
