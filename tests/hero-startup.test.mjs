import assert from 'node:assert/strict';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { mock, test } from 'node:test';
import { waitForHeroAssets } from '../src/hero-startup.ts';

const expectedFonts = [
  '600 1em "Barlow Condensed"',
  '400 1em "DM Sans"',
  '500 1em "DM Sans"',
  '600 1em "DM Sans"',
];

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

class FakeImage extends EventTarget {
  listeners = new Map();

  constructor({ complete = false, naturalWidth = 0, decode } = {}) {
    super();
    this.complete = complete;
    this.naturalWidth = naturalWidth;
    if (decode) this.decode = decode;
  }

  addEventListener(type, listener, options) {
    super.addEventListener(type, listener, options);
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
  }

  removeEventListener(type, listener, options) {
    super.removeEventListener(type, listener, options);
    this.listeners.get(type)?.delete(listener);
  }

  emit(type) {
    this.complete = true;
    this.naturalWidth = type === 'load' ? 1024 : 0;
    this.dispatchEvent(new Event(type));
  }

  get listenerCount() {
    return [...this.listeners.values()].reduce((total, listeners) => total + listeners.size, 0);
  }
}

test('cached image waits for decoding and every explicitly requested font', async () => {
  const decoded = deferred();
  const pendingFonts = expectedFonts.map(() => deferred());
  let decodeCalls = 0, completions = 0;
  const calls = [];
  const image = new FakeImage({ complete: true, naturalWidth: 1024, decode() {
    decodeCalls++;
    return decoded.promise;
  } });
  const fonts = { load(font) {
    calls.push(font);
    return pendingFonts[expectedFonts.indexOf(font)].promise;
  } };
  const ready = waitForHeroAssets(image, fonts).then((result) => { completions++; return result; });
  await nextTurn();
  assert.deepEqual(calls, expectedFonts);
  assert.equal(decodeCalls, 1);
  assert.equal(image.listenerCount, 0);
  decoded.resolve();
  pendingFonts.slice(0, 3).forEach((font) => font.resolve([]));
  await nextTurn();
  assert.equal(completions, 0);
  pendingFonts[3].resolve([]);
  assert.equal(await ready, 'ready');
  assert.equal(completions, 1);
});

test('deferred image loads, decodes once and detaches both listeners', async () => {
  const decoded = deferred();
  let decodeCalls = 0, completions = 0;
  const image = new FakeImage({ decode() { decodeCalls++; return decoded.promise; } });
  const ready = waitForHeroAssets(image, undefined).then((result) => { completions++; return result; });
  assert.equal(image.listenerCount, 2);
  await nextTurn();
  assert.equal(decodeCalls, 0);
  assert.equal(completions, 0);
  image.emit('load');
  assert.equal(image.listenerCount, 0);
  await nextTurn();
  assert.equal(decodeCalls, 1);
  assert.equal(completions, 0);
  decoded.resolve();
  assert.equal(await ready, 'ready');
  image.emit('load');
  image.emit('error');
  await nextTurn();
  assert.equal(decodeCalls, 1);
  assert.equal(completions, 1);
});

test('image error releases the gate without decoding an unavailable image', async () => {
  let decodeCalls = 0;
  const image = new FakeImage({ decode() { decodeCalls++; return Promise.resolve(); } });
  const ready = waitForHeroAssets(image, undefined);
  image.emit('error');
  assert.equal(await ready, 'ready');
  assert.equal(decodeCalls, 0);
  assert.equal(image.listenerCount, 0);
});

test('cached failed image and missing decode support settle safely', async () => {
  for (const naturalWidth of [0, 1024]) {
    const image = new FakeImage({ complete: true, naturalWidth });
    assert.equal(await waitForHeroAssets(image, undefined), 'ready');
    assert.equal(image.listenerCount, 0);
  }
});

test('decode rejection or synchronous throw does not strand the opening', async () => {
  for (const decode of [
    () => Promise.reject(new Error('decode rejected')),
    () => { throw new Error('decode threw'); },
  ]) {
    const image = new FakeImage({ complete: true, naturalWidth: 1024, decode });
    assert.equal(await waitForHeroAssets(image, undefined), 'ready');
    assert.equal(image.listenerCount, 0);
  }
});

test('font rejections and synchronous throws settle while other fonts still wait', async () => {
  const lastFont = deferred();
  const calls = [];
  let completed = false;
  const fonts = { load(font) {
    calls.push(font);
    if (font === expectedFonts[0]) throw new Error('font load threw');
    if (font === expectedFonts[1]) return Promise.reject(new Error('font rejected'));
    if (font === expectedFonts[3]) return lastFont.promise;
    return Promise.resolve([]);
  } };
  const image = new FakeImage({ complete: true, naturalWidth: 1024 });
  const ready = waitForHeroAssets(image, fonts).then((result) => { completed = true; return result; });
  await nextTurn();
  assert.deepEqual(calls, expectedFonts);
  assert.equal(completed, false);
  lastFont.resolve([]);
  assert.equal(await ready, 'ready');
});

test('finite deadline releases pending resources once and removes image listeners', async () => {
  const pendingFont = deferred();
  let completions = 0, decodeCalls = 0;
  const image = new FakeImage({ decode() { decodeCalls++; return Promise.resolve(); } });
  const fonts = { load: () => pendingFont.promise };
  const ready = waitForHeroAssets(image, fonts, 15).then((result) => { completions++; return result; });
  assert.equal(image.listenerCount, 2);
  assert.equal(await ready, 'timeout');
  assert.equal(image.listenerCount, 0);
  assert.equal(completions, 1);
  image.emit('load');
  image.emit('error');
  pendingFont.resolve([]);
  await nextTurn();
  assert.equal(decodeCalls, 0);
  assert.equal(completions, 1);
});

test('pending decoding also respects the deadline', async () => {
  const decoded = deferred();
  let completions = 0;
  const image = new FakeImage({ complete: true, naturalWidth: 1024, decode: () => decoded.promise });
  const ready = waitForHeroAssets(image, undefined, 15).then((result) => { completions++; return result; });
  assert.equal(await ready, 'timeout');
  assert.equal(image.listenerCount, 0);
  decoded.resolve();
  await nextTurn();
  assert.equal(completions, 1);
});

test('completion cancels its deadline on both ready and timeout paths', async () => {
  const clear = mock.method(globalThis, 'clearTimeout');
  try {
    const image = new FakeImage({ complete: true, naturalWidth: 1024 });
    assert.equal(await waitForHeroAssets(image, undefined), 'ready');
    assert.equal(clear.mock.callCount(), 1);
    assert.equal(await waitForHeroAssets(new FakeImage(), undefined, 5), 'timeout');
    assert.equal(clear.mock.callCount(), 2);
  } finally {
    clear.mock.restore();
  }
});
