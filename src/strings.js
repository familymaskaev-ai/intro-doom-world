/**
 * Copy taken from game3-doom-world @ c045dc3 (js/i18n.js: greet*, title, tagline, hint, skip).
 * Ivan approved the opening on 2026-12-17: Citadel welcome, arena subtitle.
 * Do not invent other plot beats.
 */

import { L } from './i18n.js';

/** @typedef {'first' | 'return'} VisitMode */

/**
 * Static chrome + beat list for paced first visit (~1.5–2 min) / short return.
 * Beats only reorder/reuse game3 strings (dwell comes from pace.js).
 * @param {'en'|'ru'} lang
 * @param {VisitMode} mode
 * @param {boolean} [touch] phone / tablet: show the on-screen controls instead of the keyboard
 */
export function stringsFor(lang, mode, touch = false) {
  const t = (en, ru) => L(lang, en, ru);
  const first = mode !== 'return';

  const greetFirstTitle = t('Welcome to the Citadel', 'Добро пожаловать в Цитадель');
  const arenaSub = t('The Arena beneath Zero Square', 'Арена под Площадью Нуля');
  const greetFirst = t(
    'Short briefing: ten lives, original foes, weapons from your Maskaevcity account. Skip when ready.',
    'Коротко: десять жизней, свои враги, оружие с аккаунта Maskaevcity. Пропустите, когда готовы.'
  );
  const doomTitle = t('Doom World', 'Мир Doom');
  const tagline = t(
    'One arena under the plaza — walk the halls, clear the creatures, come back alive.',
    'Одна арена под площадью — пройдите залы, зачистите тварей, вернитесь живыми.'
  );
  // Авто: игры 11.12 — управление как в самой игре сейчас (game3 js/i18n.js newcomerHints / newcomerHintsTouch):
  // старая строка обещала «1–0» и «P — special-save», которых уже нет, а на телефоне показывала клавиатуру.
  const hint = touch
    ? t(
      'Left thumb: stick to move · right: swipe to aim · FIRE shoots · R reload · ⇄ next weapon · » dash. Pause and settings are in the menu.',
      'Левый палец — стик ходьбы · правый — свайп, чтобы целиться · ОГОНЬ — выстрел · R — перезарядка · ⇄ — смена оружия · » — рывок. Пауза и настройки — в меню.'
    )
    : t(
      'Move with WASD · mouse look · click shoot (hold for the rifle) · 1 knife, 2 pistol, 3 rifle or mouse wheel · R reload · Shift run · F door · Esc pause.',
      'Ходьба WASD · мышь — взгляд · клик — выстрел (автомат — держать) · 1 нож, 2 пистолет, 3 автомат или колесо мыши · R — перезарядка · Shift — бег · F — дверь · Esc — пауза.'
    );
  const greetReturnTitle = t('Back again', 'Снова здесь');
  const greetReturn = t(
    'Welcome back. Same arena, your lives and XP wait on the account. Skip to play.',
    'С возвращением. Та же арена — жизни и XP на аккаунте. Пропустите, чтобы играть.'
  );
  const skipLabel = t('Skip', 'Пропустить');

  const beats = first
    ? [
      { title: greetFirstTitle, line: greetFirst, thought: tagline },
      { title: doomTitle, line: tagline, thought: greetFirst },
      { title: doomTitle, line: hint, thought: greetFirst },
      { title: greetFirstTitle, line: greetFirst, thought: skipLabel },
    ]
    : [
      { title: greetReturnTitle, line: greetReturn, thought: '' },
    ];

  const head = beats[0];

  return {
    brand: doomTitle,
    brandSub: arenaSub,
    who: '',
    title: head.title,
    sub: arenaSub,
    line: head.line,
    thought: head.thought,
    beats,
    continue: first ? t('Enter', 'Войти') : t('Continue', 'Дальше'),
    skip: skipLabel,
    skipAria: t('Skip intro', 'Пропустить вступление'),
    skipping: t('Skipping…', 'Пропускаем…'),
    doneNoNext: t(
      'Intro finished. Set ?next= to the game3 arena URL.',
      'Интро закончено. Укажите ?next= — адрес арены (game3).'
    ),
  };
}

/** Return greeting is real copy from game3 — not a placeholder. */
export const RETURN_GREETING_SLOT = Object.freeze({
  id: 'return-greeting',
  status: 'ready',
  en: 'Welcome back. Same arena, your lives and XP wait on the account. Skip to play.',
  ru: 'С возвращением. Та же арена — жизни и XP на аккаунте. Пропустите, чтобы играть.',
});
