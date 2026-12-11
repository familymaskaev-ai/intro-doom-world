// Авто: игры 11.12 — на телефоне главная кнопка интро всегда на экране (стоя и боком).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/intro.css', import.meta.url), 'utf8');

describe('интро на телефоне', () => {
  it('главная кнопка прилипает к низу экрана', () => {
    const tail = css.slice(css.indexOf('Авто: игры 11.12'));
    assert.match(tail, /position:\s*sticky/);
    assert.match(tail, /bottom:\s*calc\(10px \+ var\(--safe-b\)\)/);
  });
  it('боком (низкий экран) — карточка и герои в две колонки, крупный заголовок уменьшен', () => {
    assert.match(css, /@media \(orientation: landscape\) and \(max-height: 500px\)/);
    const land = css.slice(css.indexOf('@media (orientation: landscape) and (max-height: 500px)'));
    assert.match(land, /grid-template-columns/);
    assert.match(land, /\.brand \.name \{ font-size: 34px; \}/);
  });
  it('стоя — сцена героев ниже, служебная строка внизу скрыта', () => {
    const port = css.slice(css.indexOf('@media (max-width: 520px) and (orientation: portrait)'));
    assert.match(port, /#holo-mount \{ min-height: min\(36vh, 340px\); \}/);
    assert.match(port, /\.intro-foot \{ display: none; \}/);
  });
});
