/* /intake/: kalender-embed + intake-aanvraag via POST /api/leads (tier "intake" + slot).
   Alle teksten en de embed-URL komen uit content.json -> intake. Geen secrets hier. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var form=$('itForm'), status=$('itStatus'), started=Date.now(), id=null, C, I;
function set(idn,t){ if(t&&$(idn)) $(idn).textContent=t; }
function pad(n){ return (n<10?'0':'')+n; }
// Vandaag in Europe/Amsterdam, onafhankelijk van de tijdzone van de bezoeker.
function nowIn(tz){
  var p={}; new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
    .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});
  return {date:p.year+'-'+p.month+'-'+p.day, time:p.hour+':'+p.minute};
}
function days(){
  var out=[], now=nowIn(I.timezone), d=new Date(now.date+'T12:00:00Z'), fmt=new Intl.DateTimeFormat('nl-NL',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
  for(var i=0;i<I.daysAhead;i++){
    var iso=d.toISOString().slice(0,10), wd=d.getUTCDay()||7;
    if(I.weekdays.indexOf(wd)>=0){
      var times=I.slotTimes.filter(function(t){return iso>now.date||t>now.time;});
      if(times.length) out.push({iso:iso,label:fmt.format(d),times:times});
    }
    d.setUTCDate(d.getUTCDate()+1);
  }
  return out;
}
function fill(){
  var list=days(), ds=form.elements.date;
  ds.innerHTML=''; list.forEach(function(x){ ds.add(new Option(x.label,x.iso)); });
  function times(){ var x=list.find(function(y){return y.iso===ds.value;}), ts=form.elements.time; ts.innerHTML='';
    (x?x.times:[]).forEach(function(t){ ts.add(new Option(t+' ('+I.durationMinutes+' min)',t)); }); }
  ds.onchange=times; times();
}
function mark(fields){
  ['name','email','date','time','note','consent'].forEach(function(k){ form.elements[k].removeAttribute('aria-invalid'); });
  Object.keys(fields||{}).forEach(function(k){ var m={slot:'date',build:'note',stuck:'note'}[k]||k; if(form.elements[m]) form.elements[m].setAttribute('aria-invalid','true'); });
}
function say(text,cls){ status.className='it-status'+(cls?' '+cls:''); status.textContent=text; status.focus(); }
function submit(e){
  e.preventDefault();
  var f=form.elements, L=C.leadForm, local={};
  if(!f.name.value.trim()) local.name=1;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())) local.email=1;
  if(!f.date.value||!f.time.value) local.date=1;
  if(!f.consent.checked) local.consent=1;
  mark(local);
  if(Object.keys(local).length){ say(local.consent&&Object.keys(local).length===1?L.errors.consent:L.failures.invalid,'err'); return; }
  id=id||crypto.randomUUID(); $('itSubmit').disabled=true; say(I.sending);
  var note=f.note.value.trim();
  fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    id:id, lang:'nl', name:f.name.value.trim(), email:f.email.value.trim(), tier:'intake',
    build:note||I.defaultBuild, stuck:'', quiz:null, stack:null, consent:true, followup:false,
    slot:f.date.value+'T'+f.time.value, trap:f.trap.value, elapsed:Date.now()-started
  })}).then(function(r){ return r.json().catch(function(){return {};}).then(function(d){ return {s:r.status,d:d}; }); })
  .then(function(r){
    if(r.s===201){ form.querySelectorAll('input,select,textarea,button').forEach(function(x){x.disabled=true;}); say(I.done,'ok'); return; }
    mark(r.d.fields); say(L.failures[r.d.code]||L.failures.server,'err'); $('itSubmit').disabled=false;
  }).catch(function(){ say(L.failures.server,'err'); $('itSubmit').disabled=false; });
}
fetch('/content.json').then(function(r){return r.json();}).then(function(c){
  C=c; I=c.intake;
  set('itEyebrow',I.eyebrow); set('itHeadline',I.headline); set('itIntro',I.intro); set('itCalTitle',I.calendarTitle);
  set('itCalLink',I.calendarFallback); set('itDateL',I.date); set('itTimeL',I.time); set('itNoteL',I.note);
  set('itSubmit',I.submit); set('itBack',I.back); set('itConsent',c.leadForm.consent); set('itPrivacy',c.leadForm.privacyLink);
  $('itFrame').src=I.calendarEmbedUrl; $('itCalLink').href=I.calendarEmbedUrl;
  fill(); form.addEventListener('submit',submit);
}).catch(function(){ say('Laden mislukt. Mail naar info@datalabcoach.nl.','err'); });
})();