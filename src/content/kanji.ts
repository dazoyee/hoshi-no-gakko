import type { Level } from '../lib/progress';
import { shuffle } from '../lib/random';

export interface Kanji {
  char: string;
  /** 問題として見せる言葉。送りがなや、続く字も含む。 */
  word: string;
  /** word の読み。ほかの言葉と重ならないようにする。 */
  reading: string;
  picture: string;
  /** 絵だけで意味が 1 つに決まり、絵合わせのカードに使えるか。 */
  card?: true;
}

const k = (char: string, word: string, reading: string, picture = ''): Kanji => ({ char, word, reading, picture });
const c = (char: string, word: string, reading: string, picture: string): Kanji => ({
  char,
  word,
  reading,
  picture,
  card: true,
});

/** 学年別漢字配当表の第 1 学年の 80 字を、身近なものから順に 3 つに分ける。 */
export const kanjiLevels: readonly [readonly Kanji[], readonly Kanji[], readonly Kanji[]] = [
  [
    k('一', '一', 'いち'),
    k('二', '二', 'に'),
    k('三', '三', 'さん'),
    k('四', '四', 'よん'),
    k('五', '五', 'ご'),
    k('六', '六', 'ろく'),
    k('七', '七', 'なな'),
    k('八', '八', 'はち'),
    k('九', '九', 'きゅう'),
    k('十', '十', 'じゅう'),
    c('山', '山', 'やま', '⛰️'),
    k('川', '川', 'かわ', '🏞️'),
    c('木', '木', 'き', '🌳'),
    k('林', '林', 'はやし', '🌳🌳'),
    k('森', '森', 'もり', '🌳🌳🌳'),
    c('日', 'お日さま', 'おひさま', '☀️'),
    c('月', '月', 'つき', '🌙'),
    c('火', '火', 'ひ', '🔥'),
    c('水', '水', 'みず', '💧'),
    k('土', '土', 'つち', '🌱'),
    c('口', '口', 'くち', '👄'),
    c('目', '目', 'め', '👁️'),
    c('手', '手', 'て', '✋'),
    c('足', '足', 'あし', '🦶'),
    c('耳', '耳', 'みみ', '👂'),
    k('人', '人', 'ひと', '🧍'),
    k('空', '空', 'そら', '🌤️'),
  ],
  [
    c('犬', '犬', 'いぬ', '🐶'),
    c('虫', '虫', 'むし', '🐛'),
    c('貝', '貝', 'かい', '🐚'),
    c('花', '花', 'はな', '🌸'),
    k('草', '草', 'くさ', '🌿'),
    k('竹', '竹', 'たけ', '🎍'),
    c('雨', '雨', 'あめ', '☔'),
    k('田', '田んぼ', 'たんぼ', '🌾'),
    k('石', '石', 'いし'),
    k('白', '白', 'しろ', '⚪'),
    k('赤', '赤', 'あか', '🔴'),
    k('青', '青', 'あお', '🔵'),
    k('上', '上', 'うえ', '👆'),
    k('下', '下', 'した', '👇'),
    k('左', '左', 'ひだり', '👈'),
    k('右', '右', 'みぎ', '👉'),
    k('中', '中', 'なか'),
    k('大', '大きい', 'おおきい', '🐘'),
    k('小', '小さい', 'ちいさい', '🐜'),
    c('男', '男の子', 'おとこのこ', '👦'),
    c('女', '女の子', 'おんなのこ', '👧'),
    k('子', '子ども', 'こども', '🧒'),
    c('王', '王さま', 'おうさま', '👑'),
    k('玉', '玉', 'たま', '🔮'),
    c('糸', '糸', 'いと', '🧵'),
    c('車', '車', 'くるま', '🚗'),
    c('本', '本', 'ほん', '📕'),
  ],
  [
    k('百', '百', 'ひゃく', '💯'),
    k('千', '千', 'せん'),
    k('円', '円', 'えん', '💴'),
    c('金', 'お金', 'おかね', '💰'),
    c('音', '音', 'おと', '🎵'),
    k('学', '学ぶ', 'まなぶ', '✏️'),
    c('校', '学校', 'がっこう', '🏫'),
    k('気', '天気', 'てんき', '🌦️'),
    c('天', '天の川', 'あまのがわ', '🌌'),
    c('休', '休む', 'やすむ', '🛌'),
    c('見', '見る', 'みる', '👀'),
    k('出', '出る', 'でる', '🚪'),
    k('入', '入る', 'はいる', '🛁'),
    k('立', '立つ', 'たつ', '🧍'),
    k('正', '正しい', 'ただしい', '⭕'),
    c('生', '生まれる', 'うまれる', '🐣'),
    c('先', '先生', 'せんせい', '🧑‍🏫'),
    k('早', '早い', 'はやい', '🐇'),
    c('夕', '夕やけ', 'ゆうやけ', '🌇'),
    c('年', '一年生', 'いちねんせい', '🎒'),
    k('文', '文', 'ぶん', '📝'),
    k('字', '字', 'じ', '🔤'),
    k('名', '名まえ', 'なまえ', '📛'),
    c('町', '町', 'まち', '🏙️'),
    k('村', '村', 'むら', '🏡'),
    c('力', '力', 'ちから', '💪'),
  ],
];

/** 形が似ていて、見分ける練習になる字の組。 */
const lookalikes = [
  '人入八',
  '大犬天',
  '右左石',
  '土十千上下',
  '目日白田貝見',
  '木本林森休',
  '字学子',
  '早草',
  '王玉金',
  '青赤',
  '村町校',
  '力九七',
  '名夕',
  '水小川',
  '生先正',
  '口中虫',
  '雨円',
  '三二一',
  '文女',
  '百白',
  '花草',
];

export function looksLike(a: string, b: string): boolean {
  return lookalikes.some((group) => group.includes(a) && group.includes(b));
}

export const kanjiKey = ({ word, reading }: Kanji) => `${word}（${reading}）`;

/** 読みの長さが近い言葉を優先する。長さだけで答えが分かるのを防ぐため。 */
export function similarReadings(answer: Kanji, pool: readonly Kanji[]): Kanji[] {
  const gap = (item: Kanji) => Math.abs(item.reading.length - answer.reading.length);
  return shuffle(pool.filter((item) => item !== answer))
    .sort((a, b) => gap(a) - gap(b))
    .slice(0, 3);
}

/** 形の似た字を 2 つまで優先して混ぜる。 */
export function lookalikesFirst(answer: Kanji, pool: readonly Kanji[]): Kanji[] {
  const others = shuffle(pool.filter((item) => item !== answer));
  const similar = others.filter((item) => looksLike(item.char, answer.char)).slice(0, 2);
  return [...similar, ...others.filter((item) => !similar.includes(item))].slice(0, 3);
}

/** 絵合わせに使う漢字。段階が上がるほど、前の段階の字も混ぜて増やす。 */
export function cardPool(level: Level): Kanji[] {
  return kanjiLevels.slice(0, level + 1).flatMap((items) => items.filter((item) => item.card));
}
