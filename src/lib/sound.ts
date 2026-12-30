import { settings } from './settings';

let context: AudioContext | null = null;
let output: AudioNode | null = null;
let noise: AudioBuffer | null = null;

/** iOS は利用者の操作の中で呼ばれるまで音を出せない。割り込みで止まった後の再開も兼ねる。 */
export function unlockSound(): void {
  if (!context) {
    if (typeof AudioContext === 'undefined') return;
    context = new AudioContext();
    const volume = context.createGain();
    volume.gain.value = 0.5;
    const limiter = context.createDynamicsCompressor();
    volume.connect(limiter).connect(context.destination);
    output = volume;

    noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  if (context.state !== 'running') void context.resume().catch(() => {});
}

interface Tone {
  to?: number;
  seconds?: number;
  type?: OscillatorType;
  volume?: number;
  delay?: number;
}

function envelope(ctx: AudioContext, start: number, seconds: number, volume: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  gain.connect(output!);
  return gain;
}

function tone(frequency: number, options: Tone = {}): void {
  if (!context || !settings.sound) return;
  const { to = frequency, seconds = 0.2, type = 'sine', volume = 0.4, delay = 0 } = options;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
  oscillator.connect(envelope(context, start, seconds, volume));
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

function hiss(frequency: number, seconds: number, volume: number, delay = 0): void {
  if (!context || !settings.sound) return;
  const start = context.currentTime + delay;
  const source = context.createBufferSource();
  source.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  source.connect(filter).connect(envelope(context, start, seconds, volume));
  source.start(start);
  source.stop(start + seconds);
}

const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51] as const;

function bell(frequency: number, volume = 0.4, delay = 0): void {
  tone(frequency, { seconds: 0.7, volume, delay });
  tone(frequency * 4, { seconds: 0.12, volume: volume * 0.25, delay });
}

export const sound = {
  tap() {
    tone(560, { to: 700, seconds: 0.07, volume: 0.25 });
  },
  /** 続けてできるほど高い音になる。 */
  step(index: number) {
    bell(SCALE[Math.min(index, SCALE.length - 1)]!, 0.3);
  },
  right() {
    [0, 2, 5].forEach((step, i) => bell(SCALE[step]!, 0.35, i * 0.09));
  },
  /** 正解の音と聞き分けられるよう、低い音を 2 つ続ける。責める音にはしない。 */
  wrong() {
    tone(294, { seconds: 0.16, type: 'triangle', volume: 0.45 });
    tone(220, { to: 196, seconds: 0.3, type: 'triangle', volume: 0.45, delay: 0.17 });
  },
  /** 間違えたあとで正しい答えにたどり着いたとき。 */
  settled() {
    [1, 2].forEach((step, i) => bell(SCALE[step]!, 0.25, i * 0.12));
  },
  flip() {
    hiss(2400, 0.08, 0.5);
  },
  bump() {
    hiss(420, 0.12, 0.9);
    tone(150, { to: 90, seconds: 0.18, type: 'triangle', volume: 0.5 });
  },
  whoosh() {
    hiss(1200, 0.35, 0.35);
  },
  star(index: number) {
    bell([783.99, 987.77, 1318.51, 1567.98, 1760][index]!, 0.4);
  },
  cheer() {
    [0, 2, 3, 5, 3, 5].forEach((step, i) => bell(SCALE[step]!, 0.32, i * 0.12));
  },
  friend() {
    [0, 1, 2, 3, 4, 5, 7].forEach((step, i) => bell(SCALE[step]!, 0.3, i * 0.08));
  },
};
