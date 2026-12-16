/* Wallet screen.
 *
 * Reads console/<uid>/wallet and fills the balance, the runway note and the ledger.
 * Nothing here writes: money is credited by the gateway when a payment settles, and
 * debited as each request is metered. A browser that could write a balance would be a
 * browser that could give itself credit.
 *
 * Requires, in order: firebase compat SDK, firebase-config.js, ../shared/format.js,
 * ../shared/api.js.
 */
(function () {
  'use strict';

  const F = window.SankalpFormat;
  const API = window.SankalpConsole;
  const balanceNode = document.querySelector('.mainhead b, .bal b, .balance b');

  // The markup's empty state says ₹0.00. Until the gateway answers, say it is loading instead: a
  // balance that reads zero and then a real number looks like money arriving from nowhere.
  if (balanceNode && API) balanceNode.textContent = 'Loading…';
  const runwayNode = balanceNode ? balanceNode.parentElement.querySelector('small') : null;
  const ledgerRows = document.querySelector('.main table tbody');
  if (!API) return;

  let unsubscribe = null;

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  /**
   * How long the balance lasts at this month's rate. Returns '' when there is no spending
   * to divide by — a made-up number is worse than no number.
   */
  function runway(data, balancePaise) {
    const usage = API.usageFor(data, F.currentMonthKey());
    const now = new Date();
    const dayOfMonth = now.getDate();
    if (!usage.spentPaise || dayOfMonth < 1) return '';
    const perDay = usage.spentPaise / dayOfMonth;
    if (perDay <= 0) return '';
    const days = Math.floor(balancePaise / perDay);
    if (days <= 0) return 'no credit left at this rate';
    if (days > 365) return 'more than a year at this rate';
    return `about ${days} ${days === 1 ? 'day' : 'days'} left at this rate`;
  }

  /**
   * The two buttons beside the balance.
   *
   * "Add money" and the amount beside it had no handler at all: a click did nothing and said
   * nothing, which on a money screen reads as a payment that silently failed. Payments are not
   * built yet, so the buttons say that, and the amount still selects - a button that lights up
   * when pressed is a button that is working.
   */
  function wireTopUp() {
    const amountButtons = document.querySelectorAll('.strip-right .amt');
    const addMoney = document.querySelector('.strip-right .btn.primary');

    amountButtons.forEach((button) => {
      button.addEventListener('click', () => {
        amountButtons.forEach((other) => other.classList.remove('on'));
        button.classList.add('on');
      });
    });

    if (!addMoney) return;

    addMoney.disabled = true;
    addMoney.textContent = 'Payments are not available yet';
    addMoney.title = 'Top-ups open once payments are connected.';
    addMoney.setAttribute('aria-disabled', 'true');
  }

  function paint(data) {
    const wallet = (data && data.wallet) || {};

    // A wallet endpoint that does not exist is not a balance of zero. Showing zero on a screen
    // about someone's money reads as "your money is gone", and there is no wallet endpoint yet -
    // so the honest answer is a dash and a sentence.
    if (wallet.unavailable || wallet.balancePaise === null || wallet.balancePaise === undefined) {
      if (balanceNode) balanceNode.textContent = '—';
      if (runwayNode) runwayNode.textContent = 'The wallet is not available yet.';
      if (ledgerRows) {
        ledgerRows.innerHTML =
          '<tr><td colspan="4" class="muted">No ledger yet — payments are not connected.</td></tr>';
      }
      return;
    }

    const balance = Number(wallet.balancePaise) || 0;

    if (balanceNode) balanceNode.textContent = F.formatPaise(balance);
    if (runwayNode) {
      const note = runway(data, balance);
      runwayNode.textContent = note || 'no spending yet this month';
    }

    if (!ledgerRows) return;
    const entries = API.ledgerList(data);
    ledgerRows.innerHTML = entries.length
      ? entries.map((entry) => {
          const amount = Number(entry.amountPaise) || 0;
          const sign = amount >= 0 ? '+' : '\u2212';
          const amountClass = amount >= 0 ? 'right mono ok' : 'right mono';
          return `<tr>
            <td class="mini">${escapeHtml(F.formatWhen(entry.at))}</td>
            <td>${escapeHtml(entry.note || entry.kind || '')}</td>
            <td class="${amountClass}">${sign}${escapeHtml(F.formatPaise(Math.abs(amount)))}</td>
            <td class="right mono">${escapeHtml(F.formatPaise(entry.balanceAfterPaise))}</td>
          </tr>`;
        }).join('')
      : '<tr><td colspan="4" class="mini">Nothing has moved yet. Top up to start.</td></tr>';
  }

  function say(message, kind) {
    const note = document.getElementById('wallet-note');
    if (!note) return;
    note.textContent = message || '';
    note.className = `note ${kind || ''}`.trim();
  }

  wireTopUp();

  API.onSignedIn((user) => {
    if (!user) {
      paint(API.EMPTY);
      say('Sign in to see your wallet.', 'warn');
      return;
    }
    say('');
    if (unsubscribe) unsubscribe();
    unsubscribe = API.watchAll(paint, (error) => say(`Could not read the wallet: ${error.message}`, 'warn'));
  });

  window.addEventListener('pagehide', () => {
    if (unsubscribe) unsubscribe();
  });
})();
