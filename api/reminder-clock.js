// Delayed callbacks can belong to a prior deployment. Run the current production feed.
async function wake({at}){
  if(process.env.VERCEL_ENV!=='production'||!Number.isSafeInteger(at))return;
  const age=Date.now()-at;
  if(age>=3600000)return;
  if(age<0||!process.env.CRON_SECRET)throw Error('Clock not ready');
  const response=await fetch('https://bolchristianfellowship.eu/api/reminders/clock',{
    headers:{authorization:'Bearer '+process.env.CRON_SECRET},
    redirect:'error',cache:'no-store',signal:AbortSignal.timeout(49000)
  });
  if(!response.ok)throw Error('Reminder run failed '+response.status);
  console.info('Scheduled reminders',at,await response.json());
}
module.exports=async function handler(req,res){
  const {QueueClient}=await import('@vercel/queue');
  return new QueueClient().handleNodeCallback(wake)(req,res);
};
