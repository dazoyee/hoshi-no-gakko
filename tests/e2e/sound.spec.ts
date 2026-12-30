import { expect, test, type Page } from '@playwright/test';
import { englishLevels } from '../../src/content/english';
import { kanjiLevels } from '../../src/content/kanji';
import { missChoice, openGame, rested, solveRound } from './helpers';

interface Heard {
  spoken: { text: string; lang: string }[];
  sounds: number;
  audio?: AudioContext;
}
declare global {
  interface Window {
    heard: Heard;
  }
}

/** 読み上げは記録用の代役に置き換え、効果音は実物の AudioContext で鳴った数を数える。 */
async function listen(page: Page, languages: readonly string[] = ['ja-JP', 'en-US']): Promise<void> {
  await page.addInitScript((langs) => {
    const heard: Heard = { spoken: [], sounds: 0 };
    window.heard = heard;
    class Utterance extends EventTarget {
      volume = 1;
      lang = '';
      constructor(readonly text: string) {
        super();
      }
    }
    const voices = langs.map((lang) => ({ lang, name: lang, localService: true, default: false }));
    const synth = {
      speaking: false,
      pending: false,
      getVoices: () => voices,
      cancel: () => {},
      speak: (utterance: Utterance) => {
        if (utterance.volume > 0) heard.spoken.push({ text: utterance.text, lang: utterance.lang });
        utterance.dispatchEvent(new Event('start'));
      },
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance });
    const createOscillator = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (this: AudioContext) {
      heard.audio = this;
      heard.sounds += 1;
      return createOscillator.call(this);
    };
  }, languages);
  await page.goto('./');
}

const spoken = (page: Page) => page.evaluate(() => window.heard.spoken);

test('えいご: 単語を英語の声で読み、触るともう一度読む', async ({ page }) => {
  await listen(page);
  const stage = await openGame(page, 'きいて タッチ', 0);
  const word = (await stage.locator('.english b').textContent())!;
  const english = { text: word, lang: 'en-US' };
  expect((await spoken(page)).slice(-3)).toEqual([{ text: 'きいて えらぼう', lang: 'ja-JP' }, english, english]);
  await expect(stage.locator('.english small')).toBeHidden();

  const before = (await spoken(page)).length;
  await stage.locator('.speaker').tap();
  expect((await spoken(page)).slice(before)).toEqual([english]);

  await solveRound(page, 0, 5);
  const { meaning } = englishLevels.flat(2).find((item) => item.word === word)!;
  expect(await spoken(page)).toContainEqual({ text: meaning, lang: 'ja-JP' });
});

test('えいご: 英語の声がないときは、読みがなを見て選べる', async ({ page }) => {
  await listen(page, ['ja-JP']);
  const stage = await openGame(page, 'きいて タッチ', 0);
  await expect(stage.locator('.speaker')).toBeHidden();
  await expect(stage.locator('.english small')).toBeVisible();
  expect((await spoken(page)).every(({ lang }) => lang === 'ja-JP')).toBe(true);
});

test('こくご: 漢字の読みは、答えるまで読み上げず、かなで渡す', async ({ page }) => {
  await listen(page);
  const stage = await openGame(page, 'かんじクイズ', 1);
  const word = await stage.locator('.question').textContent();
  const { reading } = kanjiLevels.flat().find((item) => item.word === word)!;
  expect((await spoken(page)).map(({ text }) => text)).not.toContain(reading);
  await solveRound(page, 0, 5);
  const texts = (await spoken(page)).map(({ text }) => text);
  expect(texts).toContain(reading);
  for (const text of texts) expect(text).toMatch(/^[ぁ-んァ-ヶー、。？ ]+$/);
});

test('えいご: 間違えると、違うことを声で伝え、選んだ絵と探す絵の英語を聞き比べられる', async ({ page }) => {
  await listen(page);
  const stage = await openGame(page, 'きいて タッチ', 0);
  const word = (await stage.locator('.english b').textContent())!;
  const before = (await spoken(page)).length;
  const wrong = (await (await missChoice(stage)).getAttribute('aria-label'))!;
  await rested(stage);
  const chosen = englishLevels[0]![0]!.find(({ meaning }) => meaning === wrong)!;
  expect((await spoken(page)).slice(before).map(({ text }) => text)).toEqual([
    'ちがうよ',
    'それは',
    chosen.word,
    'さがすのは',
    word,
  ]);
});

test('効果音が鳴り、設定で切ると音も声も出ない', async ({ page }) => {
  await listen(page);
  await openGame(page, 'たしざん', 0);
  await solveRound(page, 0, 5);
  expect(await page.evaluate(() => window.heard.sounds)).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => window.heard.audio?.state)).toBe('running');

  await page.evaluate(() =>
    localStorage.setItem('hoshi-no-gakko:settings', JSON.stringify({ sound: false, voice: false })),
  );
  await page.reload();
  await openGame(page, 'たしざん', 0);
  await solveRound(page, 0, 5);
  expect(await page.evaluate(() => window.heard.sounds)).toBe(0);
  expect(await spoken(page)).toEqual([]);
});
