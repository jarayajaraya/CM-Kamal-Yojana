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
  reading.querySelector('#theme').setAttribute('title',dark ? localize('लाइट मोड','Light mode') : localize('डार्क मोड','Dark mode'));
  reading.querySelector('#theme').querySelector('span').textContent = dark
    ? localize('लाइट मोड', 'Light mode') : localize('डार्क मोड', 'Dark mode');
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
  const boxes = next.querySelectorAll('.checklist input');
  reading.querySelectorAll('.checklist input').forEach((box,i) => boxes[i].checked = box.checked);
  const panels = next.querySelectorAll('details');
  reading.querySelectorAll('details').forEach((panel,i) => panels[i].open = panel.open);
  if (next.querySelector('#district')) {
    next.querySelector('#district').selectedIndex = reading.querySelector('#district').selectedIndex;
    next.querySelector('#locality').value = reading.querySelector('#locality').value;
  }
  const answers=next.querySelectorAll('.checker input');
  reading.querySelectorAll('.checker input').forEach((box,i)=>answers[i].checked=box.checked);
  const showResult=Boolean(reading.querySelector('.result')?.textContent);
  const previous = document.createDocumentFragment();
  previous.append(...reading.childNodes);
  reading.append(next);
  next.append(previous);
  root.lang = inEnglish() ? 'hi' : 'en';
  [document.title, alternate.dataset.title] = [alternate.dataset.title, document.title];
  [description.content, alternate.dataset.description] = [alternate.dataset.description, description.content];

  activateView();
  if(showResult) checkEligibility();
}

reading.addEventListener('change', e => {
  if (e.target.matches('.checklist input')) updateCount();
});

// Only the search phrase is sent to Google Maps, upon explicit submission.
reading.addEventListener('submit', e => {
  if (e.target.matches('.checker')) {
    e.preventDefault();
    checkEligibility();
    return;
  }
  if (!e.target.matches('#csc form')) return;
  const area = reading.querySelector('#locality').value.trim().replace(/\s+/g, ' ');
  const district = reading.querySelector('#district').value;
  e.target.elements.namedItem('query').value =
    [localize('जन सेवा केंद्र', 'Jan Seva Kendra'), area, district, localize('उत्तर प्रदेश', 'Uttar Pradesh')]
      .filter(Boolean).join(' ');
});

// A local assessment only. No answers, identifiers or results are stored or sent.
function checkEligibility(){
  const form=reading.querySelector('.checker');
  const answers=new FormData(form);
  const result=form.querySelector('.result');
  const reasons=localize(
    ['उत्तर प्रदेश में स्थायी निवास','आयु सीमा','मतदाता सूची में नाम','नियमित सरकारी नौकरी','आयकर','एक परिवार से एक लाभार्थी'],
    ['permanent residence','age range','voter registration','regular government employment','income tax','one beneficiary per family']
  ).filter((_,i)=>answers.get('q'+i)!==(i<3?'1':'0'));
  result.classList.toggle('review',!!reasons.length);
  result.textContent=reasons.length
    ?localize('इन जवाबों के आधार पर पात्रता में बाधा हो सकती है। केंद्र से इन शर्तों की पुष्टि करें — ','These answers suggest a possible exclusion. Check these conditions with the centre — ')+reasons.join(', ')
    :localize('घोषित नियमों के अनुसार आप योजना के लिए संभावित रूप से पात्र हैं। यह सरकारी मंजूरी नहीं है।','Your answers suggest you may be eligible under the announced rules. This does not guarantee approval.');
}
for(const event of ['change','reset'])reading.addEventListener(event,e=>{
  if(e.target.closest('.checker'))reading.querySelector('.result').textContent='';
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
function activateView() {
  for(const el of reading.querySelectorAll('.preferences,#csc form,.checker'))el.hidden=false;
  if(location.protocol==='file:'){
    reading.querySelectorAll('a[href$="/"]:not([target])').forEach(a=>a.href+='index.html');
  }
  updateCount();
  updateTheme(root.classList.contains('dark'));
  headlines();
}
root.classList.add('js');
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
