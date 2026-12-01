/* Queue events immediately so a quick inquiry can be attributed while the page paints. */
(function () {
  const destination = 'AW-18363514208';
  const pixel = '318783333970508';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  function fbq() {
    if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
    else fbq.queue.push(arguments);
  }
  window.fbq = window._fbq = fbq;
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';

  function declined() { return /(?:^|;\s*)cookie_consent=denied(?:;|$)/.test(document.cookie); }
  if (declined()) {
    gtag('consent', 'default', {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', analytics_storage:'denied'});
    fbq('consent', 'revoke');
  }
  gtag('js', new Date());
  gtag('config', destination);
  fbq('init', pixel);
  fbq('track', 'PageView');

  function loadTags() {
    if (declined()) return;
    for (const src of ['https://www.googletagmanager.com/gtag/js?id=' + destination, 'https://connect.facebook.net/en_US/fbevents.js']) {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      document.head.appendChild(script);
    }
  }
  function schedule() {
    if ('requestIdleCallback' in window) requestIdleCallback(loadTags, {timeout:1000});
    else setTimeout(loadTags, 0);
  }
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, {once:true});
})();
