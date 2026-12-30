import { describe, expect, it } from 'vitest';
import {
  applyPlay,
  canMeetFriend,
  earnedStars,
  emptyProgress,
  parseProgress,
  starsTowardFriend,
  weakItems,
  weightOf,
} from '../../src/lib/progress';

const results = (...clean: boolean[]) => clean.map((value, i) => ({ key: `q${i}`, clean: value }));

describe('星', () => {
  it('間違えずにできた割合で 1 から 3 個もらえ、0 個にはならない', () => {
    expect(earnedStars(results(true, true, true, true, false))).toBe(3);
    expect(earnedStars(results(true, true, true, false, false))).toBe(2);
    expect(earnedStars(results(false, false, false))).toBe(1);
  });

  it('遊ぶたびに星が増え、いちばん良い結果が残る', () => {
    const first = applyPlay(emptyProgress(), 'addition', 0, results(true, true)).progress;
    const second = applyPlay(first, 'addition', 0, results(false, false)).progress;
    expect(second.stars).toBe(4);
    expect(second.best).toEqual({ 'addition:1': 3 });
    expect(second.records.addition).toEqual({ plays: 2, rounds: 4, clean: 2 });
  });

  it('5 個たまると仲間に会え、ぜんいんそろうと増えない', () => {
    const progress = { ...emptyProgress(), stars: 4 };
    expect(canMeetFriend(progress, 24)).toBe(false);
    expect(canMeetFriend({ ...progress, stars: 5 }, 24)).toBe(true);
    expect(starsTowardFriend({ ...progress, stars: 7, friends: 2 })).toBe(2);
    expect(canMeetFriend({ ...progress, stars: 500, friends: 24 }, 24)).toBe(false);
  });
});

describe('にがて', () => {
  it('間違えると重くなり、できるようになると消える', () => {
    const missed = applyPlay(emptyProgress(), 'addition', 0, [{ key: '3 ＋ 4', clean: false }]).progress;
    expect(weightOf(missed, 'addition')('3 ＋ 4')).toBeGreaterThan(weightOf(missed, 'addition')('1 ＋ 1'));
    expect(weightOf(missed, 'words')('3 ＋ 4')).toBe(1);
    expect(weakItems(missed, 'addition', 5)).toEqual(['3 ＋ 4']);
    let recovered = missed;
    for (let i = 0; i < 2; i++) {
      recovered = applyPlay(recovered, 'addition', 0, [{ key: '3 ＋ 4', clean: true }]).progress;
    }
    expect(weakItems(recovered, 'addition', 5)).toEqual([]);
  });
});

describe('保存した記録', () => {
  it('保存して読み直しても変わらない', () => {
    const { progress } = applyPlay(emptyProgress(), 'words', 2, results(true, false, true));
    expect(parseProgress(JSON.parse(JSON.stringify(progress)), 24)).toEqual(progress);
  });

  it('壊れた値は捨てて、読める分を使う', () => {
    expect(parseProgress(null, 24)).toEqual(emptyProgress());
    expect(parseProgress('x', 24)).toEqual(emptyProgress());
    expect(parseProgress({ version: 99, stars: 10 }, 24)).toEqual(emptyProgress());
    const broken = parseProgress(
      { version: 1, stars: 12, friends: 99, partner: -1, best: { a: 9, b: 2 }, records: { a: { plays: 'x' } }, weak: [] },
      24,
    );
    expect(broken).toEqual({ ...emptyProgress(), stars: 12, friends: 24, best: { b: 2 } });
  });
});
