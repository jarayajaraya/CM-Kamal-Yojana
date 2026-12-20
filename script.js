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
  const bar=reading.querySelector('.doc-tools progress');
  if(bar){bar.max=total;bar.value=checked;}
}

// Swap translated siblings, keeping the live banner frames and their ancestors
// connected. Moving an iframe between documents would request the ad again.
function exchangeViews(next) {
  function partition(node) {
    const anchors = [], gaps = [[]];
    for (const child of node.childNodes) {
      if (child.nodeType === 1 && (child.matches('[data-banner]') || child.querySelector('[data-banner]'))) {
        anchors.push(child);
        gaps.push([]);
      } else gaps[gaps.length-1].push(child);
    }
    return {anchors,gaps};
  }
  function swap(live, other) {
    const a=partition(live), b=partition(other);
    if (a.anchors.length!==b.anchors.length) throw new Error('Banner placements differ between languages');
    for(let i=0;i<a.gaps.length;i++){
      const here=a.anchors[i], there=b.anchors[i];
      for(const child of a.gaps[i])other.insertBefore(child,there||null);
      for(const child of b.gaps[i])live.insertBefore(child,here||null);
      if(here && !here.matches('[data-banner]'))swap(here,there);
    }
  }
  swap(reading,next);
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

  const fixedPanels=view=>[...view.querySelectorAll('details')].filter(panel=>!panel.closest('.ranked,.visited'));
  const panels=fixedPanels(next);
  fixedPanels(reading).forEach((panel,i)=>{if(panels[i])panels[i].open=panel.open;});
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
  ['reset','रीसेट','रिसेट','restart'], ['connection','कनेक्शन'],
  ['esign','ईसाइन','ईसाईन','इलेक्ट्रॉनिक हस्ताक्षर'], ['temporary','अस्थायी'],
  ['captcha','capcha','कैप्चा','कैपचा','कॅप्चा'], ['save','saved','सेव'],
  ['download','डाउनलोड','print','प्रिंट'], ['data','डेटा','डाटा','details','जानकारी'],
  ['mismatch','matching','match','same','समान'], ['stuck','अटक','अटका','अटकी','atka','atak'],
  ['husband','पति','pati','husbands'], ['beneficiary','लाभार्थी','लाभार्थियों','beneficiaries'],
  ['transgender','trans','ट्रांसजेंडर','किन्नर','kinnar'],['budget','बजट','अनुपूरक'],
  ['helper','assisted','सहायक'],['closed','band','बंद','shutdown','close'],

  ['lost','kho','खो','खोया','गुम','missing','forgot','bhul','खोए'],['reject','rejected','rejection','रिजेक्ट','अस्वीकृत'],
  ['expired','expire','एक्सपायर'],['pending','पेंडिंग','लंबित','lambit'],['approved','approve','मंजूर','स्वीकृत'],['failed','fail','फेल'],
  ['helpline','हेल्पलाइन','contact','संपर्क','shikayat','complaint','शिकायत'],['invalid','इनवैलिड'],['check','चेक'],
  ['booth','बूथ'], ['serial','क्रमांक','सीरियल'], ['number','no','nambar','numbar','नंबर','नम्बर','संख्या'],
  ['csc','सीएससी','केंद्र','केन्द्र'], ['help','मदद','सहायता'], ['down','unavailable','ठप','503'], ['resend','दोबारा'], ['delay','delayed','देरी','देर'], ['error','कोड','code','एरर','त्रुटि','truti','truite','त्रुटी'],
  ['fraud','scam','ठगी','फर्जी','नकली'], ['submit','सबमिट','जमा','sambite','submitted'], ['edit','correction','सुधार','गलती','गलत'],

  ['otp','ओटीपी'], ['mobile','phone','मोबाइल','फोन'], ['dbt','डीबीटी'], ['address','पता','पते','एड्रेस'],
  ['proof','प्रूफ'], ['receipt','रसीद'], ['pan','पैन'], ['photo','फोटो'], ['linked','link','लिंक','जुड़ा'],
  ['sector','सेक्टर'], ['draft','ड्राफ्ट'], ['portal','पोर्टल','website','वेबसाइट','server','सर्वर'], ['passbook','पासबुक'], ['ifsc','आईएफएससी'],
  ['fee','fees','free','शुल्क','फीस','निःशुल्क'], ['epic','ईपीआईसी'], ['status','स्थिति','स्टेटस'], ['contract','संविदा'], ['outsourcing','आउटसोर्सिंग'], ['मानदेय','honorarium'],['reference','रेफरेंस'],['फॉर्म6','form6'],
  ['ration','rationcard','rashan','raashan','राशन','रासन'], ['card','कार्ड'],
  ['form','फॉर्म','फार्म','फारम'],
  ['registration','avedan','aavedan','रजिस्ट्रेशन','पंजीकरण','आवेदन','application','apply','अप्लाई'], ['loan','ऋण','लोन'],
  ['installment','kisht','installments','instalment','instalments','kist','किस्त','किश्त'], ['first','पहली','पहला','pehli'],
  ['second','दूसरी','दूसरा','dusri'], ['payment','paisa','paise','pese','rupaye','रुपये','भुगतान','पैसा','पैसे'],
  ['voter','वोटर','मतदाता'], ['list','लिस्ट','सूची'], ['age','उम्र','आयु'],
  ['eligibility','eligible','पात्रता','पात्र'], ['family','परिवार','parivar'],
  ['document','documents','दस्तावेज','कागज'], ['certificate','प्रमाणपत्र','प्रमाण'],
  ['domicile','residence','निवास'], ['income','आय','इनकम'], ['caste','जाति'],
  ['bank','बैंक'], ['account','खाता','खाते'], ['pension','पेंशन'],
  ['training','ट्रेनिंग','प्रशिक्षण'], ['business','बिजनेस','व्यवसाय'],
  ['aadhaar','aadhar','आधार'], ['qualification','education','पढ़ाई','शिक्षा'],
  ['deadline','last','lastdate','अंतिम','आखिरी'], ['date','तारीख','तिथि'], ['marriage','married','शादी'],
  ['student','छात्रा','छात्राओं'], ['scholarship','छात्रवृत्ति'], ['interest','ब्याज'],
  ['verification','verify','verified','सत्यापन','जांच','सत्यापित','stapit','satyapit'], ['employee','कर्मचारी'], ['tax','टैक्स','आयकर']
];
const cleanFAQ = s => s.normalize('NFD').toLowerCase().replace(/[₹,\u093c]/g,'')
  .replace(/[०-९]/g,d=>String(d.charCodeAt(0)-2406)).replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
  .replace(/\b(?:e sign|esing)\b/g,'esign').replace(/ई साइन/g,'ईसाइन')
  .replace(/(?:form|फॉर्म|फार्म)\s*([68])/g,'form $1').replace(/\b(?:ra{1,2}sh?an|ration)\s*card/g,'ration card').replace(/राशनकार्ड/g,'राशन कार्ड');
