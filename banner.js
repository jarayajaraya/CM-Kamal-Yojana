// The first banner loads on page entry. Only the lower rectangle waits for scrolling.
(function installBanners() {
  const enabled = true;
  const host = location.hostname;
  const production = location.protocol === 'https:' &&
    ['kamalyojana.org','www.kamalyojana.org'].includes(host) && window.self === window.top;
  const preview = host === 'cm-kamal-yojana-hindi-2026.creamybrownie256.chatgpt.site' ||
    (['localhost','127.0.0.1'].includes(host) && new URLSearchParams(location.search).has('previewAds'));
  if (!enabled || (!production && !preview) || /^#(?:privacy|disclaimer)$/i.test(location.hash)) return;

  const used = new Set();
  const units = {wide:[728,90], mobile:[320,50], rectangle:[300,250]};
  const waitForScroll = 'IntersectionObserver' in window && new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      waitForScroll.unobserve(entry.target);
      load(entry.target);
    }
  }, {rootMargin:'180px 0px'});

  function load(slot) {
    if (slot.dataset.loaded || slot.hidden) return;
    const box = slot.querySelector('.banner-box');
    const width = slot.clientWidth;
    // Never substitute a tall rectangle for the first narrow banner.
    if (slot.dataset.banner === 'lead' && width < units.mobile[0]) {
      slot.hidden = true;
      return;
    }
    const name = slot.dataset.banner === 'rectangle' ? 'rectangle'
      : width >= units.wide[0] ? 'wide' : 'mobile';
    const [w,h] = units[name];
    if (width < w || used.has(name)) {
      slot.hidden = true;
      return;
    }
    used.add(name);
    slot.dataset.loaded = name;
    box.style.width = w + 'px';
    box.style.height = h + 'px';
    if (preview) {
      slot.classList.add('banner-preview');
      box.textContent = 'Banner preview · ' + w + ' × ' + h;
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = 'Advertisement / विज्ञापन';
    frame.width = w;
    frame.height = h;
    frame.referrerPolicy = 'strict-origin';
    // Separate globals per tag. No access to the parent page or top-level navigation.
    frame.setAttribute('sandbox','allow-scripts allow-popups');
    frame.src = '/assets/ad-unit.html?size=' + name;
    function discard() {
      window.removeEventListener('message',handleError);
      resize?.disconnect();
      slot.hidden = true;
      box.replaceChildren();
    }
    function handleError(event) {
      if (event.source === frame.contentWindow && event.data === 'banner-load-failed') discard();
    }
    const resize = 'ResizeObserver' in window ? new ResizeObserver(()=>{
      // Never refresh an impression on rotation or hide part of a creative.
      if (slot.clientWidth > 0 && slot.clientWidth < w) discard();
    }) : null;
    window.addEventListener('message',handleError);
    frame.addEventListener('error',discard,{once:true});
    box.replaceChildren(frame);
    resize?.observe(slot);
  }
  for (const slot of document.querySelectorAll('#reading [data-banner]')) {
    if (slot.dataset.banner === 'lead') {
      // Keep the caption and ad separate from application controls.
      slot.style.marginBlock = '8px 16px';
      slot.style.paddingBlock = '7px 10px';
      slot.querySelector('.banner-caption').style.marginBottom = '4px';
    }
    slot.hidden = false;
    if (slot.dataset.banner === 'rectangle' && waitForScroll && !preview) {
      if (used.has('rectangle') || slot.clientWidth < 300) {slot.hidden=true;continue;}
      waitForScroll.observe(slot);
    } else load(slot);
  }
})();
