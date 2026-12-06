/**
 * Run the console's client for real, against a fake gateway.
 *
 * The handover path - the app injects a token, the console reads the gateway instead of Realtime
 * Database - has never been executed by anything but a browser on someone's phone. This runs it in
 * Node with the smallest environment api.js actually uses: window, fetch, localStorage.
 *
 * Run: node scripts/test_console_client.js web/developers/console/shared/api.js
 *
 * No jsdom, no browser: api.js touches window, fetch and localStorage, and that is what this
 * provides. It is the only way to check the handover without a phone in someone's hand.
 */
const fs = require('fs');
const vm = require('vm');

const source = fs.readFileSync(process.argv[2], 'utf8');

let failures = 0;

function check(label, condition, detail) {
  if (condition) {
    console.log(`  ok   ${label}`);
  } else {
    failures += 1;
    console.log(`  BUG  ${label}${detail ? ` - ${detail}` : ''}`);
  }
}

/** A window with the pieces api.js touches, and a fetch that answers from a table. */
function makeWindow(routes) {
  const calls = [];

  const win = {
    location: { href: 'https://sankalp.indoworkspace.test/app/developers/console/keys/' },
    localStorage: {
      store: {},
      getItem(key) { return this.store[key] ?? null; },
      setItem(key, value) { this.store[key] = String(value); },
      removeItem(key) { delete this.store[key]; },
    },
    addEventListener() {},
    dispatchEvent() {},
  };

  win.fetch = (url, options = {}) => {
    const path = String(url).replace('https://api.sankalp.indoworkspace.test', '');
    calls.push({ path, method: options.method || 'GET', auth: (options.headers || {}).Authorization });

    const route = routes[path];

    if (!route) {
      return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
    }

    const status = route.status || 200;

    return Promise.resolve({
      ok: status < 400,
      status,
      json: () => Promise.resolve(route.body || {}),
    });
  };

  win.calls = calls;
  return win;
}

function load(routes, options = {}) {
  const win = makeWindow(routes);
  const context = {
    window: win,
    fetch: win.fetch,
    localStorage: win.localStorage,
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
    console,
    setTimeout,
    Promise,
    JSON,
    Number,
    Object,
    Boolean,
    String,
    Error,
    URL,
  };

  context.globalThis = context;
  win.SANKALP_CONSOLE_BACKEND = 'https://api.sankalp.indoworkspace.test';

  vm.createContext(context);
  vm.runInContext(source, context);

  if (options.token) {
    win.__sankalpConsoleToken = options.token;
    vm.runInContext('window.SankalpConsole.adoptHandover()', context);
  }

  return { win, api: win.SankalpConsole };
}

// ---------------------------------------------------------------- no token: nothing changes

console.log('\n1. without a token');
{
  const { api } = load({});
  check('hasToken() is false', api.hasToken() === false);
}

// ---------------------------------------------------------------- the handover

console.log('\n2. the app hands over a token');
{
  const routes = {
    '/v1/keys': {
      body: {
        data: [
          { id: 'k1', name: 'CI', prefix: 'sk_sankalp_ab12cd', env: 'live', created_at: 1_700_000_000, last_used_at: null, revoked_at: null },
        ],
      },
    },
    '/v1/wallet': {
      body: { balancePaise: 50_000, ledger: [{ id: 'l1', at: 1_700_000_000, kind: 'topup', amountPaise: 50_000, balanceAfterPaise: 50_000, note: 'Razorpay', ref: 'pay_1' }] },
    },
    '/v1/usage': {
      body: { calls: 3, costPaise: 1_234, month: '2026-12', byAlias: [{ alias: 'sankalp-lite', calls: 3, inputTokens: 900, outputTokens: 300, costPaise: 1_234 }] },
    },
  };

  const { api, win } = load(routes, { token: 'the-token' });

  check('hasToken() is true after the handover', api.hasToken() === true);
  check('the token goes on the Authorization header', win.calls.every((c) => c.auth === 'Bearer the-token'));

  api.readAll().then((data) => {
    check('a key survives the mapping', data.keys.k1 && data.keys.k1.prefix === 'sk_sankalp_ab12cd');
    check('the key time is milliseconds', data.keys.k1.createdAt === 1_700_000_000 * 1000);
    check('a never-used key stays null', data.keys.k1.lastUsedAt === null);
    check('the balance survives', data.wallet.balancePaise === 50_000);
    check('the ledger survives', Object.keys(data.wallet.ledger).length === 1);
    check('the month node exists', Boolean(data.usage['2026-12']));
    check('the month requests are right', data.usage['2026-12'].requests === 3);
    check('tokens are summed from the aliases', data.usage['2026-12'].inputTokens === 900);
    check('the alias row survives', data.usage['2026-12'].byAlias['sankalp-lite'].spentPaise === 1_234);

    // ---- the 401 path, which is the whole point of the last fix
    console.log('\n3. the session expires');
    const expired = load({ '/v1/keys': { status: 401 }, '/v1/wallet': { status: 401 }, '/v1/usage': { status: 401 } }, { token: 'old' });

    return expired.api.readAll().then(
      () => check('an expired session is refused, not drawn as empty', false, 'readAll resolved'),
      (error) => {
        check('an expired session is refused, not drawn as empty', error.status === 401);
        check('the message says what to do', /open it again/i.test(error.message), error.message);
      }
    );
  }).then(() => {
    console.log(`\n${failures} finding(s)`);
    process.exit(failures ? 1 : 0);
  }).catch((error) => {
    console.log(`\n  BUG  the run itself failed: ${error.message}`);
    process.exit(1);
  });
}
