import { pick, range, shuffle } from '../lib/random';

export interface Time {
  /** 1 から 12。 */
  hour: number;
  minute: number;
}

const HOURS = ['いち', 'に', 'さん', 'よ', 'ご', 'ろく', 'しち', 'はち', 'く', 'じゅう', 'じゅういち', 'じゅうに'];
const ONES = ['', 'いっぷん', 'にふん', 'さんぷん', 'よんぷん', 'ごふん', 'ろっぷん', 'ななふん', 'はっぷん', 'きゅうふん'];
const TENS = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう'];

/** 「1 ぷん」「2 ふん」のように、数で変わる読み方。 */
const unitOf = (minute: number) => ([2, 5, 7, 9].includes(minute % 10) ? 'ふん' : 'ぷん');

export function minuteSpeech(minute: number): string {
  const tens = TENS[Math.floor(minute / 10)]!;
  return minute % 10 === 0 ? tens.replace(/う$/, 'っぷん') : tens + ONES[minute % 10];
}

export const wrapHour = (hour: number) => ((((hour - 1) % 12) + 12) % 12) + 1;
export const sameTime = (a: Time, b: Time) => a.hour === b.hour && a.minute === b.minute;

export function timeText({ hour, minute }: Time): string {
  if (minute === 0) return `${hour}じ`;
  if (minute === 30) return `${hour}じはん`;
  return `${hour}じ ${minute}${unitOf(minute)}`;
}

/** 「4 時」を「よんじ」と読まないよう、かなで渡す。 */
export function timeSpeech({ hour, minute }: Time): string {
  const text = `${HOURS[hour - 1]}じ`;
  return minute === 0 ? text : minute === 30 ? `${text}はん` : `${text}、${minuteSpeech(minute)}`;
}

export function handAngles({ hour, minute }: Time): { hour: number; minute: number } {
  return { hour: (hour % 12) * 30 + minute / 2, minute: minute * 6 };
}

/** 針を合わせる問題での、長い針の動く幅（分）。 */
export const minuteSteps: readonly number[] = [60, 30, 5];

export function randomTime(step: number): Time {
  const hour = pick(range(1, 12));
  if (step === 0) return { hour, minute: 0 };
  if (step === 1) return { hour, minute: 30 };
  if (step === 3) return { hour, minute: pick(range(1, 59).filter((n) => n % 5 !== 0)) };
  return { hour, minute: pick(range(1, 11).filter((n) => n !== 6)) * 5 };
}

export function addMinutes({ hour, minute }: Time, passed: number): Time {
  const total = minute + passed;
  return { hour: wrapHour(hour + Math.floor(total / 60)), minute: total % 60 };
}

/** 「何分後」の問題。 */
export interface Later {
  from: Time;
  passed: number;
}

export function randomLater(): Later {
  return { from: { hour: pick(range(1, 12)), minute: pick([0, 0, 10, 20, 30, 40, 50]) }, passed: pick([10, 20, 30, 60]) };
}

export const passedText = (passed: number) => (passed === 60 ? '1じかん' : `${passed}${unitOf(passed)}`);
export const passedSpeech = (passed: number) => (passed === 60 ? 'いちじかん' : minuteSpeech(passed));

/** 進めすぎ、進め忘れ、逆に戻した時刻を混ぜた選択肢。 */
export function laterChoices({ from, passed }: Later): Time[] {
  const answer = addMinutes(from, passed);
  const others = [
    addMinutes(from, passed + 10),
    { hour: wrapHour(answer.hour + 1), minute: answer.minute },
    { hour: wrapHour(answer.hour - 1), minute: answer.minute },
    from,
    addMinutes(answer, 30),
  ];
  const choices = [answer];
  for (const other of others) {
    if (choices.length < 4 && !choices.some((choice) => sameTime(choice, other))) choices.push(other);
  }
  return shuffle(choices);
}

/** 短い針の読みすぎや、長い針の読み違えを混ぜた選択肢。 */
export function timeChoices(time: Time, step: number): Time[] {
  const { hour, minute } = time;
  const next = { hour: wrapHour(hour + 1), minute };
  const before = { hour: wrapHour(hour - 1), minute };
  const others: Time[] =
    step === 0
      ? [next, before, { hour: wrapHour(hour + 6), minute }]
      : step === 1
        ? [next, { hour, minute: 0 }, before]
        : step === 3
          ? [next, { hour, minute: minute > 54 ? minute - 5 : minute + 5 }, { hour, minute: minute % 5 === 1 ? minute + 1 : minute - 1 }]
          : [next, { hour, minute: minute === 55 ? 50 : minute + 5 }, { hour: wrapHour(minute / 5), minute: (hour % 12) * 5 }];
  const choices = [time];
  for (const other of [...others, before, { hour: wrapHour(hour + 2), minute }]) {
    if (choices.length < 4 && !choices.some((choice) => sameTime(choice, other))) choices.push(other);
  }
  return shuffle(choices);
}
