// Иван 08.12: короткое видео-интро (6 с) перед интро — файл на месте и лёгкий, «Пропустить», без звука до нажатия
// (иначе телефон не запустит), часы интро ждут конца видео, сервер отдаёт видео кусками (Safari на iPhone).
import { it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { afterVideo } from '../src/intro.js';
import { byteRange, createStaticServer } from '../scripts/serve.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root));

// Иван 08.12 (второй заход): вместо 6-секундного ролика отдельным шагом — та же картинка бесшовной петлёй на весь экран,
// пока страница грузится (media/world-video.js, копия из game1); потом гаснет, и часы интро идут (afterVideo).
it('the loop, its posters and the player are in media/ and small enough for a phone', () => {
  for (const [f, max] of [['media/loop-doom.mp4', 4_500_000], ['media/loop-doom-tall.mp4', 2_600_000]]) {
    const mp4 = read(f);
    assert.ok(mp4.length > 300_000 && mp4.length < max, f + ' ' + mp4.length);
    assert.equal(mp4.subarray(4, 8).toString('latin1'), 'ftyp');
    const s = mp4.toString('latin1');
    assert.ok(s.indexOf('moov') < s.indexOf('mdat'), f + ' faststart');
  }
  assert.ok(read('media/loop-doom.jpg').length < 400_000);
  assert.ok(read('media/loop-doom-tall.jpg').length < 250_000);
});

it('the page loads the loop first in <head>, goes on by itself when loaded, and no longer has the 6-second step', () => {
  const html = read('index.html').toString();
  const tag = html.indexOf('src="media/world-video.js" data-world="doom" data-auto="load"');
  assert.ok(tag > 0);
  assert.ok(tag < html.indexOf('</head>'));
  assert.ok(!html.includes('src="media/intro-video.js"'));
});

it('the player: muted looping cover video (no strip on a phone held upright), a narrow file for portrait, no Skip', () => {
  const js = read('media/world-video.js').toString();
  for (const w of ['kolo-world-video 1', 'v.loop = true', 'v.muted = true', 'playsinline', 'object-fit:cover', 'data-src-tall', "auto === 'load'", 'KoloIntroVideo']) {
    assert.ok(js.includes(w), w);
  }
  assert.ok(!js.includes('object-fit:contain'));
  new Function(js);
});

it('the intro clock waits for the video to end', async () => {
  let ran = 0;
  let end;
  afterVideo(() => ran++, { KoloIntroVideo: { done: new Promise((r) => { end = r; }) } });
  await Promise.resolve();
  assert.equal(ran, 0);
  end();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(ran, 1);
  afterVideo(() => ran++, {});
  assert.equal(ran, 2);
});

it('byteRange reads Range headers', () => {
  assert.equal(byteRange(undefined, 100), null);
  assert.deepEqual(byteRange('bytes=0-1', 100), { start: 0, end: 1 });
  assert.deepEqual(byteRange('bytes=90-', 100), { start: 90, end: 99 });
  assert.deepEqual(byteRange('bytes=-10', 100), { start: 90, end: 99 });
  assert.deepEqual(byteRange('bytes=50-500', 100), { start: 50, end: 99 });
  assert.equal(byteRange('bytes=200-', 100), 'bad');
});

it('the server answers a Range request with 206 and the piece (iPhone Safari needs it)', async () => {
  const srv = createStaticServer(new URL('.', root).pathname);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const get = (headers) => new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: '/media/intro-doom.mp4', headers }, (res) => {
      const parts = [];
      res.on('data', (c) => parts.push(c));
      res.on('end', () => resolve({ res, body: Buffer.concat(parts) }));
    }).on('error', reject);
  });
  try {
    const part = await get({ range: 'bytes=0-1' });
    assert.equal(part.res.statusCode, 206);
    assert.equal(part.body.length, 2);
    assert.match(part.res.headers['content-range'], /^bytes 0-1\/\d+$/);
    assert.equal(part.res.headers['content-type'], 'video/mp4');
    const whole = await get({});
    assert.equal(whole.res.statusCode, 200);
    assert.equal(whole.res.headers['accept-ranges'], 'bytes');
  } finally {
    srv.close();
  }
});
