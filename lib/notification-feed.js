const fs = require('node:fs');
const path = require('node:path');
const calendarMonth = require('../church-schedule');
const data = require('../boldata');
const hour = 3600000;
const day = 24 * hour;
const zone = 'Europe/Vienna';
const parts = new Intl.DateTimeFormat('sv-SE', {timeZone:zone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', hourCycle:'h23'});
function localTime(date, h) {
  const utc = Date.parse(date + 'T' + String(h).padStart(2,'0') + ':00:00Z');
  const localHour = Number(parts.formatToParts(utc).find(x=>x.type==='hour').value);
  return utc - (localHour-h)*hour;
}
function feed(now = Date.now()) {
  const items = [];
  const challenge = '/bible-challenge.html#challenge-panel';
  const add = (id,at,title,body,url,extra={})=>{
    if(at<=now && at>now-30*day) items.push({id,at,title,body,url,...extra});
  };
  const finale = Date.UTC(2026,11,25,6);
  const closing = new Map();
  for(let n=1;n<=24;n++){
    const at = Date.UTC(2026,11,n,6);
    const end = Math.min(at+3*day,finale);
    add('open-2026-'+n,at,'Day '+n+' is open','Explore today’s Bible Challenge and submit your answer.',challenge,{end});
    if(!closing.has(end)) closing.set(end,[]);
    closing.get(end).push(n);
  }
  for(const [end,days] of closing) {
    add('due-'+end,end-5*hour,'Bible Challenge','Submit by 7 AM Vienna time.',challenge,{days,end});
  }
  add('finale-2026',finale,'The Bible Challenge has ended','See the official answers and results.', '/bible-challenge.html');
  const source = fs.readFileSync(path.join(process.cwd(),'calendar-editor-data.js'),'utf8');
  const edits = JSON.parse(source.slice(source.indexOf('['),source.lastIndexOf(']')+1));
  const months = new Map();
  const today = Date.parse(parts.format(now).slice(0,10)+'T12:00Z');
  function events(t) {
    const date=new Date(t), y=date.getUTCFullYear(), m=date.getUTCMonth(), key=y*12+m;
    if(!months.has(key)) months.set(key,new Map(calendarMonth(y,m,edits,data)));
    return (months.get(key).get(date.getUTCDate())||[]).filter(label=>!/^🎂|date tba/i.test(label));
  }
  for(let t=today-30*day;t<=today;t+=day) {
    const date=new Date(t).toISOString().slice(0,10);
    const tomorrow=events(t+day);
    const link='/calendar.html?date='+new Date(t+day).toISOString().slice(0,10)+'#calendar-agenda-list';
    if(tomorrow.length) add('event-'+date,localTime(date,18),'Tomorrow at Beacon of Light',tomorrow.join(' • '),link);
    if(new Date(t).getUTCDay()===1) {
      const week=[];
      for(let j=0;j<7;j++){
        const when=t+j*day, list=events(when);
        if(list.length) week.push(new Date(when).toLocaleDateString('en-GB',{weekday:'short',timeZone:zone})+': '+list.join(', '));
      }
      if(week.length) add('week-'+date,localTime(date,9),'This week at Beacon of Light',week.join(' • '),'/calendar.html?date='+date+'#calendar-agenda-list');
    }
  }
  return items.sort((a,b)=>b.at-a.at);
}
module.exports=feed;
