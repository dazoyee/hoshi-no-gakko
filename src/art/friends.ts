type Body = 'round' | 'drop' | 'square' | 'star' | 'cloud' | 'egg' | 'ghost' | 'hexagon';
type Topper = 'antenna' | 'cat' | 'bunny' | 'horn' | 'leaf' | 'crown' | 'ring' | 'flame' | 'propeller' | 'bow' | 'none';
type Pattern = 'plain' | 'belly' | 'spots' | 'stripes' | 'patch';
export type Mood = 'normal' | 'happy' | 'sad';

export interface Friend {
  name: string;
  body: Body;
  topper: Topper;
  pattern: Pattern;
  color: string;
  accent: string;
}

const f = (name: string, body: Body, topper: Topper, pattern: Pattern, color: string, accent: string): Friend => ({
  name,
  body,
  topper,
  pattern,
  color,
  accent,
});

/** 手で決めた、はじめの 24 人。この順に仲間になる。 */
const firstFriends: readonly Friend[] = [
  f('ほしまる', 'star', 'none', 'plain', '#ffc83d', '#ff9f1c'),
  f('ぽこ', 'round', 'antenna', 'belly', '#38a3ea', '#fff3c4'),
  f('みみのん', 'egg', 'bunny', 'belly', '#ffb3cf', '#ffffff'),
  f('はっぱん', 'drop', 'leaf', 'plain', '#7ccf6b', '#2f9e57'),
  f('しかくん', 'square', 'propeller', 'patch', '#ff8f6b', '#ffd9a0'),
  f('ふわり', 'cloud', 'none', 'plain', '#ffffff', '#bfe3ff'),
  f('つのっち', 'round', 'horn', 'spots', '#a985ea', '#ffe27a'),
  f('ゆらりん', 'ghost', 'bow', 'plain', '#d9f3ff', '#ff7fa8'),
  f('にゃほし', 'round', 'cat', 'stripes', '#ffb347', '#e0762a'),
  f('わっか', 'round', 'ring', 'plain', '#f2c179', '#8fd3f4'),
  f('めらぽん', 'drop', 'flame', 'belly', '#ff6b4a', '#ffd34d'),
  f('かくれん', 'hexagon', 'antenna', 'spots', '#3cc3a3', '#1b8f77'),
  f('おうじろう', 'egg', 'crown', 'belly', '#5a7be0', '#ffd34d'),
  f('もくもん', 'cloud', 'antenna', 'patch', '#c9b8f5', '#8f74d8'),
  f('しましろう', 'square', 'cat', 'stripes', '#f4f1e6', '#4b4f7a'),
  f('ぴょんた', 'drop', 'bunny', 'spots', '#fff0b8', '#f0a63a'),
  f('ゆきぽ', 'ghost', 'none', 'belly', '#eef6ff', '#9cc9f0'),
  f('くるりん', 'hexagon', 'propeller', 'stripes', '#ff9ccf', '#d9539b'),
  f('みどりん', 'ghost', 'leaf', 'spots', '#9be08a', '#4aa95a'),
  f('つきのこ', 'egg', 'ring', 'patch', '#ffe58a', '#e3ae35'),
  f('りぼん', 'star', 'bow', 'belly', '#ff8fb0', '#ffffff'),
  f('ごろごろ', 'cloud', 'horn', 'stripes', '#7f8bb8', '#ffd34d'),
  f('よるまる', 'round', 'crown', 'spots', '#39407f', '#ffd34d'),
  f('にじほし', 'star', 'crown', 'patch', '#5fd0e8', '#ff8fb0'),
];

/** 25 人目からの、名前と色の部品。組み合わせて、いくらでも増やせる。 */
const HEADS = [
  'ゆめ', 'はな', 'もり', 'かぜ', 'くも', 'うみ', 'かわ', 'ゆき', 'あめ', 'もも', 'うめ', 'さくら', 'みかん',
  'りんご', 'ひかり', 'しずく', 'すず', 'こはく', 'わた', 'もこ', 'ふわ', 'ぽか', 'あわ', 'つぼみ', 'みどり', 'こだま',
];
const TAILS = ['まる', 'りん', 'ぽん', 'のん', 'すけ', 'みん', 'らん', 'ぴー', 'ぽぽ', 'ろん'];
const BODIES: readonly Body[] = ['round', 'drop', 'square', 'star', 'cloud', 'egg', 'ghost', 'hexagon'];
const TOPPERS: readonly Topper[] = [
  'antenna', 'cat', 'bunny', 'horn', 'leaf', 'crown', 'ring', 'flame', 'propeller', 'bow', 'none',
];
const PATTERNS: readonly Pattern[] = ['plain', 'belly', 'spots', 'stripes', 'patch'];
/** 体の色と、飾りや模様の色。 */
const COLORS: readonly (readonly [string, string])[] = [
  ['#ff9d7a', '#fff0d6'], ['#6cc7f2', '#1f78b8'], ['#b6e36b', '#4c9a2a'], ['#ffd36e', '#e2703a'], ['#c79bf2', '#7a4fc0'],
  ['#ff8fa3', '#ffe27a'], ['#7fdcc4', '#ffffff'], ['#f7e8c9', '#c98b4a'], ['#9fb4ff', '#ffd34d'], ['#ffb0e0', '#c94f9a'],
  ['#a8e0a0', '#ff9f6b'], ['#e9ecf7', '#7d88c9'], ['#f5a94f', '#8f4a1c'],
];

