/* Contactformulier en privacypagina. Verstuurt naar /api/leads.
   Alle zichtbare tekst komt uit content*.json (leadForm en privacy).
   Ingevulde waarden blijven staan bij een taalwissel. */
(function(){
"use strict";
var C=null, L=null, H=null, lang='nl';
var FIELDS=['name','email','build','stuck','consent'];
var EMAIL=/^[^\s@<>"'(),;:\\[\]]+@[^\s@<>"'(),;:\\[\]]+\.[^\s@<>"'(),;:\\[\].]{2,}$/;
var LINK=/https?:\/\/|www\./gi;
var started=Date.now();
var state={values:{name:'',email:'',tier:'intake',build:'',stuck:'',consent:false,followup:false},
  phase:'idle', errors:{}, failure:null, id:null, sentTo:''};

function tiers(){ return C.pricingTiers.slice().sort(function(a,b){return (a.order||0)-(b.order||0);}); }
function form(){ return document.getElementById('contactForm'); }
function fill(text,key,value){ return text.replace('{'+key+'}',function(){return value;}); }
function snapshot(){ return window.dlcFunnel?window.dlcFunnel.snapshot():{quiz:null,stack:null,labels:[]}; }

function field(key,control){
  return '<div class="lf-field"><label>'+H.esc(L[key])+control+'</label>'
    +'<p class="lf-error" id="lf-'+key+'-error" hidden></p></div>';
}
function attrs(key,max,required){
  return ' name="'+key+'" maxlength="'+max+'" aria-describedby="lf-'+key+'-error"'+(required?' required':'');
}
function formHtml(){
  var v=state.values, esc=H.esc;
  if(state.phase==='sent'){
    return '<div class="lf-done" role="status" tabindex="-1"><h3>'+esc(L.successTitle)+'</h3><p>'
      +esc(fill(L.successText,'email',state.sentTo))+'</p></div>';
  }
  var options=[['intake',L.tierIntake]].concat(tiers().map(function(t){return [t.slug,t.name+' — '+t.priceLabel];}),[['onbekend',L.tierUnknown]]);
  return '<form class="cform" id="contactForm" novalidate>'
    +field('name','<input autocomplete="name" placeholder="'+esc(L.namePh)+'" value="'+esc(v.name)+'"'+attrs('name',100,true)+'>')
    +field('email','<input type="email" autocomplete="email" placeholder="'+esc(L.emailPh)+'" value="'+esc(v.email)+'"'+attrs('email',254,true)+'>')
    +'<label>'+esc(L.tier)+'<select name="tier">'+options.map(function(o){
      return '<option value="'+esc(o[0])+'"'+(o[0]===v.tier?' selected':'')+'>'+esc(o[1])+'</option>';}).join('')+'</select></label>'
    +field('build','<textarea placeholder="'+esc(L.buildPh)+'"'+attrs('build',2000,true)+'>'+esc(v.build)+'</textarea>')
    +field('stuck','<textarea placeholder="'+esc(L.stuckPh)+'"'+attrs('stuck',2000)+'>'+esc(v.stuck)+'</textarea>')
    +'<div class="lf-trap" aria-hidden="true"><input name="trap" tabindex="-1" autocomplete="off"></div>'
    +'<p class="lf-note" id="lfAttach" hidden></p>'
    +'<div class="lf-field"><label class="lf-check"><input type="checkbox"'+(v.consent?' checked':'')+attrs('consent',1,true).replace(' maxlength="1"','')+'>'
    +'<span>'+esc(L.consent)+'</span></label><a class="lf-link" href="#privacy">'+esc(L.privacyLink)+'</a>'
    +'<p class="lf-error" id="lf-consent-error" hidden></p></div>'
    +'<div class="lf-field"><label class="lf-check"><input type="checkbox" name="followup"'+(v.followup?' checked':'')+'>'
    +'<span>'+esc(L.followup)+'</span></label></div>'
    +'<div id="lfStatus" role="status" tabindex="-1"></div>'
    +'<button class="btn btn--solid" type="submit">'+esc(L.send)+' <span aria-hidden="true">→</span></button>'
    +'<p class="lf-note">'+esc(L.note)+'</p></form>';
}

function mailHref(){
  var v=state.values, option=form().elements.tier.selectedOptions[0].textContent;
  var body=L.mailHi+'\n\n'+L.mailName+v.name+'\nE-mail: '+v.email+'\n'+L.mailStart+option
    +'\n\n'+L.mailBuild+'\n'+v.build+'\n\n'+L.mailStuck+'\n'+(v.stuck||'-');
  return 'mailto:'+C.siteSettings.email+'?subject='+encodeURIComponent(L.mailSubject+option)+'&body='+encodeURIComponent(body);
}

/* Foutmeldingen, meegestuurde keuzes en verzendstand bijwerken. */
function refresh(){
  var f=form(); if(!f) return;
  FIELDS.forEach(function(key){
    var error=state.errors[key], el=document.getElementById('lf-'+key+'-error');
    el.hidden=!error; el.textContent=error?L.errors[error==='links'?'links':key]:'';
    f.elements[key].setAttribute('aria-invalid',error?'true':'false');
  });
  var labels=snapshot().labels, attach=document.getElementById('lfAttach');
  attach.hidden=!labels.length;
  attach.textContent=labels.length?fill(L.attach,'items',labels.join(' · ')):'';
  var sending=state.phase==='sending';
  f.setAttribute('aria-busy',sending?'true':'false');
  f.querySelector('[type="submit"]').disabled=sending;
  var html='';
  if(sending) html='<p>'+H.esc(L.sending)+'</p>';
  else if(state.failure){
    html='<p class="lf-failure">'+H.esc(L.failures[state.failure])+'</p>';
    if(state.failure==='server'||state.failure==='rate') html+='<a class="btn" href="'+H.esc(mailHref())+'">'+H.esc(L.mailFallback)+'</a>';
  }
  document.getElementById('lfStatus').innerHTML=html;
}
function readForm(){
  var f=form();
  ['name','email','tier','build','stuck'].forEach(function(k){ state.values[k]=f.elements[k].value; });
  state.values.consent=f.elements.consent.checked;
  state.values.followup=f.elements.followup.checked;
}
function check(){
  var v=state.values, e={};
  if(!v.name.trim()||v.name.search(LINK)>=0) e.name='invalid';
  if(!EMAIL.test(v.email.trim())) e.email='invalid';
  if(!v.build.trim()) e.build='invalid';
  else if(((v.build+' '+v.stuck).match(LINK)||[]).length>5) e.build='links';
  if(!v.consent) e.consent='required';
  return e;
}
function focusProblem(){
  var key=FIELDS.filter(function(k){return state.errors[k];})[0];
  (key?form().elements[key]:document.getElementById('lfStatus')).focus();
}
function finish(result){
  state.phase=result.ok?'sent':'idle'; state.failure=null; state.errors={};
  if(result.ok){
    state.sentTo=state.values.email.trim();
    document.getElementById('leadForm').innerHTML=formHtml();
    document.querySelector('.lf-done').focus();
    return;
  }
  Object.keys(result.fields||{}).forEach(function(k){ if(FIELDS.indexOf(k)>=0) state.errors[k]=result.fields[k]; });
  state.failure=['invalid','rate','too_fast'].indexOf(result.code)>=0?result.code:'server';
  /* Geweigerd buiten de zichtbare velden: de bezoeker kan niets herstellen. */
  if(state.failure==='invalid'&&!Object.keys(state.errors).length) state.failure='server';
  refresh(); focusProblem();
}
function submit(){
  if(state.phase==='sending') return;
  readForm(); state.errors=check(); state.failure=Object.keys(state.errors).length?'invalid':null;
  if(state.failure){ refresh(); focusProblem(); return; }
  state.phase='sending'; state.id=state.id||crypto.randomUUID(); refresh();
  var v=state.values, extra=snapshot(), abort=new AbortController();
  var timer=setTimeout(function(){ abort.abort(); },15000);
  fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},signal:abort.signal,body:JSON.stringify({
    id:state.id, lang:lang, name:v.name, email:v.email, tier:v.tier, build:v.build, stuck:v.stuck,
    quiz:extra.quiz, stack:extra.stack, consent:v.consent, followup:v.followup, trap:form().elements.trap.value, elapsed:Date.now()-started
  })}).then(function(r){
    return r.json().then(function(data){ return {ok:r.ok&&data.ok===true,code:data.code,fields:data.fields}; });
  }).catch(function(){ return {ok:false,code:'server'}; }).then(function(result){
    clearTimeout(timer); finish(result);
  });
}

