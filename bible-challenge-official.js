/* BOL 2026 End-of-Year Bible Challenge.
 * Official cases are served just-in-time by Supabase. Neither answer keys nor
 * grading formulas are embedded in the public page. */
(() => {
  "use strict";
  const api="https://xmirodkkhuvkplwcwhyl.supabase.co/functions/v1/bol-challenge-participants";
  const TOKEN_KEY="bol-challenge-participant-token-v1";
  const by=id=>document.getElementById(id);
  const doors=by("challenge-doors"),status=by("challenge-calendar-status");
  if(!doors)return;
  const archived=doors.hasAttribute("data-archive");
  let schedule=null,openCase=null,submissions=new Set(),showing="daily";
  const dialog=by("challenge-official-dialog"),title=by("official-case-title"),prompt=by("official-case-prompt"),
    reading=by("official-case-reading"),hint=by("official-case-hint"),category=by("official-case-category"),
    options=by("official-case-options"),form=by("official-case-form"),review=by("official-case-review"),
    reviewText=by("official-case-review-text"),result=by("official-case-result"),final=by("official-case-final"),
    edit=by("official-case-edit"),dismiss=by("official-case-close");
  const daily=by("board-daily"),overall=by("board-overall"),picker=by("board-day-picker"),
    pickerLabel=by("board-day-picker-label"),boardMessage=by("challenge-board-message"),
    boardStatus=document.querySelector(".challenge-board-status");
  if(!dialog||!form||!options)return;
  const labels="ABCD";
  const safeToken=()=>{try{return localStorage.getItem(TOKEN_KEY)||""}catch{return ""}};
  async function request(action,payload={}){
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},
        cache:"no-store",signal:controller.signal,body:JSON.stringify({action,...payload})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok){const e=new Error(data.error||"request_failed");e.status=response.status;e.data=data;throw e}
      return data;
    }finally{clearTimeout(timeout)}
  }
  function explain(e){
    const errors={case_not_open:"This veil has not opened yet. New challenges appear at 7:00 AM Vienna time.",
      submission_window_closed:"This challenge's submission period is over. You can still read the case.",
      already_submitted:"Your answer is already recorded and cannot be changed.",
      session_invalid:"Your participant session has expired. Open Identity and recover your account.",
      invalid_day:"This day is not available.",question_not_available:"This day's question is temporarily unavailable.",
      submission_failed:"The server could not save your answer. Please retry; it has not been confirmed.",
      leaderboard_unavailable:"The leaderboard is temporarily unavailable."};
    return errors[e?.message]||"The challenge service could not complete this request. Please retry.";
  }
  function announcement(text){const node=by("official-case-alert");node.hidden=!text;node.textContent=text||""}
  function setDialog(open){
    if(open){if(!dialog.open)dialog.showModal();dialog.focus();}
    else if(dialog.open)dialog.close();
    document.body.classList.toggle("challenge-official-active",open);
  }
  function resetStages(){
    form.hidden=false;review.hidden=true;result.hidden=true;
    form.reset();announcement("");
  }
  async function refreshSubmissions(){
    const token=safeToken();submissions.clear();
    if(!token)return;
    try{const m=await request("me",{token});if(token===safeToken())submissions=new Set((m.submitted||[]).map(row=>Number(row.day)))}catch(_e){}
  }
  function renderOptions(o){
    options.replaceChildren();
    for(const letter of labels){
      const label=document.createElement("label");label.className="official-option";
      const input=document.createElement("input");input.type="radio";input.name="official-answer";input.value=letter;input.required=true;
      const mark=document.createElement("span");mark.className="official-option-letter";mark.textContent=letter;
      const words=document.createElement("span");words.textContent=o[letter]||"";
      label.append(input,mark,words);options.append(label);
    }
  }
  function showSubmittedAnswer(choice, caseOptions, score){
    form.hidden=true;review.hidden=true;result.hidden=false;
    const grade=score===1?"Correct. ":score===0?"Incorrect. ":"";
    result.textContent=grade+"Your submitted answer: "+choice+". "+caseOptions[choice]+" This answer is locked.";
  }
  let caseRequest=0;
  async function showOfficial(day){
    const token=safeToken(),requestId=++caseRequest;
    if(archived&&!token){await openSolution(day,requestId);return}
    if(!token){status.textContent="Create or recover your Challenge Identity before opening a veil.";return}
    const detail=by("challenge-case");detail.textContent="Loading Day "+day+" from the secure question service…";
    try{
      const response=await request("case",{day,token});
      if(requestId!==caseRequest||token!==safeToken())return;
      openCase=response.case;
      category.textContent="DAY "+day+" · "+openCase.category;
      title.textContent=openCase.title;reading.textContent="Reading: "+openCase.reading;
      prompt.textContent=openCase.prompt;hint.textContent=openCase.hint;
      renderOptions(openCase.options);
      resetStages();
      const closed=response.status==="closed",answer=response.submitted_answer,done=["A","B","C","D"].includes(answer);
      if(done)submissions.add(day);
      const info=by("official-case-info");
      info.textContent=closed?"This case's submission window has closed.":done?"You have already submitted your final answer for this day.":"One final answer per participant. You have until "+new Date(response.closes_at).toLocaleString("en-GB",{timeZone:"Europe/Vienna",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})+" Vienna time.";
      form.hidden=closed||done;
      if(done)showSubmittedAnswer(answer,openCase.options,response.submitted_score);
      else if(closed){result.hidden=false;result.textContent="The submission window closed without a recorded answer for this day.";}
      detail.textContent="Day "+day+" · "+openCase.title+". "+(closed?"Submission window closed.":done?"Already submitted.":"Question is open for investigation.");
      setDialog(true);
    }catch(e){
      if(requestId!==caseRequest||token!==safeToken())return;
      if(archived&&e?.status===401){await openSolution(day,requestId);return}
      if(e?.status===403&&e.message==="case_not_open"){detail.textContent="Day "+day+" opens on "+day+" December 2026 at 7:00 AM Vienna time."}
      else detail.textContent=explain(e);
    }
  }
  doors.addEventListener("click",event=>{
    const door=event.target.closest(".challenge-door");
    if(!door||door.id==="challenge-practice-door")return;
    const day=Number(door.querySelector("span")?.textContent);
    if(Number.isInteger(day)&&day>=1&&day<=24)showOfficial(day);
  });
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const chosen=form.querySelector('input[name="official-answer"]:checked');
    if(!chosen){form.reportValidity();return}
    reviewText.textContent="Day "+openCase.day+" — "+openCase.title+" | Your selected answer: "+chosen.value+". "+openCase.options[chosen.value];
    form.hidden=true;review.hidden=false;review.scrollIntoView({block:"start"});
  });
  edit.addEventListener("click",()=>{review.hidden=true;form.hidden=false;form.querySelector('input[name="official-answer"]:checked')?.focus()});
  final.addEventListener("click",async()=>{
    if(!openCase||final.disabled||review.hidden)return;
    const chosen=form.querySelector('input[name="official-answer"]:checked');
    if(!chosen){announcement("Please choose an option.");return}
    const submittedCase=openCase,token=safeToken();
    final.disabled=true;final.textContent="Saving your final answer…";announcement("");
    try{
      await request("submit",{day:submittedCase.day,option:chosen.value,token});
      if(token!==safeToken())return;
      submissions.add(submittedCase.day);
      window.dispatchEvent(new CustomEvent("bol-submitted",{detail:submittedCase.day}));
      if(openCase===submittedCase)showSubmittedAnswer(chosen.value,submittedCase.options);
      const door=[...doors.querySelectorAll(".challenge-door")].find(x=>Number(x.querySelector("span")?.textContent)===submittedCase.day);
      if(door){door.dataset.completed="true";door.querySelector("small").textContent="SUBMITTED";}
      if(openCase===submittedCase)by("challenge-case").textContent="Day "+submittedCase.day+" · Answer submitted and locked.";
      refreshLeaderboard();
    }catch(e){
      if(openCase!==submittedCase||token!==safeToken())return;
      if(e.status===409||e.message==="submission_window_closed"){
        form.hidden=true;review.hidden=true;result.hidden=false;result.textContent=explain(e);
        await showOfficial(submittedCase.day);
      }else announcement(explain(e));
    }finally{final.disabled=false;final.textContent="Yes, lock my final answer";}
  });
  dismiss.addEventListener("click",()=>{setDialog(false);openCase=null});
  dialog.addEventListener("cancel",()=>{document.body.classList.remove("challenge-official-active");openCase=null});
  let solutionsShown=false;
  async function openSolution(day,requestId){
    await refreshSolutions();
    if(requestId!==caseRequest)return;
    const entry=by("challenge-solution-"+day);
    if(!entry){
      by("challenge-case").textContent="The official answer is temporarily unavailable. Please try again.";
      return;
    }
    by("challenge-case").textContent="Day "+day+" is open in Official Answers & Scripture Evidence.";
    entry.open=true;
    const summary=entry.querySelector("summary");
    summary.focus({preventScroll:true});
    summary.scrollIntoView({block:"start"});
  }
  async function refreshSolutions(){
    if(solutionsShown||(!archived&&(!schedule||Date.parse(schedule.server_time)<Date.parse(schedule.finale_at))))return;
    const host=by("challenge-solutions"),list=by("challenge-solutions-list");
    if(!host||!list)return;
    try{
      const data=await request("solutions");
      if(solutionsShown||!data.released||!Array.isArray(data.solutions)||data.solutions.length!==24)return;
      list.replaceChildren();
      for(const item of data.solutions){
        const details=document.createElement("details");details.className="official-solution";details.id="challenge-solution-"+item.day;
        const summary=document.createElement("summary");summary.textContent="Day "+item.day+" · "+item.title+" — "+item.correct_option;
        const note=document.createElement("p");note.textContent=item.verification_note;
        details.append(summary);
        if(item.prompt){
          const question=document.createElement("p");question.textContent=item.prompt;
          details.append(question);
        }
        if(item.correct_answer){
          const answer=document.createElement("p");
          const label=document.createElement("strong");label.textContent="Correct answer: ";
          answer.append(label,item.correct_option+". "+item.correct_answer);
          details.append(answer);
        }
        details.append(note);list.append(details);
      }
      host.hidden=false;solutionsShown=true;
    }catch(_error){/* Keep answers private if the server declines the reveal. */}
  }
  async function refreshCalendar(){
    try{
      const data=await request("schedule");schedule=data;
      const list=new Map(data.days.map(row=>[row.day,row]));
      doors.querySelectorAll(".challenge-door").forEach(door=>{
        if(door.id==="challenge-practice-door")return;
        const day=Number(door.querySelector("span")?.textContent),row=list.get(day);
        if(!row)return;
        door.dataset.caseStatus=row.status;
        const cap=door.querySelector("small");
        cap.textContent=submissions.has(day)?"SUBMITTED":row.status==="open"?"OPEN":row.status==="closed"?"CLOSED":"LOCKED";
        door.setAttribute("aria-label","Day "+day+" — "+(submissions.has(day)?"submitted":row.status==="open"?"open for submission":row.status==="closed"?"submissions closed":"not yet open"));
      });
      refreshSolutions();
      const nowOpen=data.days.filter(x=>x.status==="open").map(x=>x.day);
      const finished=Date.parse(data.server_time)>=Date.parse(data.finale_at);
      status.textContent=finished?"The challenge has ended. Open any day to review the question and official answer.":nowOpen.length?"Open for investigation: "+nowOpen.map(x=>"Day "+x).join(", ")+". New challenges at 7:00 AM Vienna time.":"New cases open daily at 7:00 AM Vienna time, 1–24 December 2026.";
    }catch(e){status.textContent="Live calendar unavailable. Refresh to check the official challenge opening times."}
  }
  function boardRows(rows){
    const table=document.querySelector(".challenge-board-table");if(!table)return;
    table.querySelectorAll(".official-board-row").forEach(node=>node.remove());
    const empty=table.querySelector(".challenge-board-empty");
    empty.hidden=rows.length>0;
    rows.forEach(row=>{
      const div=document.createElement("div");div.className="challenge-board-row official-board-row";div.setAttribute("role","row");
      [String(row.rank),row.name,String(row.score)].forEach((txt,i)=>{
        const sp=document.createElement("span");sp.textContent=txt;sp.setAttribute("role","cell");if(i===2)sp.className="official-board-points";div.append(sp);
      });
      table.append(div);
    });
  }
  async function refreshLeaderboard(){
    try{
      const results=await request("leaderboard",{day:Number(picker?.value)||undefined});
      const finished=results.finalized_days||[];
      const provisional=results.provisional_days||[];
      const visible=new Set([...finished,...provisional]);
      const selected=results.selected_day;
      const isDaily=showing==="daily";
      const hasScores=isDaily?visible.has(selected):finished.length>0;
      if(boardStatus)boardStatus.textContent=hasScores?(isDaily&&provisional.includes(selected)?"PROVISIONAL SCORES":"FINALIZED SCORES"):(isDaily?"AWAITING FIRST SCORES":"AWAITING FIRST CLOSED CASE");
      if(picker&&picker.options.length){
        for(const opt of picker.options)opt.disabled=!visible.has(Number(opt.value));
        if(visible.has(selected))picker.value=String(selected);
      }
      const rows=isDaily?(results.daily||[]):(results.overall||[]);
      boardRows(rows);
      if(boardMessage)boardMessage.textContent=hasScores?"No scored entries to show for this selection.":(isDaily?results.message:"Overall rankings begin once the first submission window closes.");
    }catch(e){boardRows([]);if(boardMessage)boardMessage.textContent=explain(e);}
  }
  function setBoard(view){
    showing=view;daily?.setAttribute("aria-pressed",String(view==="daily"));overall?.setAttribute("aria-pressed",String(view==="overall"));
    if(pickerLabel)pickerLabel.hidden=view==="overall";
    refreshLeaderboard();
  }
  if(daily&&overall&&picker){
    daily.onclick=()=>setBoard("daily");overall.onclick=()=>setBoard("overall");picker.onchange=()=>setBoard("daily");
  }
  async function startup(){await refreshSubmissions();await refreshCalendar();await refreshLeaderboard()}
  startup();
  window.addEventListener("bol-identity",()=>{
    caseRequest++;
    openCase=null;
    setDialog(false);
    startup();
  });
  setInterval(()=>{if(!document.hidden){refreshCalendar();refreshLeaderboard()}},60000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)startup()});
})();