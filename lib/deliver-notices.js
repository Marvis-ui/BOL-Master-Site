const crypto = require('node:crypto');
const { put, get, list, del } = require('@vercel/blob');
const push = require('web-push');
const origin = 'https://bolchristianfellowship.eu';
const participantApi = 'https://xmirodkkhuvkplwcwhyl.supabase.co/functions/v1/bol-challenge-participants';
const privateBlob = {access:'private',addRandomSuffix:false};
async function readSubscription(name) {
  const file=await get(name,{access:'private',useCache:false});
  if(!file) return;
  const bytes=Buffer.from(await new Response(file.stream).arrayBuffer());
  const c=crypto.createDecipheriv('aes-256-gcm',Buffer.from(process.env.BOL_PUSH_ENCRYPTION,'hex'),bytes.subarray(0,12));
  c.setAuthTag(bytes.subarray(-16));
  return JSON.parse(Buffer.concat([c.update(bytes.subarray(12,-16)),c.final()]).toString());
}
async function remaining(token,days) {
  if(!token) return [];
  const res=await fetch(participantApi,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'me',token}),signal:AbortSignal.timeout(6000)});
  if(!res.ok) return [];
  const {submitted}=await res.json();
  return days.filter(n=>!submitted.some(row=>Number(row.day)===n));
}
async function deliver(name,items) {
  const entry=await readSubscription(name);
  if(!entry) return;
  let accepted=0;
  for(const item of items) {
    if(item.audience && (entry.chess?.year!==item.year || entry.chess.role!==item.audience))continue;
    if(entry.since>item.at) continue;
    const message={...item};
    if(item.days) {
      const days=await remaining(entry.token,item.days);
      if(!days.length) continue;
      message.title=(days.length===1?'Day ':'Days ')+days.join(', ')+' closing soon';
    }
    try {
      await push.sendNotification(entry.sub,JSON.stringify(message),{
        TTL:Math.min(14400,Math.floor(((item.end||Date.now()+14400000)-Date.now())/1000)),
        timeout:7000,topic:crypto.createHash('sha256').update(item.id).digest('hex').slice(0,32)
      });
      accepted++;
    } catch(e) {
      if([404,410].includes(e.statusCode)){await del(name);return accepted}
      console.warn("Push rejected",e.statusCode||e.name);
      throw e;
    }
  }
  return accepted;
}
async function dispatch(items){
  if(!items.length) return {processed:0};
  push.setVapidDetails(origin,process.env.BOL_PUSH_PUBLIC,process.env.BOL_PUSH_PRIVATE);
  const claimed=[];
  for(const item of items){
    try {await put('sent/'+item.id+'.txt',String(Date.now()),{...privateBlob,allowOverwrite:false});claimed.push(item)}
    catch(e){if(!/already exists/i.test(e.message))throw e}
  }
  if(!claimed.length)return {processed:0};
  let cursor,processed=0,failed=0,accepted=0;
  do {
    const page=await list({prefix:'devices/',cursor,limit:100});
    for(let i=0;i<page.blobs.length;i+=12){
      const results=await Promise.allSettled(page.blobs.slice(i,i+12).map(b=>deliver(b.pathname,claimed)));
      failed+=results.filter(x=>x.status==='rejected').length;
      for(const r of results)if(r.status==="fulfilled")accepted+=r.value||0;
      processed+=results.length;
    }
    cursor=page.cursor;
  }while(cursor);
  return {processed,failed,accepted};
}
module.exports=dispatch;
