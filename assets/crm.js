/* Mini-CRM. Alle tekst komt uit content*.json; leads via /api/crm.
   Gegevens van bezoekers gaan alleen via textContent het scherm in,
   nooit als HTML. */
(function(){
"use strict";
const LANGS=["nl","en","de","fr","es"];
const root=document.getElementById("crm");
const read=key=>{ try{ return localStorage.getItem(key); }catch(e){ return null; } };
let lang=LANGS.includes(read("dlc-lang"))?read("dlc-lang"):"nl";
let C=null, T=null, search=0;
const fresh=()=>({view:"loading",error:"",busy:false,leads:[],next:"",q:"",status:"",open:new Set(),notes:{},drafts:{},noteIds:{},messages:{}});
let state=fresh();
if(read("dlc-theme")) document.documentElement.dataset.theme=read("dlc-theme");

function el(tag,props,...children){
  const node=document.createElement(tag);
  Object.entries(props||{}).forEach(([key,value])=>{
    if(key.startsWith("on")) node.addEventListener(key.slice(2),value);
    else if(key in node) node[key]=value;
    else node.setAttribute(key,value);
  });
  node.append(...children.flat().filter(child=>child!==null&&child!==undefined&&child!==""));
  return node;
}
const fill=(text,n)=>text.replace("{n}",()=>n);
const byId=(list,id)=>list.find(item=>item.id===id);
const date=value=>new Intl.DateTimeFormat(lang,{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));
function tierName(slug){
  if(slug==="intake") return C.leadForm.tierIntake;
  if(slug==="onbekend") return C.leadForm.tierUnknown;
  const tier=C.pricingTiers.find(item=>item.slug===slug);
  return tier?tier.name:slug;
}

async function api(path,method="GET",body){
  try{
    const response=await fetch("/api/crm/"+path,{method,
      headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined});
    const data=await response.json();
    return {...data,ok:response.ok&&data.ok===true};
  }catch(e){ return {ok:false,code:"server"}; }
}
/* Sessie weg: leads uit het geheugen, niet-opgeslagen notities blijven. */
function toLogin(error){
  const {drafts,noteIds}=state;
  search++;
  state=Object.assign(fresh(),{view:"login",error,drafts,noteIds});
  render();
}

function languageField(){
  return el("label",{},T.language,el("select",{onchange:event=>loadContent(event.target.value,".crm-top select")},
    LANGS.map(code=>el("option",{value:code,selected:code===lang},code.toUpperCase()))));
}
function render(focus){
  document.title=T.title+" — "+C.siteSettings.domain;
  const top=el("div",{className:"crm-top"},languageField(),
    state.view==="list"?el("button",{type:"button",onclick:logout},T.logout):null);
  const head=el("header",{className:"crm-head"},el("h1",{tabIndex:-1},T.title),el("p",{className:"crm-muted"},T.intro));
  const main=el("main",{},state.view==="login"?loginView():state.view==="list"?listView():el("p",{role:"status"},T.loading));
  root.replaceChildren(top,head,main);
  if(state.view==="list") renderList();
  const target=focus&&root.querySelector(focus);
  if(target) target.focus();
}

function loginView(){
  return el("form",{className:"crm-login",onsubmit:login},
    el("h2",{},T.loginTitle),el("p",{className:"crm-muted"},T.loginIntro),
    el("label",{},T.password,el("input",{type:"password",name:"password",autocomplete:"current-password",required:true,maxLength:200})),
    el("p",{className:"crm-error",role:"alert"},state.error?T.errors[state.error]:""),
    el("button",{className:"crm-main"},T.loginButton));
}
async function login(event){
  event.preventDefault();
  if(state.busy) return;
  const form=event.target, button=form.querySelector("button");
  state.busy=true; button.disabled=true; button.textContent=T.busy;
  const result=await api("session","POST",{password:form.elements.password.value});
  state.busy=false;
  if(result.ok){ await loadLeads(); if(state.view==="list") root.querySelector("h1").focus(); return; }
  state.error=T.errors[result.code]?result.code:"server";
  render("input[type=password]");
}
async function logout(){
  const result=await api("session","DELETE");
  if(!result.ok&&result.code!=="auth"){ state.error="server"; renderList(); return; }
  state=fresh();
  toLogin("");
}

function listView(){
  let timer;
  return el("div",{},
    el("form",{className:"crm-filters",role:"search",onsubmit:event=>{ event.preventDefault(); clearTimeout(timer); loadLeads(); }},
      el("label",{},T.search,el("input",{type:"search",maxLength:100,placeholder:T.searchPh,value:state.q,oninput:event=>{
        state.q=event.target.value; clearTimeout(timer); timer=setTimeout(loadLeads,300); }})),
      el("label",{},T.filter,el("select",{onchange:event=>{ state.status=event.target.value; loadLeads(); }},
        el("option",{value:""},T.all),T.statuses.map(s=>el("option",{value:s.id,selected:s.id===state.status},s.label))))),
    el("p",{className:"crm-muted"},T.retention),
    el("div",{id:"crmResults"}));
}
function renderList(){
  const box=document.getElementById("crmResults");
  if(!box) return;
  box.replaceChildren(
    el("p",{role:"status",className:"crm-msg"},state.leads.length?fill(T.shown,state.leads.length):state.error?"":T.empty),
    state.error?el("p",{className:"crm-error",role:"alert"},T.errors[state.error]+" ",el("button",{type:"button",onclick:()=>loadLeads()},T.retry)):"",
    el("ul",{className:"crm-list"},state.leads.map(card)),
    state.next?el("button",{type:"button","data-more":"",onclick:()=>loadLeads(true)},T.more):"");
}
async function loadLeads(more){
  const append=more===true, ticket=++search;
  const query=new URLSearchParams({q:state.q.trim(),status:state.status,after:append?state.next:""});
  const result=await api("leads?"+query);
  if(ticket!==search) return; /* er loopt al een nieuwere zoekopdracht */
  if(result.code==="auth") return toLogin("expired");
  if(result.code==="unavailable") return toLogin("unavailable");
  const first=state.view!=="list";
  state.view="list";
  state.error=result.ok?"":"list";
  if(result.ok){ state.leads=append?state.leads.concat(result.leads):result.leads; state.next=result.next; }
  if(first) render(); else renderList();
}

function redraw(lead,focus){
  const old=document.getElementById("lead-"+lead.id);
  if(!old) return;
  const next=card(lead);
  old.replaceWith(next);
  const target=focus&&next.querySelector(focus);
  if(target) target.focus();
}
/* Opvolging na 3 en 7 dagen. Buiten status Nieuw slaat de verzending een geplande e-mail over. */
function followups(lead){
  const F=T.followup, list=lead.followups;
  const line=mail=>{
    const id=mail.status==="wacht"&&lead.status!=="nieuw"?"gepauzeerd":mail.status, known=byId(F.statuses,id);
    return fill(F.day,mail.day)+": "+(known?fill(known.label,date(mail.at)):id);
  };
  return el("div",{className:"crm-followup"},el("p",{},F.title),
    list&&list.length?el("ul",{},list.map(mail=>el("li",{},line(mail))))
    :el("p",{className:"crm-muted"},list?F.none:F.unavailable));
}
function card(lead){
  const open=state.open.has(lead.id), known=byId(T.statuses,lead.status);
  return el("li",{className:"crm-card",id:"lead-"+lead.id},
    el("div",{className:"crm-row"},
      el("div",{},el("h2",{},lead.name),
        el("p",{className:"crm-muted"},[date(lead.created_at),tierName(lead.chosen_tier),fill(T.noteCount,lead.notes)].join(" · "))),
      el("label",{},T.statusLabel,el("select",{"data-status":"",onchange:event=>saveStatus(lead,event.target)},
        known?"":el("option",{value:lead.status,selected:true,disabled:true},lead.status),
        T.statuses.map(s=>el("option",{value:s.id,selected:s.id===lead.status},s.label)))),
      el("button",{type:"button","data-toggle":"","aria-expanded":String(open),"aria-label":(open?T.close:T.open)+": "+lead.name,
        onclick:()=>toggle(lead)},open?T.close:T.open)),
    followups(lead),
    el("p",{className:"crm-msg",role:"status"},state.messages[lead.id]||""),
    open?[facts(lead),notes(lead)]:"");
}
function facts(lead){
  const quiz=C.funnel.quiz, stack=C.funnel.stack, languages=new Intl.DisplayNames([lang],{type:"language"});
  const rows=[[T.received,date(lead.created_at)],
    [T.email,el("a",{href:"mailto:"+encodeURIComponent(lead.email).replace("%40","@")},lead.email)],
    [T.chosen,tierName(lead.chosen_tier)],
    lead.intake_slot&&['Intakemoment',lead.intake_slot.replace('T',' ')+' (Europe/Amsterdam)'],
    lead.advised_tier&&[T.advised,tierName(lead.advised_tier)],
    [T.build,lead.build],lead.stuck&&[T.stuck,lead.stuck],
    lead.quiz&&[T.quiz,quiz.questions.map(q=>{
      const option=byId(q.options,lead.quiz[q.id]);
      return q.question+" "+(option?option.label:lead.quiz[q.id]); }).join("\n")],
    lead.stack&&[T.stack,[byId(stack.goals,lead.stack.goal),byId(stack.costs,lead.stack.cost)].filter(Boolean).map(x=>x.label).join(", ")],
    [T.leadLanguage,languages.of(lead.lang)]].filter(Boolean);
  return el("dl",{className:"crm-facts"},rows.map(([name,value])=>[el("dt",{},name),el("dd",{},value)]).flat());
}
function notes(lead){
  const list=state.notes[lead.id];
  return el("section",{},el("h3",{},T.notes),
    el("form",{className:"crm-form",onsubmit:event=>saveNote(event,lead)},
      el("label",{},T.noteLabel,el("textarea",{maxLength:2000,value:state.drafts[lead.id]||"",oninput:event=>{ state.drafts[lead.id]=event.target.value; }})),
      el("button",{},T.noteSave)),
    !list?el("p",{className:"crm-muted"},T.loading)
    :list==="error"?el("p",{className:"crm-error",role:"alert"},T.errors.server+" ",el("button",{type:"button",onclick:()=>loadNotes(lead)},T.retry))
    :list.length?el("ul",{className:"crm-notes"},list.map(note=>el("li",{},el("p",{className:"crm-muted"},date(note.created_at)),el("p",{},note.body))))
    :el("p",{className:"crm-muted"},T.notesEmpty));
}
function toggle(lead){
  const opening=!state.open.delete(lead.id);
  if(opening) state.open.add(lead.id);
  state.messages[lead.id]="";
  redraw(lead,"[data-toggle]");
  if(opening) loadNotes(lead);
}
async function loadNotes(lead){
  const result=await api("leads/"+lead.id+"/notes");
  if(result.code==="auth") return toLogin("expired");
  state.notes[lead.id]=result.ok?result.notes:"error";
  if(result.ok) lead.notes=result.notes.length;
  /* Wie al typt of klikt in deze kaart, houdt zijn plek. */
  const active=document.activeElement, here=active.closest("#lead-"+CSS.escape(lead.id));
  const typing=here&&active.tagName==="TEXTAREA", at=typing&&active.selectionStart;
  redraw(lead,typing?"textarea":here?"[data-toggle]":"");
  if(typing) document.activeElement.setSelectionRange(at,at);
}
async function saveStatus(lead,select){
  select.disabled=true;
  const result=await api("leads/"+lead.id,"PATCH",{status:select.value});
  if(result.code==="auth") return toLogin("expired");
  if(result.ok) lead.status=result.status;
  state.messages[lead.id]=result.ok?T.statusSaved:T.errors.status;
  redraw(lead,"[data-status]");
}
async function saveNote(event,lead){
  event.preventDefault();
  const button=event.target.querySelector("button"), text=(state.drafts[lead.id]||"").trim();
  if(button.disabled) return;
  if(!text){ state.messages[lead.id]=T.errors.noteEmpty; redraw(lead,"textarea"); return; }
  /* Zelfde id bij een nieuwe poging voorkomt dubbele notities. */
  const id=state.noteIds[lead.id]=state.noteIds[lead.id]||crypto.randomUUID();
  button.disabled=true; event.target.querySelector("textarea").readOnly=true;
  const result=await api("leads/"+lead.id+"/notes","POST",{id,body:text});
  if(result.code==="auth") return toLogin("expired");
  state.messages[lead.id]=result.ok?T.noteSaved:T.errors.note;
  if(result.ok){
    delete state.drafts[lead.id]; delete state.noteIds[lead.id];
    if(Array.isArray(state.notes[lead.id])) state.notes[lead.id].unshift(result.note);
    lead.notes++;
  }
  redraw(lead,"textarea");
}

async function loadContent(code,focus){
  try{
    const response=await fetch(code==="nl"?"../content.json":"../content."+code+".json");
    if(!response.ok) throw new Error();
    C=await response.json(); T=C.crm; lang=code;
  }catch(e){
    if(T) render(focus); else root.textContent="De inhoud kon niet laden. Ververs de pagina.";
    return false;
  }
  document.documentElement.lang=code;
  try{ localStorage.setItem("dlc-lang",code); }catch(e){}
  state.messages={};
  render(focus);
  return true;
}
/* Eerst vragen of er een sessie is; dat geeft geen 401 in de console. */
async function start(){
  if(!await loadContent(lang)) return;
  const session=await api("session");
  if(session.ok&&session.active) return loadLeads();
  toLogin(session.ok?"":T.errors[session.code]?session.code:"server");
}
start();
})();