/**
 * 図鑑の番号から決まる仲間。25 人目からは、番号だけをもとに部品を組み合わせる。
 * 部品の数や順を変えると、もう会った仲間の姿まで変わってしまう。
 */
export function friendAt(index: number): Friend {
  const first = firstFriends[index];
  if (first) return first;
  const n = index - firstFriends.length;
  const names = HEADS.length * TAILS.length;
  const lap = Math.floor(n / names);
  const head = HEADS[n % HEADS.length]!;
  const tail = TAILS[(n + Math.floor(n / HEADS.length)) % TAILS.length]!;
  const [color, accent] = COLORS[(n * 5) % COLORS.length]!;
  return {
    name: `${head}${tail}${lap > 0 ? ` ${lap + 1}ごう` : ''}`,
    body: BODIES[(n * 3 + 1) % BODIES.length]!,
    topper: TOPPERS[(n * 4 + 2) % TOPPERS.length]!,
    pattern: PATTERNS[(n * 2 + 1) % PATTERNS.length]!,
    color,
    accent,
  };
}

const INK = '#23264f';

const bodies: Record<Body, string> = {
  round: 'M50 24a33 33 0 1 1 0 66a33 33 0 1 1 0-66Z',
  drop: 'M50 16C58 32 85 42 85 64C85 81 70 90 50 90C30 90 15 81 15 64C15 42 42 32 50 16Z',
  square: 'M34 26H66Q83 26 83 43V73Q83 90 66 90H34Q17 90 17 73V43Q17 26 34 26Z',
  star: 'M50 18Q54 18 57 25L63 38L78 40Q90 42 82 51L71 61L74 77Q76 91 64 86L50 79L36 86Q24 91 26 77L29 61L18 51Q10 42 22 40L37 38L43 25Q46 18 50 18Z',
  cloud: 'M30 88Q12 88 12 71Q12 57 25 55Q25 38 41 36Q50 24 63 32Q75 32 77 46Q89 50 88 68Q88 88 70 88Z',
  egg: 'M50 20C68 20 80 44 80 62C80 80 67 90 50 90C33 90 20 80 20 62C20 44 32 20 50 20Z',
  ghost: 'M18 84V56Q18 24 50 24Q82 24 82 56V84Q82 92 74 88Q66 84 58 89Q50 93 42 89Q34 84 26 88Q18 92 18 84Z',
  hexagon: 'M44 24Q50 20 56 24L76 36Q82 40 82 47V69Q82 76 76 80L56 91Q50 94 44 91L24 80Q18 76 18 69V47Q18 40 24 36Z',
};

/** 体のてっぺんの高さ。飾りをここに合わせる。 */
const tops: Record<Body, number> = {
  round: 24,
  drop: 22,
  square: 26,
  star: 20,
  cloud: 30,
  egg: 20,
  ghost: 24,
  hexagon: 22,
};

function topper(kind: Topper, color: string, accent: string): { behind: string; front: string } {
  const line = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  switch (kind) {
    case 'antenna':
      return {
        behind: `<path d="M50 4Q47-6 52-14" fill="none" ${line}/><circle cx="53" cy="-17" r="6" fill="${accent}" ${line}/>`,
        front: '',
      };
    case 'cat':
      return {
        behind: `<path d="M22 20L24-6L46 4ZM78 20L76-6L54 4Z" fill="${color}" ${line}/>`,
        front: '',
      };
    case 'bunny':
      return {
        behind: `<path d="M40 8C28-4 26-26 34-27C43-28 47-8 46 6ZM60 8C72-4 74-26 66-27C57-28 53-8 54 6Z" fill="${color}" ${line}/>`,
        front: '',
      };
    case 'horn':
      return { behind: `<path d="M41 6L50-20L59 6Z" fill="${accent}" ${line}/>`, front: '' };
    case 'leaf':
      return {
        behind: `<path d="M50 4V-6" ${line}/><path d="M50-6C38-6 32-14 31-22C42-23 50-16 50-6ZM50-6C62-6 68-14 69-22C58-23 50-16 50-6Z" fill="${accent}" ${line}/>`,
        front: '',
      };
    case 'crown':
      return { behind: '', front: `<path d="M34 6L31-13L42-5L50-17L58-5L69-13L66 6Z" fill="${accent}" ${line}/>` };
    case 'ring':
      return {
        behind: `<path d="M6 44C-4 30 104 22 96 38" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round"/>`,
        front: `<path d="M6 44C14 58 98 54 96 38" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round"/>`,
      };
    case 'flame':
      return {
        behind: `<path d="M50 6C36 4 38-10 45-15C45-9 49-9 50-22C62-14 64 2 50 6Z" fill="${accent}" ${line}/>`,
        front: '',
      };
    case 'propeller':
      return {
        behind: `<path d="M50 4V-8" ${line}/><path d="M50-9C40-17 26-16 26-10C26-4 40-3 50-9ZM50-9C60-17 74-16 74-10C74-4 60-3 50-9Z" fill="${accent}" ${line}/>`,
        front: '',
      };
    case 'bow':
      return {
        behind: '',
        front: `<path d="M66 6L52-3V14ZM66 6L80-3V14Z" fill="${accent}" ${line}/><circle cx="66" cy="6" r="4.5" fill="${accent}" ${line}/>`,
      };
    case 'none':
      return { behind: '', front: '' };
  }
}

