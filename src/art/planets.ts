export type PlanetId = 'sansu' | 'kokugo' | 'eigo' | 'meirei';

const defs = (id: string, light: string, color: string, dark: string) => `
  <radialGradient id="ball-${id}" cx=".35" cy=".28" r=".85">
    <stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${color}"/><stop offset="1" stop-color="${dark}"/>
  </radialGradient>
  <clipPath id="edge-${id}"><circle cx="60" cy="60" r="42"/></clipPath>`;

const glyph = (x: number, y: number, size: number, text: string, turn = 0) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" transform="rotate(${turn} ${x} ${y})">${text}</text>`;

/** 星の模様で、何を学ぶ場所かが分かるようにする。 */
export const planetArt: Record<PlanetId, string> = {
  sansu: `
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>${defs('sansu', '#ffb49c', '#ff7f5c', '#d9502f')}</defs>
      <path d="M14 78C-2 60 118 24 108 46" fill="none" stroke="#ffd99a" stroke-width="8" stroke-linecap="round"/>
      <circle cx="60" cy="60" r="42" fill="url(#ball-sansu)"/>
      <g clip-path="url(#edge-sansu)" fill="#fff" fill-opacity=".92" font-weight="900">
        ${glyph(42, 52, 30, '1', -12)}${glyph(72, 46, 24, '2', 8)}${glyph(76, 92, 28, '3', 10)}${glyph(40, 94, 24, '＋', 0)}
      </g>
      <path d="M14 78C24 96 112 66 108 46" fill="none" stroke="#ffe9c4" stroke-width="8" stroke-linecap="round"/>
    </svg>`,
  kokugo: `
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>${defs('kokugo', '#8fe0b6', '#34b27b', '#1c7d53')}</defs>
      <circle cx="60" cy="60" r="42" fill="url(#ball-kokugo)"/>
      <g clip-path="url(#edge-kokugo)" fill="#fff" fill-opacity=".92" font-weight="900">
        <path d="M10 84Q40 70 62 84T118 80V120H10Z" fill="#1c7d53" fill-opacity=".45"/>
        ${glyph(46, 62, 34, 'あ', -10)}${glyph(80, 54, 22, 'ア', 12)}${glyph(74, 88, 26, '山', 4)}
      </g>
      <path d="M60 18V6M60 8Q72 2 78 10Q70 18 60 10" fill="#ff93a8" stroke="#1c7d53" stroke-width="3" stroke-linejoin="round"/>
    </svg>`,
  eigo: `
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>${defs('eigo', '#a8dcff', '#38a3ea', '#1a6fb0')}</defs>
      <circle cx="60" cy="60" r="42" fill="url(#ball-eigo)"/>
      <g clip-path="url(#edge-eigo)" fill="#fff" fill-opacity=".92" font-weight="900">
        <path d="M12 40Q30 30 52 38T108 34V20H12Z" fill="#8fe0b6" fill-opacity=".7"/>
        ${glyph(42, 68, 32, 'A', -10)}${glyph(74, 64, 26, 'B', 8)}${glyph(62, 94, 24, 'C', 0)}
      </g>
      <circle cx="104" cy="26" r="9" fill="#ffe58a" stroke="#1a6fb0" stroke-width="3"/>
    </svg>`,
  meirei: `
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>${defs('meirei', '#ffc0e0', '#e76bb0', '#a8387b')}</defs>
      <circle cx="60" cy="60" r="42" fill="url(#ball-meirei)"/>
      <g clip-path="url(#edge-meirei)" fill="none" stroke="#fff" stroke-opacity=".92" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M34 78V56H62V40M52 48L62 38L72 48"/><path d="M62 80H88M79 71L88 80L79 89"/>
      </g>
      <path d="M60 18V8" stroke="#a8387b" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="7" r="6" fill="#ffe58a" stroke="#a8387b" stroke-width="3"/>
    </svg>`,
};
