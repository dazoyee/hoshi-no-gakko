import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

test('一度開いたあとは、通信がなくても起動して遊べる', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
      );
    }
  });
  await context.setOffline(true);
  const reachable = await page.evaluate(() =>
    fetch('./not-cached').then(
      () => true,
      () => false,
    ),
  );
  expect(reachable).toBe(false);
  await page.reload();
  const stage = await openGame(page, 'かんじクイズ', 0);
  await expect(stage.locator('.choice')).toHaveCount(4);
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return ['Hoshi Kana', 'Hoshi Textbook'].every((family) => document.fonts.check(`900 20px '${family}'`, 'やま'));
  });
  expect(loaded).toBe(true);
});

test('ホーム画面に追加するための情報がそろっている', async ({ page, request }) => {
  await page.goto('./');
  const load = async (selector: string) => {
    const href = await page.locator(selector).getAttribute('href');
    return request.get(new URL(href!, page.url()).href);
  };
  const manifest = await (await load('link[rel="manifest"]')).json();
  expect(manifest).toMatchObject({ name: 'ほしの がっこう', display: 'standalone', lang: 'ja' });
  expect(new URL(manifest.start_url, page.url()).pathname).toBe(new URL(page.url()).pathname);
  for (const { src } of manifest.icons) {
    expect((await request.get(new URL(src, page.url()).href)).headers()['content-type'], src).toBe('image/png');
  }
  expect((await load('link[rel="apple-touch-icon"]')).headers()['content-type']).toBe('image/png');
});
