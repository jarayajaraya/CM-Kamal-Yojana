// Keep checks on this page only. No account, storage or network requests.
const list = document.querySelector('.checklist');
const counter = document.querySelector('#documents output');
function updateCount() {
  const total = list.querySelectorAll('input').length;
  const checked = list.querySelectorAll('input:checked').length;
  counter.textContent = checked + ' / ' + total + (checked === total ? ' चयनित' : ' तैयार');
  counter.hidden = false;
}
list.addEventListener('change', updateCount);
window.addEventListener('pageshow', updateCount);
updateCount();

// The compact sharing link only appears once the navigation has scrolled away.
const shortcuts = document.querySelector('header nav');
const floatingShare = document.querySelector('.float-share');
function syncShare() {
  floatingShare.hidden = shortcuts.getBoundingClientRect().bottom > 0;
}
window.addEventListener('scroll', syncShare, { passive: true });
window.addEventListener('resize', syncShare);
window.addEventListener('pageshow', syncShare);
syncShare();
// Only the search phrase is sent to Google Maps, upon explicit submission.
const finder = document.querySelector('#csc form');
const district = document.querySelector('#district');
const locality = document.querySelector('#locality');
finder.addEventListener('submit', () => {
  const area = locality.value.trim().replace(/\s+/g, ' ');
  finder.elements.namedItem('query').value =
    ['जन सेवा केंद्र', area, district.value, 'उत्तर प्रदेश'].filter(Boolean).join(' ');
});
finder.hidden = false;
