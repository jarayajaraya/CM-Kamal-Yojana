// Preferences are page-local. A fresh visit always starts in Hindi and light mode.
const root = document.documentElement;
const reading = document.querySelector('#reading');
const alternate = document.querySelector('#alternate');
const preferences = document.querySelector('.preferences');
const language = document.querySelector('#language');
const theme = document.querySelector('#theme');
const description = document.querySelector('meta[name="description"]');
const themeColor = document.querySelector('meta[name="theme-color"]');
const inEnglish = () => root.lang === 'en';
const localize = (hi, en) => inEnglish() ? en : hi;

function updateTheme(dark) {
  root.classList.toggle('dark', dark);
  document.querySelector('meta[name="color-scheme"]').content = dark ? 'dark' : 'light';
  themeColor.content = dark ? '#101824' : '#ffffff';
  theme.querySelector('span').textContent = dark
    ? localize('लाइट मोड', 'Light mode') : localize('डार्क मोड', 'Dark mode');
}
theme.addEventListener('click', () => updateTheme(!root.classList.contains('dark')));

function updateCount() {
  const total = reading.querySelectorAll('.checklist input').length;
  const checked = reading.querySelectorAll('.checklist input:checked').length;
  const counter = reading.querySelector('#documents output');
  const suffix = checked === total ? localize('चयनित', 'selected') : localize('तैयार', 'ready');
  counter.textContent = checked + ' / ' + total + ' ' + suffix;
  counter.hidden = false;
}

// Keep the same sections, checklist progress and search when switching views.
function switchLanguage() {
  const next = alternate.content;
  const boxes = next.querySelectorAll('.checklist input');
  reading.querySelectorAll('.checklist input').forEach((box,i) => boxes[i].checked = box.checked);
  const panels = next.querySelectorAll('details');
  reading.querySelectorAll('details').forEach((panel,i) => panels[i].open = panel.open);
  next.querySelector('#district').selectedIndex = reading.querySelector('#district').selectedIndex;
  next.querySelector('#locality').value = reading.querySelector('#locality').value;
  const previous = document.createDocumentFragment();
  previous.append(...reading.childNodes);
  reading.append(next);
  next.append(previous);
  root.lang = inEnglish() ? 'hi' : 'en';
  [document.title, alternate.dataset.title] = [alternate.dataset.title, document.title];
  [description.content, alternate.dataset.description] = [alternate.dataset.description, description.content];
  language.lang = inEnglish() ? 'hi' : 'en';
  language.querySelector('span').textContent = localize('English', 'हिंदी');
  updateTheme(root.classList.contains('dark'));
  activateView();
}
language.addEventListener('click', switchLanguage);
reading.addEventListener('change', e => {
  if (e.target.matches('.checklist input')) updateCount();
});

// Only the search phrase is sent to Google Maps, upon explicit submission.
reading.addEventListener('submit', e => {
  if (!e.target.matches('#csc form')) return;
  const area = reading.querySelector('#locality').value.trim().replace(/\s+/g, ' ');
  const district = reading.querySelector('#district').value;
  e.target.elements.namedItem('query').value =
    [localize('जन सेवा केंद्र', 'Jan Seva Kendra'), area, district, localize('उत्तर प्रदेश', 'Uttar Pradesh')]
      .filter(Boolean).join(' ');
});

let shortcuts, floatingShare;
function syncShare() {
  floatingShare.hidden = shortcuts.getBoundingClientRect().bottom > 0;
}
function activateView() {
  shortcuts = reading.querySelector('header nav');
  floatingShare = reading.querySelector('.float-share');
  reading.querySelector('#csc form').hidden = false;
  updateCount();
  syncShare();
}
preferences.hidden = false;
activateView();
window.addEventListener('scroll', syncShare, { passive: true });
window.addEventListener('resize', syncShare);
window.addEventListener('pageshow', e => {
  if (e.persisted) {
    if (inEnglish()) switchLanguage();
    updateTheme(false);
  }
  updateCount();
  syncShare();
});
