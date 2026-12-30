import type { Level } from '../lib/progress';
import { pick, range, shuffle } from '../lib/random';

export interface Time {
  /** 1 から 12。 */
  hour: number;
  minute: number;
}

const HOURS = ['いち', 'に', 'さん', 'よ', 'ご', 'ろく', 'しち', 'はち', 'く', 'じゅう', 'じゅういち', 'じゅうに'];
const MINUTES: Record<number, string> = {
  5: 'ごふん',
  10: 'じゅっぷん',
  15: 'じゅうごふん',
  20: 'にじゅっぷん',
  25: 'にじゅうごふん',
  35: 'さんじゅうごふん',
  40: 'よんじゅっぷん',
  45: 'よんじゅうごふん',
  50: 'ごじゅっぷん',
  55: 'ごじゅうごふん',
};

export const wrapHour = (hour: number) => ((((hour - 1) % 12) + 12) % 12) + 1;
export const sameTime = (a: Time, b: Time) => a.hour === b.hour && a.minute === b.minute;

export function timeText({ hour, minute }: Time): string {
  if (minute === 0) return `${hour}じ`;
  if (minute === 30) return `${hour}じはん`;
  return `${hour}じ ${minute}${minute % 10 === 0 ? 'ぷん' : 'ふん'}`;
}

/** 「4 時」を「よんじ」と読まないよう、かなで渡す。 */
export function timeSpeech({ hour, minute }: Time): string {
  const text = `${HOURS[hour - 1]}じ`;
  return minute === 0 ? text : minute === 30 ? `${text}はん` : `${text}、${MINUTES[minute]}`;
}

export function handAngles({ hour, minute }: Time): { hour: number; minute: number } {
  return { hour: (hour % 12) * 30 + minute / 2, minute: minute * 6 };
}

/** 段階ごとの、長い針の動く幅（分）。 */
export const minuteSteps: readonly [number, number, number] = [60, 30, 5];

export function randomTime(level: Level): Time {
  const hour = pick(range(1, 12));
  if (level === 0) return { hour, minute: 0 };
  if (level === 1) return { hour, minute: 30 };
  return { hour, minute: pick(range(1, 11).filter((n) => n !== 6)) * 5 };
}

/** 短い針の読みすぎや、長い針の読み違えを混ぜた選択肢。 */
export function timeChoices(time: Time, level: Level): Time[] {
  const { hour, minute } = time;
  const next = { hour: wrapHour(hour + 1), minute };
  const before = { hour: wrapHour(hour - 1), minute };
  const others: Time[] =
    level === 0
      ? [next, before, { hour: wrapHour(hour + 6), minute }]
      : level === 1
        ? [next, { hour, minute: 0 }, before]
        : [next, { hour, minute: minute === 55 ? 50 : minute + 5 }, { hour: wrapHour(minute / 5), minute: (hour % 12) * 5 }];
  const choices = [time];
  for (const other of [...others, before, { hour: wrapHour(hour + 2), minute }]) {
    if (choices.length < 4 && !choices.some((choice) => sameTime(choice, other))) choices.push(other);
  }
  return shuffle(choices);
}
