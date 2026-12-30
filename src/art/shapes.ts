import { COLORS, type Item, type ShapeName } from '../content/sorting';

const PATHS: Record<ShapeName, string> = {
  まる: 'M50 12a38 38 0 1 1 0 76a38 38 0 1 1 0-76Z',
  さんかく: 'M50 14L90 84H10Z',
  しかく: 'M16 16H84V84H16Z',
};

export const shapeArt = ({ color, shape }: Item) => `
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="${PATHS[shape]}" fill="${COLORS[color]}" stroke="#23264f" stroke-width="6" stroke-linejoin="round"/>
    <g fill="#23264f"><circle cx="40" cy="58" r="5"/><circle cx="60" cy="58" r="5"/></g>
    <path d="M44 68Q50 74 56 68" fill="none" stroke="#23264f" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
