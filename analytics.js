(() => {
  const live = !document.currentScript.hasAttribute('data-preferences-only') &&
    ['houseofjewelux.com', 'www.houseofjewelux.com'].includes(location.hostname);
  const storageKey = 'jewelux-analytics-consent-v1';
  let allowed = false;
  try { allowed = localStorage.getItem(storageKey) === 'allow'; } catch {}

  function loadAnalytics() {
    if (!live || document.getElementById('jewelux-gtm')) return;
    const dataLayer = window.dataLayer = window.dataLayer || [];
    // The existing container also contains a Custom HTML advertising tag.
    dataLayer.push({
      'gtm.allowlist': ['google', 'sandboxedScripts', 'fsl'],
      'gtm.blocklist': ['html'],
    });
    function gtag() { dataLayer.push(arguments); }
    gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
    });

    window.clarity = window.clarity || function () {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const tag = document.createElement('script');
    tag.id = 'jewelux-gtm';
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-KKPS9XJN';
    document.head.append(tag);
  }

  const footer = document.querySelector('.store-footer__base');
  if (footer) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'analytics-settings analytics-settings--footer';
    button.dataset.analyticsSettings = '';
    button.textContent = 'Analytics preferences';
    footer.append(button);
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'analytics-choices';
  dialog.setAttribute('aria-labelledby', 'analytics-heading');
  dialog.innerHTML = '<h2 id="analytics-heading">Analytics preferences</h2>' +
    '<p>Optional analytics help us understand how people use the storefront. Your bag and wishlist work with either choice.</p>' +
    '<p data-analytics-state role="status"></p><form method="dialog">' +
    '<button value="off">Keep analytics off</button><button value="allow">Allow analytics</button>' +
    '<button value="cancel">Cancel</button></form>';
  document.body.append(dialog);
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-analytics-settings]')) return;
    dialog.returnValue = '';
    dialog.querySelector('[data-analytics-state]').textContent = 'Analytics are currently ' + (allowed ? 'on.' : 'off.');
    dialog.showModal();
  });
  dialog.querySelector('form').addEventListener('submit', event => {
    const choice = event.submitter?.value;
    if (!['allow', 'off'].includes(choice)) return;
    const wasAllowed = allowed;
    allowed = choice === 'allow';
    let saved = false;
    try {
      localStorage.setItem(storageKey, choice);
      saved = true;
    } catch {}
    if (allowed) loadAnalytics();
    else if (wasAllowed && live) {
      function gtag() { window.dataLayer?.push(arguments); }
      gtag('consent', 'update', { analytics_storage: 'denied' });
      window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
      if (saved) location.reload();
    }
  });
  if (allowed) loadAnalytics();
})();
