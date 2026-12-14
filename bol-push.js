self.addEventListener('push',event=>{
  if(!event.data)return;
  const item=event.data.json();
  event.waitUntil(self.registration.showNotification(item.title,{
    body:item.body,icon:'/images/bol-logo.jpg',tag:item.id,
    data:{url:item.url,id:item.id},timestamp:Date.now()
  }));
});
self.addEventListener('notificationclick',event=>{
  const {url,id}=event.notification.data;
  event.notification.close();
  const link=new URL(url,self.location.origin);
  if(link.origin!==self.location.origin)return;
  link.searchParams.set('notice',id);
  event.waitUntil(self.clients.openWindow(link.href));
});
