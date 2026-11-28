(function(){
"use strict";
const dialog=document.getElementById("challenge-rules-scroll");
const body=document.getElementById("challenge-scroll-body");
const ack=document.getElementById("challenge-rules-ack");
const proceed=document.getElementById("challenge-rules-continue");
const status=document.getElementById("challenge-scroll-hint");
if(!dialog||!body||!ack||!proceed)return;
const KEY="bol-challenge-rules-read-2026-v1";
try{if(localStorage.getItem(KEY)==="yes")return}catch{}
let reached=false;
function checkEnd(){
 if(reached)return;
 const end=body.scrollTop+body.clientHeight>=body.scrollHeight-30;
 if(end){reached=true;ack.disabled=false;status.textContent="You've reached the end. Tick the acknowledgement to continue."}
}
ack.addEventListener("change",()=>{proceed.disabled=!(reached&&ack.checked)});
body.addEventListener("scroll",checkEnd,{passive:true});
const prevent=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation()}};
dialog.addEventListener("cancel",e=>e.preventDefault());
dialog.addEventListener("keydown",prevent);
proceed.addEventListener("click",()=>{
 if(!(reached&&ack.checked))return;
 try{localStorage.setItem(KEY,"yes")}catch{}
 dialog.close();
 document.getElementById("challenge-account-title")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});
});
if(typeof dialog.showModal==="function"){dialog.showModal();setTimeout(checkEnd,50)}
else{dialog.setAttribute("open","");checkEnd()}
})();