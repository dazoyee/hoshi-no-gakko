import { games, planets } from '../games';
import { OPEN_STEPS, type Game } from '../games/game';
import { currentStep, isOpen } from '../games/journey';
import { el } from '../lib/dom';
import { isInstalled } from '../lib/install';
import { player } from '../lib/player';
import { weakItems } from '../lib/progress';
import { changeSetting, settings } from '../lib/settings';
import { hasVoice } from '../lib/voice';

function toggle(key: 'sound' | 'voice' | 'beyond', label: string, signal: AbortSignal): HTMLElement {
  const row = el('label', 'toggle', `<span>${label}</span>`);
  const input = el('input');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.checked = settings[key];
  input.addEventListener('change', () => changeSetting(key, input.checked), { signal });
  row.append(input);
  return row;
}

/** 「ずっと」で、いまどこまで進んだか。 */
function stepText(game: Game): string {
  const step = currentStep(player.progress, game, settings.beyond);
  return `${step + 1}／${game.steps.length}段階目（${game.steps[step]}）${step >= OPEN_STEPS ? ' 発展' : ''}`;
}

/** 遊びごとの問題の数とできた割合、進みぐあい、にがてな問題の表。 */
function recordTable(): HTMLElement {
  const played = games.filter((game) => player.progress.records[game.id] && isOpen(game, player.progress, true));
  if (played.length === 0) return el('p', '', 'まだ記録がありません。遊び終えると、ここに表示されます。');
  const table = el(
    'table',
    '',
    '<thead><tr><th>遊び</th><th>解いた数</th><th>できた割合</th></tr></thead>',
  );
  const body = el('tbody');
  for (const game of played) {
    const { rounds, clean } = player.progress.records[game.id]!;
    const rate = Math.round((clean / Math.max(1, rounds)) * 100);
    const planet = planets.find(({ id }) => id === game.planet)!;
    const row = el('tr');
    const name = el('td');
    name.append(game.title, el('small', '', planet.title));
    row.append(name, el('td', '', `${rounds}問`), el('td', '', `${rate}%`));
    body.append(row);
    const weak = weakItems(player.progress, game.id, 5);
    const cell = el('td');
    cell.colSpan = 3;
    if (game.id in player.progress.climbs) cell.append(el('p', '', `「ずっと」: ${stepText(game)}`));
    if (weak.length > 0) {
      const list = el('p', 'weak-items');
      list.textContent = `にがて: ${weak.join('、')}`;
      cell.append(list);
    }
    if (cell.childElementCount > 0) {
      const detail = el('tr', 'detail-row');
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
      <p>「できた割合」は、間違えずに解けた問題の割合です。間違えた計算・漢字・言葉・英語は、少しあとにもう一度出し、次からも出やすくします。</p>
    </section>

    <section>
      <h3>遊び方の目安</h3>
      <p>段階を選ぶ遊びは、1 回 1〜3 分ほどです。間違えても減点や時間切れはなく、最後まで遊ぶと必ず星がもらえます。</p>
      <p>「ずっと」は終わりのない遊びです。10 問ごとにひとやすみの画面が出て、いつやめても星は残ります。20 分ほど続けて遊ぶと、相棒が「また あした」と声をかけます。</p>
    </section>

    <section>
      <h3>「ずっと」の進み方</h3>
      <p>続けてできると次の段階へ、続けて間違えると前の段階へ、自動で移ります。漢字・言葉・英語は、ほとんど覚えるまで次へ進みません。覚えた問題は、翌日、3 日後、1 週間後のように間をあけて、もう一度出します。</p>
      <p>1 年生の内容ができるようになると、2 けたの計算、九九、2 年生の漢字などに進みます。九九は、たしざんとひきざんの両方が 2 けたの計算まで進むと始まります。</p>
      <div class="beyond"></div>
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
  find('.beyond').append(toggle('beyond', '1 年生より先の内容も出す', signal));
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
