(async function(){
  const header=document.querySelector('.site-header');
  if(!header || document.querySelector('#bol-bell'))return;
  const root=document.createElement('div');
  root.id='bol-inbox';
  root.innerHTML=`<button id="bol-bell" type="button" aria-label="Notifications" aria-expanded="false" aria-controls="bol-news">
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 10a7 7 0 0 1 14 0c0 6 2 6 2 8H3c0-2 2-2 2-8ZM9 20q3 4 6 0"/></svg></button>
    <section id="bol-news" hidden aria-label="Notifications"><div class="bol-news-head"><strong>Notifications</strong><button type="button" id="bol-read">Mark all as read</button></div>
    <div id="bol-list">Loading announcements…</div><button id="bol-stop-chess" type="button" hidden>Stop chess alerts</button><div id="bol-permission" hidden></div></section>`;
  header.append(root);
  const el=id=>document.getElementById(id);
  const bell=el('bol-bell'),panel=el('bol-news'),list=el('bol-list'),all=el('bol-read'),permission=el('bol-permission');
  const get=k=>{try{return localStorage.getItem('bol-'+k)}catch{return null}};
  const set=(k,v)=>{try{localStorage.setItem('bol-'+k,v)}catch{}};
  const token=()=>get('challenge-participant-token-v1')||'';
  const query=new URL(location.href);
  const clicked=query.searchParams.get('notice');
  if(clicked && /^[a-z0-9-]{1,60}$/.test(clicked)){
    set('seen-'+clicked,Date.now());
    query.searchParams.delete('notice');
    history.replaceState(history.state,'',query);
  }
  let items=[],key,done=null;
  function show(open){
    panel.hidden=!open;
    bell.setAttribute('aria-expanded',String(open));
    if(open)header.querySelectorAll('details[open]').forEach(x=>x.open=false);
  }
  bell.onclick=()=>show(panel.hidden);
  document.addEventListener('click',e=>{if(!root.contains(e.target))show(false)});
  document.addEventListener('keydown',e=>{if(!panel.hidden&&e.key==='Escape'){show(false);bell.focus()}});
  try{
    for(const k of Object.keys(localStorage)){
      if(k.startsWith('bol-seen-') && Number(localStorage.getItem(k))<Date.now()-14*86400000)localStorage.removeItem(k);
    }
  }catch{}
  const time=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Vienna',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const season=()=>Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Vienna',year:'numeric'}).format(Date.now()));
  function player(year){
    try{return JSON.parse(get('chess-player-'+year))}catch{return null}
  }
  function chessChoice(){
    const year=season();
    for(const y of [year,year+1]){
      if(get('chess-alerts-'+y)==='yes')return {year:y,...player(y)};
    }
    return null;
  }
  const stopChess=el('bol-stop-chess');
  stopChess.onclick=()=>{
    const choice=chessChoice();
    if(!choice)return;
    const name='chess-alerts-'+choice.year;
    set(name,'no');
    if(get(name)!=='no'){stopChess.textContent='Couldn’t stop chess alerts. Retry';return}
    window.dispatchEvent(new Event('bol-chess'));
    bell.focus();
  };
  stopChess.hidden=!chessChoice();
  function render(){
    stopChess.hidden=!chessChoice();
    list.replaceChildren();
    let count=0;
    const year=season(), registered=player(year);
    const notices=items.filter(n=>n.at>Date.now()-14*86400000);
    if(registered?.at>Date.now()-14*86400000){
      notices.push({id:'chess-confirm-'+year,at:registered.at,title:'Chess registration confirmed',
        body:'You’re on the '+year+' youth tournament roster.',url:'/chess.html#roster-list'});
      notices.sort((a,b)=>b.at-a.at);
    }
    for(const n of notices){
      if(n.audience){
        const joined=player(n.year);
        if(n.audience==='bell'){if(joined)continue}
        else if(get('chess-alerts-'+n.year)!=='yes'||(n.audience==='player')!==!!joined||n.end<=Date.now())continue;
      }
      let title=n.title;
      if(n.days){
        const left=n.days.filter(d=>done&&!done.has(d));
        if(!left.length||n.end<=Date.now())continue;
        title=(left.length===1?'Day ':'Days ')+left.join(', ')+' closing soon';
      }
      const a=document.createElement('a');
      a.href=n.url;
      if(!get('seen-'+n.id)&&n.at>Number(get('news-before'))){
        a.className='unread';count++;
      }
      for(const [tag,value] of [['strong',title],['span',n.body],['small',time.format(n.at)]]){
        const node=document.createElement(tag);node.textContent=value;a.append(node);
      }
      a.onclick=()=>{set('seen-'+n.id,Date.now());a.classList.remove('unread');if(!list.querySelector('.unread')){bell.classList.remove('has-news');all.hidden=true}};
      list.append(a);
    }
    if(!list.children.length)list.textContent='You’re all caught up.';
    all.hidden=!count;
    bell.classList.toggle('has-news',count>0);
    bell.setAttribute('aria-label',count?'Notifications, '+count+' unread':'Notifications');
  }
  all.onclick=()=>{set('news-before',Date.now());render()};
  window.addEventListener('storage',e=>{if(e.key?.startsWith('bol-seen-')||e.key==='bol-news-before')render()});
  async function load(){
    try{
      const response=await fetch('/api/reminders/feed',{cache:'no-store'});
      if(!response.ok)throw Error();
      const data=await response.json();
      key=data.key;items=data.items;
      if(!get('news-before'))set('news-before',Date.now()-86400000);
      done=null;render();
      if(token()&&items.some(n=>n.days&&n.end>Date.now())){
        const r=await fetch('https://xmirodkkhuvkplwcwhyl.supabase.co/functions/v1/bol-challenge-participants',{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'me',token:token()})});
        if(r.ok){done=new Set((await r.json()).submitted.map(x=>Number(x.day)));render()}
      }
    }catch{if(!items.length)list.textContent='Announcements are temporarily unavailable.'}
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)load()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
  window.addEventListener('bol-submitted',e=>{if(done)done.add(e.detail);render()});
  setInterval(()=>{if(!document.hidden)load()},300000);
  window.addEventListener('bol-chess',render);
  window.addEventListener('storage',e=>{if(e.key?.startsWith('bol-chess-'))window.dispatchEvent(new Event('bol-chess'))});
  let sub=null, busy=false, failed=false;
  const initialLoad=load();
  const stopped=()=>get('ask-after')==='never';
  const snoozeKey='notification-snooze-until';
  function invite(eligible,display,dismiss){
    let until=Number(get(snoozeKey))||0;
    let timer;
    function check(){
      if(!eligible())return;
      if(document.hidden)return;
      if(!panel.hidden||document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea,select')){
        timer=setTimeout(check,500);
        return;
      }
      display();
    }
    function schedule(){
      clearTimeout(timer);
      const remaining=until-Date.now();
      if(remaining>0){
        dismiss();
        timer=setTimeout(schedule,remaining);
        return;
      }
      if(window.Notification?.permission==='granted'&&!stopped()&&!failed){
        const box=document.querySelector('#bol-ask');
        if(box)box.hidden=true;
        return;
      }
      if(!document.hidden)check();
    }
    window.addEventListener('pageshow',e=>{if(e.persisted)schedule()});
    document.addEventListener('visibilitychange',schedule);
    navigator.permissions?.query({name:'notifications'}).then(status=>{
      status.addEventListener('change',schedule);
    }).catch(()=>{});
    window.addEventListener('storage',e=>{
      if(e.key!=='bol-'+snoozeKey)return;
      until=Number(get(snoozeKey))||0;
      schedule();
    });
    schedule();
    return ()=>{
      until=Date.now()+12*60*60*1000;
      set(snoozeKey,until);
      schedule();
    };
  }
  function guidance(message,eligible){
    permission.hidden=false;
    permission.textContent=message;
    const box=document.createElement('aside');
    box.id='bol-ask';box.hidden=true;
    const title=document.createElement('strong');
    title.textContent='Enable notifications';
    const note=document.createElement('p');note.textContent=message;
    const close=document.createElement('button');
    close.type='button';close.textContent='Maybe later';
    box.append(title,note,close);
    document.body.append(box);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden)close.click()});
    close.onclick=invite(()=>box.hidden&&eligible(),()=>{box.hidden=false},()=>{box.hidden=true});
  }
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(ios&&!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches){
    guidance('Use Share → Add to Home Screen, then open the church app to allow alerts.',()=>window.Notification?.permission!=='granted');return;
  }
  if(window.Notification?.permission==='denied'){
    guidance('Notifications are blocked. Allow notifications for this site in your browser settings, then refresh.',()=>Notification.permission==='denied');
    return;
  }
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
    guidance('Open this site in a browser that supports push notifications to enable alerts.',()=>window.Notification?.permission!=='granted');
    return;
  }
  const ready=(async()=>{await navigator.serviceWorker.register('/bol-push.js');return navigator.serviceWorker.ready})().catch(()=>null);
  async function sync(sub,remove=false){
    const t=token(),chess=chessChoice();
    const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(sub.endpoint+t+(chess?JSON.stringify(chess):""))))).join('.');
    if(!remove&&get('push-linked')===fingerprint)return;
    const r=await fetch('/api/reminders/device',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sub,remove,chess,token:remove?'':t})});
    if(!r.ok)throw Error();
    set('push-linked',remove?'':fingerprint);
  }


  const allowed=()=>Notification.permission==='granted';
  function canAsk(){
    return (Notification.permission==='default'||(allowed()&&(stopped()||failed)))&&(!sub||(failed&&!get('push-linked')))&&!busy&&prompt.hidden&&!action.disabled;
  }
  const prompt=document.createElement('aside');
  prompt.id='bol-ask';prompt.hidden=true;
  prompt.innerHTML='<strong>Stay connected with Beacon of Light</strong><p>Get church reminders and Bible Challenge alerts. We’ll use your Challenge identity to skip days you’ve submitted.</p>';
  document.body.append(prompt);
  const action=document.createElement('button');
  action.type='button';
  const later=document.createElement('button');
  later.type='button';later.textContent='Maybe later';
  function reset(){
    prompt.hidden=true;
    permission.hidden=Notification.permission==='denied';
    permission.replaceChildren(action);
    action.disabled=busy;
    action.textContent=busy?'Updating alerts…':failed?'Retry setup':sub?'Stop push notifications':'Enable notifications';
    if(failed)permission.prepend('Alert setup is incomplete. ');
  }
  let pendingChess=false;
  async function connect(){
    if(busy)return;
    busy=true;
    failed=false;
    reset();
    try{
      const registration=await ready;
      if(!registration)throw Error();
      const manager=registration.pushManager;
      sub=await manager.getSubscription();
      if(!sub){
        if(!key)await initialLoad;
        if(!key)throw Error();
        const raw=key.replace(/-/g,'+').replace(/_/g,'/');
        const applicationServerKey=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
        sub=await manager.subscribe({userVisibleOnly:true,applicationServerKey});
        set('push-linked','');
      }
      await sync(sub);
    }catch{failed=true}
    finally{busy=false;reset();if(pendingChess){pendingChess=false;relink()}}
  }
  function relink(){
    if(sub&&!busy&&!stopped()&&allowed())connect();
  }
  window.addEventListener('bol-chess',()=>{
    if(busy)pendingChess=true;
    else relink();
  });
  window.addEventListener('bol-identity',relink);
  window.addEventListener('bol-submitted',relink);
  window.addEventListener('bol-identity',load);
  action.onclick=async()=>{
    if(busy)return;
    if(sub&&!failed){
      busy=true;
      reset();
      try{
        await sync(sub,true);
        set('ask-after','never');
        try{await sub.unsubscribe()}finally{sub=null}
      }catch{
        busy=false;reset();if(sub)permission.prepend('Couldn’t stop alerts. Please try again. ');return;
      }
      busy=false;reset();return;
    }
    action.disabled=true;
    try{
      if(!allowed()){
        const result=await Notification.requestPermission();
        if(result!=='granted'){later.click();return}
      }
      set('ask-after','0');
      await connect();
    }catch{failed=true;reset()}
    if(failed)show(true);
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!prompt.hidden)later.click()});
  if(Notification.permission==='denied')return;
  if(allowed()&&!stopped())await connect();
  else reset();
  later.onclick=invite(canAsk,()=>{
    if(failed)action.textContent='Retry setup';
    prompt.append(action,later);
    prompt.hidden=false;
  },reset);
})().catch(()=>{});