document.addEventListener('submit',function(ev){
  if(ev.target.id==='contactForm'){ ev.preventDefault(); submit(); }
});
document.addEventListener('input',function(ev){
  if(!ev.target.form||ev.target.form.id!=='contactForm') return;
  readForm();
  if(state.phase!=='sending'&&state.errors[ev.target.name]){ delete state.errors[ev.target.name]; refresh(); }
});
window.addEventListener('hashchange',function(){ if(L&&location.hash==='#contact') refresh(); });

window.dlcLeads={
  render:function(content,code,helpers){
    C=content; L=content.leadForm; H=helpers; lang=code;
    return '<div id="leadForm">'+formHtml()+'</div>';
  },
  mount:refresh,
  choose:function(slug){
    state.values.tier=slug;
    if(form()) form().elements.tier.value=slug;
  },
  privacyView:function(content,helpers){
    var P=content.privacy;
    return '<section class="sec view" id="privacy" data-view="privacy" hidden><div class="sec__head">'
      +'<span class="label">'+helpers.esc(P.updated)+'</span><h2>'+helpers.headline(P.headline)+'</h2>'
      +'<p class="sec__intro">'+helpers.esc(P.intro)+'</p></div><div class="assist__grid">'
      +P.sections.map(function(s){
        return '<div class="assist__card"><h3>'+helpers.esc(s.title)+'</h3><p>'+helpers.esc(s.text)+'</p></div>';
      }).join('')+'</div><p><a class="btn" href="#contact">'+helpers.esc(P.back)+'</a></p></section>';
  }
};
})();
