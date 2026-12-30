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

/** 選択肢は同じ仲間の中から出す。違う仲間を混ぜると、聞き取らなくても選べてしまうため。 */
export const englishLevels: readonly [
  readonly (readonly EnglishWord[])[],
  readonly (readonly EnglishWord[])[],
  readonly (readonly EnglishWord[])[],
] = [[animals], [colors, numbers], [food, vehicles, body, sky]];
