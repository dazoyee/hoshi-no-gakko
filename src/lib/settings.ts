// 同じ配信元に置かれたほかのアプリと混ざらないよう、アプリ名を付ける。
const KEY = 'hoshi-no-gakko:settings';

export interface Settings {
  sound: boolean;
  voice: boolean;
  /** ホーム画面への追加の案内を出すか。 */
  installNotice: boolean;
  /** 「ずっと」で、1 年生より先の内容にも進むか。 */
  beyond: boolean;
}

const defaults: Settings = { sound: true, voice: true, installNotice: true, beyond: true };

function load(): Settings {
  const loaded = { ...defaults };
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (typeof saved !== 'object' || saved === null) return loaded;
    for (const key of Object.keys(defaults) as (keyof Settings)[]) {
      const value = (saved as Partial<Record<keyof Settings, unknown>>)[key];
      if (typeof value === 'boolean') loaded[key] = value;
    }
  } catch {
    // 読めないときは初期値で始める。
  }
  return loaded;
}

export const settings: Settings = load();

export function changeSetting(key: keyof Settings, value: boolean): void {
  settings[key] = value;
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // 保存できない環境でも、起動中の設定としては有効にする。
  }
}
