/* Beacon of Light Annual End-of-Year Bible Challenge — approved three-stage UI.
 * Existing participant registration, secure recovery, and Day 0 submission remain in bible-challenge-preview.js.
 * Never store or recreate recovery codes in this presentation layer. */
(function(){
  "use strict";
  const by=id=>document.getElementById(id);
  const welcome=by("challenge-welcome-scroll"),welcomeEnter=by("challenge-welcome-enter");
  const rules=by("challenge-rules-scroll"),rulesBody=by("challenge-scroll-body"),rulesAck=by("challenge-rules-ack"),rulesContinue=by("challenge-rules-continue"),rulesStatus=by("challenge-scroll-hint"),rulesClose=by("challenge-rules-close");
  const identity=by("challenge-identity-modal"),identityClose=by("challenge-identity-close"),identityContinue=by("challenge-identity-continue");
  const identitySummary=by("challenge-identity-summary"),identityName=by("challenge-identity-name"),account=by("challenge-account-title")?.closest(".challenge-account");
  const doors=by("challenge-doors"),reviewRules=by("challenge-review-rules");
  if(!welcome||!rules||!identity||!account||!doors||!rulesBody||!rulesAck||!rulesContinue)return;
  const WELCOME_SEEN_KEY="bol-challenge-welcome-seen-2026-v1";
  const RULES_KEY="bol-challenge-rules-read-2026-v1";
  const RULES_CUTOFF="2026-12-02 00:00"; // After Tuesday 1 December 2026, 23:59 Vienna time.
  let chosenVeil=null,passThrough=false,mustAcknowledge=false,reachedEnd=false,returnFocus=null;
  // The challenge owns one fixed, high-contrast theme. Do not overwrite the visitor’s site-wide preference.
  document.body.setAttribute("data-theme","midnight");

  function storageRead(key){try{return localStorage.getItem(key)||""}catch{return ""}}
  function storageWrite(key,val){try{localStorage.setItem(key,val)}catch{}}
  function viennaTime(){
    const dtf=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
    const p=Object.fromEntries(dtf.formatToParts(new Date()).map(x=>[x.type,x.value]));
    return {day:p.year+"-"+p.month+"-"+p.day,stamp:p.year+"-"+p.month+"-"+p.day+" "+p.hour+":"+p.minute};
  }
  function consented(){return storageRead(RULES_KEY)==="yes"}
  function rulesRequired(){return viennaTime().stamp<RULES_CUTOFF&&!consented()}
  function showDialog(node,focusTarget){
    if(typeof node.showModal==="function"){if(!node.open)node.showModal();}
    else node.setAttribute("open","");
    // The native dialog provides a keyboard-focus trap and backdrop.
    if(focusTarget)requestAnimationFrame(()=>focusTarget.focus({preventScroll:true}));
  }
  function closeDialog(node){
    if(typeof node.close==="function"&&node.open)node.close();
    else node.removeAttribute("open");
  }
  for(const d of [welcome,rules])d.addEventListener("cancel",e=>{
    if(d===welcome||(d===rules&&mustAcknowledge))e.preventDefault();
  });
  function scrollChallenge(){
    const target=by("challenge-panel");
    target?.scrollIntoView({block:"start",behavior:window.matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
  }
  function onWelcomeEnter(){
    storageWrite(WELCOME_SEEN_KEY,"yes");
    closeDialog(welcome);
    if(rulesRequired())openRules(true);
    else scrollChallenge();
  }
  welcomeEnter?.addEventListener("click",onWelcomeEnter);
  const seen=storageRead(WELCOME_SEEN_KEY)==="yes";
  const welcomeNote=by("challenge-welcome-remember");
  if(seen&&welcomeNote)welcomeNote.textContent="✓ Welcome appears on every visit; your identity and consent remain remembered.";
  function checkEnd(){
    if(!mustAcknowledge||reachedEnd)return;
    const end=rulesBody.scrollTop+rulesBody.clientHeight>=rulesBody.scrollHeight-28;
    if(!end)return;
    reachedEnd=true;rulesAck.disabled=false;
    rulesStatus.textContent="You have reached the end. Tick the acknowledgement to continue.";
  }
  rulesBody.addEventListener("scroll",checkEnd,{passive:true});
  rulesAck.addEventListener("change",()=>{if(mustAcknowledge)rulesContinue.disabled=!(reachedEnd&&rulesAck.checked)});
  function openRules(required){
    mustAcknowledge=Boolean(required);
    reachedEnd=false;
    rulesBody.scrollTop=0;
    rulesClose.hidden=mustAcknowledge;
    rulesAck.parentElement.hidden=!mustAcknowledge;
    rulesAck.checked=consented();
    rulesAck.disabled=mustAcknowledge;
    rulesContinue.disabled=mustAcknowledge;
    rulesContinue.textContent=mustAcknowledge?"I'm ready — continue to Challenge Identity →":"Return to the Challenge →";
    rulesStatus.textContent=mustAcknowledge?"Scroll to the end of the guide to acknowledge the rules.":"You can return to the challenge whenever you are ready.";
    showDialog(rules,rulesBody);
    if(mustAcknowledge)setTimeout(checkEnd,100);
  }
  rulesContinue.addEventListener("click",()=>{
    if(mustAcknowledge){
      checkEnd();
      if(!(reachedEnd&&rulesAck.checked))return;
      storageWrite(RULES_KEY,"yes");
    }
    const next=mustAcknowledge;
    mustAcknowledge=false;
    closeDialog(rules);
    if(next)openIdentity(null);
    else returnFocus?.focus?.({preventScroll:true});
  });
  rulesClose.addEventListener("click",()=>{if(mustAcknowledge)return;closeDialog(rules);returnFocus?.focus?.({preventScroll:true})});
  reviewRules?.addEventListener("click",e=>{returnFocus=e.currentTarget;openRules(false)});

  function isRegistered(){
    const ready=by("challenge-welcome");
    return Boolean(ready&&!ready.hidden&&by("challenge-welcome-name")?.textContent?.trim());
  }
  function isAwaitingRecoveryCode(){const code=by("challenge-new-code");return Boolean(code&&!code.hidden)}
  function refreshCurrentVeil(registered){
    const today=viennaTime().day;
    // The official calendar runs 1–24 December. Before launch, preview Day 1 as UP NEXT,
    // but never claim the official question or scoring system is active.
    const during=today>="2026-12-01"&&today<="2026-12-24";
    const upcoming=today<"2026-12-01";
    const target=during?Number(today.slice(-2)):(upcoming?1:0);
    doors.querySelectorAll(".challenge-door").forEach(card=>{
      const cardDay=Number(card.querySelector("span")?.textContent||"-1");
      const active=Boolean(registered&&target>0&&cardDay===target);
      card.classList.toggle("challenge-day-glow",active);
      if(active){
        card.dataset.veilMarker=during?"TODAY":"UP NEXT";
        card.setAttribute("aria-description",during?"Today's numbered veil; availability depends on the secure challenge system.":"Day 1 begins on 1 December; practice is available on Day 0.");
      }else{
        card.removeAttribute("data-veil-marker");
        card.removeAttribute("aria-description");
      }
    });
  }
  function refreshIdentity(){
    const registered=isRegistered()&&!isAwaitingRecoveryCode();
    const line=by("challenge-welcome-name")?.textContent||"";
    const displayName=line.replace(/^Welcome back,\s*/i,"").replace(/!\s*$/,"").trim();
    identitySummary.hidden=!registered;
    if(registered){identityName.textContent=displayName;by("challenge-identity-device").textContent="Yes — this browser is recognised";}
    identityContinue.hidden=!registered;
    refreshCurrentVeil(registered);
    if(registered){const target=chosenVeil?.querySelector("span")?.textContent||"";
      identityContinue.textContent=chosenVeil?"✓ Continue to Veil "+target+" →":"✓ Continue to the Challenge →";
    }
  }
  const holder=by("challenge-identity-account-mount");
  if(holder){
    holder.append(account);
    // Watch the existing secure registration/recovery UI, rather than inventing a second login state.
    new MutationObserver(refreshIdentity).observe(account,{subtree:true,attributes:true,childList:true,characterData:true});
    refreshIdentity();
  }
  function openIdentity(veil){
    chosenVeil=veil||null;
    refreshIdentity();
    showDialog(identity,isRegistered()?identityContinue:by("challenge-signup-name"));
  }
  identityClose.addEventListener("click",()=>{chosenVeil=null;closeDialog(identity)});
  identityContinue.addEventListener("click",()=>{
    if(!isRegistered()||isAwaitingRecoveryCode())return;
    const selected=chosenVeil;
    chosenVeil=null;
    closeDialog(identity);
    if(selected){
      passThrough=true;
      try{selected.click()}finally{passThrough=false}
      if(selected!==by("challenge-practice-door"))by("challenge-case")?.scrollIntoView({block:"nearest",behavior:"smooth"});
    }else scrollChallenge();
  });
  by("challenge-nav-identity")?.addEventListener("click",()=>openIdentity(null));
  doors.addEventListener("click",e=>{
    const veil=e.target.closest(".challenge-door");
    if(!veil||!doors.contains(veil)||passThrough)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    returnFocus=veil;
    openIdentity(veil);
  },true);
  // Links stay in the page, and the dock follows vertical scrolling.
  const nav=by("challenge-panel")&&document.querySelector(".challenge-floating-nav");
  nav?.querySelectorAll("a[href^='#']").forEach(a=>a.addEventListener("click",()=>nav.querySelectorAll("a").forEach(x=>x.classList.toggle("active",x===a))));
  // Always present the welcome for every page load and refresh. Only the consent is remembered.
  // A returning visitor enters directly after the welcome without repeating previously approved rules.
  by("challenge-nav-welcome")?.addEventListener("click",()=>showDialog(welcome,welcomeEnter));
  showDialog(welcome,welcomeEnter);
  window.addEventListener("pageshow",event=>{
    if(event.persisted&&!welcome.open&&!rules.open&&!identity.open)showDialog(welcome,welcomeEnter);
  });
  window.BOLChallengeExperience={openIdentity:()=>openIdentity(null),showWelcome:()=>showDialog(welcome,welcomeEnter)};
})();