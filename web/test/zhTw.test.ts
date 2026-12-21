// zh-TW: Taiwan Traditional Chinese.
//
// The app shipped `zh` (Simplified) only. This holds the new locale to what a reader in Taiwan actually gets:
// the file is listed, the language picker offers it, a Traditional Chinese browser lands on it rather than on
// Simplified, and the text is Traditional Chinese rather than a copy of `zh`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'fs';
import { join } from 'path';
import { LOCALES, detectLocale, isLocale, type Locale } from '../lib/i18n';

const ROOT = join(__dirname, '..');
const dict = (code: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(ROOT, 'public/locales', `${code}.json`), 'utf8')) as Record<string, unknown>;

function withLanguages<T>(languages: string[], fn: () => T): T {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { languages, language: languages[0] }, configurable: true });
  try {
    return fn();
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
}

test('zh-TW is a locale the picker offers, beside Simplified Chinese', () => {
  assert.ok(isLocale('zh-TW'));
  const tw = LOCALES.find((l) => l.code === 'zh-TW');
  assert.ok(tw, 'zh-TW is not in LOCALES');
  assert.equal(tw!.dir, 'ltr');
  assert.match(tw!.name, /繁/, 'the picker label does not say Traditional Chinese');
  assert.ok(LOCALES.some((l) => l.code === 'zh'), 'Simplified Chinese was dropped');
});

test('a Traditional Chinese browser is sent to zh-TW, a Simplified one to zh', () => {
  const pick = (languages: string[]): Locale => withLanguages(languages, detectLocale);
  assert.equal(pick(['zh-TW']), 'zh-TW');
  assert.equal(pick(['zh-Hant']), 'zh-TW');
  assert.equal(pick(['zh-Hant-TW']), 'zh-TW');
  assert.equal(pick(['zh-Hant-HK']), 'zh-TW');
  assert.equal(pick(['zh-HK']), 'zh-TW');
  assert.equal(pick(['xx-YY', 'zh-Hant']), 'zh-TW', 'the first supported language in the list wins');
  assert.equal(pick(['zh-CN']), 'zh');
  assert.equal(pick(['zh-Hans']), 'zh');
  assert.equal(pick(['zh']), 'zh');
  assert.equal(pick(['ja-JP']), 'ja');
});

test('zh-TW is Traditional Chinese, not a copy of zh', () => {
  const tw = dict('zh-TW');
  const zh = dict('zh');
  const meta = tw._meta as { language?: string; strings?: number };
  assert.equal(meta.language, 'zh-TW');
  assert.equal(meta.strings, Object.keys(tw).length - 1);
  // Every entry `zh` has is in zh-TW, and the bulk of them actually differ (converted characters).
  const shared = Object.keys(zh).filter((k) => k !== '_meta');
  const same = shared.filter((k) => tw[k] === zh[k]);
  assert.ok(shared.every((k) => typeof tw[k] === 'string' && (tw[k] as string).trim()), 'zh-TW is missing entries zh has');
  assert.ok(same.length < shared.length * 0.2, `${same.length} of ${shared.length} entries are still identical to Simplified Chinese`);
  // The strings a reader sees first say 設定 / 書籍 / 繁體 wording, not the Simplified forms.
  assert.equal(tw.Settings, '設定');
  assert.equal(tw['Loading…'], '載入中…');
  assert.notEqual(tw['Sign out'], zh['Sign out'], 'zh-TW copied the Simplified sign-out label');
  // No Simplified-only forms leaked through the conversion.
  const banned = /[这个们说时开关读进还没边选择标题网络设账号录软体视频认]/;
  const leaked = shared.filter((k) => typeof tw[k] === 'string' && banned.test(tw[k] as string));
  assert.ok(leaked.length <= 3, `Simplified characters in zh-TW: ${leaked.slice(0, 5).join(' | ')}`);
});
