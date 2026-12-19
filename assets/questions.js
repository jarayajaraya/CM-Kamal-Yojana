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
    #email-help{display:block;margin-top:5px}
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
      <div id="alerts" hidden>
        <label><span data-t="address"></span><input id="email" type="email" autocomplete="email" autocapitalize="none" maxlength="254" aria-describedby="email-help" disabled></label>
        <small id="email-help" data-t="private"></small>
      </div>
      <label><span data-t="question"></span> *<textarea required minlength="3" maxlength="500" rows="4"></textarea></label>
      <div class="limit">0 / 500</div>
      <small class="review" data-t="review"></small>
      <button type="submit" data-t="send"></button>
    </form>
    <output role="status"></output>
    <div class="feed"></div>
    <button type="button" id="more" hidden>More comments</button>
    <small id="more-status" role="status"></small>
    <p class="fallback" hidden><span data-t="offline"></span> <a href="/faq/" data-t="read"></a></p>
  </div>`;
  const get = s => root.querySelector(s);
  const form=get('form'), note=get('output'), text=get('textarea'), feed=get('.feed');
  let available=false, messages=[], state='', sending=false;
  const labels={
    title:['Ask your question / अपना सवाल पूछें','Ask your question'],
    privacy:['सवाल में Aadhaar, OTP, बैंक की जानकारी या मोबाइल नंबर न लिखें।','Keep Aadhaar numbers, OTPs, bank details and phone numbers out of your comment.'],
    question:['Comment / आपका सवाल','Comment'], name:['Name / नाम','Name'],
    send:['टिप्पणी भेजें','Post comment'], review:['नाम और सवाल सभी 5 पेजों पर तुरंत दिखेंगे।','Your name and question will appear immediately on all five pages.'],
    legacy:['समीक्षा के बाद आपका सवाल दिखेगा।','Questions are published after review.'],
    address:['Email address (Optional)','Email address (optional)'],
    private:['जवाब Email पर पाने के लिए अपना पता लिखें। Your email will be kept private.','Enter your email to receive our reply. Your email will be kept private.'],
    home:['होम','Home'],apply:['आवेदन','How to apply'],faq:['FAQ','FAQ'],helpline:['हेल्पलाइन','Helpline'],payment:['पेमेंट','Payment'],
    offline:['अभी नए सवाल नहीं लिए जा रहे हैं।','Comments are not open yet.'], read:['आम सवाल देखें →','Browse FAQs →'],
    sent:['आपका सवाल पोस्ट हो गया।','Your question is now public.'],
    subscribed:['सवाल पोस्ट हो गया। टीम का जवाब Email पर भी मिलेगा।','Question posted. You’ll also get the team’s reply by email.'],
    noMail:['सवाल पोस्ट हो गया। Email अलर्ट चालू नहीं हुआ। जवाब यहीं देखें।','Question posted. Email alerts could not be enabled. Check here for a reply.'],
    pending:['धन्यवाद! आपका सवाल समीक्षा के लिए मिल गया है।','Thank you. Your question is awaiting review.'],
    invalid:['नाम और 3–500 अक्षरों का सवाल लिखें। निजी जानकारी और लिंक हटा दें।','Enter a name and a 3–500 character comment. Remove personal information and links.'],
    busy:['थोड़ी देर बाद फिर कोशिश करें।','Please wait a while before posting again.'],
    failed:['सवाल भेजने की पुष्टि नहीं हुई। थोड़ी देर बाद फिर देखें।','We could not confirm submission. Please check back later.'],
    reader:['पाठक','Reader'], reply:['टीम का जवाब','Site team'], recent:['सभी पेजों से ताज़ा सवाल','Latest questions from all pages'], wait:['भेज रहे हैं…','Sending…']
  };
  const tr=k=>labels[k][document.documentElement.lang==='en'?1:0];
  const day=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'long',year:'numeric'});
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',hour12:true});
  const email=get('#email');
  function showState(){
    note.classList.toggle('good',['sent','subscribed','pending'].includes(state));
    note.textContent=state?tr(state):'';
    get('button').disabled=sending;
    get('button').textContent=tr(sending?'wait':'send');
  }
  function add(tag,parent,value,cls=''){
    const el=document.createElement(tag);el.textContent=value;el.className=cls;parent.append(el);return el;
  }
  function replyText(parent,value){
    const matches=value.matchAll(/https:\/\/[^\s<>"']+/gi);
    let start=0;
    for(const m of matches){
      const link=m[0].replace(/[.,;:!?।)\]}]+$/u,'');
      let url;
      try{url=new URL(link)}catch{continue}
      if(url.username||url.password||url.port||
        !['kamalyojana.org','www.kamalyojana.org','cmkamal.up.gov.in'].includes(url.hostname))continue;
      parent.append(value.slice(start,m.index));
      const a=add('a',parent,link);
      a.href=url.href;a.rel='noopener noreferrer';a.target='_blank';
      start=m.index+link.length;
    }
    parent.append(value.slice(start));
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
      const by=add('div',meta,'');
      add('strong',by,row.display||tr('reader'));
      if(['home','apply','faq','helpline','payment'].includes(row.topic))add('small',by,' · '+tr(row.topic));
      const created=new Date(row.created*1000);
      const stamp=add('time',meta,day.format(created)+'\n'+clock.format(created)+' IST');
      stamp.dateTime=created.toISOString();
      stamp.lang='en';
      add('p',entry,row.question);
      if(row.reply){const box=add('div',entry,'','reply');add('strong',box,tr('reply'));replyText(add('p',box,''),row.reply);}
    }
  }
  function mount(){
    const parent=document.querySelector('#reading main');
    if(host.parentElement!==parent)parent.append(host);
    render();
  }
  text.oninput=()=>{get('.limit').textContent=text.value.length+' / 500';if(state&&!sending){state='';showState()}};
  form.onsubmit=async e=>{
    e.preventDefault();
    if(!available||sending||!form.reportValidity())return;
    const data={question:text.value.trim(),display:get('#display').value.trim()};
    if(!data.display || data.question.length<3){state='invalid';showState();return}
    if(!email.disabled && email.value.trim()){data.notify=true;data.email=email.value.trim()}
    ++revision;sending=true;state='';showState();
    try{
      const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',redirect:'error'});
      const saved=res.status===201?await res.json():null;
      if(saved?.published||saved?.pending){
        form.reset();get('.limit').textContent='0 / 500';
        state=saved.pending?'pending':data.notify?(saved.subscribed?'subscribed':'noMail'):'sent';
        showState();void load();
      }else state=res.status===429?'busy':res.status===400?'invalid':'failed';
    }catch{state='failed'}
    finally{sending=false;showState()}
  };
  let revision=0, near=false, timer;
  let nextBefore=null, loadingOlder=false, expanded=false;
  const more=get('#more'), moreStatus=get('#more-status');
  async function loadOlder(){
    if(!nextBefore||loadingOlder)return;
    ++revision;
    const cursor=nextBefore;
    loadingOlder=true;more.disabled=true;moreStatus.textContent='';
    try{
      const res=await fetch(endpoint+'&before='+cursor,{credentials:'omit',redirect:'error',cache:'no-store'});
      if(!res.ok)throw Error();
      const data=await res.json();
      if(!data.ready||!Array.isArray(data.messages))throw Error();
      if(cursor!==nextBefore)return;
      const older=data.messages.filter(row=>row.id<cursor);
      messages.push(...older);
      expanded=true;nextBefore=data.nextBefore||null;
      more.hidden=!nextBefore;render();
      moreStatus.textContent=document.documentElement.lang==='en'?older.length+' more comments loaded.':older.length+' और कमेंट दिखाए गए।';
    }catch{moreStatus.textContent=document.documentElement.lang==='en'?'Please try again.':'फिर कोशिश करें।'}
    finally{loadingOlder=false;more.disabled=false}
  }
  more.onclick=loadOlder;
  async function load(){
    if(loadingOlder)return;
    const token=++revision;
    try{
      const res=await fetch(endpoint,{credentials:'omit',redirect:'error',cache:'no-store'});
      if(!res.ok||!res.headers.get('content-type')?.includes('application/json'))return;
      const data=await res.json();
      if(token!==revision || data.ready!==true || !Array.isArray(data.messages))return;
      const latest=data.messages.slice(0,10);
      get('.review').dataset.t=typeof data.emailEnabled==='boolean'?'review':'legacy';
      get('.review').textContent=tr(get('.review').dataset.t);
      email.disabled=data.emailEnabled!==true;
      get('#alerts').hidden=email.disabled;
      if(email.disabled)email.value='';
      const boundary=latest.at(-1)?.id;
      const overlap=expanded && data.nextBefore && messages.some(row=>row.id===boundary);
      const older=overlap?messages.filter(row=>row.id<boundary):[];
      if(!overlap){expanded=false;nextBefore=data.nextBefore||null}
      more.hidden=!nextBefore;
      latest.push(...older);
      if(available && JSON.stringify(messages)===JSON.stringify(latest))return;
      available=true;messages=latest;render();
    }catch{/* Keep the FAQ fallback available. */}
  }
  function watchFeed(){
    clearInterval(timer);
    if(!near||document.hidden)return;
    if(!sending)void load();
    timer=setInterval(()=>{if(!sending)void load()},45000);
  }
  mount();
  new MutationObserver(mount).observe(document.documentElement,{attributes:true,attributeFilter:['lang','class']});
  document.addEventListener('visibilitychange',watchFeed);
  if('IntersectionObserver' in window){
    const watch=new IntersectionObserver(entries=>{
      near=entries[entries.length-1].isIntersecting;watchFeed();
    },{rootMargin:'500px'});
    watch.observe(host);
  }else{near=true;watchFeed()}
})();
