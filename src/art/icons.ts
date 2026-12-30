const icon = (body: string) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const stroke = 'fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';

export const backIcon = icon(`<path d="M14.5 5L7.5 12l7 7" ${stroke}/>`);
export const speakerIcon = icon(
  `<path d="M4 9.500v5h3.500L12.5 19V5L7.5 9.500Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.500a8 8 0 0 1 0 11" ${stroke.replace('3.2', '2.2')}/>`,
);
export const starIcon = icon(
  '<path d="M12 2.500l2.9 6 6.6.9-4.8 4.6 1.2 6.500L12 17.400l-5.9 3.1 1.2-6.500L2.5 9.400l6.6-.900Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
);
export const bookIcon = icon(
  `<path d="M12 6C9.5 4 6 4 3.5 5v13.500C6 17.5 9.5 17.5 12 19.500c2.5-2 6-2 8.5-1V5C18 4 14.5 4 12 6Zm0 0v13.5" ${stroke.replace('3.2', '2.4')}/>`,
);
export const eraseIcon = icon(`<path d="M9 6h11v12H9L3.5 12ZM12 9.500l5 5M17 9.500l-5 5" ${stroke.replace('3.2', '2.2')}/>`);
export const playIcon = icon(
  '<path d="M7 4.500L19 12L7 19.500Z" fill="currentColor" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>',
);

/** 終わりのない「ずっと」を表す、横向きの 8 の字。 */
export const endlessIcon = icon(
  `<path d="M12 12C9.5 8.500 8 7.500 6.300 7.500a4.500 4.500 0 0 0 0 9C8 16.500 9.500 15.500 12 12s4-4.500 5.700-4.500a4.500 4.500 0 0 1 0 9C16 16.500 14.500 15.500 12 12Z" ${stroke.replace('3.2', '2.8')}/>`,
);

export function arrowIcon(degrees: number): string {
  return icon(`<path d="M4.5 12H19M12.5 5.500L19 12l-6.5 6.5" ${stroke} transform="rotate(${degrees} 12 12)"/>`);
}

const spot = (x: number, y: number, size: number, color: string) =>
  `<path transform="translate(${x} ${y}) scale(${size}) translate(-12 -12)" d="M12 2.500l2.9 6 6.6.9-4.8 4.6 1.2 6.500L12 17.400l-5.9 3.1 1.2-6.500L2.5 9.400l6.6-.900Z" fill="${color}" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;

/** 新しい仲間が出てくる、星もようのたまご。 */
export const eggArt = `
  <svg viewBox="0 0 80 92" aria-hidden="true">
    <path d="M40 4C60 4 74 34 74 55C74 76 60 88 40 88C20 88 6 76 6 55C6 34 20 4 40 4Z" fill="#fff4cf" stroke="#23264f" stroke-width="4"/>
    ${spot(40, 24, 0.75, '#f0a92b')}${spot(22, 48, 0.8, '#36a3e6')}${spot(56, 47, 0.95, '#ec6fae')}${spot(37, 70, 0.85, '#2fae74')}${spot(61, 71, 0.5, '#f0a92b')}
  </svg>`;

export const rocketArt = `
  <svg viewBox="0 0 48 32" aria-hidden="true">
    <path d="M10 10L2 16l8 6Z" fill="#ff9f1c"/><path d="M12 12L7 16l5 4Z" fill="#ffe27a"/>
    <path d="M16 9L10 3h10ZM16 23l-6 6h10Z" fill="#ff7f5c" stroke="#23264f" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M12 8H30Q42 9 46 16Q42 23 30 24H12Q9 16 12 8Z" fill="#fff" stroke="#23264f" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="31" cy="16" r="4.5" fill="#8fd3f4" stroke="#23264f" stroke-width="2.2"/>
  </svg>`;
