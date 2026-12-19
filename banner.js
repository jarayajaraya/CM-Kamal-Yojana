// One display ad per placement. No automatic refresh, overlays or alternate formats.
(function installBanners(){
  const production = location.protocol === 'https:' &&
    ['kamalyojana.org','www.kamalyojana.org'].includes(location.hostname) && self === top;
  const preview = location.hostname === 'cm-kamal-yojana-hindi-2026.creamybrownie256.chatgpt.site' ||
    (['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('previewAds'));
  if ((!production && !preview) || /^#(?:privacy|disclaimer)$/i.test(location.hash)) return;

  const mobileView = window.matchMedia('(max-width: 767px)');
  const slots = document.querySelectorAll('#reading [data-banner]');
  const zones = {header:'12573518', rectangle:'12573778'};
  const units = {header:[300,100], mobile:[320,50], rectangle:[300,250]};
  const active = new Map();

  function loadAdSense(){
    const account = document.querySelector('meta[name="google-adsense-account"]');
    if(!production || !account || document.querySelector('script[src*="adsbygoogle.js"]'))return;
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + account.content;
    document.head.append(script);
  }

  let library;
  function loadAdcash(){
    if(window.aclib?.runBanner)return Promise.resolve();
    if(!library){
      library=new Promise((resolve,reject)=>{
        const lib=document.createElement('script');
        lib.id='aclib';
        lib.dataset.cfasync='false';
        lib.src='https://acscdn.com/script/aclib.js';
        lib.onload=resolve;
        lib.onerror=reject;
        document.head.append(lib);
      });
    }
    return library;
  }
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries=>{
    for (const entry of entries) if (entry.isIntersecting) {
      observer.unobserve(entry.target);
      show(entry.target);
    }
  },{rootMargin:'180px 0px'});

  function show(slot){
    if(!mobileView.matches || slot.dataset.loaded || slot.hidden)return;
    const box=slot.querySelector('.banner-box');
    const lead=slot.dataset.banner==='lead';
    const size=lead?'mobile':'rectangle';
    const [w,h]=units[size];
    const adSize=lead?'header':'rectangle';
    const displayZone=zones[adSize];
    const useCash=displayZone && slot.clientWidth>=units[adSize][0];
    if(!useCash && slot.clientWidth<w){slot.hidden=true;return}
    if(preview){
      slot.classList.add('banner-preview');
      slot.dataset.loaded='preview';
      const [width,height]=units[useCash?adSize:size];
      box.style.width=width+'px';
      box.style.height=height+'px';
      box.textContent=(useCash?'Adcash Display':'Adsterra')+' · Preview';
      return;
    }

    let timeout,mutation,resize,frame,ended=false;
    function stopWaiting(){
      clearTimeout(timeout);
      mutation?.disconnect();
      window.removeEventListener('message',message);
    }
    function discard(){
      active.delete(slot);
      ended=true;
      stopWaiting();
      resize?.disconnect();
      slot.hidden=true;
      box.replaceChildren();
      delete slot.dataset.loaded;
    }
    function filled(width){
      stopWaiting();
      if('ResizeObserver' in window){
        resize=new ResizeObserver(()=>{
          if(slot.clientWidth>0 && slot.clientWidth<width)discard();
        });
        resize.observe(slot);
      }
    }
    function message(e){
      if(!frame || e.source!==frame.contentWindow)return;
      if(e.data==='banner-load-failed')discard();
      if(e.data==='banner-rendered')filled(w);
    }
    function adsterra(){
      if(ended || frame)return;
      if(!mobileView.matches)return discard();
      stopWaiting();
      mutation=null;
      if(slot.clientWidth<w)return discard();
      slot.dataset.loaded=size;
      box.style.width=w+'px';
      box.style.height=h+'px';
      frame=document.createElement('iframe');
      frame.title='Advertisement / विज्ञापन';
      frame.width=w;
      frame.height=h;
      frame.referrerPolicy='strict-origin';
      frame.setAttribute('sandbox','allow-scripts allow-popups');
      frame.src='/assets/ad-unit.html?size='+size+'&v=3';
      window.addEventListener('message',message);
      frame.addEventListener('error',discard,{once:true});
      timeout=setTimeout(discard,10000);
      box.replaceChildren(frame);
    }
    active.set(slot,discard);
    if(!useCash)return adsterra();

    // The zone sets the actual size. Centre it and never scale or crop an ad.
    slot.dataset.loaded='adcash';
    box.style.width=units[adSize][0]+'px';
    box.style.height='auto';
    const target=document.createElement('div');
    target.id='kamal-display-'+size;
    target.style.cssText='width:max-content;margin:auto;line-height:0';
    box.replaceChildren(target);
    function inspect(){
      if(ended || !target.isConnected || !mutation)return;
      const creative=[...target.querySelectorAll('iframe,img,canvas,object,embed,svg')].find(el=>{
        if(el.tagName==='IMG' && !el.naturalWidth)return false;
        if(el.tagName==='IFRAME' && !el.srcdoc && (!el.src || el.src==='about:blank') && !el.contentDocument?.body?.childElementCount)return false;
        const r=el.getBoundingClientRect();
        return r.width>=100 && r.height>=30;
      });
      if(!creative)return;
      const width=Math.max(target.scrollWidth,creative.offsetWidth||0);
      if(width>slot.clientWidth || target.scrollHeight>300)return adsterra();
      target.removeEventListener('load',inspect,true);
      filled(width);
      mutation=null;
    }
    function run(){
      if(ended || !target.isConnected || !mobileView.matches)return;
      if(typeof window.aclib?.runBanner!=='function')return adsterra();
      mutation=new MutationObserver(inspect);
      mutation.observe(target,{childList:true,subtree:true,attributes:true});
      target.addEventListener('load',inspect,true);
      try{
        if(adSize==='header'){
          // Adcash renders this zone inside the calling script's parent.
          const tag=document.createElement('script');
          tag.textContent='aclib.runBanner({zoneId:'+JSON.stringify(displayZone)+'});';
          target.append(tag);
        }else{
          window.aclib.runBanner({zoneId:displayZone,renderIn:'#'+target.id});
        }
        inspect();
      }catch{if(mutation)adsterra()}
    }
    timeout=setTimeout(adSize==='header'?adsterra:discard,10000);
    loadAdcash().then(run,adsterra);
  }

  function updateBanners(){
    if(!mobileView.matches){
      if(observer)observer.disconnect();
      for(const discard of active.values())discard();
      for(const slot of slots)slot.hidden=true;
      return;
    }
    loadAdSense();
    for(const slot of slots){
      slot.hidden=false;
      if(slot.dataset.banner==='lead'){
        slot.style.marginBlock='8px 16px';
        slot.style.paddingBlock='7px 10px';
        slot.querySelector('.banner-caption').style.marginBottom='4px';
      }
      if(slot.dataset.banner==='rectangle' && observer && !preview)observer.observe(slot);
      else show(slot);
    }
  }
  mobileView.addEventListener('change',updateBanners);
  updateBanners();
})();
