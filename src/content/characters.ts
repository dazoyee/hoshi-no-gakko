const span = (from: string, to: string): string => {
  const [start, end] = [from.codePointAt(0)!, to.codePointAt(0)!];
  return Array.from({ length: end - start + 1 }, (_, i) => String.fromCodePoint(start + i)).join('');
};

/** 子ども向けの画面で使える、かな・英数字・記号。 */
export const kanaCharacters = `${span(' ', '~')}${span('ぁ', 'ゖ')}${span('ァ', 'ヺ')}ー、。・「」！？＋－＝×…／〜`;

/** 学年別漢字配当表の第 1 学年の 80 字。 */
export const kanjiCharacters =
  '一右雨円王音下火花貝学気九休玉金空月犬見五口校左三山子四糸字耳七車手十出女小上森人水正生青夕石赤千川先早草足村大男竹中虫町天田土二日入年白八百文木本名目立力林六';
