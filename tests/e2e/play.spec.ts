import { expect, test } from '@playwright/test';
import {
  ARROWS,
  cardPairs,
  formulaAnswer,
  GAMES,
  openGame,
  playThrough,
  robotProgram,
  seedProgress,
  settled,
  shownTime,
  solveRound,
} from './helpers';

let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

for (const { title } of GAMES) {
  for (const level of [0, 1, 2]) {
    test(`${title}: ${level + 1} 段階目を、最後まで遊んで星を 3 つもらう`, async ({ page }) => {
      test.slow();
      await page.goto('./');
      await openGame(page, title, level);
      await playThrough(page, title);
      await expect(page.getByRole('img', { name: 'ほし 3こ' })).toBeVisible();
      await page.getByRole('button', { name: 'おわる' }).tap();
      await settled(page);
      const button = page.getByRole('region', { name: title, exact: true }).locator('.level').nth(level);
      await expect(button).toHaveAttribute('aria-label', /ほし 3こ$/);
    });
  }
}

test('間違えると、その選択肢が消えてヒントが出る。答え直せば先へ進み、にがてに残る', async ({ page }) => {
  test.slow();
  await page.goto('./');
  const stage = await openGame(page, 'たしざん', 1);
  const formula = (await stage.locator('.formula').textContent())!.replace(' ＝ ？', '');
  const answer = String(await formulaAnswer(stage));
  const names = await stage.locator('.choice').allTextContents();
  const wrong = stage.locator('.choice').nth(names.findIndex((name) => name !== answer));
  await wrong.tap();
  await expect(wrong).toBeDisabled();
  await expect(stage.locator('.bubble')).toContainText('10の まとまりを つくろう');
  await expect(stage.locator('.ten-frame').first().locator('.empty')).toHaveCount(0);
  await playThrough(page, 'たしざん');
  const weak = await page.evaluate(() => JSON.parse(localStorage.getItem('hoshi-no-gakko:progress')!).weak);
  expect(weak).toEqual({ [`addition/${formula}`]: 2 });
});