const synonyms = new Map();
for(const group of faqAliases){
  const words = group.map(cleanFAQ);
  for(const word of words) synonyms.set(word,words);
}
// Reuse the published bilingual FAQ. Fetch it only when someone uses Home search.
const catalog = new Map();
const ignored = new Set(cleanFAQ('a an and the for i my is to in of what why how when do can will did does me it get has have was cm kamal yojana scheme se ka kya kab ko ki milega milegi milenge kabtak kyun kyu kaise kare karu hai h nahi nhi aa aaya aya rha raha rahi rahi aayega ayega aaegi aayegi aae ab हुआ है हैं क्या या की का के कैसे में मैं कब से को तो भी नहीं हुआ हो रही रहा आ आया आएगा आयेगा आएगी आएंगे आएंगे मिलेंगे मिलेगी मिलेगा करूं करें पर क्यों और मेरा').split(' '));
const termsFor = text => [...new Set(cleanFAQ(text).split(' ').filter(w=>w && !ignored.has(w)).map(w=>synonyms.get(w)?.[0]||w))];
function indexQuestions(hi,en) {
  const english=new Map([...en.querySelectorAll('[data-question]')].map(q=>[q.dataset.question,q]));
  for(const q of hi.querySelectorAll('[data-question]')){
    const id=q.dataset.question, twin=english.get(id);
    if(!twin)continue;
    const title=panel=>panel.querySelector('summary').textContent.trim().replace(/\s+/g,' ');
    const titles=[title(q),title(twin)];
    catalog.set(id,{panels:[q,twin],titles,topic:q.closest('section').id,
      keywords:termsFor(titles.join(' ')),body:termsFor(q.querySelector('p').textContent+' '+twin.querySelector('p').textContent)});
  }
}
if(alternate)indexQuestions(reading,alternate.content);
let loading;
function ensureCatalog(){
  if(catalog.size)return Promise.resolve();
  if(!loading)loading=fetch('/faq/').then(async r=>{
    if(!r.ok)throw Error('FAQ unavailable');
    const fragment=document.createElement('template');
    fragment.innerHTML=await r.text();
    const doc=fragment.content;
    indexQuestions(doc.querySelector('#reading'),doc.querySelector('#alternate').content);
    if(!catalog.size)throw Error('Missing FAQ');
  }).finally(()=>{loading=null;});
  return loading;
}
// Pin very specific intents before matching question titles, then answer text.
function rankQuestions(query){
  const words=termsFor(query), has=(...keys)=>keys.every(key=>words.includes(key));
  const prefer=[];
  if(has('address','verification') || has('पते','verification') || has('पता','verification'))prefer.push('134');
  else if(has('dob') || has('01') || has('जन्मतिथि') || has('birth'))prefer.push(has('voter')?'115':'135');
  else if(has('निलंबित') || has('suspended'))prefer.push('137');
  else if(has('draft','reset') || has('ekyc','otp','without') || has('ekyc','बिना'))prefer.push('136');
  else if(has('connection','reset'))prefer.push('128');
  else if(has('reset') || has('otp','beginning') || has('otp','पहले','पेज'))prefer.push('127','128');
  else if(has('esign'))prefer.push('129');
  else if(has('draft','verification'))prefer.push('132','62');
  else if(has('draft','error') || has('data','save') || has('draft','save'))prefer.push('133','62','132');
  else if(has('draft'))prefer.push('133','132','62');
  else if(has('captcha'))prefer.push('86');
  else if(has('mobile','mismatch') || has('number','mismatch') || has('mobile','error','number'))prefer.push('94');
  else if(has('download') && !has('aadhaar') && !has('voter'))prefer.push('130','75');
  else if(has('aadhaar','data') && !has('invalid'))prefer.push('131','85');
  else if(has('1076')||words.length<=2&&words.some(w=>['amethi','अमेठी','mathura','मथुरा','sambhal','संभल','jaunpur','जौनपुर','kanpur','कानपुर'].includes(w)))prefer.push('120');
  else if(has('22','lakh')||has('22','लाख')||words.some(w=>['total','कितने','कुल','kitne'].includes(w))&&words.some(w=>['registration','registrations','applications','form','फॉर्म'].includes(w)))prefer.push('125');
  else if(has('husband','account')||has('husband','bank'))prefer.push('98');
  else if(has('beneficiary','list'))prefer.push('51');
  else if(has('fraud')||has('1930')||has('upi','pin'))prefer.push('79');
  else if(has('transgender'))prefer.push('12');
  else if(has('budget')||has('60325')||has('60000'))prefer.push('39');
  else if(has('helper'))prefer.push('56');
  else if(has('closed')&&!has('mobile'))prefer.push('64');
  else if(has('953'))prefer.push('73');
  else if(has('111'))prefer.push('74');
  else if(has('504'))prefer.push('124');
  else if(has('down')||has('portal','error')||has('submit','stuck')||has('submit','error')||has('final','submit')||has('form','submit')&&words.length<=3)prefer.push('64','75');
  else if(has('aadhaar','verification','stuck'))prefer.push('85','131');
  else if(has('otp'))prefer.push(has('expired')?'83':'59');
  else if(has('aadhaar','invalid'))prefer.push('81');
  else if(has('voter','verification'))prefer.push('82');
  else if(has('reject'))prefer.push('123','125');
  else if(has('number','lost')&&!has('voter')&&!has('mobile')&&!has('aadhaar'))prefer.push('75');
  else if(has('form','6')&&words.length===2)prefer.push('43','118');
  else if(has('dbt','failed'))prefer.push('55');
  else if(has('installment','second'))prefer.push('15');
  else if(has('approved')||has('payment','pending'))prefer.push('103');
  else if(has('pending'))prefer.push('125');
  else if(has('status')&&words.every(w=>['status','registration','form','check'].includes(w)))prefer.push('51','125','75');
  else if(has('deadline'))prefer.push('13');
  else if(has('helpline'))prefer.push('120');
  else if(has('ration'))prefer.push('4');
  else if(has('payment')&&has('status'))prefer.push('103','14');
  else if((has('payment')||has('installment')||has('10000'))&&words.every(w=>['payment','10000','installment','first','bank','account','aayenge','aayegi','credited'].includes(w)))prefer.push('14','103');
  else if(has('registration','number'))prefer.push('75','51');
  if(!words.length)return [];
  const hits=[];
  for(const [id,entry] of catalog){
    let score=0,count=0;
    for(const w of words){
      const prefix=x=>w.length>=3 && !/^\d+$/.test(w) && x.startsWith(w);
      const pts=entry.keywords.includes(w)?10:entry.keywords.some(prefix)?6:entry.body.includes(w)?2:entry.body.some(prefix)?1:0;
      if(pts){count++;score+=pts;}
    }
    if(prefer.includes(id))score+=1000-prefer.indexOf(id)*100;
    else if(count<Math.ceil(words.length*.8))continue;
    hits.push({id,score});
  }
  return hits.sort((a,b)=>b.score-a.score).map(hit=>hit.id);
}
function make(tag,cls,text){
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text)n.textContent=text;
  return n;
}
function action(label,key){
  const el=make('button','',label);el.type='button';el.dataset.action=key;return el;
}
function faqLink(id){
  const a=make('a','',catalog.get(id).titles[+inEnglish()]);
  a.href=(reading.querySelector('#faq-results')?'':'/faq/')+'#question-'+id;
  return a;
}
const historyKey='kamal-recent-questions';
function recentIds(){
  try{return (JSON.parse(sessionStorage.getItem(historyKey))||[]).filter(id=>/^\d+$/.test(id)).slice(0,4);}catch{return [];}
}
function recentList(){
  const box=reading.querySelector('.visited');if(!box)return;
  const ids=recentIds().filter(id=>catalog.has(id));
  box.hidden=!ids.length;
  if(!ids.length)return;
  const summary=make('summary','',localize('हाल में देखे सवाल','Recently viewed questions'));
  box.replaceChildren(summary,...ids.map(faqLink),action(localize('सूची हटाएँ','Clear list'),'clear'));
}
function remember(id){
  try{sessionStorage.setItem(historyKey,JSON.stringify([id,...recentIds().filter(i=>i!==id)].slice(0,4)));}catch{}
  recentList();
}
const relatedSets=['134 127 133','135 131 115','136 132 85','137 129 51','133 132 62 129','127 128 87','130 75 51','131 85 81','14 103 55 68 104 99 100 15 97','125 51 123 75 78 62 20','59 83 73 74 67 85','64 124 86 87 80 94','82 114 43 118 61 117 77','3 4 5 44 45 76','13 2 1 42 119 120'];
function relatedIds(id){
  const group=relatedSets.map(g=>g.split(' ')).find(g=>g.includes(id));
  return (group||[...catalog.keys()].filter(key=>catalog.get(key).topic===catalog.get(id)?.topic))
    .filter(k=>k!==id && catalog.has(k)).slice(0,2);
}
const votes=new Map();
function toolsFor(panel){
  if(panel.querySelector('.answer-tools'))return;
  const id=panel.dataset.question||panel.dataset.homeFaq;
  const tools=make('div','answer-tools');
  const share=make('a','',localize('WhatsApp पर भेजें','Share via WhatsApp'));
  share.href='https://wa.me/?text='+encodeURIComponent(panel.querySelector('summary').textContent.trim()+'\nhttps://kamalyojana.org/faq/#question-'+id);
  share.rel='noopener noreferrer';share.target='_blank';
  share.onclick=()=>v35Track('faq_share',{question_id:id});
  const vote=make('div','rate');vote.setAttribute('aria-live','polite');
  if(votes.has(id))vote.textContent=localize('आपकी राय के लिए धन्यवाद।','Thanks for your feedback.');
  else vote.append(localize('जवाब काम आया?','Was this helpful?'),action(localize('हाँ','Yes'),'yes'),action(localize('नहीं','No'),'no'));
  tools.append(share,vote);
  if(catalog.has(id)){
    const related=make('div','similar');
    related.append(make('strong','',localize('ये भी देखें','Related questions')),...relatedIds(id).map(faqLink));
    tools.append(related);
  }
  panel.append(tools);
}
function activateAnswer(panel){
  const id=panel.dataset.question||panel.dataset.homeFaq;
  toolsFor(panel);remember(id);
  v35Track('faq_answer_open',{question_id:id,question_topic:catalog.get(id)?.topic||'home'});
  if(!catalog.size)ensureCatalog().then(()=>{
    if(!panel.isConnected)return;
    const links=make('div','similar');
    links.append(make('strong','',localize('ये भी देखें','Related questions')),...relatedIds(id).map(faqLink));
    panel.querySelector('.answer-tools')?.append(links);recentList();
  }).catch(()=>{});
}
function searchInit(){
  const input=reading.querySelector('#faq-filter');if(!input)return;
  const field=input.closest('.faq-search,.find-box');
  field.hidden=false;
  if(!reading.querySelector('#matches')){
    const list=make('div','questions ranked');list.id='matches';list.hidden=true;
    const recent=make('details','visited');recent.hidden=true;
    field.after(list,recent);
    input.setAttribute('aria-controls','matches');input.maxLength=100;
    field.querySelectorAll('[data-find]').forEach(b=>b.setAttribute('aria-controls','matches'));
    if(!field.querySelector('[data-find=""]')){
      const clear=action(localize('हटाएँ','Clear'),'reset');clear.dataset.find='';clear.hidden=true;
      field.querySelector('.quick').append(clear);
    }
  }
  if(recentIds().length)ensureCatalog().then(recentList).catch(()=>{});
  else recentList();
  filterQuestions(input,false);
}
function showSearch(input,on){
  const matches=reading.querySelector('#matches');
  matches.hidden=!on;
  const full=reading.querySelector('#faq-results');
  if(full)full.closest('.columns').hidden=on;
  if(!on){
    input.closest('.faq-search,.find-box').querySelector('output').textContent='';
    matches.replaceChildren();
  }
  return matches;
}
let searchRun=0, searchTimer;
async function filterQuestions(input,track=true){
  const run=++searchRun, query=input.value.trim(), field=input.closest('.faq-search,.find-box');
  clearTimeout(searchTimer);
  for(const b of field.querySelectorAll('[data-find]')){
    if(!b.dataset.find)b.hidden=!query;
    else b.setAttribute('aria-pressed',String(cleanFAQ(query)===cleanFAQ(b.dataset.find)));
  }

  const list=showSearch(input,!!query);
  if(!query)return;
  const output=field.querySelector('output');
  list.replaceChildren();
  if(!catalog.size)output.textContent=localize('सवाल खोज रहे हैं…','Searching…');
  try{await ensureCatalog();}catch{
    if(run!==searchRun||!input.isConnected)return;
    output.textContent=localize('Search लोड नहीं हो पाया।','Search could not load.');
    const a=make('a','',localize('सभी सवाल खोलें','Open all questions'));a.href='/faq/';list.append(a);return;
  }
  if(run!==searchRun||!input.isConnected)return;
  const hits=rankQuestions(query);
  if(track)searchTimer=setTimeout(()=>{
    v35Track('faq_search',{result_count:hits.length});
    if(!hits.length)v35Track('faq_no_results');
  },700);
  if(!hits.length){
    output.textContent=localize('जवाब नहीं मिला। छोटा शब्द लिखें या नीचे चुनें।','Try a shorter phrase or choose a topic below.');
    list.append(...['59','75','14','120'].filter(id=>catalog.has(id)).map(faqLink));
    return;
  }
  output.textContent=hits.length+localize(' सवाल मिले',hits.length===1?' match':' matches');
  let pos=0;
  function more(){
    list.querySelector('[data-more]')?.remove();
    const to=Math.min(pos+5,hits.length);
    for(;pos<to;pos++){
      const panel=catalog.get(hits[pos]).panels[+inEnglish()].cloneNode(true);
      panel.removeAttribute('id');panel.open=false;panel.querySelector('.answer-tools')?.remove();
      list.append(panel);
    }
    if(pos<hits.length){
      const btn=action(localize('और सवाल देखें','Show more questions'),'more');
      btn.dataset.more='';btn.onclick=()=>{const first=pos;more();list.children[first].querySelector('summary').focus();};list.append(btn);
    }
  }
  more();
}
function openTopic(hash){
  if(hash.startsWith('#part-')){
    const group=document.getElementById(hash.slice(1))?.querySelector('.topic-group');
    if(group)group.open=true;
  }
  if(!/^#question-\d+$/.test(hash))return;
  const panel=document.getElementById(hash.slice(1));if(!panel)return;
  const input=reading.querySelector('#faq-filter');
  if(input.value){input.value='';filterQuestions(input,false);}
  panel.closest('.topic-group').open=true;
  panel.open=true;activateAnswer(panel);
  requestAnimationFrame(()=>{panel.scrollIntoView({block:'start'});panel.querySelector('summary').focus({preventScroll:true});});
}
reading.addEventListener('click',e=>{
  const chip=e.target.closest('[data-find]');
  if(chip){
    const input=reading.querySelector('#faq-filter');
    input.value=chip.getAttribute('aria-pressed')==='true'?'':chip.dataset.find;
    filterQuestions(input);if(!chip.dataset.find)input.focus({preventScroll:true});
    return;
  }
  const btn=e.target.closest('[data-action]');
  const panel=e.target.closest('[data-question],[data-home-faq]');
  if(btn?.dataset.action==='clear'){
    try{sessionStorage.removeItem(historyKey);}catch{}
    recentList();
  }
  if(panel&&btn){
    const id=panel.dataset.question||panel.dataset.homeFaq;
    if(['yes','no'].includes(btn.dataset.action)){
      if(!votes.has(id))v35Track('faq_feedback',{question_id:id,helpful:btn.dataset.action});
      votes.set(id,btn.dataset.action);
      for(const vote of reading.querySelectorAll('[data-question="'+id+'"] .rate,[data-home-faq="'+id+'"] .rate')){
        vote.textContent=localize('आपकी राय के लिए धन्यवाद।','Thanks for your feedback.');
        if(btn.dataset.action==='no'){
          const a=make('a','',localize('मदद खोजें','Get help'));a.href='/helpline/';vote.append(a);
        }
      }
    }
  }
  const a=e.target.closest('a');
  if(a?.getAttribute('href')?.startsWith('#question-')&&a.hash===location.hash){e.preventDefault();openTopic(a.hash);}
  else if(a?.closest('.toc'))openTopic(a.hash);
  const summary=e.target.closest('summary');
  if(!summary)return;
  if(panel){
    if(!panel.open)activateAnswer(panel);
  }
  const guide=summary.closest('details[data-guide]');
  if(guide&&!guide.open){
    if(guide.getAttribute('name')==='errors')v35Track('error_help_select',{task_name:guide.dataset.guide});
    else v35Track('guidance_open',{guide_type:'payment'});
  }
});
window.addEventListener('hashchange',()=>openTopic(location.hash));
reading.addEventListener('input',e=>{if(e.target.id==='faq-filter')filterQuestions(e.target);});
reading.addEventListener('focusin',e=>{if(e.target.id==='faq-filter')ensureCatalog().catch(()=>{});});

// Only the district cards contain phone numbers. Use them for the quick picker too.
let chosenContact='', chosenDay='';
function initDirectory(){
  const box=reading.querySelector('.pick-contact');if(!box)return;
  const cards=[...reading.querySelectorAll('article[id^="district-"]')];
  const label=make('label','',localize('अपना ज़िला चुनें','Choose your district'));
  label.htmlFor='district-call';
  const select=make('select');select.id=label.htmlFor;
  select.add(new Option(localize('ज़िले का नाम','Select a district'),''));
  for(const card of cards)select.add(new Option(card.querySelector('h3').textContent,card.id));
  select.add(new Option(localize('मेरा ज़िला नहीं दिख रहा','My district is missing'),'part-2'));
  box.hidden=false;
  const result=make('div','contact-preview');result.setAttribute('aria-live','polite');
  box.replaceChildren(label,select,result);
  function show(){
    result.replaceChildren();if(!select.value)return;
    const original=document.getElementById(select.value);
    for(const item of original.querySelectorAll('.help-badge,p,.help-phones'))result.append(item.cloneNode(true));
    const a=make('a','',localize('मूल जानकारी देखें','See full listing')+' ↓');a.href='#'+original.id;result.append(a);
  }
  select.value=chosenContact;show();
  select.onchange=()=>{chosenContact=select.value;show();v35Track('district_help_select');};
}
function initUpdates(){
  const grid=reading.querySelector('.inside > .stories');
  if(!grid)return;
  const days=[...new Set([...grid.querySelectorAll('time')].map(t=>t.dateTime.slice(0,10)))].sort().reverse();
  if(!days.length)return;
  let filters=reading.querySelector('.by-day');
  if(!filters){
    filters=make('div','by-day');grid.before(filters);
    filters.append(make('strong','',localize('दिन के हिसाब से अपडेट','Updates by day')));
    for(const day of ['',...days]){
      const label=day?new Date(day+'T12:00:00').toLocaleDateString(inEnglish()?'en-IN':'hi-IN',{day:'numeric',month:'short'}):localize('सभी','All');
      const btn=action(label,'day');btn.dataset.date=day;
      btn.onclick=()=>{chosenDay=day;initUpdates();};filters.append(btn);
    }
  }
  for(const btn of filters.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(chosenDay===btn.dataset.date));
  for(const card of grid.querySelectorAll('article'))card.hidden=!!chosenDay&&!card.querySelector('time')?.dateTime.startsWith(chosenDay);
}
function initChecklist(){
  const head=reading.querySelector('#documents .list-head');if(!head||reading.querySelector('.doc-tools'))return;
  const bar=make('div','doc-tools');
  const meter=make('progress');meter.setAttribute('aria-label',localize('Documents की तैयारी','Documents ready'));
  const download=make('a','',localize('Checklist PDF डाउनलोड करें','Download checklist PDF')+' ↓');
  download.href='/assets/checklist-'+root.lang+'.pdf';download.download='kamal-checklist-'+root.lang+'.pdf';
  download.onclick=()=>v35Track('checklist_download');
  bar.append(meter,download);head.after(bar);
}

// V35 applicant tools and privacy-safe Google Tag Manager event signals.
// The published Google tag already configures this stream. Send once without another config or page view.
function v35Track(name, params = {}) {
  // No answers, dates of birth, input strings, phone numbers or identifiers are sent.
  if (!/^([a-z][a-z0-9_]{0,39})$/.test(name)) return;
  if (location.protocol !== 'https:' || !['kamalyojana.org','www.kamalyojana.org'].includes(location.hostname)) return;
  if(typeof window.gtag==='function')window.gtag('event',name,{send_to:'G-JQP4KPSFCB',...params});
}
let v35Completed = false;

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
  if(inputs.residence==='no')push(fail,'UP में निवास ज़रूरी है।','Applicants must live in Uttar Pradesh.');
  if(inputs.residence==='unsure')push(verify,'UP Residence की पुष्टि करें।','Verify UP residence.');
  if(inputs.voter==='pending')push(verify,'Form 6 की रसीद रखें। Voter List में नाम जुड़ने की स्थिति अलग से जाँचें।','Keep your Form 6 receipt and check whether your voter registration is confirmed.');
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

  const a=e.target.closest('a[href]');if(!a)return;
  const href=a.getAttribute('href');
  if(href.startsWith('tel:')){v35Track('helpline_call_click',{contact_type:a.closest('article[id^=district-],.contact-preview')?'district':'department'});return;}
  const url=new URL(a.href,location.href);
  if(url.hostname==='cmkamal.up.gov.in'){
    if(/^\/Apply\/Aavedan\.aspx$/i.test(url.pathname))v35Track(url.searchParams.get('mode')==='anya'?'official_assisted_apply_click':'official_apply_click');
    else if(/^\/Status\.aspx$/i.test(url.pathname))v35Track('official_status_click');
    else if(url.pathname==='/')v35Track('official_portal_click');
  }
  const task=a.dataset.task;
  if(task?.startsWith('error:'))v35Track('error_help_select',{task_name:task.slice(6)});
  else if(task&&['apply','status','errors','payment','eligibility','documents','helpline','next'].includes(task))v35Track('task_select',{task_name:task});
  if(url.origin===location.origin&&url.pathname.startsWith('/updates/'))v35Track('update_article_click');
});


function activateView() {
  searchInit();initDirectory();initUpdates();initChecklist();
  for(const panel of reading.querySelectorAll('[data-question][open],[data-home-faq][open]'))toolsFor(panel);
  for(const el of reading.querySelectorAll('.preferences,#csc form'))el.hidden=false;
  if(location.protocol==='file:'){
    reading.querySelectorAll('a[href$="/"]:not([target])').forEach(a=>a.href+='index.html');
  }
  updateCount();
  v35Activate();
  updateTheme(root.classList.contains('dark'));
}
root.classList.add('js');
let previousView;
try{
  const pref=JSON.parse(sessionStorage.getItem(prefKey));
  sessionStorage.removeItem(prefKey);
  if(pref?.path===location.pathname && Date.now()-pref.time<30000 && performance.getEntriesByType('navigation')[0]?.type==='navigate')previousView=pref;
}catch{}
if(previousView?.en && alternate)switchLanguage();else activateView();
if(previousView?.dark)updateTheme(true);
openTopic(location.hash);
window.addEventListener('pageshow',updateCount);
