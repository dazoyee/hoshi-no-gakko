import { decoysFor, wordLevels, type Word } from '../content/words';
import { button, centerOf, el } from '../lib/dom';
import { onRelease } from '../lib/press';
import { shuffle, weightedSample } from '../lib/random';
import { sound } from '../lib/sound';
import { after } from '../lib/time';
import { ja, say } from '../lib/voice';
import { ROUNDS, type Game, type Round } from './game';

const REST_MS = 900;

/** 絵を見て、文字を順に選んで言葉を作る。 */
function round({ text, picture }: Word, step: number): Round {
  const letters = [...text];
  return {
    kind: 'fact',
    key: text,
    allowance: letters.length > 4 ? 1 : 0,
    mount(stage) {
      stage.ask('これは なあに？', ja('これは なあに？ もじを ならべてね'));
      const slots = letters.map(() => el('li', 'slot'));
      const word = el('ol', 'slots');
      word.append(...slots);
      const image = el('div', 'picture', picture);
      stage.board.append(image, word);

      // 短い言葉でも、選ぶ字が 4 つはあるようにする。
      const decoys = Math.max(step === 0 ? 0 : 2, 4 - letters.length);
      let next = 0;
      let slips = 0;
      let resting = false;
      const aim = () => slots.forEach((slot, i) => slot.classList.toggle('is-next', i === next));
      const tiles = shuffle([...letters, ...decoysFor(text, decoys, step)]).map((letter) => {
        const tile = button('key tile', letter, `<span>${letter}</span>`);
        onRelease(tile, stage.signal, () => place(tile, letter));
        return tile;
      });

      function place(tile: HTMLButtonElement, letter: string): void {
        if (tile.disabled || resting || next >= letters.length) return;
        if (letter !== letters[next]) {
          stage.miss(tile);
          // ×印を見せて、手あたりしだいに押せないように少し間を置く。
          resting = true;
          tile.classList.add('is-wrong');
          after(REST_MS, stage.signal, () => {
            resting = false;
            tile.classList.remove('is-wrong');
          });
          // 続けて間違えたら、次の文字を薄く見せる。
          if (++slips >= 2) slots[next]!.dataset.hint = letters[next];
          return;
        }
        slips = 0;
        tile.disabled = true;
        tile.classList.add('is-used');
        const slot = slots[next]!;
        slot.textContent = letter;
        slot.classList.add('is-filled');
        sound.step(next);
        next += 1;
        aim();
        if (next < letters.length) {
          // 小さい字とのばす音は、1 文字だけでは読めないので声に出さない。
          if (!/[っゃゅょッャュョー]/.test(letter)) say(ja(letter));
          return;
        }
        image.classList.add('is-happy');
        stage.solve(centerOf(image), ja(text));
      }

      aim();
      const list = el('div', 'tiles');
      list.append(...tiles);
      stage.controls.append(list);
    },
  };
}

export const wordsGame: Game = {
  id: 'words',
  title: 'ことばづくり',
  planet: 'kokugo',
  icon: '<span class="icon-tiles"><i>ね</i><i>こ</i></span>',
  steps: ['ひらがな', 'っ と ゃゅょ', 'カタカナ', 'ながい ひらがな', 'ながい カタカナ'],
  rounds: (step, weigh) =>
    weightedSample(wordLevels[step]!, ROUNDS, (word) => weigh(word.text)).map((word) => round(word, step)),
  facts: (step) => wordLevels[step]!.map(({ text }) => text),
  recall(key) {
    for (const [step, words] of wordLevels.entries()) {
      const word = words.find(({ text }) => text === key);
      if (word) return round(word, step);
    }
    return undefined;
  },
};
