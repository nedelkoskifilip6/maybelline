import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const installer = html.match(/<script id="google-scroll-installer">([\s\S]*?)<\/script>/)[1];
const criticalCss = html.match(/<style id="google-scroll-critical">([\s\S]*?)<\/style>/)[1];

// A strict DOM fixture: unexpected listeners, scrolling or style mutations fail.
class Element {
  constructor(tagName, id = '') {
    this.tagName = tagName.toUpperCase();
    this.id = id;
    this.children = [];
    this.parentNode = null;
  }
  appendChild(child) {
    child.parentNode?.removeChild(child);
    this.children.push(child);
    child.parentNode = this;
    return child;
  }
  removeChild(child) {
    const index = this.children.indexOf(child);
    assert.notEqual(index, -1);
    this.children.splice(index, 1);
    child.parentNode = null;
    return child;
  }
  insertBefore(child, reference) {
    assert.equal(reference.parentNode, this);
    child.parentNode?.removeChild(child);
    this.children.splice(this.children.indexOf(reference), 0, child);
    child.parentNode = this;
    return child;
  }
}

function fixture({ google = true, withBody = true } = {}) {
  let mutations = 0;
  const rootClasses = new Set(google ? ['stable-google-viewport'] : []);
  const root = new Element('html');
  root.classList = {
    contains: value => rootClasses.has(value),
    add: value => rootClasses.add(value),
  };
  const body = withBody ? root.appendChild(new Element('body')) : null;
  const document = {
    documentElement: root,
    body,
    createElement(tagName) { mutations++; return new Element(tagName); },
    getElementById(id) {
      const find = element => element.id === id ? element : element.children.map(find).find(Boolean);
      return find(root) || null;
    },
  };
  return {
    document, body, root,
    install: () => runInNewContext(installer, { document }),
    created: () => mutations,
  };
}

test('Google scroll surface moves the original direct MAIN and FOOTER in order', () => {
  const f = fixture();
  const header = f.body.appendChild(new Element('header', 'navigation'));
  const main = f.body.appendChild(new Element('main', 'content'));
  const nestedFooter = main.appendChild(new Element('footer', 'nested-footer'));
  const footer = f.body.appendChild(new Element('footer', 'page-footer'));
  const dialog = f.body.appendChild(new Element('dialog', 'menu'));
  const script = f.body.appendChild(new Element('script', 'module'));
  const existingHandler = () => {};
  main.onclick = existingHandler;
  const mainState = { selected: 'blush' };
  main.appState = mainState;

  f.install();

  const surface = f.document.getElementById('google-scroll-surface');
  assert.ok(surface);
  assert.deepEqual(f.body.children, [header, surface, dialog, script]);
  assert.deepEqual(surface.children, [main, footer]);
  assert.deepEqual(main.children, [nestedFooter]);
  assert.equal(main.onclick, existingHandler);
  assert.equal(main.appState, mainState);
  assert.equal(surface.tabIndex, -1);
  assert.equal(f.created(), 1);
  assert.ok(f.root.classList.contains('google-contained-scroll'));
});

test('installation is idempotent without replacing the scrollport or content', () => {
  const f = fixture();
  const main = f.body.appendChild(new Element('main'));
  f.install();
  const surface = f.document.getElementById('google-scroll-surface');
  surface.scrollTop = 412;
  f.install();
  assert.equal(f.document.getElementById('google-scroll-surface'), surface);
  assert.deepEqual(surface.children, [main]);
  assert.equal(surface.scrollTop, 412);
  assert.equal(f.created(), 1);
  assert.ok(f.root.classList.contains('google-contained-scroll'));
});

test('desktop and other unguarded browsers retain their entire original DOM', () => {
  const f = fixture({ google: false });
  const main = f.body.appendChild(new Element('main'));
  const footer = f.body.appendChild(new Element('footer'));
  f.document.getElementById = () => assert.fail('Unguarded browsers must return before DOM lookup');
  f.install();
  assert.deepEqual(f.body.children, [main, footer]);
  assert.equal(f.created(), 0);
  assert.equal(f.root.classList.contains('google-contained-scroll'), false);
});

