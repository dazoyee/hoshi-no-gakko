import { games, planets } from '../games';
import { el } from '../lib/dom';
import { isInstalled } from '../lib/install';
import { player } from '../lib/player';
import { weakItems } from '../lib/progress';
import { changeSetting, settings } from '../lib/settings';
import { hasVoice } from '../lib/voice';

function toggle(key: 'sound' | 'voice', label: string, signal: AbortSignal): HTMLElement {
  const row = el('label', 'toggle', `<span>${label}</span>`);
  const input = el('input');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.checked = settings[key];
  input.addEventListener('change', () => changeSetting(key, input.checked), { signal });
  row.append(input);
  return row;
}

/** 遊びごとの回数とできた割合、にがてな問題の表。 */
function recordTable(): HTMLElement {
  const played = games.filter((game) => player.progress.records[game.id]);
  if (played.length === 0) return el('p', '', 'まだ記録がありません。遊び終えると、ここに表示されます。');
  const table = el(
    'table',
    '',
    '<thead><tr><th>遊び</th><th>回数</th><th>できた割合</th></tr></thead>',
  );
  const body = el('tbody');
  for (const game of played) {
    const { plays, rounds, clean } = player.progress.records[game.id]!;
    const rate = Math.round((clean / Math.max(1, rounds)) * 100);
    const planet = planets.find(({ id }) => id === game.planet)!;
    const row = el('tr');
    const name = el('td');
    name.append(game.title, el('small', '', planet.title));
    row.append(name, el('td', '', `${plays}回`), el('td', '', `${rate}%`));
    body.append(row);
    const weak = weakItems(player.progress, game.id, 5);
    if (weak.length > 0) {
      const cell = el('td');
      cell.colSpan = 3;
      cell.textContent = `にがて: ${weak.join('、')}`;
      const detail = el('tr', 'weak-row');
      detail.append(cell);
      body.append(detail);
    }
  }
  table.append(body);
  return table;
}

/** 保護者向けの設定・学習の記録・案内。 */
export function createParentDialog(signal: AbortSignal, onReset: () => void): HTMLDialogElement {
  const dialog = el(
    'dialog',
    'parent scroll for-parent',
    `
    <h2 id="parent-title" tabindex="-1" autofocus>おうちの方へ</h2>
    <div class="toggles"></div>
    <p class="voice-note" hidden></p>

    <section class="add-to-home">
      <h3>ホーム画面に追加する</h3>
      <ol>
        <li>Safari の「共有」を押す</li>
        <li>「ホーム画面に追加」を選ぶ</li>
        <li>追加したアイコンから開いて遊ぶ</li>
      </ol>
      <p>Safari で遊んだ記録は、ホーム画面のアプリに引き継がれないことがあります。先に追加してから遊び始めてください。</p>
    </section>

    <section>
      <h3>学習の記録</h3>
      <div class="records"></div>
      <p>「できた割合」は、間違えずに解けた問題の割合です。にがてな問題は、次から出やすくなります。</p>
    </section>

    <section>
      <h3>遊び方の目安</h3>
      <p>1 回は 1〜3 分ほどです。どの遊びも 3 段階あり、好きな段階から始められます。間違えても減点や時間切れはなく、最後まで遊ぶと必ず星がもらえます。</p>
    </section>

    <section>
      <h3>音が出ないとき</h3>
      <p>消音モードを解除して、音量を上げてください。</p>
    </section>

    <section>
      <h3>記録の保存場所</h3>
      <p>記録はこの端末の中だけに保存し、どこにも送信しません。アイコンを削除したり、機種を変えたりすると消えます。広告、課金、ほかのサイトへのリンクはありません。</p>
      <button type="button" class="reset">記録をすべて消す</button>
      <div class="reset-confirm" hidden>
        <p>集めた星・仲間・学習の記録がすべて消えます。元には戻せません。</p>
        <button type="button" class="reset-yes">消す</button>
        <button type="button" class="reset-no">やめる</button>
      </div>
    </section>

    <form method="dialog"><button class="close">閉じる</button></form>`,
  );
  dialog.setAttribute('aria-labelledby', 'parent-title');
  const find = <T extends HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!;
  find('.toggles').append(toggle('sound', '効果音', signal), toggle('voice', '読み上げ', signal));
  find('.add-to-home').hidden = isInstalled();

  const confirm = find('.reset-confirm');
  const reset = find('.reset');
  const ask = (asking: boolean) => {
    confirm.hidden = !asking;
    reset.hidden = asking;
  };
  reset.addEventListener('click', () => ask(true), { signal });
  find('.reset-no').addEventListener('click', () => ask(false), { signal });
  find('.reset-yes').addEventListener(
    'click',
    () => {
      player.reset();
      dialog.close();
      onReset();
    },
    { signal },
  );

  // 音声の一覧は読み込みが遅れることがあるため、開くたびに確かめる。
  dialog.addEventListener(
    'toggle',
    () => {
      if (!dialog.open) return;
      ask(false);
      find('.records').replaceChildren(recordTable());
      const missing = [...(hasVoice('ja') ? [] : ['日本語']), ...(hasVoice('en') ? [] : ['英語'])];
      const note = find('.voice-note');
      note.hidden = missing.length === 0;
      note.textContent = `${missing.join('と')}の読み上げ音声が見つかりません。言葉は文字で表示します。`;
    },
    { signal },
  );
  return dialog;
}
