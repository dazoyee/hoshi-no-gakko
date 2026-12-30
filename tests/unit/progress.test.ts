import { describe, expect, it } from 'vitest';
import {
  applyAnswer,
  applyHalfStar,
  applyPlay,
  canMeetFriend,
  dayNumber,
  dueItems,
  earnedStars,
  emptyProgress,
  INTERVALS,
  isLearned,
  parseProgress,
  starsTowardFriend,
  weakItems,
  weightOf,
  type Answer,
  type Progress,
} from '../../src/lib/progress';
import { createPlaytime, ENOUGH_MS } from '../../src/lib/playtime';

const results = (...clean: boolean[]) => clean.map((value, i) => ({ key: `q${i}`, clean: value }));
const answer = (key: string, clean: boolean, more: Partial<Answer> = {}): Answer => ({
  key,
  clean,
  fact: true,
  practice: false,
  ...more,
});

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
    expect(second.records.addition!.plays).toBe(2);
  });

  it('「ずっと」では、2 問できるごとに 1 つ増える', () => {
    const first = applyHalfStar(emptyProgress());
    expect(first).toMatchObject({ earned: false, progress: { stars: 0, half: 1 } });
    expect(applyHalfStar(first.progress)).toMatchObject({ earned: true, progress: { stars: 1, half: 0 } });
  });

  it('5 個たまるごとに仲間に会え、何人になっても増え続ける', () => {
    const progress = { ...emptyProgress(), stars: 4 };
    expect(canMeetFriend(progress)).toBe(false);
    expect(canMeetFriend({ ...progress, stars: 5 })).toBe(true);
    expect(starsTowardFriend({ ...progress, stars: 7, friends: 2 })).toBe(2);
    expect(canMeetFriend({ ...progress, stars: 500, friends: 100 })).toBe(true);
    expect(canMeetFriend({ ...progress, stars: 500, friends: 101 })).toBe(false);
  });
});

describe('1 問ごとの記録', () => {
  it('間違えると重くなり、できるようになると消える', () => {
    const missed = applyAnswer(emptyProgress(), 'addition', answer('3 ＋ 4', false), 100);
    expect(weightOf(missed, 'addition')('3 ＋ 4')).toBeGreaterThan(weightOf(missed, 'addition')('1 ＋ 1'));
    expect(weightOf(missed, 'words')('3 ＋ 4')).toBe(1);
    expect(weakItems(missed, 'addition', 5)).toEqual(['3 ＋ 4']);
    let recovered = missed;
    for (let i = 0; i < 2; i++) recovered = applyAnswer(recovered, 'addition', answer('3 ＋ 4', true), 100);
    expect(weakItems(recovered, 'addition', 5)).toEqual([]);
  });

  it('答えを見たばかりの問題は、覚えたことにも、できた割合にも数えない', () => {
    const missed = applyAnswer(emptyProgress(), 'words', answer('ねこ', false), 100);
    const again = applyAnswer(missed, 'words', answer('ねこ', true, { practice: true }), 100);
    expect(again.records).toEqual(missed.records);
    expect(again.memory).toEqual(missed.memory);
    expect(isLearned(again, 'words', 'ねこ')).toBe(false);
    const fresh = applyAnswer(emptyProgress(), 'words', answer('いぬ', true, { practice: true }), 100);
    expect(isLearned(fresh, 'words', 'いぬ')).toBe(false);
  });

  it('覚える問題でなければ、復習の予定を立てない', () => {
    const played = applyAnswer(emptyProgress(), 'clock', answer('3じ', true, { fact: false }), 100);
    expect(played.memory).toEqual({});
    expect(played.records.clock).toEqual({ plays: 0, rounds: 1, clean: 1 });
  });
});

