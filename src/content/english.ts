import { sample, shuffle } from '../lib/random';

export interface EnglishWord {
  word: string;
  /** 英語の声が出ないときに見せる、おおよその読み。 */
  kana: string;
  meaning: string;
  picture: string;
}

const parse = (list: string): EnglishWord[] =>
  list
    .trim()
    .split('\n')
    .map((line) => {
      const [word = '', kana = '', meaning = '', picture = ''] = line.trim().split(/\s+/);
      return { word, kana, meaning, picture };
    });

const animals = parse(`
  cat キャット ねこ 🐱
  dog ドッグ いぬ 🐶
  bird バード とり 🐦
  fish フィッシュ さかな 🐟
  rabbit ラビット うさぎ 🐰
  bear ベア くま 🐻
  elephant エレファント ぞう 🐘
  lion ライオン ライオン 🦁
  monkey マンキー さる 🐵
  pig ピッグ ぶた 🐷
  frog フロッグ かえる 🐸
  penguin ペングイン ペンギン 🐧
`);

const colors = parse(`
  red レッド あか #e8412c
  blue ブルー あお #1f6fe0
  yellow イエロー きいろ #ffd21f
  green グリーン みどり #22a35a
  pink ピンク ももいろ #ff93c4
  purple パープル むらさき #8a4fd0
  black ブラック くろ #22222a
  white ホワイト しろ #ffffff
  brown ブラウン ちゃいろ #8b5a34
`);

const numbers = parse(`
  one ワン いち 1
  two トゥー に 2
  three スリー さん 3
  four フォー よん 4
  five ファイブ ご 5
  six シックス ろく 6
  seven セブン なな 7
  eight エイト はち 8
  nine ナイン きゅう 9
  ten テン じゅう 10
`);

const food = parse(`
  apple アップル りんご 🍎
  banana バナナ バナナ 🍌
  egg エッグ たまご 🥚
  milk ミルク ぎゅうにゅう 🥛
  grapes グレイプス ぶどう 🍇
  strawberry ストロベリー いちご 🍓
  bread ブレッド パン 🍞
  cake ケイク ケーキ 🍰
`);

const vehicles = parse(`
  car カー くるま 🚗
  bus バス バス 🚌
  train トレイン でんしゃ 🚃
  ship シップ ふね 🚢
  airplane エアプレイン ひこうき ✈️
  rocket ロケット ロケット 🚀
`);

const body = parse(`
  hand ハンド て ✋
  foot フット あし 🦶
  eye アイ め 👁️
  ear イア みみ 👂
  nose ノウズ はな 👃
  mouth マウス くち 👄
`);

const sky = parse(`
  sun サン たいよう ☀️
  moon ムーン つき 🌙
  star スター ほし ⭐
  rainbow レインボウ にじ 🌈
  tree トゥリー き 🌳
  flower フラウア はな 🌸
`);

const moreAnimals = parse(`
  cow カウ うし 🐮
  horse ホース うま 🐴
  sheep シープ ひつじ 🐑
  chicken チキン にわとり 🐔
  mouse マウス ねずみ 🐭
  snake スネイク へび 🐍
  panda パンダ パンダ 🐼
  tiger タイガー とら 🐯
  koala コアーラ コアラ 🐨
  gorilla ゴリラ ゴリラ 🦍
`);

const sea = parse(`
  whale ウェイル くじら 🐳
  dolphin ドルフィン いるか 🐬
  shark シャーク さめ 🦈
  octopus アクトパス たこ 🐙
  crab クラブ かに 🦀
  turtle タートル かめ 🐢
`);

const vegetables = parse(`
  lemon レモン レモン 🍋
  peach ピーチ もも 🍑
  melon メロン メロン 🍈
  orange オーレンジ みかん 🍊
  pineapple パイナップル パイナップル 🍍
  tomato トメイトウ トマト 🍅
  carrot キャロット にんじん 🥕
  corn コーン とうもろこし 🌽
`);

const clothes = parse(`
  hat ハット ぼうし 👒
  shirt シャート シャツ 👕
  shoes シューズ くつ 👟
  socks ソックス くつした 🧦
  gloves グラヴズ てぶくろ 🧤
  bag バッグ かばん 👜
  ring リング ゆびわ 💍
  dress ドレス ドレス 👗
`);

const things = parse(`
  book ブック ほん 📕
  pen ペン ペン 🖊️
  key キー かぎ 🔑
  bed ベッド ベッド 🛏️
  door ドア ドア 🚪
  clock クロック とけい ⏰
  umbrella アンブレラ かさ ☂️
  camera キャメラ カメラ 📷
`);

const insects = parse(`
  ant アント あり 🐜
  bee ビー はち 🐝
  butterfly バタフライ ちょうちょ 🦋
  spider スパイダー くも 🕷️
  ladybug レイディバグ てんとうむし 🐞
`);

const places = parse(`
  house ハウス いえ 🏠
  school スクール がっこう 🏫
  hospital ハスピタル びょういん 🏥
  castle キャスル おしろ 🏰
  bridge ブリッジ はし 🌉
  mountain マウンテン やま ⛰️
`);

/** 「three cats」のように、数と動物を組み合わせた言い方。 */
const counted = (
  [
    ['cats', 'キャッツ', 'ねこ', '🐱'],
    ['dogs', 'ドッグズ', 'いぬ', '🐶'],
    ['pigs', 'ピッグズ', 'ぶた', '🐷'],
    ['frogs', 'フロッグズ', 'かえる', '🐸'],
    ['monkeys', 'マンキーズ', 'さる', '🐵'],
  ] as const
).flatMap(([word, kana, meaning, picture]) =>
  numbers.slice(1, 5).map((number): EnglishWord => {
    const count = Number(number.picture);
    return {
      word: `${number.word} ${word}`,
      kana: `${number.kana} ${kana}`,
      meaning: `${meaning}が ${count}${count === 3 ? 'びき' : 'ひき'}`,
      picture: picture.repeat(count),
    };
  }),
);

/** 選択肢は同じ仲間の中から出す。違う仲間を混ぜると、聞き取らなくても選べてしまうため。 */
export const englishLevels: readonly (readonly (readonly EnglishWord[])[])[] = [
  [animals],
  [colors, numbers],
  [food, vehicles, body, sky],
  [moreAnimals, sea, vegetables],
  [clothes, things, insects, places],
  [counted],
];

/** 2 語の言い方では、片方の語だけ聞けば選べることがないよう、1 語ずつ同じものを混ぜる。 */
export function confusable(answer: EnglishWord, group: readonly EnglishWord[]): EnglishWord[] {
  const [first, second] = answer.word.split(' ');
  if (!second) return sample(group.filter((item) => item !== answer), 3);
  const others = shuffle(group.filter((item) => item !== answer));
  const sameCount = others.find((item) => item.word.startsWith(`${first} `))!;
  const [sameAnimal, another] = others.filter((item) => item.word.endsWith(` ${second}`));
  return [sameCount, sameAnimal!, another!];
}
