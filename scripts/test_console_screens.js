/**
 * Load every console screen the way a browser would, and see what throws.
 *
 * The static checks so far looked at what the code says. This runs it: a small DOM built from the
 * page's own ids, a fake gateway, and each screen's scripts in order. A script that throws on load
 * is a dead screen, and until now nothing would have said so.
 *
 * Run: node scripts/test_console_screens.js .
 *
 * Every console screen, loaded the way a browser would: a DOM built from the page's own ids, a fake
 * gateway, and each script in order. A screen whose script throws on load is a dead screen, and the
 * static checks could not see that.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = process.argv[2] || '/tmp/T';
const consoleDir = path.join(root, 'web/developers/console');

let failures = 0;

function bug(label, detail) {
  failures += 1;
  console.log(`  BUG  ${label}${detail ? `\n       ${detail}` : ''}`);
}

function ok(label) {
  console.log(`  ok   ${label}`);
}

/** The smallest DOM that lets a screen's own code run: elements by id, and the few methods used. */
function makeDom(html) {
  const ids = new Set();
  const re = /id="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) ids.add(m[1]);

  const elements = new Map();
  const listeners = [];

  function element(id, tag = 'div') {
    const node = {
      id,
      tagName: tag.toUpperCase(),
      textContent: '',
      innerHTML: '',
      value: '',
      checked: false,
      disabled: false,
      title: '',
      className: '',
      style: {},
      dataset: {},
      children: [],
      parentNode: null,
      parentElement: null,
      classList: {
        _set: new Set(),
        add(...names) { names.forEach((n) => this._set.add(n)); },
        remove(...names) { names.forEach((n) => this._set.delete(n)); },
        contains(n) { return this._set.has(n); },
        toggle(n) { this._set.has(n) ? this._set.delete(n) : this._set.add(n); },
      },
      setAttribute() {},
      getAttribute() { return null; },
      removeAttribute() {},
      appendChild(child) { this.children.push(child); child.parentNode = this; child.parentElement = this; return child; },
      removeChild(child) { this.children = this.children.filter((c) => c !== child); return child; },
      insertBefore(child) { return this.appendChild(child); },
      querySelector() { return element('anon'); },
      querySelectorAll() { return []; },
      closest() { return this; },
      contains() { return false; },
      addEventListener(type, fn) { listeners.push({ id, type, fn }); },
      removeEventListener() {},
      focus() {},
      blur() {},
      click() {},
      getBoundingClientRect() { return { top: 0, left: 0, width: 0, height: 0 }; },
      scrollIntoView() {},
      select() {},
      remove() {},
    };

    return node;
  }

  const document = {
    getElementById(id) {
      if (!ids.has(id)) return null;
      if (!elements.has(id)) {
        const node = element(id);
        // A real element found by id always has a parent, and screens look beside themselves -
        // "the <small> next to the balance". Without this the harness crashes where a browser
        // would not, and reports a bug that is not one.
        node.parentElement = {
          querySelector: () => element('sibling'),
          querySelectorAll: () => [],
        };
        elements.set(id, node);
      }
      return elements.get(id);
    },
    querySelector(selector) {
      // enough for the screens: '.class', '#id', 'tag'
      if (selector.startsWith('#')) return document.getElementById(selector.slice(1));

      const node = element('anon');
      node.parentElement = { querySelector: () => element('sibling'), querySelectorAll: () => [] };
      return node;
    },
    querySelectorAll() { return []; },
    createElement(tag) { return element('created', tag); },
    addEventListener() {},
    body: element('body'),
    documentElement: element('html'),
    title: '',
  };

  return { document, elements, listeners };
}

function runScreen(pageDir, routes) {
  const html = fs.readFileSync(path.join(pageDir, 'index.html'), 'utf8');
  const { document } = makeDom(html);

  const win = {
    location: { href: `https://sankalp.indoworkspace.test/app/developers/console/${path.basename(pageDir)}/`, replace() {} },
    localStorage: {
      store: {},
      getItem(k) { return this.store[k] ?? null; },
      setItem(k, v) { this.store[k] = String(v); },
      removeItem(k) { delete this.store[k]; },
    },
    addEventListener() {},
    dispatchEvent() {},
    SANKALP_CONSOLE_BACKEND: 'https://api.sankalp.indoworkspace.test',
    __sankalpConsoleToken: 'a-token',
  };

  win.fetch = (url, options = {}) => {
    const p = String(url).replace('https://api.sankalp.indoworkspace.test', '');
    const route = routes[p];
    const status = route ? (route.status || 200) : 404;
    return Promise.resolve({
      ok: status < 400,
      status,
      json: () => Promise.resolve(route ? (route.body || {}) : {}),
    });
  };

  const context = {
    window: win,
    document,
    fetch: win.fetch,
    localStorage: win.localStorage,
    console: { log() {}, info() {}, warn() {}, error() {} },
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    Promise, JSON, Number, Object, Boolean, String, Array, Error, URL, Math, Date, RegExp, isNaN, parseInt, parseFloat,
  };

  context.globalThis = context;
  vm.createContext(context);

  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  const ran = [];

  for (const src of scripts) {
    if (/firebase|authentication|gstatic/.test(src)) continue;

    const file = path.resolve(pageDir, src.split('?')[0]);
    if (!fs.existsSync(file)) continue;

    try {
      vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
      ran.push(path.basename(file));
    } catch (error) {
      return { page: path.basename(pageDir), ran, error: `${path.basename(file)}: ${error.message}\n${(error.stack||"").split("\n").slice(1,4).join("\n")}` };
    }
  }

  return { page: path.basename(pageDir), ran, error: null };
}

const routes = {
  '/v1/keys': { body: { data: [{ id: 'k1', name: 'CI', prefix: 'sk_sankalp_ab12cd', env: 'live', created_at: 1_700_000_000, last_used_at: null, revoked_at: null }] } },
  '/v1/wallet': { body: { balancePaise: 50_000, ledger: [] } },
  '/v1/usage': { body: { calls: 2, costPaise: 900, month: '2026-12', byAlias: [], recent: [] } },
  '/v1/limits': { body: { tiers: [{ alias: 'sankalp-lite', requestsPerMinute: 60, testKeyAllowed: false }], windowSeconds: 60, testKeyRequestsPerMonth: 500, month: '2026-12', usedThisMonth: 2 } },
  '/v1/models': { body: { data: [{ id: 'sankalp-lite', context_tokens: 65536, input_paise_per_million: 4400, output_paise_per_million: 26400 }] } },
};

const pages = fs.readdirSync(consoleDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(path.join(consoleDir, d.name, 'index.html')))
  .map((d) => path.join(consoleDir, d.name));

if (fs.existsSync(path.join(consoleDir, 'index.html'))) pages.unshift(consoleDir);

console.log(`\n${pages.length} screens\n`);

for (const dir of pages) {
  const result = runScreen(dir, routes);

  if (result.error) {
    bug(`${result.page} throws on load`, result.error);
  } else {
    ok(`${result.page} loads (${result.ran.join(', ')})`);
  }
}

setTimeout(() => {
  console.log(`\n${failures} finding(s)`);
  process.exit(failures ? 1 : 0);
}, 150);
