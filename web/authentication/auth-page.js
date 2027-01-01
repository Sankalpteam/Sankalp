// The authentication screen controller.
//
// It renders whichever screen the user is on and drives the app's steps. The
// work itself lives in firebase-auth-otp.js, which mirrors IndooneAuthService;
// this file only moves between steps and reports what happened.
//
// The screen is rendered ONCE. Moving between the app's steps only shows and
// hides panels. It used to re-render the whole screen on every step change,
// which wiped everything the user had typed - the identifier was empty by the
// time the password step appeared, so Complete Login could never work.
(() => {
  const AUTH_CLASS = 'indoone-auth-screen';
  let busy = false;
  let currentScreen = null;

  const $ = id => document.getElementById(id);

  // The auth screen has a container of its own - the card inside #overlay, which
  // nothing else uses. It must NOT be #modal: #modal is the element every menu
  // page and the Settings screens are written into, so putting the sign-in
  // backdrop on it painted every one of those pages beige.
  function host() {
    return $('accountDialog');
  }

  function root() {
    return host()?.querySelector('.auth-page') || document;
  }

  function setStatus(message = '', error = false) {
    const node = $('authStatus');

    if (!node) return;

    // Unhide before writing. A live region that is hidden when its text changes is not
    // announced - the screen reader saw an element appear with content already in it, which is
    // not a change. Showing it first and then filling it is the order that speaks.
    node.hidden = !message;
    node.dataset.error = error ? 'true' : 'false';
    node.textContent = message;
  }

  function showShell(html) {
    const overlay = $('overlay');

    // The card goes into the overlay's own child, and the overlay is the
    // backdrop. The overlay belongs to the sign-in screen and to nothing else.
    //
    // This used to also require #modal, which is the chat screen's own dialog and is never
    // used here - the card is written into #accountDialog. So the sign-in screen refused to
    // appear if an element from an unrelated part of the app was renamed, and it refused
    // silently: no error, no message, a blank page and no way in.
    const card = host();

    if (!overlay || !card) return false;

    overlay.classList.remove('hidden');
    overlay.classList.add(AUTH_CLASS);
    document.body.classList.add('auth-open', 'auth-pending');

    // The status line sits below the card, not inside it, which is where the
    // app puts it.
    // A form element, not just a div. Browsers and password managers only offer to save what
    // was typed when the fields are inside a form; without one the account is created and the
    // browser never asks, so the next visit means typing the password again. novalidate
    // because the screens do their own validation and the native bubbles would double up.
    card.innerHTML = `
      <form class="auth-page" novalidate>
        ${html}
      </form>
      <div
        id="authStatus"
        class="auth-status"
        hidden
        aria-live="polite"
      ></div>
    `;

    // The buttons are type="button" and do the work themselves, so nothing here should ever
    // submit. Prevented anyway: a stray Enter that reaches the form would otherwise reload the
    // page and throw away everything typed into it.
    card.querySelector('.auth-page')?.addEventListener('submit', event => {
      event.preventDefault();
    });

    bindButtons(card);
    bindMobileDefaults(card);
    bindPasswordToggles(card);

    return true;
  }

  // Render the screen only if it is not already the one on display, so a step
  // change never throws away what has been typed.
  function renderScreen(name, html) {
    if (currentScreen === name && host()?.querySelector('.auth-page')) {
      return true;
    }

    if (!showShell(html)) {
      return false;
    }

    currentScreen = name;
    return true;
  }

  function mobileField(id, prefixId, placeholder = '98765 43210', login = false) {
    const inputMode = login ? 'text' : 'tel';
    const type = login ? 'text' : 'tel';
    const autocomplete = login ? 'username' : 'tel';
    const maxLength = login ? 320 : 13;
    const name = login ? 'login-identifier' : 'phone';

    return `
      <div class="mobile-field">
        <span
          id="${prefixId}"
          class="mobile-prefix"
          hidden
        >+91</span>
        <input
          id="${id}"
          name="${name}"
          type="${type}"
          inputmode="${inputMode}"
          autocomplete="${autocomplete}"
          autocapitalize="none"
          spellcheck="false"
          maxlength="${maxLength}"
          placeholder="${placeholder}"
        />
      </div>
    `;
  }

  function isEmailLike(value) {
    return /[A-Za-z@]/.test(String(value || ''));
  }

  function normalizedMobileDigits(value) {
    const digits = String(value || '').replace(/\D/g, '');

    if (/^91\d{10}$/.test(digits)) {
      return digits.slice(2);
    }

    return digits.slice(0, 10);
  }

  // Mobile input handling must be visual-only. Never rewrite value, selection,
  // focus, type, or inputmode while an IME/keyboard is composing text.
  function syncMobilePrefix(input, prefix) {
    if (!input || !prefix) return;

    const raw = String(input.value || '');

    if (isEmailLike(raw)) {
      prefix.hidden = true;
      input.classList.remove('has-mobile-prefix');
      return;
    }

    const showPrefix = normalizedMobileDigits(raw).length > 0;

    prefix.hidden = !showPrefix;
    input.classList.toggle('has-mobile-prefix', showPrefix);
  }

  function bindMobileInput(input, prefix) {
    if (!input || input.dataset.indiaMobileBound === 'true') return;

    input.dataset.indiaMobileBound = 'true';

    input.addEventListener('input', () => {
      // Only update presentation. The input's value remains browser/IME owned.
      syncMobilePrefix(input, prefix);
    });
  }

  function bindMobileDefaults(scope) {
    // The login identifier shows +91 while it looks like a number. The password
    // step's identifier has no prefix in the app, so it is not bound here - it
    // was, and it only pushed the text sideways with no prefix visible.
    bindMobileInput(
      scope.querySelector('#loginIdentifier'),
      scope.querySelector('#loginMobilePrefix')
    );

    bindMobileInput(
      scope.querySelector('#signupMobile'),
      scope.querySelector('#signupMobilePrefix')
    );
  }

  function bindPasswordToggles(scope) {
    scope
      .querySelectorAll('button[data-password-toggle]')
      .forEach(button => {
        if (button.dataset.passwordToggleBound === 'true') return;

        button.dataset.passwordToggleBound = 'true';

        button.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();

          const input = scope.querySelector(
            `#${button.dataset.passwordToggle}`
          );

          if (!input) return;

          const showing = input.type === 'text';
          input.type = showing ? 'password' : 'text';
          button.textContent = showing ? '◉' : '◌';
          button.setAttribute(
            'aria-label',
            showing ? 'Show password' : 'Hide password'
          );
          // the tooltip said "Show password" while the password was showing
          button.setAttribute(
            'title',
            showing ? 'Show password' : 'Hide password'
          );
          input.focus();
        });
      });
  }

  function passwordField(id, autocomplete, placeholder) {
    return `
      <div class="password-wrap">
        <input
          id="${id}"
          name="${id}"
          type="password"
          autocomplete="${autocomplete}"
          placeholder="${placeholder}"
        />
        <button
          type="button"
          class="password-toggle"
          data-password-toggle="${id}"
          aria-label="Show password"
          title="Show password"
        >◉</button>
      </div>
    `;
  }

  // The account is one account across the Indo Workspace apps, so this page has no fields:
  // a tick for the terms and one button that opens Indo Account in the same tab.
  const INDO_ACCOUNT = 'https://indoaccount.indoworkspace.in/frontend';
  const RETURN_TO = 'https://sankalp.indoworkspace.in/';
  const APP_ID = 'SANKALPA';

  function indoAccountHtml(kind) {
    const signIn = kind === 'login';

    return `
      <aside class="auth-brand">
        <div class="auth-brand-mark">
          <img class="auth-brand-logo" src="assets/logo-1024-white.png" alt="" width="34" height="34" />
          <span class="auth-brand-name">Sankalp</span>
        </div>
        <h2 class="auth-brand-title">${signIn
          ? 'One Indo Account for every Indo app.'
          : 'One Indo Account for every Indo app.'}</h2>
        <p class="auth-brand-text">${signIn
          ? 'Your Sankalp account is your Indo Account: the same address and password you use across Indo Workspace.'
          : 'Make your Indo Account once and it works in every Indo Workspace app - no separate sign-up here.'}</p>
        <ul class="auth-brand-points">
          ${signIn
            ? `<li><i class="auth-brand-tick">✓</i><span>One sign-in for every Indo Workspace app</span></li>
               <li><i class="auth-brand-tick">✓</i><span>Your chats stay with your account</span></li>
               <li><i class="auth-brand-tick">✓</i><span>Change your password in one place</span></li>`
            : `<li><i class="auth-brand-tick">✓</i><span>One account, made once, free</span></li>
               <li><i class="auth-brand-tick">✓</i><span>The same address works in every Indo Workspace app</span></li>
               <li><i class="auth-brand-tick">✓</i><span>Your chats stay with your account</span></li>`}
        </ul>
        <p class="auth-brand-foot">SANKALP · POWERED BY INDO WORKSPACE</p>
      </aside>
      <div class="auth-side">
      <div class="auth-copy">
        <h1>${signIn ? 'Sign in to Sankalp' : 'Create your Sankalp account'}</h1>
        <p>${signIn
          ? 'You sign in with your Indo Account, the same account for every Indo Workspace app.'
          : 'Your account is made once, with Indo Account, and works in every Indo Workspace app.'}</p>
      </div>
      <label class="auth-terms">
        <input type="checkbox" id="indoTermsTick" />
        <span>I agree to the
          <a href="/terms" target="_blank" rel="noopener">Terms of use</a> and the
          <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a>.</span>
      </label>
      <button type="button" class="auth-action-button" id="indoAccountButton" disabled>
        ${signIn ? 'Sign in with Indo Account' : 'Create my Indo Account'}
      </button>
      ${signIn
        ? `<p class="auth-forgot"><a href="https://indoaccount.indoworkspace.in/frontend/forgot/?next=${encodeURIComponent(RETURN_TO)}&app=${APP_ID}">Forgot your password?</a></p>`
        : ''}
      <p class="auth-switch">${signIn
        ? 'New here? <a href="/signup">Create your Indo Account</a>'
        : 'Already have one? <a href="/signin">Sign in</a>'}</p>
      <p class="auth-powered">POWERED BY <b>INDO WORKSPACE</b></p>
      </div>
    `;
  }

  function bindIndoAccount(kind) {
    const scope = root();
    const tick = scope?.querySelector('#indoTermsTick');
    const button = scope?.querySelector('#indoAccountButton');

    if (!tick || !button) {
      return;
    }

    tick.addEventListener('change', () => {
      button.disabled = !tick.checked;
    });

    button.addEventListener('click', () => {
      const page = kind === 'login' ? 'login' : 'signup';
      const next = encodeURIComponent(RETURN_TO);
      window.location.href = `${INDO_ACCOUNT}/${page}/?next=${next}&app=${APP_ID}`;
    });
  }

  // The address bar names the screen: /signin or /signup, never /app/home while the sign-in
  // screen is what is on display.
  function setAddress(path) {
    try {
      const search = window.location.search || '';
      const next = path + search;
      if (window.location.pathname + window.location.search !== next) {
        window.history.replaceState(null, '', next);
      }
    } catch (error) {
      console.warn('Sankalp address could not be set:', error);
    }
  }

  function showLogin() {
    if (!renderScreen('login', indoAccountHtml('login'))) {
      return;
    }

    setAddress('/signin');
    bindIndoAccount('login');
  }

  function showSignup() {
    if (!renderScreen('signup', indoAccountHtml('signup'))) {
      return;
    }

    setAddress('/signup');
    bindIndoAccount('signup');
  }

  function fallbackLoginHtml() {
    return `
      <div class="auth-copy">
        <h1>Welcome to your Sankalp account</h1>
        <p>The login screen could not be loaded.</p>
      </div>
    `;
  }

  function fallbackSignupHtml() {
    // Shown when the signup script itself did not load. It cannot offer a form, but it must
    // offer a way out: without this the person was on a dead screen with no link and no
    // button, and reloading was the only way back to signing in.
    return `
      <div class="auth-copy">
        <h1>Get started with Sankalp</h1>
        <p>The sign-up screen could not be loaded.</p>
      </div>
      <button
        type="button"
        class="secondary auth-action-button"
        data-auth-action="login"
      >
        Back to Login
      </button>
    `;
  }

  async function showForgotPassword() {
    if (!renderScreen('forgot', '<div class="auth-loading">Loading…</div>')) {
      return;
    }

    const scope = root();

    if (!window.SankalpVibeForgotPassword?.load) {
      setStatus('Forgot Password page is unavailable.', true);
      return;
    }

    try {
      await window.SankalpVibeForgotPassword.load(scope);

      scope
        .querySelector('#forgotPasswordBack')
        ?.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          showLogin();
        });
    } catch (error) {
      console.error('Forgot Password page failed to load:', error);

      renderScreen('forgot', `
        <div class="auth-copy">
          <p class="eyebrow">ACCOUNT RECOVERY</p>
          <h1>Forgot password?</h1>
          <p>Unable to load password recovery right now.</p>
        </div>

        <button
          type="button"
          class="secondary"
          id="forgotPasswordLoadBack"
        >
          Back to Login
        </button>
      `);

      $('forgotPasswordLoadBack')?.addEventListener('click', () => showLogin());
    }
  }

  // Whichever identifier field is on screen. Both carry the same text because
  // login.js mirrors them, so either one is the right answer.
  function readLoginIdentifier() {
    const scope = root();
    const stepThree = scope.querySelector('#loginPasswordIdentifier');

    if (stepThree && !stepThree.closest('[data-login-step]')?.hidden) {
      return stepThree.value;
    }

    return scope.querySelector('#loginIdentifier')?.value || '';
  }

  async function run(button) {
    if (!button || busy || button.disabled) return;

    const action = button.dataset.authAction;
    const auth = window.SankalpVibeFirebaseAuth;
    const scope = root();

    if (action === 'signup') return showSignup();
    if (action === 'login') {
      // Leaving signup throws the attempt away, password and all, and stops the title timer
      // that would otherwise tick against a screen that is no longer there.
      window.SankalpVibeFirebaseAuth?.clearSignupPending?.();
      window.SankalpVibeSignupFeature?.stop?.();
      return showLogin();
    }
    if (action === 'forgot-password') return showForgotPassword();
    if (action === 'login-back') return showLogin('identifier');
    if (action === 'signup-back') return showSignup('details');

    if (!auth) {
      setStatus('Authentication service is still loading. Please try again.', true);
      return;
    }

    busy = true;
    const previous = button.textContent;

    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    setStatus('');

    try {
      if (action === 'login-continue-otp') {
        button.textContent = 'Sending…';
        const email = await auth.startLoginOtp(readLoginIdentifier());
        window.SankalpVibeLoginFeature?.otpEmail?.(email, scope);
        showLogin('otp');
        // One went out just now, so the resend button waits a minute before offering another.
        window.SankalpVibeLoginFeature?.startResendCooldown?.(scope);
      } else if (action === 'login-continue-password') {
        showLogin('password');
      } else if (action === 'login-verify') {
        button.textContent = 'Verifying…';
        await auth.verifyLoginOtp(scope.querySelector('#loginOtp')?.value);
      } else if (action === 'login-resend') {
        button.textContent = 'Sending…';
        const email = await auth.resendLoginOtp();
        window.SankalpVibeLoginFeature?.otpEmail?.(email, scope);
        setStatus('New OTP sent to your email.');
        window.SankalpVibeLoginFeature?.startResendCooldown?.(scope);
      } else if (action === 'login-complete') {
        button.textContent = 'Logging in…';
        await auth.loginWithPassword(
          readLoginIdentifier(),
          scope.querySelector('#loginPassword')?.value
        );
      } else if (action === 'signup-submit') {
        button.textContent = 'Sending OTP…';
        const email = await auth.startSignup(
          window.SankalpVibeSignupFeature?.values?.(scope) || {}
        );
        window.SankalpVibeSignupFeature?.otpEmail?.(email, scope);
        showSignup('otp');
        // An OTP just went out, so the resend button waits a minute.
        window.SankalpVibeSignupFeature?.startResendCooldown?.(scope);
      } else if (action === 'signup-password') {
        button.textContent = 'Creating account…';
        await auth.createSignupWithPassword(
          window.SankalpVibeSignupFeature?.values?.(scope) || {}
        );
      } else if (action === 'signup-verify') {
        button.textContent = 'Verifying…';
        await auth.finishSignupAfterOtp(
          scope.querySelector('#signupOtp')?.value
        );
      } else if (action === 'signup-resend') {
        button.textContent = 'Sending…';
        const email = await auth.resendSignupOtp();
        window.SankalpVibeSignupFeature?.otpEmail?.(email, scope);
        setStatus('New OTP sent to your email.');
        window.SankalpVibeSignupFeature?.startResendCooldown?.(scope);
      }
    } catch (error) {
      // The shared mapper first: a Firebase error object carries a code, and the code has a
      // sentence written for it. Falling back to error.message shows the raw text the SDK
      // threw, which reads like a crash rather than a wrong password.
      const message =
        typeof auth.errorMessage === 'function'
          ? auth.errorMessage(error)
          : window.sankalpError?.fromError(error) || 'Authentication failed.';

      setStatus(message, true);
      console.error('Sankalp auth action failed:', error);
    } finally {
      if (button.isConnected) {
        button.textContent = previous;
        button.disabled = false;
        button.removeAttribute('aria-busy');
      }

      busy = false;
      window.SankalpVibeLoginFeature?.applyRules?.(scope);
      window.SankalpVibeSignupFeature?.applyRules?.(scope);
    }
  }

  function bindButtons(scope) {
    scope
      .querySelectorAll('button[data-auth-action]')
      .forEach(button => {
        if (button.dataset.authBound === 'true') return;

        button.dataset.authBound = 'true';

        button.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          void run(button);
        });
      });
  }

  function close() {
    // Signup was the screen on display, so its timers stop with it. Closing straight after a
    // successful signup is the common case and it used to leave the title interval running.
    window.SankalpVibeSignupFeature?.stop?.();

    $('overlay')?.classList.remove(AUTH_CLASS);
    $('overlay')?.classList.add('hidden');

    // A developer who came in from the developers page goes to the console, not the chat.
    //
    // They arrived at index.html?next=console, so they are already signed in - there is nothing
    // for them to do on the chat screen, and asking them to find a button afterwards would be a
    // step nobody asked for. Read here, at the one place every successful sign-in passes
    // through, so the password path and the OTP path both honour it.
    try {
      if (new URLSearchParams(window.location.search).get('next') === 'console') {
        window.location.replace('developers/console/');
        return;
      }
    } catch (error) {
      // A blocked URL read must not leave the sign-in screen covering the app.
    }

    // #modal must never carry the auth class. Clear it here as well, so a
    // session that was left over from an older build cannot keep painting the
    // menu and Settings pages beige.
    $('modal')?.classList.remove(AUTH_CLASS);

    if (host()) {
      host().innerHTML = '';
    }

    document.body.classList.remove('auth-open', 'auth-pending');
    currentScreen = null;
  }

  /**
   * Put a filtered value back into a field without sending the caret to the end.
   *
   * Assigning to input.value moves the cursor to the last character. On a field that is
   * rewritten on every keystroke that means a person cannot correct a digit in the middle of
   * their own number or code. The caret is counted in digits before the change and restored
   * after that many digits in the new value.
   *
   * Here rather than in each screen: both of them filter a field this way, and a second copy
   * is a second place for the caret rule to be got wrong.
   */
  function setFilteredValue(input, next) {
    if (!input || input.value === next) return;

    const before = input.value.slice(0, input.selectionStart ?? input.value.length);
    const digitsBefore = before.replace(/\D/g, '').length;

    input.value = next;

    let seen = 0;
    let caret = next.length;
    for (let i = 0; i < next.length; i += 1) {
      if (/\d/.test(next[i])) seen += 1;
      if (seen === digitsBefore) { caret = i + 1; break; }
    }
    try {
      input.setSelectionRange(caret, caret);
    } catch (error) {
      // a field that cannot hold a selection is not worth failing over
    }
  }

  const api = {
    showLogin,
    showSignup,
    showForgotPassword,
    setFilteredValue,
    close
  };

  // Publish the one implementation on both names, so any code that still
  // reaches for either gets the same object.
  window.__indooneCanonicalAuthUI = api;
  window.SankalpVibeAuthUI = api;

  function init() {
    // An Indo Account code is being exchanged right now. Do not draw the sign-in screen or
    // rewrite the address over it; the exchange redirects to Home when it finishes.
    if (window.__sankalpIndoSigningIn) return;

    // An explicit ?screen= is a request from a person, not a default. The landing page links
    // /app/login/ and /app/signup/ here, and so does any support message that says "sign in".
    // Those have to work even when this browser still holds a session - which is exactly the
    // case that used to do nothing at all, because both session checks below returned first
    // and the parameter was never read.
    const wanted =
      window.__SANKALP_START_SCREEN || new URLSearchParams(location.search).get('screen');
    if (wanted === 'signup') return showSignup();
    if (wanted === 'forgot-password') return showForgotPassword();
    if (wanted === 'login') return showLogin();

    // With nothing asked for, keep the old rule: never raise the sign-in screen over a
    // signed-in user. A session can already be live by the time this runs - Firebase restores
    // it asynchronously - so events.js would take it down again, and the right place to not
    // put it up is here.
    if (localStorage.getItem('indoone_otp_verified_uid') ||
        localStorage.getItem('sankalp_indo_account')) return;
    if (window.SankalpVibeFirebase?.auth?.currentUser) return;

    showLogin();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpAuthUI = window.SankalpVibeAuthUI;
