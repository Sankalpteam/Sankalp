window.initMenuUsage = function () {
  const percentNode = document.getElementById('usagePercent');
  const resetNode = document.getElementById('usageReset');
  const barNode = document.getElementById('usageBar');
  const planNode = document.getElementById('usagePlan');
  const status = document.getElementById('usageStatus');
  const plansNode = document.getElementById('usagePlans');

  // Five hours. The window the product promises, in one place, so the countdown and the copy on the
  // page cannot drift apart.
  const WINDOW_SECONDS = 5 * 60 * 60;

  function setStatus(text, kind) {
    if (!status) return;
    status.textContent = text || '';
    status.className = kind ? 'usage-status is-' + kind : 'usage-status';
  }

  function remaining(until) {
    const seconds = Math.max(0, Math.floor(until - Date.now() / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const parts = [];
    if (hours) parts.push(hours + 'h');
    parts.push(minutes + 'm');
    return parts.join(' ');
  }

  function paint(data) {
    const used = Number(data.used) || 0;
    const limit = Number(data.limit) || 0;

    // A share, not a score. "25 of 50" invites the question of whether fifty is a lot; a percentage
    // answers the only thing a person wants to know - how much of this window is gone.
    const share = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

    if (percentNode) percentNode.textContent = String(share);
    if (planNode) planNode.textContent = String(data.plan || 'Free');

    if (barNode) {
      barNode.style.width = share + '%';
      barNode.classList.toggle('is-full', limit > 0 && used >= limit);
    }

    if (resetNode) {
      resetNode.textContent = data.resetAt
        ? 'Resets in ' + remaining(Number(data.resetAt))
        : 'Resets every five hours';
    }
  }

  function paintPlans(plans) {
    if (!plansNode) return;
    if (!plans || !plans.length) {
      plansNode.innerHTML = '<p class="usage-empty">Plans are not published yet.</p>';
      return;
    }
    plansNode.innerHTML = plans
      .map(function (plan) {
        const current = plan.current ? ' is-current' : '';
        return (
          '<article class="usage-plan' + current + '">' +
          '<h3>' + escapeHtml(plan.name) + '</h3>' +
          '<p class="usage-plan-price">' + escapeHtml(plan.price) + '</p>' +
          '<p class="usage-plan-limit">' + escapeHtml(plan.limit) + '</p>' +
          (plan.current ? '<p class="usage-plan-tag">Your plan</p>' : '') +
          '</article>'
        );
      })
      .join('');
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }

  async function load() {
    setStatus('Loading…');

    try {
      const base = String(window.SANKALP_BACKEND || '').replace(/\/$/, '');

      // The signed-in user's own token, from the same Firebase session every other request uses.
      // Asking a helper that does not exist gave no token at all, so the request went out
      // unauthenticated and the screen said "Failed to fetch" without saying why.
      const user = window.SankalpVibeFirebase?.auth?.currentUser;
      if (!user) {
        throw new Error('Please sign in to see your usage.');
      }

      const token = await user.getIdToken();

      const response = await fetch(base + '/api/usage/limits', {
        headers: { Authorization: 'Bearer ' + token },
      });

      if (!response.ok) {
        throw new Error('Usage could not be read just now.');
      }

      const body = await response.json();
      paint(body);
      paintPlans(body.plans || []);
      setStatus('');
    } catch (error) {
      // Nothing invented: an empty bar with a zero would read as "you have used nothing", which is
      // a different statement from "we could not ask".
      setStatus(error && error.message ? error.message : 'Usage could not be read just now.', 'warn');
      if (percentNode) percentNode.textContent = '—';
      if (resetNode) resetNode.textContent = '';
    }
  }

  void load();
  return true;
};
