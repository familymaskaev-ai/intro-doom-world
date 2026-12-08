/*
 * Видео мира вместо экрана загрузки (Иван 08.12.2026): «пока грузится — показывай эту картинку, зацикли,
 * а потом на её фоне главный экран мира». Заменяет intro-video.js (6 секунд отдельным шагом).
 * Одинаковые копии: game1-start-from-zero, game2-kolo-world (client/media), game3-doom-world, intro-kolo-world,
 * intro-doom-world (media/). Правка в одной → в остальные (тест каждого репо сверяет копию с этой строкой версии).
 *
 * Подключение — первым делом в <head>, чтобы картинка встала раньше всего остального:
 *   <script src="media/world-video.js" data-world="sfz"
 *           data-src="media/loop-sfz.mp4" data-src-tall="media/loop-sfz-tall.mp4"
 *           data-poster="media/loop-sfz.jpg" data-poster-tall="media/loop-sfz-tall.jpg"></script>
 *   data-auto="load" — убрать видео самому, когда страница загрузилась (интро), не раньше data-min мс (1200).
 *
 * Видео — бесшовная петля (туда-обратно с плавным замедлением на концах), без звука и без кнопок, на весь экран
 * (cover: без чёрных полос и на телефоне стоя). Для телефона стоя свой узкий файл (*-tall), иначе картинка мылится.
 * До первого кадра видна картинка-постер; без видео (энергосбережение iPhone, «меньше движения») — только постер.
 *
 * window.KoloWorldVideo:
 *   .under(el, { dim })  — стать фоном под элементом el (главный экран мира поверх видео); dim — затемнить низ
 *   .cover()             — снова на весь экран поверх мира (загрузка)
 *   .hide()              — убрать с экрана на время (мир идёт), видео на паузе; under/cover вернут его
 *   .ready()             — мир готов: видео плавно гаснет и выгружается
 *   .done                — Promise: видео убрано (или его не было)
 *   .shown               — показывается ли сейчас
 */
