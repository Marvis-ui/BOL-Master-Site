/* Beacon of Light: Contact page category tiles and honest mailto hand-off.
 * No visitor information is sent to BOL by this webpage. Sending requires the visitor's email app. */
(function(){
"use strict";
const form=document.getElementById("bol-contact-form");
if(!form)return;
const topic=document.getElementById("topic");
// Keep the information panel compact: opening one item closes the others.
const disclosures=[...document.querySelectorAll(".contact-disclosure")];
disclosures.forEach(detail=>detail.addEventListener("toggle",()=>{
  if(detail.open)disclosures.forEach(other=>{if(other!==detail&&other.open)other.open=false;});
}));
const tiles=[...document.querySelectorAll(".contact-topic")];
function selectTopic(value){
  if([...topic.options].some(option=>option.value===value))topic.value=value;
  tiles.forEach(tile=>tile.setAttribute("aria-pressed",String(tile.dataset.topic===topic.value)));
}
tiles.forEach(tile=>tile.addEventListener("click",()=>{selectTopic(tile.dataset.topic);}));
topic.addEventListener("change",()=>selectTopic(topic.value));
selectTopic(topic.value);
const success=document.getElementById("contact-success");
form.addEventListener("submit",event=>{
  event.preventDefault();
  const sender=document.getElementById("sender-name").value.trim();
  const reply=document.getElementById("sender-email").value.trim();
  const message=document.getElementById("sender-message").value.trim();
  if(!sender||!reply||!message){form.reportValidity();return}
  const subject="BOL – "+topic.options[topic.selectedIndex].textContent.trim();
  const body="Name: "+sender+"\nContact details: "+reply+"\nTopic: "+topic.options[topic.selectedIndex].textContent.trim()+"\n\n"+message;
  success.textContent="Your email app should open with a prepared draft. Please review it and press Send there; the website has not sent your message. If your app does not open, email bol.viennacfc@gmail.com directly.";
  success.style.display="block";
  const url="mailto:bol.viennacfc@gmail.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
  window.location.href=url;
});
})();
