const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const read=name=>fs.readFileSync(path.join(process.cwd(),name),'utf8');
function rows(file,variable){
  const source=read(file).split('window.'+variable+' =').at(1);
  return JSON.parse(source.slice(0,source.indexOf('];')+1));
}
function pdf(row){
  try{
    const u=new URL(row.pdfUrl);
    return row.pdfPublic!==false && u.protocol==='https:' &&
      (['drive.google.com','docs.google.com'].includes(u.hostname) ||
       (u.origin==='https://bolchristianfellowship.eu' && /^\/sermon-pdfs\/[a-z0-9-]+\.pdf$/.test(u.pathname)));
  }catch{return false}
}
const hash=value=>crypto.createHash('sha256').update(value).digest('hex').slice(0,24);
function library(){
  return JSON.parse(read('church-library.json')).filter(r=>r.visibility==='public');
}
function catalog(){
  const entries=new Map();
  function add(kind,key,title){
    if(key && title)entries.set(kind+'-'+hash(key),String(title).slice(0,140));
  }
  for(const s of rows('sermons-data.js','BOL_SERMONS')){
    if(s.body?.trim()||pdf(s))add('sermon',s.id,s.title);
  }
  for(const a of rows('gallery-albums.js','BOL_GALLERY_ALBUMS')){
    if(/^https:\/\/photos\.app\.goo\.gl\/[\w-]+\/?$/.test(a.url))add('album',a.url.replace(/\/$/,''),a.title);
  }
  for(const r of library()){
    if(r.kind==='event' && /^https:\/\//.test(r.url))add('album',r.url.replace(/\/$/,''),r.title);
  }
  return entries;
}
function update(previous,entries,now){
  const known=new Set(previous.known);
  const notices=previous.notices.filter(n=>now-n.at<14*86400000);
  for(const id of entries.keys()){
    if(!known.has(id)){known.add(id);notices.push({id,at:now})}
  }
  return {known:[...known],notices};
}
function announcements(snapshot,entries){
  const groups=new Map();
  for(const {id,at} of snapshot.notices){
    if(!entries.has(id))continue;
    const sermon=id.startsWith('sermon-');
    const key=(sermon?'sermon-':'album-')+at;
    if(!groups.has(key))groups.set(key,{id:key,at,title:sermon?'New sermon':'New Memory Lane album',
      url:sermon?'/sermons.html':'/gallery.html',titles:[]});
    groups.get(key).titles.push(entries.get(id));
  }
  return [...groups.values()].map(({titles,...item})=>({
    ...item,title:titles.length===1?item.title:titles.length+' '+item.title.replace('New','new')+'s',
    body:titles.join(' • ').slice(0,210)
  }));
}
let verses;
function daily(){
  verses ||= rows('daily-verses.js','BOL_DAILY_VERSES');
  const quotes=new Map(library().filter(r=>r.kind==='quote').map(r=>[r.date,r]));
  return date=>{
    const q=quotes.get(date);
    // Vienna midnight falls on the preceding UTC date, matching daily-quotes.html.
    const index=Math.floor(Date.parse(date+'T00:00:00+01:00')/86400000)%verses.length;
    return q?{ref:q.reference,text:q.description}:verses[index];
  };
}
module.exports={catalog,update,announcements,daily};
