(() => {
  if (!['houseofjewelux.com', 'www.houseofjewelux.com'].includes(location.hostname)) return;

  const preferenceKey = 'jewelux-analytics-consent';
  const readPreference = () => {
    try { return localStorage.getItem(preferenceKey); }
    catch { return null; }
  };

  function loadAnalytics() {
    if (document.getElementById('jewelux-gtm')) return;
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

  function savePreference(value) {
    try { localStorage.setItem(preferenceKey, value); }
    catch { /* The choice still applies to the current page. */ }
    if (value === 'allowed') loadAnalytics();
    else if (document.getElementById('jewelux-gtm')) location.reload();
  }

  const preference = readPreference();
  if (preference === 'allowed') loadAnalytics();

  const panel = document.createElement('div');
  panel.className = 'analytics-preferences';
  panel.innerHTML = `
    <button type="button" class="analytics-settings" aria-expanded="false">Analytics preferences</button>
    <section class="analytics-choices" aria-label="Analytics preferences" hidden>
      <p>Allow Google Analytics and Microsoft Clarity to measure visits and interactions on our shop?</p>
      <a href="/info.html?topic=privacy">Privacy policy</a>
      <div>
        <button type="button" data-analytics-choice="allowed">Allow analytics</button>
        <button type="button" data-analytics-choice="declined">Decline</button>
      </div>
    </section>`;
  const settings = panel.querySelector('.analytics-settings');
  const choices = panel.querySelector('.analytics-choices');
  function showChoices(show) {
    choices.hidden = !show;
    settings.setAttribute('aria-expanded', String(show));
  }

  settings.addEventListener('click', () => showChoices(choices.hidden));
  for (const button of panel.querySelectorAll('[data-analytics-choice]')) {
    button.addEventListener('click', () => {
      savePreference(button.dataset.analyticsChoice);
      showChoices(false);
      settings.focus();
    });
  }
  showChoices(preference === null);
  document.body.append(panel);
})();
