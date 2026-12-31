import './style.css';
import { go } from './lib/app';
import { unlockSound } from './lib/sound';
import { initUpdate } from './lib/update';
import { hush, unlockVoice } from './lib/voice';
import { homeScreen } from './screens/home';

go(homeScreen);
initUpdate(() => document.querySelector('#app > .home:last-child') !== null && !document.querySelector('dialog[open]'));

// 端末の空きが減ったときに、記録が自動で消されにくくする。
void navigator.storage?.persist?.().catch(() => {});

for (const type of ['pointerup', 'touchend', 'click', 'keydown'] as const) {
  document.addEventListener(
    type,
    () => {
      unlockSound();
      unlockVoice();
    },
    { capture: true },
  );
}

// 拡大・長押しメニュー・画面の引っぱりなど、遊びを中断させる標準の操作を止める。
for (const type of ['contextmenu', 'dragstart', 'dblclick', 'gesturestart']) {
  document.addEventListener(type, (event) => event.preventDefault());
}
document.addEventListener(
  'touchmove',
  (event) => {
    if (!(event.target instanceof Element && event.target.closest('.scroll'))) event.preventDefault();
  },
  { passive: false },
);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') hush();
});
