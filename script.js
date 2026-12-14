// Preferences follow internal links in this tab. A fresh visit always starts in Hindi and light mode.
const root = document.documentElement;
const reading = document.querySelector('#reading');
const alternate = document.querySelector('#alternate');
const description = document.querySelector('meta[name="description"]');
const themeColor = document.querySelector('meta[name="theme-color"]');
const inEnglish = () => root.lang === 'en';
const localize = (hi, en) => inEnglish() ? en : hi;

function updateTheme(dark) {
  root.classList.toggle('dark', dark);
  document.querySelector('meta[name="color-scheme"]').content = dark ? 'dark' : 'light';
  themeColor.content = dark ? '#101824' : '#ffffff';
  reading.querySelector('#theme').setAttribute('title',dark ? localize('Light Mode','Light mode') : localize('Dark Mode','Dark mode'));
  reading.querySelector('#theme').querySelector('span').textContent = dark
    ? localize('Light Mode', 'Light mode') : localize('Dark Mode', 'Dark mode');
}


function updateCount() {
  const total = reading.querySelectorAll('.checklist input').length;
  const checked = reading.querySelectorAll('.checklist input:checked').length;
  const counter = reading.querySelector('#documents output');
  if (!counter) return;
  const suffix = checked === total ? localize('चयनित', 'selected') : localize('तैयार', 'ready');
  counter.textContent = checked + ' / ' + total + ' ' + suffix;
  counter.hidden = false;
}

// Keep the same sections, checklist progress and search when switching views.
function switchLanguage() {
  const next = alternate.content;
  // Move the single main heading to the incoming language, leaving a slot in the other view.
  const heading = reading.querySelector('h1');
  const slot = next.querySelector('[data-heading]');
  const outgoing = document.createDocumentFragment();
  outgoing.append(...heading.childNodes);
  heading.append(...slot.childNodes);
  const placeholder = slot.cloneNode(false);
  placeholder.append(outgoing);
  heading.replaceWith(placeholder);
  slot.replaceWith(heading);
  const boxes = next.querySelectorAll('.checklist input');
  reading.querySelectorAll('.checklist input').forEach((box,i) => boxes[i].checked = box.checked);
  const panels = next.querySelectorAll('details');
  reading.querySelectorAll('details').forEach((panel,i) => panels[i].open = panel.open);
  const filter = reading.querySelector('#faq-filter');
  if (filter) next.querySelector('#faq-filter').value = filter.value;
  if (next.querySelector('#district')) {
    next.querySelector('#district').selectedIndex = reading.querySelector('#district').selectedIndex;
    next.querySelector('#locality').value = reading.querySelector('#locality').value;
  }
  const previous = document.createDocumentFragment();
  previous.append(...reading.childNodes);
  reading.append(next);
  next.append(previous);
  root.lang = inEnglish() ? 'hi' : 'en';
  [document.title, alternate.dataset.title] = [alternate.dataset.title, document.title];
  [description.content, alternate.dataset.description] = [alternate.dataset.description, description.content];

  activateView();
}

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

