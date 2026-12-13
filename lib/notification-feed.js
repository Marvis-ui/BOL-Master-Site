const fs = require('node:fs');
const path = require('node:path');
const calendarMonth = require('../church-schedule');
const data = require('../boldata');
const publications=require('./publications');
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
  const year=Number(parts.format(now).slice(0,4));
  const chess='/chess.html#registration-state';
  const board='/chess.html#tournament-heading';
  const deadline=Date.UTC(year,6,31,22); // Midnight in Vienna, August 1
  const reminder={year,audience:'interested',end:deadline};
  add('chess-open-'+year,localTime(year+'-01-01',7),'Youth chess registration is open',
    'Join the '+year+' Champions League Chess roster by July 31.',chess,{year,audience:'bell'});
  for(const [date,label] of [[24,'in one week'],[30,'tomorrow']]){
    add('chess-due-'+year+'-'+date,Date.UTC(year,6,date,7),'Youth chess registration closes '+label,
      'Register by the end of July 31, Vienna time.',chess,{...reminder,end:Date.UTC(year,6,date,22)});
  }
  add('chess-league-'+year,Date.UTC(year,7,1,7),'Chess registration has closed',
    'Check the tournament board for August matchups.',board,{year,audience:'player'});
  // Group results into one morning update per day, even after several edits.
  const roster=path.join(process.cwd(),'chess-tournament.json');
  if(now>=deadline && fs.existsSync(roster)){
    try{
      const season=JSON.parse(fs.readFileSync(roster,'utf8')).seasons[year];
      for(const [date,phase] of Object.entries(season?.news||{})){
        const title=phase==='finished'?'Final chess results are in':phase==='playoff'?'Chess playoff update':'Chess standings updated';
        add('chess-board-'+date,localTime(date,9),title,'See the tournament board for details.',board,{year,audience:'player'});
      }
    }catch{console.warn('Chess updates unavailable')}
  }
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
    add('due-'+end,end-11*hour,'Bible Challenge','Submit by 7 AM Vienna time.',challenge,{days,end});
  }
  add('finale-2026',finale,'The Bible Challenge has ended','See the official answers and results.', '/bible-challenge.html');
  // Only link today's verse, since the featured card rotates at midnight.
  const date=parts.format(now).slice(0,10);
  try{
    const verse=publications.daily()(date);
    add('verse-'+date,localTime(date,8),'Daily Bible verse · '+verse.ref,
      verse.text.length>200?verse.text.slice(0,197)+'…':verse.text,'/daily-quotes.html');
  }catch{console.warn('Daily verse unavailable')}
  const source = fs.readFileSync(path.join(process.cwd(),'calendar-editor-data.js'),'utf8');
  const edits = JSON.parse(source.slice(source.indexOf('['),source.lastIndexOf(']')+1));
  const {sameDay}=require('./calendar-notices');
  for(const row of edits){
    const n=row.notice;
    if(n && n.at<=now && n.at>now-30*day)items.push(n);
  }
  const months = new Map();
  const today = Date.parse(parts.format(now).slice(0,10)+'T12:00Z');
  function events(t) {
    const date=new Date(t), y=date.getUTCFullYear(), m=date.getUTCMonth(), key=y*12+m;
    if(!months.has(key)) months.set(key,new Map(calendarMonth(y,m,edits,data)));
    return (months.get(key).get(date.getUTCDate())||[]).filter(label=>!/^🎂|date tba|\bchess\b/i.test(label));
  }
  for(const group of sameDay(events(today))){
    const at=localTime(date,group.hour);
    const end=at+(group.until-group.hour*60)*60000;
    if(now<end)add('today-'+date+'-'+group.hour,at,'Today at Beacon of Light',
      group.labels.join(' • ').slice(0,360),'/calendar.html?date='+date+'#calendar-agenda-list',{end});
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