(function () {
  'use strict';
  var VERSION = 'kolo-world-video 1';
  var me = document.currentScript;
  var at = function (k) { return (me && me.getAttribute(k)) || ''; };
  var src = { wide: at('data-src'), tall: at('data-src-tall') || at('data-src') };
  var poster = { wide: at('data-poster'), tall: at('data-poster-tall') || at('data-poster') };
  var auto = at('data-auto');
  var minMs = +at('data-min') || 1200;
  var finish;
  var api = { version: VERSION, done: new Promise(function (r) { finish = r; }), shown: false, el: null, video: null,
    under: function () {}, cover: function () {}, hide: function () {}, ready: function () { finish(); } };
  window.KoloWorldVideo = api;
  // the old 6-second intro step is gone: an intro that waits for it (afterVideo) starts when this video goes (data-auto="load"),
  // anything else goes on at once
  if (!window.KoloIntroVideo) window.KoloIntroVideo = { done: auto === 'load' ? api.done : Promise.resolve(), shown: false, skip: function () { api.ready(); } };
  if (!src.wide && !poster.wide) { finish(); return; }
  if (/[?&](introVideo|worldVideo)=off\b/.test(location.search)) { finish(); return; }

  var still = false;
  try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
  var canVideo = !still && typeof document.createElement('video').canPlayType === 'function';

  var css = '' +
    '#kwv{position:fixed;inset:0;z-index:8000;overflow:hidden;background:#060a18 center/cover no-repeat;' +
    'opacity:1;transition:opacity .6s ease;pointer-events:none;contain:strict}' +
    '#kwv.under{position:absolute;z-index:auto}' +
    '#kwv.out{opacity:0}' +
    '#kwv video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .5s ease}' +
    '#kwv video.on{opacity:1}' +
    // the shade under a menu: darker at the bottom and the left, where the words and buttons stand
    '#kwv i{position:absolute;inset:0;opacity:0;transition:opacity .6s ease;' +
    'background:linear-gradient(180deg,rgba(6,10,24,.15) 0%,rgba(6,10,24,0) 30%,rgba(6,10,24,.55) 70%,rgba(6,10,24,.9) 100%)}' +
    '#kwv.dim i{opacity:1}' +
    '@media (min-aspect-ratio:1/1){#kwv i{background:linear-gradient(90deg,rgba(6,10,24,.82) 0%,rgba(6,10,24,.45) 38%,rgba(6,10,24,0) 62%),' +
    'linear-gradient(180deg,rgba(6,10,24,0) 60%,rgba(6,10,24,.5) 100%)}}';

  var box, v, shade, shape = '', startedAt = Date.now(), gone = false;
  function pick() { return (innerWidth / Math.max(1, innerHeight)) < 0.8 ? 'tall' : 'wide'; }
  function setShape() {
    var s = pick();
    if (s === shape) return;
    shape = s;
    if (poster[s]) box.style.backgroundImage = 'url("' + poster[s] + '")';
    if (!v || !src[s]) return;
    var t = v.currentTime || 0;
    v.classList.remove('on');
    v.src = src[s];
    try { v.currentTime = t; } catch (_) {}
    play();
  }
  function play() {
    if (!v) return;
    var p = v.play();
    if (p && p.catch) p.catch(function () {});   // autoplay refused (power saving): the picture stays
  }

  function mount() {
    var st = document.createElement('style');
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
    box = document.createElement('div');
    box.id = 'kwv';
    box.setAttribute('aria-hidden', 'true');
    if (canVideo && (src.wide || src.tall)) {
      v = document.createElement('video');
      v.muted = true;
      v.defaultMuted = true;
      v.loop = true;
      v.autoplay = true;
      v.playsInline = true;
      v.preload = 'auto';
      for (var a of ['muted', 'playsinline', 'webkit-playsinline', 'loop', 'disablepictureinpicture', 'disableremoteplayback']) v.setAttribute(a, '');
      v.addEventListener('playing', function () { v.classList.add('on'); });
      v.addEventListener('error', function () { v.classList.remove('on'); });   // the picture stays, nothing breaks
      box.appendChild(v);
    }
    shade = document.createElement('i');
    box.appendChild(shade);
    // before <body> exists the layer stands in <html>: the picture is on screen while the rest of the page arrives
    (document.body || document.documentElement).appendChild(box);
    document.documentElement.classList.add('kwv');   // a world can hide its own loading screen under the video
    setShape();
    api.el = box; api.video = v || null; api.shown = true;
    addEventListener('resize', setShape);
    // a phone woke up the tab: the video may have stopped on its own
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !gone && v && v.paused && box.style.display !== 'none') play(); });
    if (auto === 'load') {
      var go = function () { setTimeout(api.ready, Math.max(0, minMs - (Date.now() - startedAt))); };
      if (document.readyState === 'complete') go(); else addEventListener('load', go);
      setTimeout(api.ready, 9000);   // a slow phone network: the page never waits longer than this
    }
  }

  api.under = function (el, opt) {
    if (gone || !box || !el || !el.parentNode) return;
    if (box.nextSibling !== el || box.parentNode !== el.parentNode) el.parentNode.insertBefore(box, el);
    box.classList.add('under');
    box.classList.toggle('dim', !!(opt && opt.dim));
    box.classList.remove('out');
    box.style.display = '';
    play();
  };
  api.cover = function () {
    if (gone || !box) return;
    box.classList.remove('under', 'dim', 'out');
    box.style.display = '';
    if (box.parentNode !== document.body && document.body) document.body.appendChild(box);
    play();
  };
  api.hide = function () {
    if (gone || !box || box.style.display === 'none') return;
    box.style.display = 'none';
    try { if (v) v.pause(); } catch (_) {}
  };
  api.ready = function () {
    if (gone || !box) { finish(); return; }
    gone = true;
    api.shown = false;
    box.classList.add('out');
    removeEventListener('resize', setShape);
    setTimeout(function () {
      try { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } } catch (_) {}
      if (box.parentNode) box.parentNode.removeChild(box);
      document.documentElement.classList.remove('kwv');
      finish();
    }, 650);
  };

  mount();
})();
