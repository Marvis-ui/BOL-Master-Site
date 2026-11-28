/* BOL Curiosity & Fellowship: deterministic weekly prompts, local-only notes, live-link directory.
 * No account, cookies, external analytics, form submission or personal data upload. */
(function(){
"use strict";
const data=window.BOL_CURIOSITY_DATA;
const $=id=>document.getElementById(id);
if(!data || !$("week-cards"))return;
const MS_DAY=86400000, MS_WEEK=7*MS_DAY;
const VENUE_WEEK=data.venues, AI=data.ai, RESEARCH=data.research, CREATIVE=data.creative;
const friendlyTracks={"Out & About":"Have you tried a new place?","AI & Technology":"Have you tried AI?","Research & Ideas":"Did you know that…?","Create & Enjoy":"Something creative"};
const launch=Date.parse(data.launch+"T00:00:00Z");
function viennaDate(){
 const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const d=Object.fromEntries(parts.map(p=>[p.type,p.value]));
 return new Date(Date.UTC(+d.year,+d.month-1,+d.day));
}
function monday(date){
 const d=new Date(date.getTime());
 const day=(d.getUTCDay()+6)%7;
 d.setUTCDate(d.getUTCDate()-day);return d;
}
function iso(date){return date.toISOString().slice(0,10)}
const thisMonday=monday(viennaDate()),weekIndex=Math.max(0,Math.round((thisMonday.getTime()-launch)/MS_WEEK));
const activeWeekStart=new Date(launch+weekIndex*MS_WEEK),weekKey=iso(activeWeekStart);
const SUNDAY=new Date(activeWeekStart.getTime()+6*MS_DAY);
function readable(date,year=true){return date.toLocaleDateString("en-GB",{timeZone:"UTC",day:"numeric",month:"short",...(year?{year:"numeric"}:{})})}
function save(key,value){try{localStorage.setItem(key,value)}catch{}}
function load(key){try{return localStorage.getItem(key)||""}catch{return ""}}
function h(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n}
function safeLink(url){
 try{const u=new URL(url);return u.protocol==="https:"?u.href:""}catch{return""}
}
function link(label,href,className){
 const a=h("a",className,label);a.href=safeLink(href)||"#places";a.target="_blank";a.rel="noopener noreferrer";return a;
}
function weekChoices(i){
 const venue=VENUE_WEEK[i%VENUE_WEEK.length],a=AI[i%AI.length],r=RESEARCH[i%RESEARCH.length],c=CREATIVE[i%CREATIVE.length];
 return[
  {type:"Out & About",title:venue.title,description:venue.description,task:"Explore the location or research it from home. "+venue.question,source:venue.source,budget:venue.budget},
  {type:"AI & Technology",title:a[0],description:a[1],task:a[2],share:a[3],budget:"Free / at home"},
  {type:"Research & Ideas",title:r[0],description:r[1],task:r[1],share:r[2],budget:"Free / at home"},
  {type:"Create & Enjoy",title:c[0],description:c[1],task:c[1],share:c[2],budget:"Free / low cost"}
 ];
}
function announceChoice(selected){
 const choice=weekChoices(weekIndex)[selected];
 const name=choice?choice.title:"No activity selected yet";
 $("choice-status").textContent=selected>=0&&choice?"Your choice: "+name+". Saved privately on this device. Bring a short reflection on Sunday, if you wish.":"No activity selected yet. Your notes and choices stay on this device.";
}
function renderWeek(){
 const i=weekIndex,list=weekChoices(i),wrap=$("week-cards");wrap.replaceChildren();
 $("this-week-dates").textContent=readable(activeWeekStart,false)+" – "+readable(SUNDAY);
 $("current-week-label").textContent="This week's discovery · Sunday sharing "+readable(SUNDAY);
 let selected=Number(load("bol-curiosity-choice:"+weekKey));if(!load("bol-curiosity-choice:"+weekKey))selected=-1;
 for(let k=0;k<list.length;k++){
  const item=list[k],card=h("article","curiosity-week-card");if(k===selected)card.classList.add("is-selected");
  const top=h("div","curiosity-card-top");top.append(h("span","curiosity-track",friendlyTracks[item.type]||item.type),h("span","curiosity-cost",item.budget));
  const title=h("h3","",item.title),desc=h("p","",item.description);
  const details=h("details","curiosity-card-details"),detailSummary=h("summary","","See the activity & Sunday question");
  const detailContent=h("div","curiosity-card-details-body");
  const prompt=h("p","curiosity-prompt");prompt.append(h("strong","",item.type==="Out & About"?"Sunday reflection: ":"Your task: "),document.createTextNode(item.task));
  detailContent.append(desc,prompt);
  if(item.share){const share=h("p","");share.append(h("strong","","On Sunday: "),document.createTextNode(item.share));detailContent.append(share)}
  details.append(detailSummary,detailContent);
  card.append(top,title,details);
  const actions=h("div","curiosity-card-actions");
  const btn=h("button","choose-button",k===selected?"✓ Chosen for this week":"Choose this activity");
  btn.type="button";btn.setAttribute("aria-pressed",String(k===selected));
  btn.addEventListener("click",()=>{save("bol-curiosity-choice:"+weekKey,String(k));renderWeek()});
  actions.append(btn);
  if(item.source)actions.append(link("Official information ↗",item.source,"open-source"));
  if(item.type==="AI & Technology"){
   const copy=h("button","open-source","Copy AI prompt");copy.type="button";
   copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(item.task);copy.textContent="✓ Prompt copied"}catch{copy.textContent="Select and copy the task above"}});
   actions.append(copy);
  }
  card.append(actions);wrap.append(card);
 }
 announceChoice(selected);
 const notes=$("weekly-notes");notes.value=load("bol-curiosity-notes:"+weekKey);
}
function createEvent(evt){
 const card=h("article","curiosity-event-card");
 card.append(h("span","curiosity-event-date",evt.when),h("h3","",evt.title),h("p","",evt.description),h("p","curiosity-event-meta",evt.where+" · "+evt.budget));
 card.append(h("p","",evt.mobility));
 card.append(link("Event details & booking ↗",evt.url));
 return card;
}
function renderEvents(){
 const today=iso(viennaDate()),future=iso(new Date(viennaDate().getTime()+28*MS_DAY));
 const events=data.events.filter(e=>e.end>=today&&e.start<=future).sort((a,b)=>a.start.localeCompare(b.start)).slice(0,8);
 const wrap=$("current-events-list");wrap.replaceChildren();
 if(events.length===0)wrap.append(h("p","curiosity-empty","No individually verified dated events currently listed. Choose an official event calendar below."));
 else {
   const more=events.length>3;
   const cards=events.map(createEvent);
   cards.forEach((card,i)=>{if(i>=3)card.hidden=true;wrap.append(card)});
   if(more){const button=h("button","club-show-more","Show all "+events.length+" events");button.type="button";
     button.addEventListener("click",()=>{const expand=button.getAttribute("aria-expanded")!=="true";cards.forEach((card,i)=>{if(i>=3)card.hidden=!expand});button.setAttribute("aria-expanded",String(expand));button.textContent=expand?"Show fewer events":"Show all "+events.length+" events"});
     button.setAttribute("aria-expanded","false");wrap.after(button);
   }
 }
 $("events-updated").textContent="Individual examples last verified "+data.lastReviewed+". Dates are automatically hidden after an event ends; new listings require an editorial refresh. Always confirm current costs, booking and access on the organiser's website.";
}
function renderPlaces(filter){
 const wrap=$("places-list");wrap.replaceChildren();
 const oldMore=$("places-more");if(oldMore)oldMore.remove();
 const places=data.venues.filter(p=>filter==="all"||filter==="free"&&p.costTier==="free"||filter==="seated"&&p.seated||filter==="courses"&&p.courses||filter==="daytrip"&&p.daytrip);
 if(!places.length){wrap.append(h("p","curiosity-empty","No experiences match this filter yet."));return}
 const cards=[];
 for(const place of places){
  const card=h("article","curiosity-place-card");
  card.append(h("span","curiosity-place-sub",place.category.toUpperCase()),h("h3","",place.title),h("p","",place.description));
  const tags=h("div","curiosity-place-tags");tags.append(h("span","",place.budget),h("span","",place.movement));
  card.append(tags);
  if(place.address)card.append(h("p","",place.address));
  card.append(link("View official information ↗",place.source));
  if(place.address){const url="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(place.address);card.append(link("View on the map ↗",url))}
  if(cards.length>=4)card.hidden=true;
  cards.push(card);wrap.append(card);
 }
 if(cards.length>4){const more=h("button","club-show-more","Show all "+cards.length+" places");more.id="places-more";more.type="button";more.setAttribute("aria-expanded","false");
   more.addEventListener("click",()=>{const expanded=more.getAttribute("aria-expanded")!=="true";cards.forEach((card,i)=>{if(i>=4)card.hidden=!expanded});more.setAttribute("aria-expanded",String(expanded));more.textContent=expanded?"Show fewer places":"Show all "+cards.length+" places"});
   wrap.after(more);
 }
}
function renderVideos(category="all"){
 const wrap=$("wonder-video-list");if(!wrap)return;
 const items=(window.BOL_CURIOSITY_VIDEOS||[]).filter(v=>category==="all"||v.category===category);
 wrap.replaceChildren();
 const btn=$("wonder-videos-more");
 if(!items.length){wrap.append(h("p","curiosity-empty","No videos in this category yet."));if(btn)btn.hidden=true;return}
 const cards=[];
 items.forEach((v,i)=>{
   const card=h("article","club-video-card");
   const top=h("div","club-video-top");top.append(h("span","club-video-icon",v.icon),h("span","club-video-category",v.category));
   card.append(top,h("h3","",v.title),h("p","club-video-description",v.description));
   const info=h("p","club-video-creator",v.creator+" · "+v.length);
   const question=h("p","club-video-question","For Sunday: "+v.question);
   card.append(info,question,link("▶ Watch the explanation on YouTube ↗",v.url,"club-video-link"));
   if(i>=3)card.hidden=true;
   cards.push(card);wrap.append(card);
 });
 if(btn){btn.hidden=items.length<=3;btn.setAttribute("aria-expanded","false");btn.textContent="See all "+items.length+" explanations";
   btn.onclick=()=>{const expanded=btn.getAttribute("aria-expanded")!=="true";cards.forEach((card,i)=>{if(i>=3)card.hidden=!expanded});btn.setAttribute("aria-expanded",String(expanded));btn.textContent=expanded?"Show fewer explanations":"See all "+items.length+" explanations";};
 }
}
function record(i){
 const date=new Date(launch+i*MS_WEEK),sunday=new Date(date.getTime()+6*MS_DAY);
 const card=h("article","curiosity-history-card");
 card.append(h("h3","",readable(date,false)+" – "+readable(sunday)),h("p","", "Four activities offered during this week:"));
 const detail=h("details"),sum=h("summary","","View the week's ideas");detail.append(sum);
 const ul=h("ul");
 weekChoices(i).forEach(x=>ul.append(h("li","",(friendlyTracks[x.type]||x.type)+": "+x.title)));
 detail.append(ul);card.append(detail);return card;
}
function renderHistory(){
 const last=$("previous-weeks"),archive=$("archive-list");
 last.replaceChildren();
 let found=0;
 for(let i=weekIndex-1;i>=Math.max(0,weekIndex-4);i--){last.append(record(i));found++}
 if(found===0)last.append(h("p","curiosity-empty","This series begins in the week of 23 November 2026. Earlier weeks will appear here as they pass."));
 archive.replaceChildren();
 const query=$("archive-search").value.trim().toLocaleLowerCase();
 let archived=0;
 for(let i=weekIndex-5;i>=0;i--){
  const s=new Date(launch+i*MS_WEEK),listing=weekChoices(i);
  const haystack=[readable(s),...listing.map(x=>x.title+" "+x.type)].join(" ").toLocaleLowerCase();
  if(query&&!haystack.includes(query))continue;
  archive.append(record(i));archived++;
 }
 if(!archived)archive.append(h("p","curiosity-empty",weekIndex<5?"The historical archive will populate automatically after the first five weeks.": "No archived weeks match your search."));
}
$("weekly-notes").addEventListener("input",e=>{save("bol-curiosity-notes:"+weekKey,e.target.value);$("notes-feedback").textContent="Saved locally — not submitted."});
$("copy-notes").addEventListener("click",async()=>{
 const savedChoice=load("bol-curiosity-choice:"+weekKey),chosen=savedChoice===""?-1:Number(savedChoice),item=weekChoices(weekIndex)[chosen];
 const val="BOL Sunday Discovery — "+readable(SUNDAY)+"\nActivity: "+(item?item.title:"Personal discovery")+"\n"+($("weekly-notes").value.trim()||"(Add your reflection before sharing)");
 try{await navigator.clipboard.writeText(val);$("notes-feedback").textContent="Copied! Paste into a message or note when you choose."}catch{$("weekly-notes").focus();$("weekly-notes").select();$("notes-feedback").textContent="Clipboard permission unavailable. Select and copy your notes manually."}
});
document.querySelectorAll("[data-places-filter]").forEach(button=>button.addEventListener("click",()=>{
 const value=button.dataset.placesFilter;
 document.querySelectorAll("[data-places-filter]").forEach(b=>{const active=b===button;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});
 renderPlaces(value);
}));
$("archive-search").addEventListener("input",renderHistory);
const big=$("text-toggle");if(load("bol-curiosity-large-text")==="yes"){document.body.classList.add("is-large-type");big.setAttribute("aria-pressed","true");big.textContent="A− Standard text"}
big.addEventListener("click",()=>{
 const on=document.body.classList.toggle("is-large-type");big.setAttribute("aria-pressed",String(on));big.textContent=on?"A− Standard text":"A+ Larger text";save("bol-curiosity-large-text",on?"yes":"no");
});

function renderQuote(){
 const list=Array.isArray(data.quotes)?data.quotes:[];
 if(!list.length)return;
 const quote=$("club-quote-text");
 if(quote)quote.textContent="“"+list[weekIndex%list.length]+"”";
 const note=$("club-quote-note");
 if(note)note.textContent="BOL weekly reflection · "+readable(activeWeekStart,false)+" – "+readable(SUNDAY);
}
function prepareQuicklinks(){
 const menu=$("club-quicklinks"),toggle=$("club-quicklinks-toggle");
 if(!menu||!toggle)return;
 const links=[...menu.querySelectorAll('a[href^="#"]')];
 const close=()=>{menu.classList.remove("is-open");toggle.setAttribute("aria-expanded","false")};
 const open=()=>{menu.classList.add("is-open");toggle.setAttribute("aria-expanded","true")};
 toggle.addEventListener("click",()=>{menu.classList.contains("is-open")?close():open()});
 function reveal(id,smooth){
   const target=$(id);
   if(!target)return;
   if(target.tagName.toLowerCase()==="details")target.open=true;
   links.forEach(a=>{const selected=a.hash==="#"+id;a.classList.toggle("active",selected);if(selected)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current")});
   close();
   requestAnimationFrame(()=>target.scrollIntoView({behavior:smooth&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches?"smooth":"auto",block:"start"}));
 }
 links.forEach(a=>a.addEventListener("click",event=>{event.preventDefault();const id=a.hash.slice(1);history.replaceState(null,"","#"+id);reveal(id,true)}));
 window.addEventListener("hashchange",()=>{const id=decodeURIComponent(location.hash.slice(1));if(id)reveal(id,false)});
 document.addEventListener("click",event=>{if(!menu.contains(event.target))close()});
 document.addEventListener("keydown",event=>{if(event.key==="Escape"&&menu.classList.contains("is-open")){close();toggle.focus()}});
 if(location.hash.length>1)reveal(decodeURIComponent(location.hash.slice(1)),false);
}

document.querySelectorAll("[data-video-filter]").forEach(button=>button.addEventListener("click",()=>{
 document.querySelectorAll("[data-video-filter]").forEach(b=>{const active=b===button;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});
 renderVideos(button.dataset.videoFilter);
}));
renderWeek();renderEvents();renderPlaces("all");renderVideos();renderHistory();
renderQuote();prepareQuicklinks();
})();