test('missing body or missing direct content does not create a scrollport', () => {
  const missingBody = fixture({ withBody: false });
  missingBody.install();
  assert.equal(missingBody.created(), 0);
  assert.equal(missingBody.root.classList.contains('google-contained-scroll'), false);

  const noContent = fixture();
  const dialog = noContent.body.appendChild(new Element('dialog'));
  dialog.appendChild(new Element('main'));
  noContent.body.appendChild(new Element('script'));
  noContent.install();
  assert.equal(noContent.created(), 0);
  assert.equal(noContent.document.getElementById('google-scroll-surface'), null);
  assert.equal(noContent.root.classList.contains('google-contained-scroll'), false);
});

test('existing surface ownership is respected', () => {
  const f = fixture();
  const existing = f.body.appendChild(new Element('div', 'google-scroll-surface'));
  const main = f.body.appendChild(new Element('main'));
  f.install();
  assert.deepEqual(f.body.children, [existing, main]);
  assert.equal(f.created(), 0);
  assert.equal(f.root.classList.contains('google-contained-scroll'), false);
});

test('multiple direct MAIN/FOOTER nodes preserve document order and all other identities', () => {
  const f = fixture();
  const firstMain = f.body.appendChild(new Element('main', 'first'));
  const utility = f.body.appendChild(new Element('aside', 'utility'));
  const secondMain = f.body.appendChild(new Element('main', 'second'));
  const footer = f.body.appendChild(new Element('footer'));
  f.install();
  const surface = f.document.getElementById('google-scroll-surface');
  assert.deepEqual(f.body.children, [surface, utility]);
  assert.deepEqual(surface.children, [firstMain, secondMain, footer]);
});

test('wrapping failure never enables root locking', () => {
  const f = fixture();
  const main = f.body.appendChild(new Element('main'));
  const footer = f.body.appendChild(new Element('footer'));
  f.document.createElement = tagName => {
    const surface = new Element(tagName);
    const append = surface.appendChild.bind(surface);
    surface.appendChild = child => {
      if (child === footer) throw new Error('Simulated DOM failure');
      return append(child);
    };
    return surface;
  };
  assert.throws(f.install, /Simulated DOM failure/);
  assert.equal(f.root.classList.contains('google-contained-scroll'), false);
  assert.equal(main.parentNode.id, 'google-scroll-surface');
  assert.equal(footer.parentNode, f.body);
});

test('critical CSS scopes root locking to completed Google installation and preserves native anchor settings', () => {
  assert.match(criticalCss, /html\.stable-google-viewport\.google-contained-scroll,\s*html\.stable-google-viewport\.google-contained-scroll body\s*\{[^}]*overflow:\s*hidden/s);
  assert.match(criticalCss, /html\.stable-google-viewport\.google-contained-scroll body\s*\{[^}]*position:\s*fixed;[^}]*inset:\s*0;[^}]*width:\s*100%;[^}]*overscroll-behavior-y:\s*none/s);
  assert.match(criticalCss, /html\.stable-google-viewport\.google-contained-scroll body,\s*html\.stable-google-viewport\.google-contained-scroll #google-scroll-surface\s*\{\s*scroll-behavior:\s*inherit;\s*scroll-padding-top:\s*inherit;/);
  assert.match(criticalCss, /#google-scroll-surface\s*\{[^}]*position:\s*absolute;[^}]*height:\s*var\(--stable-viewport-height,\s*100%\);[^}]*overflow-y:\s*auto;[^}]*overscroll-behavior:\s*contain/s);
  assert.match(criticalCss, /#google-scroll-surface\s*\{[^}]*overscroll-behavior-y:\s*none/s);
  assert.match(criticalCss, /body:has\(dialog\[open\]\)\s*>\s*#google-scroll-surface,\s*html\.stable-google-viewport\.google-contained-scroll body\.dialog-open\s*>\s*#google-scroll-surface\s*\{\s*overflow-y:\s*hidden;/);
  assert.doesNotMatch(criticalCss, /transform|contain:\s*paint|touch-action/);
});
