import { settings } from './settings';

export type Language = 'ja' | 'en';

export interface Speech {
  text: string;
  language: Language;
}

/** 漢字は読み方が 1 つに決まらないため、かなで渡す。 */
export const ja = (text: string): Speech => ({ text, language: 'ja' });
export const en = (text: string): Speech => ({ text, language: 'en' });

const synth: SpeechSynthesis | undefined = globalThis.speechSynthesis;
let primed = false;

type VoiceInfo = Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'name' | 'default'>;

const LANGUAGES: Record<Language, { tag: string; names: RegExp; rate: number; pitch: number }> = {
  ja: { tag: 'ja-JP', names: /kyoko|o-ren|nanami|haruka|ayumi/i, rate: 0.95, pitch: 1.15 },
  en: { tag: 'en-US', names: /samantha|ava|allison|aria|jenny|zira/i, rate: 0.8, pitch: 1.05 },
};

/** 端末内の聞き取りやすい声を優先する。通信なしで読み上げるため。 */
export function chooseVoice<T extends VoiceInfo>(voices: readonly T[], language: Language): T | undefined {
  const { tag, names } = LANGUAGES[language];
  const tagOf = (voice: T) => voice.lang.replace('_', '-').toLowerCase();
  const score = (voice: T) =>
    (voice.localService ? 8 : 0) +
    (tagOf(voice) === tag.toLowerCase() ? 4 : 0) +
    (names.test(voice.name) ? 2 : 0) +
    (voice.default ? 1 : 0);
  return voices
    .filter((voice) => tagOf(voice).split('-')[0] === language)
    .sort((a, b) => score(b) - score(a))[0];
}

export function hasVoice(language: Language): boolean {
  return synth !== undefined && chooseVoice(synth.getVoices(), language) !== undefined;
}

/** その言語を読み上げられるか。声がないときや設定で切ってあるときは、文字だけで遊べるようにする。 */
export function canSpeak(language: Language): boolean {
  return settings.voice && hasVoice(language);
}

/**
 * iOS は最初の読み上げを利用者の操作の中で始める必要がある。
 * どの操作で許可されるかは OS の版で違うため、実際に話し始めるまで操作のたびに試す。
 */
export function unlockVoice(): void {
  if (primed || !synth) return;
  const silent = new SpeechSynthesisUtterance(' ');
  silent.volume = 0;
  silent.addEventListener('start', () => (primed = true), { once: true });
  synth.speak(silent);
}

export function hush(): void {
  if (synth?.speaking || synth?.pending) synth.cancel();
}

/** 読み上げ中の言葉を止めて、渡した言葉を順に話す。 */
export function say(...speeches: readonly Speech[]): void {
  hush();
  if (!synth || !settings.voice) return;
  for (const { text, language } of speeches) {
    const { tag, rate, pitch } = LANGUAGES[language];
    const voice = chooseVoice(synth.getVoices(), language);
    const utterance = new SpeechSynthesisUtterance(text);
    if (voice) utterance.voice = voice;
    utterance.lang = tag;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.addEventListener('start', () => (primed = true), { once: true });
    synth.speak(utterance);
  }
}
