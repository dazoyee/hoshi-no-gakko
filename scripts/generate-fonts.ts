// 使う文字だけを取り出したフォントを src/assets に作る。文字を増やしたら npm run generate:fonts で作り直す。
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import subsetFont from 'subset-font';
import { kanaCharacters, kanjiCharacters, secondGradeKanji } from '../src/content/characters.ts';

const root = new URL('..', import.meta.url);
const fonts = [
  {
    source: '@expo-google-fonts/zen-maru-gothic/900Black/ZenMaruGothic_900Black.ttf',
    license: '@expo-google-fonts/zen-maru-gothic/LICENSE_FONT',
    name: 'zen-maru-gothic',
    text: kanaCharacters,
  },
  {
    source: '@expo-google-fonts/klee-one/600SemiBold/KleeOne_600SemiBold.ttf',
    license: '@expo-google-fonts/klee-one/LICENSE_FONT',
    name: 'klee-one',
    text: kanaCharacters + kanjiCharacters + secondGradeKanji,
  },
];

await mkdir(new URL('src/assets/', root), { recursive: true });
await mkdir(new URL('public/licenses/', root), { recursive: true });
for (const { source, license, name, text } of fonts) {
  const original = await readFile(new URL(`node_modules/${source}`, root));
  const subset = await subsetFont(original, text, { targetFormat: 'woff2', keepFeatures: [] });
  await writeFile(new URL(`src/assets/${name}.woff2`, root), subset);
  await copyFile(new URL(`node_modules/${license}`, root), new URL(`public/licenses/${name}-OFL.txt`, root));
  console.log(`${name}: ${[...text].length} 文字、${Math.round(subset.length / 1024)} KB`);
}
