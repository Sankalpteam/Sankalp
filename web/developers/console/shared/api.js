/* Sankalp console — the one place the console reads data.
 *
 * The console reads Realtime Database and never writes it. A balance a browser can write is
 * a balance that is already wrong, so the rules deny every client write under console/ and
 * the backend is the only writer.
 *
 * Every screen uses this file instead of talking to firebase.database() directly: one place
 * to change a path, one place to handle "not signed in", one place to decide what an empty
 * console looks like.
 *
 * Requires, in this order, before this file:
 *   firebase-app-compat.js, firebase-auth-compat.js, firebase-database-compat.js
 *   firebase-config.js   (initialises firebase.app(), firebase.auth(), firebase.database())
 */
(function () {
  'use strict';

  const EMPTY = Object.freeze({
    keys: {},
    usage: {},
    wallet: { balancePaise: 0, updatedAt: 0, ledger: {} },
  });

  function db() {
    if (!window.firebase || !firebase.database) return null;
    try {
      return firebase.database();
    } catch (e) {
      return null;
    }
  }

  function currentUser() {
    if (!window.firebase || !firebase.auth) return null;
    return firebase.auth().currentUser || null;
  }

  /** The signed-in uid, or '' — never throws, because a page must render when signed out. */
  function uid() {
    const user = currentUser();
    return user ? String(user.uid || '') : '';
  }

  /**
   * A token handed over by the app.
   *
   * The console is a page of ours opened inside the app's browser. That browser has its own
   * storage, so it has no Firebase session - and asking someone who is already signed in to sign
   * in again, in a screen they can only reach by being signed in, is a question with one answer.
   *
   * So the app passes the ID token it already holds, in memory, after the page loads. With it the
   * console reads the gateway - which is where the numbers come from anyway - instead of the copy
   * in Realtime Database, and needs no session of its own.
   */
  var handedOver = '';

  function setToken(token) {
    handedOver = typeof token === 'string' ? token : '';
  }

  function hasToken() {
    return Boolean(handedOver);
  }

  function root() {
    const id = uid();
    if (!id) return null;
    const handle = db();
    // Under the user, not at the root. This read `console/<uid>` - a top-level tree that has
    // no rule of its own, so every read was denied and every screen drew its empty state. The
    // data shape doc has always said users/<uid>/console, where the owner check is already
    // written once.
    return handle ? handle.ref(`users/${id}/console`) : null;
  }

  /**
   * A refusal that is about the session, not about the data.
   *
   * The token the app handed over lasts an hour. When it runs out the gateway answers 401 - and if
   * that were treated like any other failure, every screen would draw zeros: an account with no
   * keys, no balance, no requests. Someone with a hundred keys would be told they had none.
   */
  function isSessionRefusal(error) {
    return Boolean(error && error.status === 401);
  }

  function sessionExpired() {
    const error = new Error(
      'The console\'s session has expired. Close it and open it again from the menu.'
    );
    error.status = 401;
    return error;
  }

  /** The gateway's answer, shaped like the Realtime Database subtree the screens already read. */
  function readFromGateway() {
    return Promise.all([
      // A 401 means the session is gone and the screen has to say so; anything else that is not a
      // 404 means the gateway could not answer. Turning that into an empty wallet drew a balance of
      // ₹0.00 and no keys for an account that has both - which reads as "your money is gone".
      get('/v1/keys').catch((error) => {
        if (error && error.status === 404) return { data: [] };
        throw error;
      }),
      get('/v1/wallet').catch((error) => {
        // A missing wallet endpoint is not an empty wallet.
        //
        // The comment two lines up already says why that is the wrong answer - "it reads as your
        // money is gone" - and this line still did it. The endpoint has never existed, so every
        // developer saw a balance of zero on a screen about their money.
        if (error && error.status === 404) {
          return { balancePaise: null, ledger: [], unavailable: true };
        }
        throw error;
      }),
      get('/v1/usage').catch((error) => {
        if (error && error.status === 404) {
          return { calls: 0, costPaise: 0, byAlias: [], recent: [], month: '' };
        }
        throw error;
      }),
    ]).then(([keyBody, walletBody, usageBody]) => {
      const keys = {};

      (keyBody.data || []).forEach((key) => {
        keys[key.id] = {
          name: key.name,
          prefix: key.prefix,
          env: key.env,
          createdAt: Number(key.created_at) * 1000 || 0,
          lastUsedAt: key.last_used_at ? Number(key.last_used_at) * 1000 : null,
          revokedAt: key.revoked_at ? Number(key.revoked_at) * 1000 : null,
        };
      });

      const ledger = {};
      (walletBody.ledger || []).forEach((entry, index) => {
        ledger[entry.id || `entry-${index}`] = {
          at: Number(entry.at) * 1000 || 0,
          kind: entry.kind,
          amountPaise: entry.amountPaise,
          balanceAfterPaise: entry.balanceAfterPaise,
          note: entry.note || '',
          ref: entry.ref || '',
        };
      });

      const month = usageBody.month || '';
      const usage = {};

      if (month) {
        usage[month] = {
          requests: Number(usageBody.calls) || 0,
          inputTokens: (usageBody.byAlias || []).reduce((sum, a) => sum + (Number(a.inputTokens) || 0), 0),
          outputTokens: (usageBody.byAlias || []).reduce((sum, a) => sum + (Number(a.outputTokens) || 0), 0),
          spentPaise: Number(usageBody.costPaise) || 0,
          byAlias: (usageBody.byAlias || []).reduce((acc, a) => {
            acc[a.alias] = {
              requests: Number(a.calls) || 0,
              inputTokens: Number(a.inputTokens) || 0,
              outputTokens: Number(a.outputTokens) || 0,
              spentPaise: Number(a.costPaise) || 0,
            };
            return acc;
          }, {}),
        };
      }

      return normalise({
        keys,
        usage,
        wallet: { balancePaise: walletBody.balancePaise, ledger },
      });
    });
  }

  // The app may have injected before this file ran.
  adoptHandover();

  /** Resolve once with the whole console subtree, or EMPTY when signed out. */
  function readAll() {
    // In the app, the gateway is the source: no session of its own is needed, and it is the same
    // record the bill is made from.
    if (hasToken()) return readFromGateway();

    const ref = root();
    if (!ref) return Promise.resolve(EMPTY);
    return ref
      .once('value')
      .then((snap) => normalise(snap.val()))
      .catch(() => EMPTY);
  }

  /**
   * Live updates. `onData` is called now and on every change.
   * Returns an unsubscribe function — call it when the page goes away, or a signed-out
   * user's listener keeps the socket open.
   */
  function watchAll(onData, onError) {
    // In the app there is no Realtime Database session, so root() is null and every screen would
    // draw its empty state over data that exists. The gateway is read instead - once, and again
    // when the page is asked to refresh, which is enough for a screen that is not the app.
    if (hasToken()) {
      let stopped = false;

      const load = () => {
        readFromGateway()
          .then((data) => { if (!stopped) onData(data); })
          .catch((error) => {
            if (stopped) return;

            // An expired session draws nothing rather than zeros: the screen says why, and the
            // person reopens the console, which hands over a fresh token.
            if (typeof onError === 'function') onError(error);
          });
      };

      load();

      return function unsubscribe() {
        stopped = true;
      };
    }

    const ref = root();
    if (!ref) {
      onData(EMPTY);
      return function unsubscribe() {};
    }
    const handler = (snap) => onData(normalise(snap.val()));
    const errorHandler = (err) => {
      if (typeof onError === 'function') onError(err);
    };
    ref.on('value', handler, errorHandler);
    return function unsubscribe() {
      ref.off('value', handler);
    };
  }

  /** Fill in what a half-written record is missing, so a screen never renders undefined. */
  function normalise(raw) {
    const value = raw && typeof raw === 'object' ? raw : {};
    const wallet = value.wallet && typeof value.wallet === 'object' ? value.wallet : {};
    return {
      keys: value.keys && typeof value.keys === 'object' ? value.keys : {},
      usage: value.usage && typeof value.usage === 'object' ? value.usage : {},
      wallet: {
        balancePaise: Number(wallet.balancePaise) || 0,
        updatedAt: Number(wallet.updatedAt) || 0,
        ledger: wallet.ledger && typeof wallet.ledger === 'object' ? wallet.ledger : {},
      },
    };
  }

  /** Keys as an array, newest first, with the id kept beside the record. */
  function keyList(data) {
    const keys = (data || EMPTY).keys || {};
    return Object.keys(keys)
      .map((id) => Object.assign({ id }, keys[id]))
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  }

  /** The usage node for one month key ("2026-11"), or zeroes. */
  function usageFor(data, monthKey) {
    const usage = (data || EMPTY).usage || {};
    const month = usage[monthKey] || {};
    return {
      requests: Number(month.requests) || 0,
      inputTokens: Number(month.inputTokens) || 0,
      outputTokens: Number(month.outputTokens) || 0,
      spentPaise: Number(month.spentPaise) || 0,
      byAlias: month.byAlias && typeof month.byAlias === 'object' ? month.byAlias : {},
    };
  }

  /** Ledger entries as an array, newest first. */
  function ledgerList(data) {
    const ledger = ((data || EMPTY).wallet || {}).ledger || {};
    return Object.keys(ledger)
      .map((id) => Object.assign({ id }, ledger[id]))
      .sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
  }

  /**
   * Where the gateway is.
   *
   * Empty here meant every write rejected with "The API is not deployed yet" - the console
   * could read and never create a key. A page may still override it by setting
   * window.SANKALP_CONSOLE_BACKEND before this file loads; this is the default every screen
   * inherits, in one place rather than twelve.
   */
  // One place, and the same place the rest of the web uses.
  //
  // This defaulted to https://api.sankalp.indoworkspace.in, a host that does not resolve. So every
  // console page - keys, usage, wallet, models, limits - failed at DNS before a request was made,
  // and the screen showed a generic failure rather than saying the address was wrong.
  //
  // It reads the shared config now, and when nothing has set one it says so instead of reaching for
  // a host that is not there. A page can still override it with SANKALP_CONSOLE_BACKEND.
  const BACKEND = String(
    window.SANKALP_CONSOLE_BACKEND || window.SANKALP_BACKEND || ''
  ).replace(/\/+$/, '');

  /**
   * A write. There is exactly one of these on purpose: every write goes to the backend,
   * with the user's Firebase token, and the backend writes RTDB with admin credentials.
   */
  function post(path, body) {
    if (!BACKEND) {
      return Promise.reject(
        new Error(
          'This console does not know where the API is. Set window.SANKALP_BACKEND (see config.js) ' +
          'to the backend address.'
        )
      );
    }
    const user = currentUser();

    if (!handedOver && !user) return Promise.reject(new Error('Sign in to continue.'));

    const sending = handedOver ? Promise.resolve(handedOver) : user.getIdToken();

    return sending.then((token) =>
      fetch(`${BACKEND}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body || {}),
      }).then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          if (response.status === 401) throw sessionExpired();

          const failure = new Error(
            payload.detail || payload.error || `Request failed (${response.status})`
          );
          failure.status = response.status;
          throw failure;
        }
        return payload;
      })
    );
  }

  /**
   * A read from the gateway, with the same token the writes use.
   *
   * The screens read their copy from Realtime Database; the figures on the overview are the
   * gateway's own answer, because a copy can lag and a dashboard that lags is a dashboard that
   * is wrong exactly when someone is looking at it.
   */
  function get(path) {
    if (!BACKEND) {
      return Promise.reject(new Error('The API is not deployed yet.'));
    }
    const user = currentUser();

    if (!handedOver && !user) return Promise.reject(new Error('Sign in to continue.'));

    const sending = handedOver ? Promise.resolve(handedOver) : user.getIdToken();

    return sending.then((token) =>
      fetch(`${BACKEND}${path}`, { headers: { Authorization: `Bearer ${token}` } })
        .then(async (response) => {
          const payload = await response.json().catch(() => ({}));
          if (!response.ok) {
            if (response.status === 401) throw sessionExpired();

            const failure = new Error(
              payload.detail || payload.error?.message || `Request failed (${response.status})`
            );
            failure.status = response.status;
            throw failure;
          }
          return payload;
        })
    );
  }


  /**
   * Put the signed-in person's name where every screen's header shows it.
   *
   * Every page was written with the owner's own name hardcoded - <b>Yashwanth</b> - so anybody who
   * signed in saw it. The name comes from the session now; when the app hands a token over there
   * is no Firebase user to read a name from, and the header says "Signed in" instead of inventing
   * one.
   */
  function paintWho(user) {
    const name = (user && (user.displayName || user.email)) || 'Signed in';
    const initial = (name.trim()[0] || 'S').toUpperCase();

    document.querySelectorAll('.who b').forEach((node) => { node.textContent = name; });
    document.querySelectorAll('.who .avatar').forEach((node) => { node.textContent = initial; });
  }


  /**
   * Say the screen is waiting, before it draws anything.
   *
   * Every screen's HTML starts with its empty state - a balance of ₹0.00, no keys - and the data
   * arrives a moment later. On a slow connection that moment is long enough to read, and a wallet
   * that says ₹0.00 and then ₹500 is worse than one that says it is loading.
   */
  function markLoading(selector, text) {
    document.querySelectorAll(selector).forEach((node) => {
      node.textContent = text || 'Loading…';
      node.setAttribute('data-loading', '1');
    });
  }

  /** Render a screen only once we know who is signed in. */
  /**
   * Take a token from the app, if one is waiting.
   *
   * The app injects window.__sankalpConsoleToken after the page loads, then calls this. It is a
   * function rather than a read at load time because the injection can land before or after this
   * script, depending on how fast the page is.
   */
  function adoptHandover() {
    const token = window.__sankalpConsoleToken;

    if (typeof token === 'string' && token) {
      setToken(token);
      return true;
    }

    return false;
  }

  function onSignedIn(callback) {
    // In the app there is no Firebase user and there never will be: the token the app handed over
    // is the session. Every screen waits on this callback before it draws, so without this branch
    // the console would open and stay blank - the exact symptom this whole path exists to remove.
    if (hasToken()) {
      paintWho(null);
      callback({ uid: '', handedOver: true });
      return;
    }

    if (window.firebase && firebase.auth) {
      firebase.auth().onAuthStateChanged((user) => {
        paintWho(user);
        callback(user || null);
      });
      return;
    }

    // A token may arrive after this script. Adopt it when it does.
    window.addEventListener('sankalp-console-token', () => {
      if (adoptHandover()) {
        paintWho(null);
        callback({ uid: '', handedOver: true });
      }
    });
  }

  window.SankalpConsole = {
    uid,
    readAll,
    watchAll,
    keyList,
    usageFor,
    ledgerList,
    post,
    get,
    paintWho,
    markLoading,
    setToken,
    hasToken,
    adoptHandover,
    onSignedIn,
    BACKEND,
    EMPTY,
  };
})();
