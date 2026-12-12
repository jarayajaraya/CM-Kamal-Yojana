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
