(() => {
  if (!['houseofjewelux.com', 'www.houseofjewelux.com'].includes(location.hostname)) return;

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

  loadAnalytics();
})();
