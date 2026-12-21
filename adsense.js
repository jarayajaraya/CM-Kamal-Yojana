(function loadAdSense() {
  const siteHosts = ['kamalyojana.org', 'www.kamalyojana.org'];
  if (location.protocol !== 'https:' || !siteHosts.includes(location.hostname) || self !== top) return;
  if (/^#(?:privacy|disclaimer)$/i.test(location.hash)) return;

  const account = document.querySelector('meta[name="google-adsense-account"]');
  if (!account || document.querySelector('script[src*="adsbygoogle.js"]')) return;

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + account.content;
  document.head.append(script);
})();
