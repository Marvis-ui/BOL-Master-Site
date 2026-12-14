const {crons}=require('../vercel.json');
const hour=3600000;
function slots(now){
  const day=new Date(now);
  return crons.filter(c=>c.path.startsWith('/api/reminders/send-')).map(c=>{
    const at=day.setUTCHours(Number(c.schedule.split(' ')[1]),0,0,0);
    return at>now?at:at+24*hour;
  });
}
async function plan(now){
  const {send}=await import('@vercel/queue');
  await Promise.all(slots(now).map(at=>send('bol-reminder-clock',{at},{
    delaySeconds:Math.max(0,Math.ceil((at-Date.now())/1000)),
    retentionSeconds:26*3600,idempotencyKey:'bol-hour-'+at
  })));
  console.info('Upcoming reminder hours queued');
}
module.exports={plan,slots};
