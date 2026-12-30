import { expect, test } from '@playwright/test';
import {
  answerRound,
  ARROWS,
  cardPairs,
  GAMES,
  missChoice,
  OPENED,
  openGame,
  playThrough,
  rested,
  rightChoice,
  robotProgram,
  savedProgress,
  seedProgress,
  settled,
  shownTime,
  solveRound,
  sortingAnswer,
} from './helpers';

let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

for (const { title, rounds } of GAMES) {
  for (const level of [0, 1, 2]) {
    test(`${title}: ${level + 1} 段階目を、最後まで遊んで星を 3 つもらう`, async ({ page }) => {
      test.slow();
      await seedProgress(page, OPENED);
      await page.goto('./');
      await openGame(page, title, level);
      await playThrough(page, rounds);
      await expect(page.getByRole('img', { name: 'ほし 3こ' })).toBeVisible();
      await page.getByRole('button', { name: 'おわる' }).tap();
      await settled(page);
      const button = page.getByRole('region', { name: title, exact: true }).locator('.level').nth(level);
      await expect(button).toHaveAttribute('aria-label', /ほし 3こ$/);
    });
  }
}

test('間違えると×印とヒントが出て、最後にもう一度挑戦する。にがてにも残る', async ({ page }) => {
  test.slow();
  await page.goto('./');
  const stage = await openGame(page, 'たしざん', 1);
  const formula = (await stage.locator('.formula').textContent())!.replace(' ＝ ？', '');
  const wrong = await missChoice(stage);
  await expect(wrong).toHaveClass(/is-wrong/);
  await expect(stage.locator('.bubble')).toContainText('ちがうよ');
  await rested(stage);
  await expect(wrong).toBeDisabled();
  await expect(stage.locator('.bubble')).toContainText('10の まとまりを つくろう');
  await expect(stage.locator('.ten-frame').first().locator('.empty')).toHaveCount(0);
  await playThrough(page, 6);
  // 星は、最初の挑戦だけで決まる。もう一度の挑戦でできても、にがての印は 1 つ残る。
  await expect(page.getByRole('img', { name: 'ほし 3こ' })).toBeVisible();
  const { weak, records } = await savedProgress(page);
  expect(weak).toEqual({ [`addition/${formula}`]: 1 });
  expect(records.addition).toEqual({ plays: 1, rounds: 5, clean: 4 });
});

test('間違いが多くても、最後まで遊べば星を 1 つもらえる', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('./');
  const stage = await openGame(page, 'ひきざん', 0);
  for (let i = 0; i < 5; i++) {
    await expect(stage.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(i));
    await missChoice(stage);
    await rested(stage);
    await solveRound(page, i, 10);
  }
  await expect(stage.locator('.bubble')).toContainText('もういちど！');
  await playThrough(page, 10, 5);
  await expect(page.getByRole('img', { name: 'ほし 1こ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'おわる' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'つぎの むずかしさ' })).toHaveCount(0);
});

test('もしも わけ: 間違えた物は、理由を見せてから、あとでもう一度出す', async ({ page }) => {
  test.slow();
  await page.goto('./');
  const stage = await openGame(page, 'もしも わけ', 0);
  const right = await sortingAnswer(stage);
  const item = await stage.locator('.belt-item').getAttribute('aria-label');
  await stage.getByRole('button', { name: right === 'はい' ? 'いいえ' : 'はい', exact: true }).tap();
  await expect(stage.locator('.bubble')).toContainText('ちがうよ');
  await expect(stage.locator('.bubble')).toContainText(`${item}は 「${right}」だよ`);
  await expect(stage.locator('.pips .is-done')).toHaveCount(0);
  await expect(stage.locator('.bubble')).toContainText('あてはまるかな？', { timeout: 5000 });
  await answerRound(stage);
  await expect(stage.locator('.buddy')).toHaveAttribute('data-mood', 'happy');
});

test('ことばづくり: 違う字には×印が付き、少しの間は次を押せない', async ({ page }) => {
  await page.goto('./');
  const stage = await openGame(page, 'ことばづくり', 0);
  const used = stage.locator('.tile.is-used');
  // どれが違う字かは画面だけでは決まらないので、×印が付くまで順に押す。
  let wrong = 0;
  for (; wrong < (await stage.locator('.tile').count()); wrong++) {
    const before = await used.count();
    await stage.locator('.tile').nth(wrong).tap();
    if ((await used.count()) === before) break;
  }
  await expect(stage.locator('.tile').nth(wrong)).toHaveClass(/is-wrong/);
  await expect(stage.locator('.tile.is-wrong')).toHaveCount(0);
});

test('とけい: 何時かが合っているときは、分の針を見るヒントを出す', async ({ page }) => {
  await page.goto('./');
  const stage = await openGame(page, 'とけい', 2);
  const { hour } = await shownTime(stage);
  const right = await rightChoice(stage);
  const names = await stage.locator('.choice').allTextContents();
  const name = names.find((text) => text.startsWith(`${hour}じ`) && text !== right)!;
  await stage.getByRole('button', { name, exact: true }).tap();
  await rested(stage);
  await expect(stage.locator('.bubble')).toContainText('あおい はりの めもりを かぞえよう');
});

test('とけい: 指で針を回せる', async ({ page }) => {
  test.slow();
  await page.goto('./');
  const stage = await openGame(page, 'とけい', 0);
  await solveRound(page, 0, 5);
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
  await playThrough(page, 3);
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