describe('忘れたころの復習', () => {
  const ask = (progress: Progress, clean: boolean, today: number) =>
    applyAnswer(progress, 'words', answer('ねこ', clean), today);

  it('予定の日にできるたびに、間をのばす', () => {
    let today = 100;
    let progress = ask(emptyProgress(), true, today);
    for (const days of INTERVALS) {
      expect(dueItems(progress, 'words', today + days - 1)).toEqual([]);
      expect(dueItems(progress, 'words', today + days)).toEqual(['ねこ']);
      today += days;
      progress = ask(progress, true, today);
    }
    // いちばん長い間を過ぎても、同じ間で出し続ける。
    expect(dueItems(progress, 'words', today + INTERVALS.at(-1)!)).toEqual(['ねこ']);
  });

  it('予定より前に何度できても、間はのびない', () => {
    const first = ask(emptyProgress(), true, 100);
    expect(ask(first, true, 100).memory).toEqual(first.memory);
  });

  it('間違えたら、次の日からやり直す', () => {
    const second = ask(ask(emptyProgress(), true, 100), true, 101);
    expect(dueItems(second, 'words', 103)).toEqual([]);
    expect(dueItems(ask(second, false, 102), 'words', 103)).toEqual(['ねこ']);
  });

  it('日付は、端末の時刻の 0 時に変わる', () => {
    const night = dayNumber(new Date(2026, 3, 6, 23, 59));
    expect(dayNumber(new Date(2026, 3, 6, 0, 0))).toBe(night);
    expect(dayNumber(new Date(2026, 3, 7, 0, 0))).toBe(night + 1);
  });
});

describe('保存した記録', () => {
  it('保存して読み直しても変わらない', () => {
    let { progress } = applyPlay(emptyProgress(), 'words', 2, results(true, false, true));
    progress = applyAnswer(progress, 'words', answer('ねこ', true), 100);
    progress = applyAnswer(progress, 'words', answer('いぬ', false), 100);
    progress = { ...progress, half: 1, climbs: { words: { step: 3, run: -1 } } };
    expect(parseProgress(JSON.parse(JSON.stringify(progress)))).toEqual(progress);
  });

  it('復習や「ずっと」の項目がない記録も、星と仲間をそのまま引き継ぐ', () => {
    const old = {
      version: 1,
      stars: 37,
      friends: 8,
      partner: 5,
      best: { 'addition:1': 3, 'kanji-reading:2': 2 },
      records: { addition: { plays: 4, rounds: 20, clean: 17 } },
      weak: { 'addition/8 ＋ 7': 4 },
    };
    expect(parseProgress(old)).toEqual({ ...old, memory: {}, climbs: {}, half: 0 });
  });

  it('壊れた値は捨てて、読める分を使う', () => {
    expect(parseProgress(null)).toEqual(emptyProgress());
    expect(parseProgress('x')).toEqual(emptyProgress());
    expect(parseProgress({ version: 99, stars: 10 })).toEqual(emptyProgress());
    const broken = parseProgress({
      version: 1,
      stars: 12,
      friends: 99,
      partner: -1,
      best: { a: 9, b: 2 },
      records: { a: { plays: 'x' } },
      weak: [],
      memory: { a: { box: 99, due: 1 }, b: null, c: { box: 1, due: 20 } },
      climbs: { a: { step: -1, run: 0 }, b: { step: 1, run: 0.5 }, c: { step: 2, run: -1 } },
      half: 7,
    });
    expect(broken).toEqual({
      ...emptyProgress(),
      stars: 12,
      friends: 3,
      best: { b: 2 },
      memory: { c: { box: 1, due: 20 } },
      climbs: { c: { step: 2, run: -1 } },
    });
  });
});

describe('続けて遊んだ時間', () => {
  const MINUTE = 60_000;

  it('答え続けて 20 分を過ぎたら知らせる', () => {
    const playtime = createPlaytime();
    for (let now = 0; now < ENOUGH_MS; now += MINUTE) playtime.mark(now);
    expect(playtime.isEnough()).toBe(false);
    playtime.mark(ENOUGH_MS);
    expect(playtime.isEnough()).toBe(true);
  });

  it('置いたままの時間は数えすぎず、10 分休んだら数え直す', () => {
    const playtime = createPlaytime();
    for (let i = 0; i <= 9; i++) playtime.mark(i * 9 * MINUTE);
    expect(playtime.isEnough()).toBe(false);
    for (let i = 1; i <= 5; i++) playtime.mark((81 + i) * MINUTE);
    expect(playtime.isEnough()).toBe(true);
    playtime.mark(96 * MINUTE);
    expect(playtime.isEnough()).toBe(false);
  });
});
