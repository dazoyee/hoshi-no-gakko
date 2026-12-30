import { speakerIcon } from '../art/icons';
import { confusable, englishLevels, type EnglishWord } from '../content/english';
import { button, el } from '../lib/dom';
import { onRelease } from '../lib/press';
import { shuffle, weightedSample } from '../lib/random';
import { canSpeak, en, ja, say } from '../lib/voice';
import { showChoices } from './choices';
import { OPEN_STEPS, ROUNDS, type Game, type Round } from './game';

function pictureOf({ picture, word }: EnglishWord): string {
  if (picture.startsWith('#')) return `<i class="paint" style="background:${picture}"></i>`;
  if (/^\d+$/.test(picture)) return `<b class="digit">${picture}</b>`;
  return `<span class="picture ${word.includes(' ') ? 'is-many' : ''}">${picture}</span>`;
}

/** 英語を聞いて、合う絵を選ぶ。声が出ないときは、文字と読みがなで選ぶ。 */
function round(item: EnglishWord, group: readonly EnglishWord[], step: number): Round {
  const made: Round = {
    kind: 'fact',
    key: item.word,
    mount(stage) {
      const spoken = canSpeak('en');
      const once = spoken ? [en(item.word)] : [];
      if (spoken) stage.ask('きいて えらぼう', ja('きいて えらぼう'), en(item.word), en(item.word));
      else stage.ask('えいごの えは どれ？', ja('えいごの えは どれ？'));

      const again = button('key key-main speaker', 'もういちど きく', speakerIcon);
      again.hidden = !spoken;
      onRelease(again, stage.signal, () => say(en(item.word)));
      const text = el('p', 'english', `<b>${item.word}</b><small>${item.kana}</small>`);
      text.classList.toggle('is-silent', !spoken);
      const card = el('div', 'listening');
      card.append(again, text);
      stage.board.append(card);

      showChoices(
        stage,
        shuffle([item, ...confusable(item, group)]).map((choice) => ({
          markup: pictureOf(choice),
          name: choice.meaning,
          right: choice === item,
        })),
        {
          className: 'is-picture',
          praise: [en(item.word), ja(item.meaning)],
          // 選んだ絵の英語を聞かせて、違いに気づいてもらう。
          hint({ name }) {
            const { word } = group.find(({ meaning }) => meaning === name)!;
            const speeches = spoken ? [ja('それは'), en(word), ja('さがすのは'), ...once] : [ja('もういちど、よく みよう')];
            return { text: `それは ${word} だよ`, speeches };
          },
          teach: () => ({
            text: `こたえは 「${item.meaning}」だよ`,
            speeches: [ja(`こたえは、${item.meaning}、だよ`), ...once],
          }),
          onSolve() {
            text.classList.add('is-solved');
            text.append(el('span', '', item.meaning));
          },
        },
      );
    },
  };
  if (step < OPEN_STEPS) return made;
  return {
    ...made,
    learn(stage) {
      stage.ask('あたらしい えいごだよ', ja('あたらしい えいごだよ'), en(item.word), ja(item.meaning), en(item.word));
      const card = el('div', 'listening', `<div class="new-word">${pictureOf(item)}</div>`);
      card.append(
        el('p', 'english is-solved', `<b>${item.word}</b><small>${item.kana}</small>`),
        el('p', 'reveal', item.meaning),
      );
      stage.board.append(card);
    },
  };
}

export const listeningGame: Game = {
  id: 'listening',
  title: 'きいて タッチ',
  planet: 'eigo',
  icon: `<span class="icon-speaker">${speakerIcon}</span>`,
  steps: ['どうぶつ', 'いろ・かず', 'いろいろ', 'うみ・やさい', 'ふく・まち', 'かずと どうぶつ'],
  rounds(step, weigh) {
    const items = englishLevels[step]!.flatMap((group) => group.map((item) => ({ item, group })));
    return weightedSample(items, ROUNDS, ({ item }) => weigh(item.word)).map(({ item, group }) =>
      round(item, group, step),
    );
  },
  facts: (step) => englishLevels[step]!.flat().map(({ word }) => word),
  recall(key) {
    for (const [step, groups] of englishLevels.entries()) {
      for (const group of groups) {
        const item = group.find(({ word }) => word === key);
        if (item) return round(item, group, step);
      }
    }
    return undefined;
  },
};
