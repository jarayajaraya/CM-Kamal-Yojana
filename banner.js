// Page selection is defined in build.mjs. This script runs after script.js.
(function bannerAds() {
  // Set to false to stop every Adsterra request without touching Google tags.
  const enabled = true;
  const slot = document.querySelector('#reading [data-banner]');
  if (!enabled || !slot) return;

  const live = location.protocol === 'https:' &&
    ['kamalyojana.org', 'www.kamalyojana.org'].includes(location.hostname) &&
    window.self === window.top;
  const preview = location.hostname === 'cm-kamal-yojana-hindi-2026.creamybrownie256.chatgpt.site' ||
    (['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('previewAds'));
  if (!live && !preview) return;
  if (/^#(?:privacy|disclaimer)$/i.test(location.hash)) return;

  // These are the three supplied synchronous snippets. Only the selected one
  // becomes a document. Do not run multiple atOptions assignments in one window.
  const rectangle = {width:300, height:250, code:`<script>
  atOptions = {
    'key' : 'c732c835f616ff636f9d12364ae2718c',
    'format' : 'iframe',
    'height' : 250,
    'width' : 300,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bicea.org/22/c732c835f616ff636f9d12364ae2718c"></script>`};
  const mobile = {width:320, height:50, code:`<script>
  atOptions = {
    'key' : '60f7b1711b1a733d2b6d654af496d096',
    'format' : 'iframe',
    'height' : 50,
    'width' : 320,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bicea.org/22/60f7b1711b1a733d2b6d654af496d096"></script>`};
  const leaderboard = {width:728, height:90, code:`<script>
  atOptions = {
    'key' : '7372a32b9d78d0d3208d03867db8da70',
    'format' : 'iframe',
    'height' : 90,
    'width' : 728,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bicea.org/22/7372a32b9d78d0d3208d03867db8da70"></script>`};

  const box = slot.querySelector('.banner-box');
  let unit, requested = false, observer, sizes;
  function stop() {
    observer?.disconnect();
    sizes?.disconnect();
    slot.hidden = true;
    box.replaceChildren();
  }
  function measure() {
    const width = slot.clientWidth;
    if (requested) {
      // Never refresh an impression on rotation or resize.
      if (width < unit.width) stop();
      return;
    }
    unit = width >= 728 ? leaderboard :
      width >= 540 ? rectangle : width >= 320 ? mobile : width >= 300 ? rectangle : null;
    slot.classList.toggle('too-narrow', !unit);
    if (!unit) return;
    box.style.width = unit.width + 'px';
    box.style.height = unit.height + 'px';
    if (preview) box.textContent = 'Banner preview · ' + unit.width + ' × ' + unit.height;
  }
  function load() {
    if (requested || !live || !unit || slot.hidden || slot.clientWidth < unit.width) return;
    requested = true;
    observer?.disconnect();
    const frame = document.createElement('iframe');
    frame.title = 'Advertisement / विज्ञापन';
    frame.width = unit.width;
    frame.height = unit.height;
    frame.referrerPolicy = 'strict-origin';
    // Isolate the synchronous tag from the site's DOM and top-level navigation.
    // A standard banner can open a destination in a separate tab on click.
    frame.setAttribute('sandbox', 'allow-scripts allow-popups');
    frame.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="strict-origin"><style>html,body{margin:0;padding:0;overflow:hidden}iframe{border:0;display:block}</style></head><body>' +
      unit.code + '</body></html>';
    box.replaceChildren(frame);
  }
  slot.hidden = false;
  if (preview) slot.classList.add('banner-preview');
  measure();
  if ('ResizeObserver' in window) {
    sizes = new ResizeObserver(measure);
    sizes.observe(slot);
  } else window.addEventListener('resize', measure);
  if (live) {
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) load();
      }, {rootMargin:'180px 0px'});
      observer.observe(box);
    } else load();
  }
})();