// Use native horizontal scrolling so the same links work without motion or JS.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let frame, paused=false;
function headlines(){
  cancelAnimationFrame(frame);
  const tape=reading.querySelector('.tape'), run=tape.querySelector('.run'), button=reading.querySelector('.pause');
  tape.querySelector('.repeat')?.remove();
  button.hidden=reduced.matches;
  tape.scrollLeft=0;
  if(reduced.matches) return;
  const copy=run.cloneNode(true);
  copy.classList.add('repeat');
  copy.setAttribute('aria-hidden','true');
  copy.querySelectorAll('a').forEach(link=>link.tabIndex=-1);
  tape.append(copy);
  let pos=0, last=0, held=false;
  function state(){
    button.classList.toggle('stopped',paused);
    const label=paused ? localize('खबरें चलाएँ','Resume headlines') : localize('खबरें रोकें','Pause headlines');
    button.setAttribute('aria-label',label);
    button.title=label;
  }
  state();
  button.onclick=()=>{paused=!paused;state()};
  tape.onpointerenter=e=>{if(e.pointerType==='mouse')held=true};
  tape.onpointerleave=()=>held=false;
  tape.onpointerdown=e=>{if(e.pointerType!=='mouse'){paused=true;state()}};
  tape.onfocusin=e=>{
    if(e.target.matches('.run a'))e.target.scrollIntoView({block:'nearest',inline:'nearest'});
  };
  const width=run.getBoundingClientRect().width;
  function move(now){
    if(held||paused||tape.matches(':focus-within')||document.hidden){
      pos=tape.scrollLeft;
    }else if(last && width){
      pos=(pos+Math.min(60,now-last)*0.028)%width;
      tape.scrollLeft=pos;
    }
    last=now;
    frame=requestAnimationFrame(move);
  }
  frame=requestAnimationFrame(move);
}
reduced.addEventListener('change',headlines);
let lastWidth=innerWidth;
window.addEventListener('resize',()=>{if(lastWidth!==innerWidth){lastWidth=innerWidth;headlines()}});
function setMenu(open){
  reading.querySelector('.menu-toggle').setAttribute('aria-expanded',String(open));
  reading.querySelector('#menu').classList.toggle('open',open);
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&reading.querySelector('#menu.open')){
    setMenu(false);
    reading.querySelector('.menu-toggle').focus();
  }
});
// Pass preferences to the next internal navigation only. A reload starts fresh.
const prefKey='kamal-next-view';
reading.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(button?.id==='language'){
    switchLanguage();
    reading.querySelector('#language').focus({preventScroll:true});
  }else if(button?.id==='theme'){
    updateTheme(!root.classList.contains('dark'));
  }else if(button?.matches('.menu-toggle'))setMenu(button.getAttribute('aria-expanded')!=='true');
  else if(!e.target.closest('#menu'))setMenu(false);
  const a=e.target.closest('a');
  if(!a||a.target||a.getAttribute('href').startsWith('#')||a.origin!==location.origin||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  try {
    sessionStorage.setItem(prefKey,JSON.stringify({path:a.pathname,en:inEnglish(),dark:root.classList.contains('dark'),time:Date.now()}));
  } catch {}
});
// Build one local search index from both language views, including the hidden template.
// Aliases cover Hindi words rendered as English, transliteration and common spellings.
const faqAliases = [
  ['fee','fees','free','शुल्क','फीस','निःशुल्क'], ['epic','ईपीआईसी'], ['status','स्थिति','स्टेटस'], ['contract','संविदा'], ['outsourcing','आउटसोर्सिंग'], ['मानदेय','honorarium'],['reference','रेफरेंस'],['फॉर्म6','form6'],
  ['ration','rationcard','rashan','raashan','राशन','रासन'], ['card','कार्ड'],
  ['form','फॉर्म','फार्म','फारम'], ['apply','application','आवेदन','अप्लाई'],
  ['registration','रजिस्ट्रेशन','पंजीकरण'], ['loan','ऋण','लोन'],
  ['installment','installments','instalment','instalments','kist','किस्त','किश्त'], ['first','पहली','पहला','pehli'],
  ['second','दूसरी','दूसरा','dusri'], ['payment','भुगतान','पैसा','पैसे'],
  ['voter','वोटर','मतदाता'], ['list','लिस्ट','सूची'], ['age','उम्र','आयु'],
  ['eligibility','eligible','पात्रता','पात्र'], ['family','परिवार','parivar'],
  ['document','documents','दस्तावेज','कागज'], ['certificate','प्रमाणपत्र','प्रमाण'],
  ['domicile','residence','निवास'], ['income','आय','इनकम'], ['caste','जाति'],
  ['bank','बैंक'], ['account','खाता','खाते'], ['pension','पेंशन'],
  ['training','ट्रेनिंग','प्रशिक्षण'], ['business','बिजनेस','व्यवसाय'],
  ['aadhaar','aadhar','आधार'], ['qualification','education','पढ़ाई','शिक्षा'],
  ['deadline','last','अंतिम','आखिरी'], ['date','तारीख','तिथि'], ['marriage','married','शादी'],
  ['student','छात्रा','छात्राओं'], ['scholarship','छात्रवृत्ति'], ['interest','ब्याज'],
  ['verification','verified','सत्यापन','जांच'], ['employee','कर्मचारी'], ['tax','टैक्स','आयकर']
];
const cleanFAQ = s => s.normalize('NFD').toLowerCase().replace(/[₹,\u093c]/g,'')
  .replace(/[०-९]/g,d=>String(d.charCodeAt(0)-2406)).replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
  .replace(/(form|फॉर्म)\s*6/g,'form 6').replace(/\b(?:ra{1,2}sh?an|ration)\s*card/g,'ration card').replace(/राशनकार्ड/g,'राशन कार्ड');
