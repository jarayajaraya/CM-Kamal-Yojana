// A normal image link still works on browsers without native dialog support.
(() => {
  if (!window.HTMLDialogElement) return;
  const view = document.createElement('dialog');
  view.id = 'portal-example';
  view.setAttribute('aria-labelledby','example-title');
  view.innerHTML = '<header><strong id="example-title"></strong><button type="button">×</button></header><img alt=""><a target="_blank" rel="noopener"></a>';
  document.body.append(view);
  const close = view.querySelector('button');
  close.onclick = () => view.close();
  view.onclick = event => { if (event.target === view) view.close(); };
  document.addEventListener('click', event => {
    const trigger = event.target.closest('.portal-shot');
    if (!trigger || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const hi = document.documentElement.lang === 'hi';
    const label = trigger.querySelector('img').alt;
    view.querySelector('strong').textContent = label;
    close.setAttribute('aria-label',hi ? 'बंद करें' : 'Close');
    const image = view.querySelector('img');
    image.alt = label;
    image.src = trigger.href;
    const link = view.querySelector('a');
    link.href = trigger.href;
    link.textContent = hi ? 'पूरी फोटो खोलें ↗' : 'Open full image ↗';
    view.showModal();
    view.scrollTop = 0;
  });
})();