test('間違いが多くても、最後まで遊べば星を 1 つもらえる', async ({ page }) => {
  test.slow();
  await page.goto('./');
  const stage = await openGame(page, 'ひきざん', 0);
  for (let i = 0; i < 5; i++) {
    await expect(stage.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(i));
    const answer = String(await formulaAnswer(stage));
    const names = await stage.locator('.choice').allTextContents();
    await stage.locator('.choice').nth(names.findIndex((name) => name !== answer)).tap();
    await solveRound(page, 'ひきざん', i);
  }
  await expect(page.getByRole('img', { name: 'ほし 1こ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'おわる' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'つぎの むずかしさ' })).toHaveCount(0);
});

test('とけい: 指で針を回せる', async ({ page }) => {
  test.slow();
  await page.goto('./');
  const stage = await openGame(page, 'とけい', 0);
  await solveRound(page, 'とけい', 0);
  await expect(stage.locator('.clock-panel')).toBeVisible();
  // 問題が出てくる演出の間は、時計の位置が動いている。
  await page.waitForTimeout(400);
  const box = (await stage.locator('.clock').boundingBox())!;
  const [x, y, radius] = [box.x + box.width / 2, box.y + box.height / 2, box.width * 0.25];
  await page.mouse.move(x, y - radius);
  await page.mouse.down();
  await page.mouse.move(x + radius, y, { steps: 8 });
  await page.mouse.up();
  expect(await shownTime(stage)).toEqual({ hour: 3, minute: 0 });
});

test('かんじカード: 裏のカードは中身が見えず、違う組は元に戻る', async ({ page }) => {
  await page.goto('./');
  const stage = await openGame(page, 'かんじカード', 0);
  const cards = stage.locator('.card');
  for (const front of await stage.locator('.card-front').all()) await expect(front).toBeHidden();
  const [first, second] = await cardPairs(stage);
  await cards.nth(first![0]).tap();
  await cards.nth(second![1]).tap();
  await expect(stage.locator('.card.is-open')).toHaveCount(2);
  await expect(stage.locator('.card.is-open')).toHaveCount(0, { timeout: 3000 });
});

test('めいれい たんけん: 失敗しても命令は残り、直して解ける', async ({ page }) => {
  await page.goto('./');
  const stage = await openGame(page, 'めいれい たんけん', 1);
  const program = await robotProgram(stage);
  const arrow = (name: string) => stage.locator('.arrows').getByRole('button', { name });
  for (const direction of program.slice(0, -1)) await arrow(ARROWS[direction]).tap();
  await stage.getByRole('button', { name: 'スタート' }).tap();
  await expect(stage.locator('.buddy')).toHaveAttribute('data-mood', 'sad', { timeout: 6000 });
  await expect(stage.locator('.command[aria-label]')).toHaveCount(program.length - 1);
  await expect(stage.locator('.is-running')).toHaveCount(0);
  await arrow(ARROWS[program.at(-1)!]).tap();
  await stage.getByRole('button', { name: 'スタート' }).tap();
  await expect(stage.locator('.buddy')).toHaveAttribute('data-mood', 'happy', { timeout: 6000 });
});

test('星が 5 つたまると仲間に会え、相棒にすると次に開いても残る', async ({ page }) => {
  test.slow();
  await seedProgress(page, { stars: 4 });
  await page.goto('./');
  await openGame(page, 'もしも わけ', 0);
  await playThrough(page, 'もしも わけ');
  await page.getByRole('button', { name: 'あたらしい なかまに あう' }).tap();
  await expect(page.locator('.result-message')).toHaveText('ぽこが なかまに なった！');
  await page.getByRole('button', { name: 'あいぼうに する' }).tap();
  await page.reload();
  await expect(page.getByRole('button', { name: 'ぽこ' })).toBeVisible();
  await page.getByRole('button', { name: 'ほしのこ ずかん' }).tap();
  await settled(page);
  await expect(page.locator('button.friend-card')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'ぽこ' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'ほしまる' }).tap();
  await expect(page.getByRole('button', { name: 'ほしまる' })).toHaveAttribute('aria-pressed', 'true');
});

test('保護者向けの画面は長押しでだけ開き、記録を見て消せる', async ({ page }) => {
  await seedProgress(page, {
    stars: 7,
    friends: 2,
    records: { addition: { plays: 3, rounds: 15, clean: 12 } },
    weak: { 'addition/8 ＋ 7': 4 },
  });
  await page.goto('./');
  const opener = page.getByRole('button', { name: /おうちの方へ（長押し/ });
  const dialog = page.getByRole('dialog');
  await opener.tap();
  await page.waitForTimeout(1400);
  await expect(dialog).toBeHidden();

  const box = (await opener.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(dialog).toBeVisible({ timeout: 3000 });
  await page.mouse.up();
  await expect(dialog.getByRole('row', { name: /たしざん/ })).toContainText('80%');
  await expect(dialog).toContainText('にがて: 8 ＋ 7');

  await dialog.getByRole('switch', { name: '読み上げ' }).uncheck();
  await dialog.getByRole('button', { name: '記録をすべて消す' }).tap();
  await dialog.getByRole('button', { name: 'やめる' }).tap();
  await dialog.getByRole('button', { name: '記録をすべて消す' }).tap();
  await dialog.getByRole('button', { name: '消す', exact: true }).tap();
  await settled(page);
  await expect(page.locator('.star-count')).toHaveText('0');

  const saved = await page.evaluate(() => ({
    progress: JSON.parse(localStorage.getItem('hoshi-no-gakko:progress')!),
    settings: JSON.parse(localStorage.getItem('hoshi-no-gakko:settings')!),
  }));
  expect(saved.progress).toMatchObject({ stars: 0, friends: 1, records: {}, weak: {} });
  expect(saved.settings).toMatchObject({ sound: true, voice: false });
});

test('ホーム画面への追加の案内は、閉じると次から出ない', async ({ page }) => {
  await page.goto('./');
  const notice = page.locator('.install-notice');
  await expect(notice).toBeVisible();
  await page.getByRole('button', { name: 'この案内を閉じる' }).tap();
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.planet-button')).toHaveCount(4);
  await expect(notice).toHaveCount(0);
});
