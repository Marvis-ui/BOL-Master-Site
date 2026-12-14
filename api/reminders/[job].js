const crypto = require('node:crypto');
const { put, get, del } = require('@vercel/blob');
const dispatch=require('../../lib/deliver-notices');
const feed = require('../../lib/notification-feed');
const origin = 'https://bolchristianfellowship.eu';
const privateBlob = {access:'private',addRandomSuffix:false};
const publications=require('../../lib/publications');
const baseline=require('../../lib/published-baseline.json');
const snapshotPath='publications/history-v1.json';
const viennaHour=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Vienna',hour:'2-digit',hourCycle:'h23'});
let cached;
async function uploads(now,scheduled){
  const check=scheduled && ['08','18'].includes(viennaHour.format(now));
  if(scheduled&&!check)return [];
  try{
    if(!check && cached && now-cached.at<60000)return cached.items;
    const entries=publications.catalog();
    const file=await get(snapshotPath,{access:'private',useCache:false});
    let snapshot=file?await new Response(file.stream).json():baseline;
    if(check){
      const next=publications.update(snapshot,entries,now);
      if(JSON.stringify(next)!==JSON.stringify(snapshot)){
        await put(snapshotPath,JSON.stringify(next),{...privateBlob,allowOverwrite:true});
      }
      snapshot=next;
    }
    const items=publications.announcements(snapshot,entries);
    cached={at:now,items};
    return items;
  }catch(e){console.error('Publication check failed',e.name);return []}
}
function valid(sub) {
  try {
    const u = new URL(sub.endpoint);
    return u.protocol==='https:' && !u.port && !u.username && !u.password &&
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(u.hostname) &&
      /^[-_a-zA-Z0-9]{87}={0,1}$/.test(sub.keys.p256dh) && /^[-_a-zA-Z0-9]{22}={0,2}$/.test(sub.keys.auth);
  } catch {return false}
}
function protect(value) {
  const iv=crypto.randomBytes(12);
  const c=crypto.createCipheriv('aes-256-gcm',Buffer.from(process.env.BOL_PUSH_ENCRYPTION,'hex'),iv);
  return Buffer.concat([iv,c.update(JSON.stringify(value)),c.final(),c.getAuthTag()]);
}
module.exports=async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  const job=req.query.job;
  try {
    if(job==='feed' && req.method==='GET'){
      const now=Date.now();
      const items=feed(now).concat(await uploads(now,false)).sort((a,b)=>b.at-a.at);
      return res.json({items,key:process.env.BLOB_READ_WRITE_TOKEN?process.env.BOL_PUSH_PUBLIC:null});
    }
    if(job==='device' && req.method==='POST'){
      if(req.headers.origin!==origin || !req.headers['content-type']?.startsWith('application/json'))return res.status(403).end();
      const {sub,token,remove}=req.body||{};
      if(!valid(sub)||JSON.stringify(req.body).length>4096 || (token && typeof token!=='string'))return res.status(400).end();
      let chess=null;
      const choice=req.body.chess;
      if(choice && Number.isInteger(choice.year)){
        const {year,player,receipt}=choice;
        if(!player)chess={year,role:'interested'};
        else if(typeof player==='string' && receipt===crypto.createHmac('sha256',process.env.BOL_PUSH_ENCRYPTION)
          .update('chess-player:'+year+':'+player).digest('base64url'))chess={year,role:'player'};
      }
      const name='devices/'+crypto.createHash('sha256').update(sub.endpoint+'|'+sub.keys.auth).digest('hex')+'.bin';
      if(remove)await del(name);
      else await put(name,protect({chess,sub:{endpoint:sub.endpoint,keys:sub.keys},token:token||'',since:Date.now()}),{...privateBlob,allowOverwrite:true});
      return res.status(204).end();
    }
    if(!process.env.CRON_SECRET || req.headers.authorization!=='Bearer '+process.env.CRON_SECRET || req.method!=='GET')return res.status(401).end();
    const now=Date.now();
    // Each daily cron also prepares future wake-ups. Keep sending if the queue is unavailable.
    const queued=job==='clock';
    const planning=!queued && process.env.VERCEL_ENV==='production'
      ? require('../../lib/reminder-clock').plan(now).catch(e=>console.error('Reminder clock unavailable',e.name))
      : null;
    // The opening stays public in the bell. Only interested devices get a push.
    const items=feed(now).concat(await uploads(now,true)).filter(i=>!i.id.startsWith("change-") && now-i.at<(i.id.startsWith("verse-")?7200000:3600000) && (!i.end||i.end>now))
      .map(i=>i.audience==='bell' && i.id==='chess-open-'+i.year
        ? {...i,audience:'interested'} : i)
      .filter(i=>i.audience!=='bell');
    const result=await dispatch(items);
    console.info('Reminder run',job,items.map(i=>i.id),result);
    await planning;
    return res.json(result);
  }catch(error){console.error('Reminder operation failed',job,error.name);return res.status(503).json({error:'Unavailable'})}
};