const synonyms = new Map();
for(const group of faqAliases){
  const words = group.map(cleanFAQ);
  for(const word of words) synonyms.set(word,words);
}
const faqIndex = new Map();
for(const view of [reading,alternate.content]){
  for(const panel of view.querySelectorAll('[data-question]')){
    const key=panel.dataset.question;
    const words=cleanFAQ(panel.querySelector('summary').textContent+' '+panel.querySelector('p').textContent).split(' ');
    faqIndex.set(key,[...(faqIndex.get(key)||[]),...words]);
  }
}
let beforeSearch;
function filterQuestions(input) {
  const terms = cleanFAQ(input.value).split(' ').filter(Boolean).map(term=>synonyms.get(term)||[term]);
  const topics=reading.querySelectorAll('#faq-results > section');
  if(terms.length && !beforeSearch) beforeSearch=Array.from(topics,s=>s.querySelector('details').open);
  let count = 0;
  topics.forEach((section,i)=>{
    let matches = 0;
    for (const panel of section.querySelectorAll('[data-question]')) {
      const words=faqIndex.get(panel.dataset.question);
      panel.hidden = !terms.every(group=>group.some(term=>words.some(word=>term==='आय' ? word===term : word.startsWith(term))));
      if (!panel.hidden) matches++;
    }
    section.hidden = !matches;
    section.querySelector('.topic-count').textContent=matches;
    const group=section.querySelector('.topic-group');
    if(terms.length) group.open=!!matches;
    else if(beforeSearch) group.open=beforeSearch[i];
    reading.querySelectorAll('a[href="#'+section.id+'"]').forEach(link=>link.hidden = !matches);
    count += matches;
  });
  if(!terms.length) beforeSearch=undefined;
  reading.querySelector('.toc').hidden = !count;
  input.parentElement.querySelector('output').textContent = !terms.length ? '' : count
    ? count + localize(count===1?' सवाल मिला':' सवाल मिले', count===1?' result':' results')
    : localize('कोई सवाल नहीं मिला। दूसरा शब्द लिखें।','No results. Try a different word.');
}
function openTopic(hash) {
  if(!hash.startsWith('#part-'))return;
  const group=document.getElementById(hash.slice(1))?.querySelector('.topic-group');
  if(group)group.open=true;
}
reading.addEventListener('click',e=>{
  const link=e.target.closest('.toc a');
  if(link)openTopic(link.hash);
});
window.addEventListener('hashchange',()=>openTopic(location.hash));
reading.addEventListener('input', e=>{
  if(e.target.id==='faq-filter') filterQuestions(e.target);
});

function activateView() {
  const search = reading.querySelector('#faq-filter');
  if (search) {
    search.parentElement.hidden = false;
    filterQuestions(search);
  }
  for(const el of reading.querySelectorAll('.preferences,#csc form'))el.hidden=false;
  if(location.protocol==='file:'){
    reading.querySelectorAll('a[href$="/"]:not([target])').forEach(a=>a.href+='index.html');
  }
  updateCount();
  updateTheme(root.classList.contains('dark'));
  headlines();
}
root.classList.add('js');
openTopic(location.hash);
let previousView;
try{
  const pref=JSON.parse(sessionStorage.getItem(prefKey));
  sessionStorage.removeItem(prefKey);
  if(pref?.path===location.pathname && Date.now()-pref.time<30000 && performance.getEntriesByType('navigation')[0]?.type==='navigate')previousView=pref;
}catch{}
if(previousView?.en)switchLanguage();else activateView();
if(previousView?.dark)updateTheme(true);
window.addEventListener('pageshow',updateCount);
document.fonts.ready.then(headlines);
