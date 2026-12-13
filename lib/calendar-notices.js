const month=require('../church-schedule');
const data=require('../boldata');
const excluded=/^🎂|date tba|\bchess\b/i;
const dateFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'});
const display=d=>new Date(d+'T12:00Z').toLocaleDateString('en-GB',{timeZone:'Europe/Vienna',day:'numeric',month:'short',year:'numeric'});
const label=r=>[r.title,r.time,r.place].filter(Boolean).join(' · ');
function scheduled(rows,date,text){
  const [y,m,d]=date.split('-').map(Number);
  return new Map(month(y,m-1,rows,data)).get(d)?.includes(text);
}
function changesFor(current,next,changes,now){
  const today=dateFormat.format(now);
  const notices=[];
  const old=new Map(current.map(r=>[r.id,r]));
  const pair=changes.length===2 && changes[0].mode==='cancel' && changes[1].mode==='add' ? changes[1] : null;
  if(pair && !scheduled(current,changes[0].date,old.has(changes[0].id)?label(old.get(changes[0].id)):changes[0].original)){
    throw Error('The original event was not found. Check the original date and label.');
  }
  for(const row of changes){
    const was=old.get(row.id);
    if(was?.notice && was.date===row.date && was.mode===row.mode && label(was)===label(row) && was.original===row.original)row.notice=was.notice;
    if(row===pair||row.mode==='birthday'||was?.mode==='birthday')continue;
    const before=was&&was.mode!=='cancel'?label(was):row.original;
    const from=was?.date||row.date;
    const dest=pair||row;
    const cancel=!pair&&row.mode==='cancel';
    const after=cancel?'':label(dest);
    if(!before||excluded.test(before)||excluded.test(after)||dest.date<today)continue;
    if(from===dest.date && before===after)continue;
    if(!scheduled(current,from,before)||scheduled(next,from,before))continue;
    if(!cancel&&!scheduled(next,dest.date,after))continue;
    const title=cancel?'Event cancelled':'Event rescheduled';
    const body=display(from)+' · '+before.slice(0,120)+(cancel?' has been cancelled.':' → '+display(dest.date)+' · '+after.slice(0,145));
    const notice={id:'change-'+require('node:crypto').randomUUID(),title,body,at:now,
      url:'/calendar.html?date='+dest.date+'#calendar-agenda-list'};
    dest.notice=notice;
    notices.push(notice);
  }
  return notices;
}
function sameDay(labels){
  const groups=new Map();
  for(const text of labels){
    if(excluded.test(text)||/^(Monthly Worship|40 Days Prayer|End-of-Year Prayers)\b/i.test(text))continue;
    const match=text.match(/\b(\d{1,2}):(\d{2})\s*(AM|PM)?\b/i);
    const start=match?(match[3]?Number(match[1])%12+(/pm/i.test(match[3])?12:0):Number(match[1]))*60+Number(match[2]):null;
    if(start!==null&&start<=480)continue;
    const hour=start>=1140?18:8;
    if(!groups.has(hour))groups.set(hour,{hour,labels:[],until:1440});
    const group=groups.get(hour);
    group.labels.push(text);
    if(start)group.until=Math.min(group.until,start);
  }
  return [...groups.values()];
}
module.exports={changesFor,sameDay};
