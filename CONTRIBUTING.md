# コントリビューションガイド

「ほしの がっこう」を手元で動かし、変更して公開するまでの手順です。
遊び方は [README.md](README.md) にあります。

## 開発環境の構築

Node.js が必要です。公開時に使う版は [deploy.yml](.github/workflows/deploy.yml) の `node-version` で決めています。

```sh
npm install
npx playwright install webkit chromium-headless-shell   # 画面のテストに使うブラウザ
```

開発サーバーは次のコマンドで起動します。

```sh
npm run dev
```

## ビルドとテスト

```sh
npm test           # 単体テスト
npm run build      # 型検査とビルド
npm run test:e2e   # ビルドした成果物に対する画面のテスト
```

画面のテストは `dist/` を配信して行うので、先に `npm run build` を実行してください。

1 つのファイルだけを試すときは、次のようにします。

```sh
npx vitest run tests/unit/content.test.ts
npx playwright test tests/e2e/play.spec.ts
```

## 構成

| 場所 | 内容 |
|---|---|
| `src/content/` | 問題のもとになるデータ（漢字・言葉・英語・計算・星座など） |
| `src/games/` | 遊びごとの出題と操作 |
| `src/screens/` | 最初の画面・星の画面・保護者向けの画面など |
| `src/lib/` | 記録・音・読み上げ・自動更新などの共通の処理 |
| `src/art/` | SVG の絵 |
| `tests/unit/`・`tests/e2e/` | 単体テストと画面のテスト |

### 遊びを増やす

1. `src/games/` に遊びを作り、`src/games/index.ts` の `games` に足す
2. `tests/e2e/helpers.ts` の `GAMES` に足す
3. README の「遊べるもの」の表に足す

### 生成するファイル

次のファイルは手で編集せず、元を変えてから作り直します。

| 変えたもの | コマンド | 作られるもの |
|---|---|---|
| 画面で使う文字（`src/content/characters.ts`） | `npm run generate:fonts` | `src/assets/` のフォントと `public/licenses/` |
| `public/logo.svg` | `npm run generate:icons` | `public/` のアイコン |

## コミットメッセージ

[Conventional Commits](https://www.conventionalcommits.org/ja/) に従い、概要は日本語で書きます。

```
fix: 横向きの画面で、星座の 3 桁の数字が星からはみ出さないようにする
```

## ブランチと公開の流れ

1. `main` の上で直接コミットする
2. 上の「ビルドとテスト」をすべて通す
3. `main` に push すると、GitHub Actions が同じテストをしてから GitHub Pages に公開する

テストが通らないと公開されません。

外部からの変更は、fork して PR を出してください。PR ではテストが自動で走らないので、出す前に手元で通してください。
