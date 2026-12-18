// Reader questions are separate from government applications and GA events.
(() => {
  const topic = document.currentScript.dataset.topic;
  const endpoint = '/community/questions?topic=' + encodeURIComponent(topic);
  const host = document.createElement('section');
  host.id = 'reader-questions';
  host.setAttribute('aria-label','Questions / सवाल');
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
    :host{display:block;margin:28px auto 18px;max-width:760px;--box:#f4f8ff;--paper:white;--ink:#163260;--sub:#485c73;--stroke:#cbd9eb;--link:#174abc;--danger:#ad3219;--success:#00694a;color:var(--ink);text-align:left;line-height:1.55;font-size:16px}
    :host([hidden]),[hidden]{display:none!important}
    :host([data-dark]){--box:#172940;--paper:#0e1b2d;--ink:#eff5ff;--sub:#c2d0e2;--stroke:#436080;--link:#abd2ff;--danger:#ffbe9f;--success:#81ebcc}
    *{box-sizing:border-box}
    .panel{background:var(--box);border:1px solid var(--stroke);border-radius:16px;padding:clamp(14px,3vw,24px)}
    h2,h3,p{margin:0}h2{font-size:1.32rem;line-height:1.4}h3{font-size:1.05rem;margin-top:20px}
    .head{display:flex;align-items:center;gap:9px;margin-bottom:6px}
    svg{width:25px;color:var(--link);flex:none}
    label{display:block;font-weight:bold;margin-top:12px}
    p,small,.limit{font-size:.91rem;color:var(--sub)}
    input,textarea,button{font:inherit}
    input,textarea{display:block;color:var(--ink);background:var(--paper);padding:10px;border:1px solid var(--stroke);border-radius:9px;width:100%;margin-top:5px;font-weight:400}
    textarea{resize:vertical;min-height:126px}
    .limit{text-align:right}
    .review{display:block;margin-top:10px}
    .ok input{width:19px;height:19px;flex:none;margin:2px 0 0}
    button{min-height:44px;cursor:pointer;border:0;background:#ff912d;border-radius:24px;color:#301604;font-weight:700;margin:13px 0 0;padding:9px 18px}
    button:disabled{opacity:.65}a{color:var(--link);font-weight:700}
    article{padding:14px 0;border-bottom:1px solid var(--stroke);overflow-wrap:anywhere}
    article:last-child{border:0;padding-bottom:0}
    article p{font-size:1rem;color:var(--ink);white-space:pre-line}
    .comment-meta{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:7px}
    .comment-meta time{flex:none;text-align:right;color:var(--sub);font-size:.85rem;line-height:1.45;white-space:pre-line}
    article .reply{margin:10px 0 0;border-left:3px solid #159877;padding-left:10px;color:var(--ink)}
    output{display:block;font-weight:700;margin-top:9px;color:var(--danger)}output.good{color:var(--success)}
    :focus-visible{outline:3px solid var(--link);outline-offset:2px}
    @media(max-width:550px){button{width:100%}}
  </style>
  <div class="panel">
    <div class="head"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M21 15a3 3 0 0 1-3 3H9l-6 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3zM8 9h8m-8 4h5"/></svg><h2 data-t="title"></h2></div>
    <p data-t="privacy"></p>
    <form hidden method="post" autocomplete="off">
      <label><span data-t="name"></span> *<input id="display" required maxlength="40" autocomplete="nickname"></label>
      <label><span data-t="question"></span> *<textarea required minlength="3" maxlength="500" rows="4"></textarea></label>
      <div class="limit">0 / 500</div>
      <small class="review" data-t="review"></small>
      <button type="submit" data-t="send"></button>
    </form>
    <output role="status"></output>
    <div class="feed"></div>
    <p class="fallback" hidden><span data-t="offline"></span> <a href="/faq/" data-t="read"></a></p>
  </div>`;
  const get = s => root.querySelector(s);
  const form=get('form'), note=get('output'), text=get('textarea'), feed=get('.feed');
  let available=false, messages=[], state='', sending=false;
  const labels={
    title:['अपना सवाल पूछें','Ask a question'],
    privacy:['सवाल में Aadhaar, OTP, बैंक की जानकारी या मोबाइल नंबर न लिखें।','Keep Aadhaar numbers, OTPs, bank details and phone numbers out of your comment.'],
    question:['Comment / आपका सवाल','Comment'], name:['Name / नाम','Name'],
    send:['टिप्पणी भेजें','Post comment'], review:['समीक्षा के बाद आपका नाम और सवाल इस पेज पर दिख सकते हैं।','Your name and comment may appear here after review.'],
    offline:['अभी नए सवाल नहीं लिए जा रहे हैं।','Comments are not open yet.'], read:['आम सवाल देखें →','Browse FAQs →'],
    sent:['धन्यवाद! आपका सवाल समीक्षा के लिए मिल गया है।','Thank you. Your question is awaiting review.'],
    invalid:['नाम और 3–500 अक्षरों का सवाल लिखें। निजी जानकारी और लिंक हटा दें।','Enter a name and a 3–500 character comment. Remove personal information and links.'],
    busy:['थोड़ी देर बाद फिर कोशिश करें।','Please wait a while before posting again.'],
    failed:['सवाल भेजने की पुष्टि नहीं हुई। थोड़ी देर बाद फिर देखें।','We could not confirm submission. Please check back later.'],
    reader:['पाठक','Reader'], reply:['टीम का जवाब','Site team'], recent:['हाल के सवाल','Recent questions'], wait:['भेज रहे हैं…','Sending…']
  };
  const tr=k=>labels[k][document.documentElement.lang==='en'?1:0];
  const day=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'long',year:'numeric'});
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',hour12:true});
  function showState(){
    note.classList.toggle('good',state==='sent');
    note.textContent=state?tr(state):'';
    get('button').disabled=sending;
    get('button').textContent=tr(sending?'wait':'send');
  }
  function add(tag,parent,value,cls=''){
    const el=document.createElement(tag);el.textContent=value;el.className=cls;parent.append(el);return el;
  }
  function render(){
    host.toggleAttribute('data-dark',document.documentElement.classList.contains('dark'));
    for(const e of root.querySelectorAll('[data-t]'))e.textContent=tr(e.dataset.t);
    form.hidden=!available; get('.fallback').hidden=available;get('[data-t=privacy]').hidden=!available;
    feed.replaceChildren();showState();
    if(!messages.length)return;
    add('h3',feed,tr('recent'));
    for(const row of messages){
      const entry=add('article',feed,'');
      const meta=add('div',entry,'','comment-meta');
      add('strong',meta,row.display||tr('reader'));
      const created=new Date(row.created*1000);
      const stamp=add('time',meta,day.format(created)+'\n'+clock.format(created)+' IST');
      stamp.dateTime=created.toISOString();
      stamp.lang='en';
      add('p',entry,row.question);
      if(row.reply){const box=add('div',entry,'','reply');add('strong',box,tr('reply'));add('p',box,row.reply);}
    }
  }
  function mount(){
    const parent=document.querySelector('#reading main');
    if(host.parentElement!==parent)parent.append(host);
    render();
  }
  text.oninput=()=>{get('.limit').textContent=text.value.length+' / 500';if(state==='sent'){state='';showState()}};
  form.onsubmit=async e=>{
    e.preventDefault();
    if(!available||sending||!form.reportValidity())return;
    const data={question:text.value.trim(),display:get('#display').value.trim()};
    if(!data.display || data.question.length<3){state='invalid';showState();return}
    sending=true;state='';showState();
    try{
      const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',redirect:'error'});
      if(res.status===201 && (await res.json()).pending===true){
        form.reset();get('.limit').textContent='0 / 500';state='sent';
      }else state=res.status===429?'busy':res.status===400?'invalid':'failed';
    }catch{state='failed'}
    finally{sending=false;showState()}
  };
  async function load(){
    try{
      const res=await fetch(endpoint,{credentials:'omit',redirect:'error'});
      if(!res.ok||!res.headers.get('content-type')?.includes('application/json'))return;
      const data=await res.json();
      if(data.ready===true&&Array.isArray(data.messages)){available=true;messages=data.messages;render()}
    }catch{/* Keep the FAQ fallback available. */}
  }
  mount();
  new MutationObserver(mount).observe(document.documentElement,{attributes:true,attributeFilter:['lang','class']});
  if('IntersectionObserver' in window){
    const watch=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){watch.disconnect();load()}},{rootMargin:'500px'});
    watch.observe(host);
  }else load();
})();
