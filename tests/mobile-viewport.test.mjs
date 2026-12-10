import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.split('<!-- stable-google-viewport:start -->')[1].split('<!-- stable-google-viewport:end -->')[0].match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15';

function browser(ua = `${iphone} GSA/345.0 Mobile/15E148 Safari/604.1`, settings = {}) {
  const events = new Map(), timers = new Map(), properties = new Map(), classes = new Set();
  const writes = [], dispatched = [], probes = new Set();
  let time = 0, timerId = 0, smallHeight = settings.smallHeight ?? 740, largeHeight = settings.largeHeight ?? 844;
  const root = {
    clientHeight: 740,
    style: { setProperty: (name, value) => { properties.set(name, value); writes.push([name, value]); } },
    classList: {
      add: name => classes.add(name),
      toggle: (name, value) => value ? classes.add(name) : classes.delete(name),
    },
    appendChild: element => probes.add(element),
  };
  const document = {
    documentElement: root,
    createElement: () => {
      const element = {
        style: {},
        getBoundingClientRect: () => ({ height: element.style.cssText.includes('100svh') ? smallHeight : largeHeight }),
        remove: () => probes.delete(element),
      };
      return element;
    },
  };
  const window = {
    innerWidth: 390, innerHeight: settings.innerHeight ?? 740,
    setTimeout: (callback, delay) => { const id = ++timerId; timers.set(id, { callback, at: time + delay }); return id; },
    clearTimeout: id => timers.delete(id),
    addEventListener: (name, callback) => { const list = events.get(name) || []; list.push(callback); events.set(name, list); },
    dispatchEvent: event => { dispatched.push(event.type); (events.get(event.type) || []).forEach(callback => callback(event)); },
    scrollTo: () => { throw new Error('The viewport helper must never scroll the page.'); },
    requestAnimationFrame: () => { throw new Error('The viewport helper must not start a rendering loop.'); },
  };
  class Event { constructor(type) { this.type = type; } }
  vm.runInNewContext(script, { document, window, navigator: { userAgent: ua, maxTouchPoints: settings.touchPoints ?? 5 }, Event });
  const fire = name => (events.get(name) || []).forEach(callback => callback({ type: name }));
  const tick = elapsed => {
    time += elapsed;
    for (const [id, timer] of [...timers]) if (timer.at <= time) { timers.delete(id); timer.callback(); }
  };
  return { window, properties, classes, writes, dispatched, probes, events, timers, fire, tick, geometry: (small, large) => { smallHeight = small; largeHeight = large; } };
}

test('Safari and non-iOS Google browsers receive no classes, styles, probes or listeners', () => {
  for (const ua of [
    `${iphone} Version/18.1 Mobile/15E148 Safari/604.1`,
    'Mozilla/5.0 (Linux; Android 15) Chrome/131.0 GSA/345.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) CriOS/131.0 Safari/605.1.15',
  ]) {
    const page = browser(ua, { touchPoints: 0 });
    assert.equal(page.writes.length, 0, ua);
    assert.equal(page.classes.size, 0, ua);
    assert.equal(page.probes.size, 0, ua);
    assert.equal(page.events.size, 0, ua);
  }
});

test('GSA and CriOS on iOS synchronously capture all three viewport dimensions', () => {
  for (const ua of [`${iphone} GSA/345.0`, `${iphone} CriOS/131.0`, 'Mozilla/5.0 (iPad; CPU OS 18_1) CriOS/131.0', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) GSA/345.0']) {
    const page = browser(ua);
    assert.equal(page.properties.get('--stable-svh'), '7.4px');
    assert.equal(page.properties.get('--stable-vh'), '8.44px');
    assert.equal(page.properties.get('--stable-viewport-height'), '740px');
    assert.ok(page.classes.has('stable-google-viewport'));
    assert.equal(page.probes.size, 0);
    assert.equal(page.dispatched.length, 0);
  }
});

test('address bars and keyboard height-only changes never write or dispatch', () => {
  const page = browser();
  for (const height of [800, 844, 440, 740]) {
    page.window.innerHeight = height;
    page.geometry(height, height);
    page.fire('resize'); page.tick(500);
  }
  assert.equal(page.writes.length, 3);
  assert.equal(page.properties.get('--stable-svh'), '7.4px');
  assert.equal(page.properties.get('--stable-viewport-height'), '740px');
  assert.deepEqual(page.dispatched, []);
});

test('a real width change is debounced and captures updated geometry exactly once', () => {
  const page = browser();
  page.window.innerWidth = 430; page.window.innerHeight = 790; page.geometry(790, 932);
  page.fire('resize'); page.tick(100); page.fire('resize'); page.tick(149);
  assert.equal(page.writes.length, 3);
  page.tick(1);
  assert.equal(page.writes.length, 6);
  assert.equal(page.properties.get('--stable-svh'), '7.9px');
  assert.equal(page.properties.get('--stable-vh'), '9.32px');
  assert.equal(page.properties.get('--stable-viewport-height'), '790px');
  assert.deepEqual(page.dispatched, ['stableviewportchange']);
  assert.equal(page.probes.size, 0);
  page.fire('resize'); page.tick(500);
  assert.equal(page.writes.length, 6);
});

test('short-layout class remains fixed through toolbar changes, then follows real width changes', () => {
  const page = browser(undefined, { smallHeight: 650, innerHeight: 650 });
  assert.ok(page.classes.has('stable-google-short'));
  page.window.innerHeight = 750; page.geometry(750, 844); page.fire('resize'); page.tick(500);
  assert.ok(page.classes.has('stable-google-short'));
  page.window.innerWidth = 430; page.fire('resize'); page.tick(150);
  assert.equal(page.classes.has('stable-google-short'), false);
});

test('pageshow preserves cached geometry at the same width and updates a changed width', () => {
  const page = browser();
  page.window.innerHeight = 844; page.geometry(844, 844); page.fire('pageshow'); page.tick(500);
  assert.equal(page.writes.length, 3);
  assert.deepEqual(page.dispatched, []);
  page.window.innerWidth = 844; page.window.innerHeight = 390; page.geometry(390, 430);
  page.fire('pageshow'); page.tick(150);
  assert.equal(page.properties.get('--stable-viewport-height'), '390px');
  assert.ok(page.classes.has('stable-google-short'));
  assert.deepEqual(page.dispatched, ['stableviewportchange']);
});

test('returning to the captured width cancels a pending update', () => {
  const page = browser();
  page.window.innerWidth = 430; page.fire('resize'); page.tick(100);
  page.window.innerWidth = 390; page.fire('resize'); page.tick(500);
  assert.equal(page.writes.length, 3);
  assert.deepEqual(page.dispatched, []);
  assert.equal(page.timers.size, 0);
});

test('empty probe geometry falls back to the initial layout viewport height', () => {
  const page = browser(undefined, { smallHeight: 0, largeHeight: 0, innerHeight: 812 });
  assert.equal(page.properties.get('--stable-svh'), '8.12px');
  assert.equal(page.properties.get('--stable-vh'), '8.12px');
  assert.equal(page.properties.get('--stable-viewport-height'), '812px');
  assert.equal(page.probes.size, 0);
});
