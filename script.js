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

// Show one share action at a time, including when entering via a section link.
const topShare = document.querySelector('.share');
const floatingShare = document.querySelector('.float-share');
function syncShare() {
  floatingShare.hidden = topShare.getBoundingClientRect().bottom > 0;
}
window.addEventListener('scroll', syncShare, { passive: true });
window.addEventListener('resize', syncShare);
window.addEventListener('pageshow', syncShare);
syncShare();
