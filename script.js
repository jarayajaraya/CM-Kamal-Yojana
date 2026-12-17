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
  const suffix = checked === total ? localize('तैयार', 'selected') : localize('तैयार', 'ready');
  counter.textContent = checked + ' / ' + total + ' ' + suffix;
  counter.hidden = false;
}

// Removing a loaded iframe, even briefly, reloads its content. Swap the
// translated siblings around the fixed slot, keeping its ancestors attached.
function exchangeViews(next) {
  let live = reading.querySelector('[data-banner]');
  let other = next.querySelector('[data-banner]');
  if (!live || !other) {
    const previous = document.createDocumentFragment();
    previous.append(...reading.childNodes);
    reading.append(next);
    next.append(previous);
    return;
  }
  function siblings(node, direction) {
    const nodes = [];
    for (let n = node[direction]; n; n = n[direction]) nodes.push(n);
    return direction === 'previousSibling' ? nodes.reverse() : nodes;
  }
  while (live !== reading) {
    for (const [direction, place] of [['previousSibling','before'], ['nextSibling','after']]) {
      const outgoing = siblings(live, direction);
      const incoming = siblings(other, direction);
      live[place](...incoming);
      other[place](...outgoing);
    }
    live = live.parentNode;
    other = other.parentNode;
  }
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
  for (const input of reading.querySelectorAll('[data-check]')) {
    const twin=next.querySelector('[data-check="'+input.dataset.check+'"]');
    if(twin){if(input.type==='checkbox')twin.checked=input.checked;else twin.value=input.value;}
  }
  const districtChoice=reading.querySelector('#v35-district');
  if(districtChoice)next.querySelector('#v35-district').value=districtChoice.value;
  exchangeViews(next);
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
  ['booth','बूथ'], ['serial','क्रमांक','सीरियल'], ['number','no','नंबर','नम्बर','संख्या'],
  ['csc','सीएससी','केंद्र','केन्द्र'], ['help','मदद','सहायता'], ['unavailable','down','ठप','503'], ['resend','दोबारा'], ['delay','delayed','देरी','देर'], ['error','कोड','code','एरर','त्रुटि'],
  ['fraud','scam','ठगी','फर्जी','नकली'], ['submit','सबमिट','जमा'], ['edit','correction','सुधार','गलती','गलत'],

  ['otp','ओटीपी'], ['mobile','phone','मोबाइल','फोन'], ['dbt','डीबीटी'], ['address','पता','पते','एड्रेस'],
  ['proof','प्रूफ'], ['receipt','रसीद'], ['pan','पैन'], ['photo','फोटो'], ['linked','link','लिंक','जुड़ा'],
  ['sector','सेक्टर'], ['draft','ड्राफ्ट'], ['portal','पोर्टल','website','वेबसाइट','server','सर्वर'], ['passbook','पासबुक'], ['ifsc','आईएफएससी'],
  ['fee','fees','free','शुल्क','फीस','निःशुल्क'], ['epic','ईपीआईसी'], ['status','स्थिति','स्टेटस'], ['contract','संविदा'], ['outsourcing','आउटसोर्सिंग'], ['मानदेय','honorarium'],['reference','रेफरेंस'],['फॉर्म6','form6'],
  ['ration','rationcard','rashan','raashan','राशन','रासन'], ['card','कार्ड'],
  ['form','फॉर्म','फार्म','फारम'],
  ['registration','रजिस्ट्रेशन','पंजीकरण','आवेदन','application','apply','अप्लाई'], ['loan','ऋण','लोन'],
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
  .replace(/(?:form|फॉर्म|फार्म)\s*([68])/g,'form $1').replace(/\b(?:ra{1,2}sh?an|ration)\s*card/g,'ration card').replace(/राशनकार्ड/g,'राशन कार्ड');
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
  for(const btn of input.parentElement.querySelectorAll('[data-find]')){
    if(btn.dataset.find)btn.setAttribute('aria-pressed',String(cleanFAQ(btn.dataset.find)===cleanFAQ(input.value)));
    else btn.hidden=!terms.length;
  }
  const topics=reading.querySelectorAll('#faq-results > section');
  if(terms.length && !beforeSearch) beforeSearch=Array.from(topics,s=>s.querySelector('details').open);
  let count = 0;
  topics.forEach((section,i)=>{
    let matches = 0;
    for (const panel of section.querySelectorAll('[data-question]')) {
      const words=faqIndex.get(panel.dataset.question);
      panel.hidden = !terms.every(group=>group.some(term=>words.some(word=>(term==='आय'||/^\d+$/.test(term)) ? word===term : word.startsWith(term))));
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
  const button=e.target.closest('[data-find]');
  if(button){
    const input=reading.querySelector('#faq-filter');
    input.value=button.getAttribute('aria-pressed')==='true'?'':button.dataset.find;
    filterQuestions(input);
    if(!button.dataset.find)input.focus({preventScroll:true});
    return;
  }
  const link=e.target.closest('.toc a');
  if(link)openTopic(link.hash);
});
window.addEventListener('hashchange',()=>openTopic(location.hash));
reading.addEventListener('input', e=>{
  if(e.target.id==='faq-filter') filterQuestions(e.target);
});

// V35 applicant tools and privacy-safe Google Tag Manager event signals.
// GTM must route these custom events to the existing GA4 property (see setup notes).
function v35Track(name, params = {}) {
  // No answers, dates of birth, input strings, phone numbers or identifiers are sent.
  if (!/^([a-z][a-z0-9_]{0,39})$/.test(name)) return;
  if (location.protocol !== 'https:' || !['kamalyojana.org','www.kamalyojana.org'].includes(location.hostname)) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({event:name, ...params});
}
let v35Completed = false;
let v35SearchTimer;
let v35ChecklistReported = false;
const v35Lang = (hi,en) => root.lang === 'en' ? en : hi;
function v35Age() {
  const dob=reading.querySelector('[data-check="dob"]');
  if (!dob || !dob.value || !dob.validity.valid) return null;
  const [y,m,d]=dob.value.split('-').map(Number);
  if (!Number.isInteger(y)||y<1900||y>2027) return null;
  return 2027-y-((m>1||(m===1&&d>1))?1:0);
}
function v35UpdateAge() {
  const dob=reading.querySelector('[data-check="dob"]'); if (!dob) return;
  const unknown=reading.querySelector('[data-check="ageunknown"]');
  dob.disabled=unknown.checked;
  const age=unknown.checked?null:v35Age();
  reading.querySelector('#v35-age-output').textContent=age===null?'':v35Lang('1 जनवरी 2027 को Age: '+age+' साल','Age on 1 January 2027: '+age+' years');
}
function v35Result() {
  const result=reading.querySelector('.v35-result');if(!result)return;
  const inputs=Object.fromEntries([...reading.querySelectorAll('select[data-check]')].map(x=>[x.dataset.check,x.value]));
  const unknown=reading.querySelector('[data-check="ageunknown"]').checked;
  const age=unknown?null:v35Age();
  const incomplete=Object.values(inputs).includes('')||(!unknown&&age===null);
  const fail=[], verify=[], prep=[];
  const push=(arr,hi,en)=>arr.push(v35Lang(hi,en));
  if(incomplete){result.hidden=false;result.textContent=v35Lang('सभी सवालों का जवाब दें। यदि कोई जानकारी नहीं है, तो “पक्का नहीं” चुनें। Date of Birth सही भरें या “अभी नहीं पता” चुनें।','Answer every question. Choose “Not sure” if necessary, and enter a valid date of birth or select “I do not know”.');return false;}
  if(age!==null&&(age<18||age>60))push(fail,'Age 18–60 साल की सीमा के बाहर है।','Age is outside the 18–60 range.');
  if(age===null)push(verify,'Age की पुष्टि जरूरी है।','Age needs verification.');
  if(inputs.residence==='no')push(fail,'UP की निवासी महिला होना जरूरी है।','The scheme requires a woman resident in Uttar Pradesh.');
  if(inputs.residence==='unsure')push(verify,'UP Residence की पुष्टि करें।','Verify UP residence.');
  if(inputs.voter==='no')push(prep,'UP Voter Registration / Form 6 की प्रक्रिया पूरी करें।','Complete UP voter registration or the Form 6 process.');
  if(inputs.voter==='unsure')push(verify,'Voter List / Form 6 की स्थिति जांचें।','Verify voter list or Form 6 status.');
  const issues={tax:['Income Tax देने वाली महिला या पति के लिए पात्रता नियम लागू है।','The income-tax exclusion applies to the woman or husband.','ITR और actual tax liability की पुष्टि करें।','Verify ITR and actual tax liability.'],gov:['परिवार में नियमित सरकारी नौकरी पात्रता रोक सकती है।','Regular government employment in the family may exclude eligibility.','Family Definition और Job Category की पुष्टि करें।','Verify family definition and employment category.'],contract:['सरकारी विभाग में खुद Contract / Outsourcing / मानदेय पर काम करना अपात्रता का नियम है।','Personally working in government on contract, outsourcing or honorarium is an exclusion.','Appointment Category की पुष्टि करें।','Verify the appointment category.'],elected:['निर्वाचित पद वाला नियम लागू है; ग्राम पंचायत सदस्य का अपवाद है।','The elected-office exclusion applies, except Gram Panchayat members.','निर्वाचित पद की Category की पुष्टि करें।','Verify the elected-office category.'],family:['एक Family से एक महिला; पहले आवेदन की स्थिति और Family Definition की जांच करें।','One woman per family; check the previous application and scheme family definition.','Family ID और Family Definition जांचें।','Check Family ID and scheme family definition.']};
  for(const [key,labels] of Object.entries(issues)){
    if(inputs[key]==='yes')push(key==='family'?verify:fail,labels[0],labels[1]);
    if(inputs[key]==='unsure')push(verify,labels[2],labels[3]);
  }
  if(inputs.bank==='no')push(prep,'Payment के लिए अपने नाम का DBT-enabled Bank Account तैयार करें।','Prepare your own DBT-enabled bank account for payment.');
  if(inputs.bank==='unsure')push(verify,'Bank से Aadhaar Seeding और DBT की स्थिति जांचें।','Check Aadhaar seeding and DBT status with the bank.');
  const title=fail.length?v35Lang('कुछ Eligibility शर्तें पूरी नहीं दिख रही हैं','Some eligibility conditions appear unmet'):verify.length?v35Lang('Verification जरूरी है','Further verification needed'):prep.length?v35Lang('कुछ तैयारी बाकी है','Some preparation is still needed'):v35Lang('आप उपलब्ध मुख्य नियमों के अनुसार Eligible हो सकती हैं','You may be eligible under the main published rules');
  result.replaceChildren();const strong=document.createElement('strong');strong.textContent=title;result.append(strong);
  if(fail.length||verify.length||prep.length){const ul=document.createElement('ul');for(const text of [...fail,...verify,...prep]){const li=document.createElement('li');li.textContent=text;ul.append(li);}result.append(ul);}
  const p=document.createElement('p');p.textContent=v35Lang('यह केवल जानकारी के लिए है। अंतिम निर्णय सरकारी Verification से होगा। ','This is informational only. Government verification determines eligibility. ');result.append(p);
  for(const [url,label] of [['/eligibility/',v35Lang('Eligibility Rules','Eligibility rules')],['/documents/',v35Lang('Documents','Documents')],['/how-to-apply/',v35Lang('Application Guide','Application guide')]]){const a=document.createElement('a');a.href=url;a.textContent=label;p.append(a,document.createTextNode(' · '));}p.lastChild.textContent='';result.hidden=false;return true;
}
function v35District() {
  const select=reading.querySelector('#v35-district');if(!select)return;
  const link=reading.querySelector('#v35-district-link');
  link.href='/helpline/'+(select.value?'#district-'+select.value:'');
}
function v35Activate() {
  for(const e of reading.querySelectorAll('.v35-checker,.v35-district'))e.hidden=false;
  v35UpdateAge();v35District();if(v35Completed)v35Result();
}
reading.addEventListener('change',e=>{
  if(e.target.matches('[data-check]')){v35UpdateAge();v35Completed=false;const r=reading.querySelector('.v35-result');if(r)r.hidden=true;}
  if(e.target.id==='v35-district'){v35District();v35Track('district_help_select');}
  if(e.target.matches('.checklist input')){const boxes=[...reading.querySelectorAll('.checklist input')];if(boxes.length&&boxes.every(x=>x.checked)&&!v35ChecklistReported){v35ChecklistReported=true;v35Track('document_checklist_complete');}}
});
reading.addEventListener('click',e=>{
  if(e.target.closest('[data-check-run]')){const done=v35Result();if(done&&!v35Completed)v35Track('eligibility_checker_complete');v35Completed=done;return;}
  if(e.target.closest('[data-check-reset]')){for(const x of reading.querySelectorAll('[data-check]')){if(x.type==='checkbox')x.checked=false;else x.value='';}v35Completed=false;reading.querySelector('.v35-result').hidden=true;v35UpdateAge();return;}
  if(e.target.closest('#language')){v35Track('language_switch');return;}
  if(e.target.closest('[data-find]')){clearTimeout(v35SearchTimer);if(reading.querySelector('#faq-filter')?.value.trim())v35Track('faq_search');}
  const a=e.target.closest('a[href]');if(!a)return;
  const href=a.getAttribute('href');
  if(href.startsWith('tel:')){v35Track('helpline_call_click',{contact_type:a.closest('[id^=district-]')?'district':'department'});return;}
  const url=new URL(a.href,location.href);
  if(url.hostname==='cmkamal.up.gov.in'){
    if(/^\/Apply\/Aavedan\.aspx$/i.test(url.pathname))v35Track(url.searchParams.get('mode')==='anya'?'official_assisted_apply_click':'official_apply_click');
    else if(/^\/Status\.aspx$/i.test(url.pathname))v35Track('official_status_click');
    else if(url.pathname==='/')v35Track('official_portal_click');
  }
  const task=a.dataset.task;
  if(task?.startsWith('error:'))v35Track('error_help_select',{task_name:task.slice(6)});
  else if(task&&['apply','status','errors','eligibility','documents','helpline','next'].includes(task))v35Track('task_select',{task_name:task});
  if(url.origin===location.origin&&url.pathname.startsWith('/updates/'))v35Track('update_article_click');
});
reading.addEventListener('input',e=>{if(e.target.id==='faq-filter'){clearTimeout(v35SearchTimer);if(e.target.value.trim())v35SearchTimer=setTimeout(()=>v35Track('faq_search'),650);}});
// Capture a deliberate FAQ open, not automatic accordion expansion caused by search or translation.
reading.addEventListener('click',e=>{const summary=e.target.closest('summary');const panel=summary?.parentElement;if(panel?.matches('[data-question],[data-home-faq]')&&!panel.open)v35Track('faq_answer_open');});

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
  v35Activate();
  updateTheme(root.classList.contains('dark'));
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
