import { backIcon, endlessIcon, starIcon } from '../art/icons';
import { planetArt, type PlanetId } from '../art/planets';
import { games, planets } from '../games';
import { OPEN_STEPS, type Game } from '../games/game';
import { isOpen } from '../games/journey';
import { go, type Screen } from '../lib/app';
import { button, el } from '../lib/dom';
import { player } from '../lib/player';
import { onRelease } from '../lib/press';
import { levelKey, type Level } from '../lib/progress';
import { settings } from '../lib/settings';
import { sound } from '../lib/sound';
import { ja, say } from '../lib/voice';
import { endlessScreen } from './endless';
import { homeScreen } from './home';
import { playScreen } from './play';

function gameCard(game: Game, signal: AbortSignal): HTMLElement {
  const card = el('section', 'game-card', `<div class="game-icon">${game.icon}</div><h2>${game.title}</h2>`);
  card.setAttribute('aria-label', game.title);
  const endless = button('key key-main endless', `${game.title} ずっと`, `${endlessIcon}<span>ずっと</span>`);
  onRelease(endless, signal, (at) => {
    sound.whoosh();
    go(endlessScreen(game), at);
  });
  card.append(endless);
  const levels = el('div', 'levels');
  game.steps.slice(0, OPEN_STEPS).forEach((label, index) => {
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
    const cards = games
      .filter((game) => game.planet === id && isOpen(game, player.progress, settings.beyond))
      .map((game) => gameCard(game, signal));
    // 遊びが増えて 1 画面に収まらない星では、指でずらして見られるようにする。
    const list = el('div', `game-list ${cards.length > 4 ? 'scroll' : ''}`);
    list.append(...cards);
    screen.append(bar, list);
    say(ja(`${title}の ほし`));
    return screen;
  };
}
