// Авто: игры 15.12 — телефон боком: ряд героев шириной в свою колонку, ни один герой не уходит под карточку.
// Замер в браузере (844×390, 740×360, 932×430): было 1–2 героя под карточкой, стало 0.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/intro.css', import.meta.url), 'utf8');

describe('интро боком на телефоне', () => {
  it('сцена героев не шире своей колонки, шаг ряда меньше', () => {
    const at = css.indexOf('@media (orientation: landscape) and (max-height: 500px)');
    assert.ok(at > 0);
    const land = css.slice(at, css.indexOf('\n}', at));
    assert.match(land, /\.heroes-stage \{ width: 100%; \}/);
    assert.match(land, /\.heroes-row \{ --gap: 40%; \}/);
  });
});
