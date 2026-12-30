import { backIcon, starIcon } from '../art/icons';
import { planetArt, type PlanetId } from '../art/planets';
import { games, planets } from '../games';
import type { Game } from '../games/game';
import { go, type Screen } from '../lib/app';
import { button, el } from '../lib/dom';
import { player } from '../lib/player';
import { onRelease } from '../lib/press';
import { levelKey, type Level } from '../lib/progress';
import { sound } from '../lib/sound';
import { ja, say } from '../lib/voice';
import { homeScreen } from './home';
import { playScreen } from './play';

function gameCard(game: Game, signal: AbortSignal): HTMLElement {
  const card = el('section', 'game-card', `<div class="game-icon">${game.icon}</div><h2>${game.title}</h2>`);
  card.setAttribute('aria-label', game.title);
  const levels = el('div', 'levels');
  game.levels.forEach((label, index) => {
    const level = index as Level;
    const best = player.progress.best[levelKey(game.id, level)] ?? 0;
    const stars = Array.from({ length: 3 }, (_, i) => `<i class="${i < best ? 'is-on' : ''}">${starIcon}</i>`).join('');
    const node = button(
      'key level',
      `${game.title} ${label} ほし ${best}こ`,
      `<span>${label}</span><span class="level-stars">${stars}</span>`,
    );
    onRelease(node, signal, (at) => {
      sound.whoosh();
      go(playScreen(game, level), at);
    });
    levels.append(node);
  });
  card.append(levels);
  return card;
}

/** 1 つの星で遊べるものを並べる。 */
export function planetScreen(id: PlanetId): Screen {
  return (signal) => {
    const { title } = planets.find((planet) => planet.id === id)!;
    const screen = el('main', `planet planet-${id}`);
    screen.setAttribute('aria-label', `${title}の ほし`);
    const back = button('round-button back', 'もどる', backIcon);
    onRelease(back, signal, (at) => go(homeScreen, at));
    const bar = el('header', 'bar');
    bar.append(back, el('h1', '', `<i>${planetArt[id]}</i>${title}の ほし`));
    const list = el('div', 'game-list');
    list.append(...games.filter((game) => game.planet === id).map((game) => gameCard(game, signal)));
    screen.append(bar, list);
    say(ja(`${title}の ほし`));
    return screen;
  };
}
