import type { Level } from '../lib/progress';
import { shuffle } from '../lib/random';

export interface Word {
  text: string;
  picture: string;
}

const parse = (list: string): Word[] =>
  list
    .trim()
    .split(/\s+/)
    .map((entry) => {
      const [text = '', picture = ''] = entry.split(':');
      return { text, picture };
    });

/** 1: 清音と濁音、2: 小さい字とのばす音、3: カタカナ。 */
export const wordLevels: readonly [readonly Word[], readonly Word[], readonly Word[]] = [
  parse(`
    ねこ:🐱 いぬ:🐶 うし:🐮 さる:🐵 くま:🐻 かえる:🐸 うさぎ:🐰 ぶた:🐷 ひよこ:🐤 へび:🐍
    かめ:🐢 くじら:🐳 いるか:🐬 さかな:🐟 かに:🦀 たこ:🐙 いか:🦑 えび:🦐 ぞう:🐘 きりん:🦒
    すいか:🍉 みかん:🍊 りんご:🍎 いちご:🍓 ぶどう:🍇 たまご:🥚 おにぎり:🍙 にんじん:🥕 なす:🍆 きのこ:🍄
    くるま:🚗 とけい:⏰ めがね:👓 かさ:☂️ つき:🌙 はさみ:✂️ えんぴつ:✏️ かぎ:🔑 くつした:🧦 ゆきだるま:⛄
  `),
  parse(`
    ちょうちょ:🦋 きょうりゅう:🦖 がっこう:🏫 せっけん:🧼 はっぱ:🍃 らっぱ:🎺 ぼうし:👒 ふうせん:🎈
    たいよう:☀️ ぎゅうにゅう:🥛 とうもろこし:🌽 きゅうり:🥒 ひこうき:✈️ でんしゃ:🚃 じてんしゃ:🚲
    しょうぼうしゃ:🚒 びょういん:🏥 ろうそく:🕯️ おちゃ:🍵 きっぷ:🎫 おうさま:🤴 まほうつかい:🧙
  `),
  parse(`
    バナナ:🍌 トマト:🍅 パン:🍞 ケーキ:🍰 アイス:🍨 ロケット:🚀 バス:🚌 タクシー:🚕 ヘリコプター:🚁
    ピアノ:🎹 ギター:🎸 カメラ:📷 テレビ:📺 ライオン:🦁 パンダ:🐼 コアラ:🐨 ペンギン:🐧 ドーナツ:🍩
    ハンバーガー:🍔 チョコレート:🍫 メロン:🍈 レモン:🍋 サッカー:⚽ プレゼント:🎁 ロボット:🤖 シャツ:👕
    ズボン:👖 トラック:🚚 ヨット:⛵ ピザ:🍕 チーズ:🧀 スプーン:🥄 ベル:🔔 ゴリラ:🦍
  `),
];

/** まちがえやすい字。答えにない字を混ぜるときに、優先して使う。 */
const confusing: Record<string, string> = {
  っ: 'つ',
  ゃ: 'や',
  ゅ: 'ゆ',
  ょ: 'よ',
  う: 'お',
  い: 'え',
  ッ: 'ツ',
  シ: 'ツ',
  ツ: 'シ',
  ン: 'ソ',
  ョ: 'ヨ',
  ャ: 'ヤ',
  ー: 'ウ',
  パ: 'バ',
  バ: 'パ',
  ク: 'ワ',
  コ: 'ユ',
  ラ: 'フ',
  マ: 'ム',
  ナ: 'メ',
  ス: 'ヌ',
};

/** 答えに出てこない字を、まちがえやすいものを先にして count 個返す。 */
export function decoysFor(text: string, count: number, level: Level): string[] {
  const found = new Set<string>();
  for (const letter of text) {
    const decoy = confusing[letter];
    if (decoy && !text.includes(decoy)) found.add(decoy);
  }
  // 足りない分は、同じ段階のほかの言葉の字で補う。
  const others = shuffle(wordLevels[level].flatMap((word) => [...word.text]));
  for (const letter of others) if (!text.includes(letter)) found.add(letter);
  return [...found].slice(0, count);
}