function pattern(kind: Pattern, accent: string): string {
  switch (kind) {
    case 'belly':
      return `<ellipse cx="50" cy="84" rx="20" ry="15" fill="${accent}"/>`;
    case 'spots':
      return `<g fill="${accent}"><circle cx="27" cy="46" r="5"/><circle cx="72" cy="80" r="6"/><circle cx="68" cy="36" r="4"/><circle cx="33" cy="82" r="4"/></g>`;
    case 'stripes':
      return `<g fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round"><path d="M50 18V36M39 20V32M61 20V32M12 66H24M88 66H76M14 77H26M86 77H74"/></g>`;
    case 'patch':
      return `<circle cx="66" cy="54" r="15" fill="${accent}"/>`;
    case 'plain':
      return '';
  }
}

function face(mood: Mood): string {
  const line = `fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"`;
  const cheeks = '<g fill="#ff7f8f" opacity=".55"><circle cx="28" cy="64" r="5"/><circle cx="72" cy="64" r="5"/></g>';
  if (mood === 'happy') {
    return `${cheeks}<path d="M32 56Q37 48 42 56M58 56Q63 48 68 56" ${line}/><path d="M43 63Q50 76 57 63Z" fill="#e2485d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  }
  const eyes = `<g fill="${INK}"><circle cx="37" cy="55" r="4.8"/><circle cx="63" cy="55" r="4.8"/></g><g fill="#fff"><circle cx="38.6" cy="53.2" r="1.6"/><circle cx="64.6" cy="53.2" r="1.6"/></g>`;
  const mouth = mood === 'sad' ? 'M45 68Q50 63 55 68' : 'M44 64Q50 71 56 64';
  return `${cheeks}${eyes}<path d="${mouth}" ${line}/>`;
}

let serial = 0;

/** 体の模様が輪郭からはみ出さないよう、体の形で切り抜く。 */
export function friendArt(friend: Friend, mood: Mood = 'normal'): string {
  const { body, color, accent } = friend;
  const shape = bodies[body];
  const clip = `friend-${serial++}`;
  const { behind, front } = topper(friend.topper, color, accent);
  // 飾りは体のてっぺんが y=0 のつもりで描いてあるので、体の高さに合わせて下ろす。
  const lift = friend.topper === 'ring' ? 22 : tops[body];
  // 濃い色の体では、黒い目鼻が見えるように顔のまわりを明るくする。
  const mask = color === '#39407f' ? '<ellipse cx="50" cy="60" rx="29" ry="19" fill="#fff3d6"/>' : '';
  return `
    <svg class="friend" viewBox="0 -10 100 106" aria-hidden="true">
      <ellipse cx="50" cy="92" rx="28" ry="4" fill="#000" opacity=".14"/>
      <g transform="translate(0 ${lift})">${behind}</g>
      <clipPath id="${clip}"><path d="${shape}"/></clipPath>
      <path d="${shape}" fill="${color}"/>
      <g clip-path="url(#${clip})">${pattern(friend.pattern, accent)}</g>
      <path d="${shape}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
      ${mask}
      ${face(mood)}
      <g transform="translate(0 ${lift})">${front}</g>
    </svg>`;
}

/** まだ会っていない仲間の影。 */
export function friendShadow(friend: Friend): string {
  return `
    <svg class="friend" viewBox="0 -10 100 106" aria-hidden="true">
      <path d="${bodies[friend.body]}" fill="currentColor"/>
      <text x="50" y="72" text-anchor="middle" font-size="36" fill="#fff" opacity=".8">？</text>
    </svg>`;
}
