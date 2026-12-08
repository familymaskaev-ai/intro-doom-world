/* ЗАМЕНЕНО 08.12.2026: страницы больше не подключают этот файл — теперь media/world-video.js (видео по кругу вместо загрузки). Файл оставлен как запись. */
/*
 * Короткое видео-интро (Иван 08.12.2026): 6 секунд перед миром, один раз, с кнопкой «Пропустить».
 * Одинаковые копии: intro-kolo-world, intro-doom-world и game1-start-from-zero (media/). Правка в одной → в остальные.
 *
 * Подключение: <script src="media/intro-video.js" data-src="media/intro-x.mp4" data-poster="media/intro-x.jpg"
 *                       data-once="session"></script>
 *   data-once="session" — показать один раз за вкладку (игра перезагружается при возврате из других миров).
 * Видео идёт без звука (иначе телефон и iPhone его не запустят), кнопка «Звук» включает звук.
 * Конец, «Пропустить», Esc / Enter / пробел или ошибка загрузки — слой гаснет и страница идёт дальше как раньше.
 * window.KoloIntroVideo.done — Promise, который выполняется, когда видео закончилось (или его не было).
 */
(function () {
  'use strict';
  var me = document.currentScript;
  var src = me && me.getAttribute('data-src');
  var poster = (me && me.getAttribute('data-poster')) || '';
  var once = me && me.getAttribute('data-once');
  var KEY = 'kolo.introVideo:' + (src || '');
  var finish;
  var api = { done: new Promise(function (r) { finish = r; }), shown: false, skip: function () {} };
  window.KoloIntroVideo = api;

  function lang() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q === 'ru' || q === 'en') return q;
      var s = localStorage.getItem('kolo.lang');
      if (s === 'ru' || s === 'en') return s;
    } catch (_) {}
    return /^ru\b/i.test(navigator.language || '') ? 'ru' : 'en';
  }

  var noVideo = !src || typeof document.createElement('video').canPlayType !== 'function';
  var seen = false;
  try { seen = once === 'session' && sessionStorage.getItem(KEY) === '1'; } catch (_) {}
  if (noVideo || seen || /[?&]introVideo=off\b/.test(location.search)) { finish(); return; }

  var ru = lang() === 'ru';
  var T = ru ? { skip: 'Пропустить', sound: 'Звук', mute: 'Без звука' } : { skip: 'Skip', sound: 'Sound', mute: 'Mute' };

  var css = '' +
    '#kiv{position:fixed;inset:0;z-index:2147483000;background:#000;display:flex;align-items:center;justify-content:center;' +
    'opacity:1;transition:opacity .45s ease}' +
    '#kiv.out{opacity:0;pointer-events:none}' +
    '#kiv .kiv-bg{position:absolute;inset:-40px;background:#000 center/cover no-repeat;filter:blur(26px) brightness(.45);transform:scale(1.15)}' +
    '#kiv video{position:relative;width:100%;height:100%;object-fit:cover;background:transparent}' +
    '@media (orientation:portrait){#kiv video{object-fit:contain}}' +
    '#kiv .kiv-bar{position:absolute;z-index:1;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));' +
    'display:flex;gap:10px}' +
    '#kiv button{font:600 16px/1 system-ui,-apple-system,"Segoe UI",sans-serif;color:#eaf2ff;background:rgba(7,12,30,.72);' +
    'border:1px solid rgba(120,170,255,.35);border-radius:999px;padding:12px 18px;min-height:44px;cursor:pointer;' +
    '-webkit-tap-highlight-color:transparent;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}' +
    '#kiv button.kiv-skip{color:#021018;background:#22e4ff;border-color:#22e4ff}' +
    '#kiv button:focus-visible{outline:2px solid #ff4fd8;outline-offset:2px}';

  function mount() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var box = document.createElement('div');
    box.id = 'kiv';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', ru ? 'Видео-интро' : 'Intro video');

    var v = document.createElement('video');
    v.muted = true;
    v.defaultMuted = true;
    v.autoplay = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('disablepictureinpicture', '');
    if (poster) v.poster = poster;
    v.src = src;

    // phone held upright: the whole wide picture in the middle, a blurred copy of it fills the black above and below
    var bg = document.createElement('div');
    bg.className = 'kiv-bg';
    if (poster) bg.style.backgroundImage = 'url("' + poster + '")';

    var bar = document.createElement('div');
    bar.className = 'kiv-bar';
    var sound = document.createElement('button');
    sound.type = 'button';
    sound.className = 'kiv-sound';
    sound.textContent = '🔊 ' + T.sound;
    var skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'kiv-skip';
    skip.textContent = T.skip + ' ›';
    bar.appendChild(sound);
    bar.appendChild(skip);
    box.appendChild(bg);
    box.appendChild(v);
    box.appendChild(bar);
    document.body.appendChild(box);
    api.shown = true;
    try { if (once === 'session') sessionStorage.setItem(KEY, '1'); } catch (_) {}

    var closed = false;
    var guard;
    function close() {
      if (closed) return;
      closed = true;
      clearTimeout(guard);
      window.removeEventListener('keydown', onKey, true);
      try { v.pause(); } catch (_) {}
      box.classList.add('out');
      setTimeout(function () {
        if (box.parentNode) box.parentNode.removeChild(box);
        try { v.removeAttribute('src'); v.load(); } catch (_) {}
        finish();
      }, 460);
    }
    api.skip = close;

    function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      }
    }
    window.addEventListener('keydown', onKey, true);

    function stop(e) { e.preventDefault(); e.stopPropagation(); }
    skip.addEventListener('click', function (e) { stop(e); close(); });
    sound.addEventListener('click', function (e) {
      stop(e);
      v.muted = !v.muted;
      sound.textContent = v.muted ? '🔊 ' + T.sound : '🔇 ' + T.mute;
      if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    });
    v.addEventListener('ended', close);
    v.addEventListener('error', close);
    // the video never started (slow network, a browser that blocks it): the page goes on after 8 s
    guard = setTimeout(function () { if (v.currentTime < 0.2) close(); }, 8000);
    v.addEventListener('playing', function () { clearTimeout(guard); guard = setTimeout(close, 20000); });
    var p = v.play();
    if (p && p.catch) p.catch(function () {
      // autoplay refused (power saving on iPhone): a tap anywhere starts it, Skip still works
      box.addEventListener('click', function once2() {
        box.removeEventListener('click', once2);
        var q = v.play(); if (q && q.catch) q.catch(close);
      });
    });
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
