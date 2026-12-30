import { describe, expect, it } from 'vitest';
import { chooseVoice } from '../../src/lib/voice';

const voice = (name: string, lang: string, localService = true) => ({ name, lang, localService, default: false });

describe('chooseVoice', () => {
  it('その言語の声がなければ何も選ばない', () => {
    const voices = [voice('Samantha', 'en-US'), voice('Jamaican', 'jam-JM')];
    expect(chooseVoice(voices, 'ja')).toBeUndefined();
    expect(chooseVoice([voice('Kyoko', 'ja-JP')], 'en')).toBeUndefined();
  });

  it('日本語と英語で、別の声を選ぶ', () => {
    const voices = [voice('Eddy', 'ja-JP'), voice('Kyoko', 'ja-JP'), voice('Daniel', 'en-GB'), voice('Samantha', 'en-US')];
    expect(chooseVoice(voices, 'ja')?.name).toBe('Kyoko');
    expect(chooseVoice(voices, 'en')?.name).toBe('Samantha');
  });

  it('通信が必要な声より、端末内の声を優先する', () => {
    const voices = [voice('Google 日本語', 'ja-JP', false), voice('Local', 'ja_JP')];
    expect(chooseVoice(voices, 'ja')?.name).toBe('Local');
  });
});
