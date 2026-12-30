import { speakerIcon } from '../art/icons';
import { englishLevels, type EnglishWord } from '../content/english';
import { button, el } from '../lib/dom';
import { onRelease } from '../lib/press';
import { sample, shuffle, weightedSample } from '../lib/random';
import { canSpeak, en, ja, say } from '../lib/voice';
import { showChoices } from './choices';
import { ROUNDS, type Game, type Round } from './game';

function pictureOf({ picture }: EnglishWord): string {
  if (picture.startsWith('#')) return `<i class="paint" style="background:${picture}"></i>`;
  return /^\d+$/.test(picture) ? `<b class="digit">${picture}</b>` : `<span class="picture">${picture}</span>`;
}

/** 英語を聞いて、合う絵を選ぶ。声が出ないときは、文字と読みがなで選ぶ。 */
function round(item: EnglishWord, group: readonly EnglishWord[]): Round {
  return {
    key: item.word,
    mount(stage) {
      const spoken = canSpeak('en');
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

      const others = sample(
        group.filter((other) => other !== item),
        3,
      );
      showChoices(
        stage,
        shuffle([item, ...others]).map((choice) => ({
          markup: pictureOf(choice),
          name: choice.meaning,
          right: choice === item,
        })),
        {
          className: 'is-picture',
          praise: [en(item.word), ja(item.meaning)],
          onMiss: () => say(en(item.word)),
          onSolve() {
            text.classList.add('is-solved');
            text.append(el('span', '', item.meaning));
          },
        },
      );
    },
  };
}

export const listeningGame: Game = {
  id: 'listening',
  title: 'きいて タッチ',
  planet: 'eigo',
  icon: `<span class="icon-speaker">${speakerIcon}</span>`,
  levels: ['どうぶつ', 'いろ・かず', 'いろいろ'],
  rounds(level, weigh) {
    const items = englishLevels[level].flatMap((group) => group.map((item) => ({ item, group })));
    return weightedSample(items, ROUNDS, ({ item }) => weigh(item.word)).map(({ item, group }) => round(item, group));
  },
};
