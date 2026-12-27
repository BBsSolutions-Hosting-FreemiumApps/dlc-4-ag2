/* Interactieve voorkant: keuzehulp, stack-kiezer, AI-demo en voortgang.
   Alle zichtbare tekst komt uit content*.json (sleutel "funnel" plus
   pricingTiers, stackTools, assistantExamples en processSteps).
   De stand wordt op id bewaard, zodat een taalwissel niets wist. */
(function(){
"use strict";
var STORE='dlc-route';
var C=null, F=null, esc=null, linkify=null;
var state={
  answers:{}, question:0,
  cost:'all', goal:'all',
  demo:null, phase:'start', edited:null,
  done:loadDone()
};

function loadDone(){
  try{
    var saved=JSON.parse(localStorage.getItem(STORE));
    return Array.isArray(saved)?saved.filter(function(x){return typeof x==='string';}):[];
  }catch(e){ return []; }
}
function saveDone(){
  try{ localStorage.setItem(STORE,JSON.stringify(state.done)); }catch(e){}
}
function sorted(list){ return list.slice().sort(function(a,b){return (a.order||0)-(b.order||0);}); }
function fill(text,values){
  return text.replace(/\{(\w+)\}/g,function(m,key){return key in values?values[key]:m;});
}
function by(list,key,value){ return list.filter(function(x){return x[key]===value;})[0]; }
function button(action,label,extra){
  return '<button type="button" class="btn'+(extra&&extra.solid?' btn--solid':'')+'" data-fn="'+action+'"'
    +(extra&&extra.value?' data-value="'+esc(extra.value)+'"':'')+'>'+esc(label)+'</button>';
}
function link(href,label,attrs){
  return '<a class="btn" href="'+href+'"'+(attrs||'')+'>'+esc(label)+'</a>';
}
function bar(n,total,label){
  return '<div class="fn-bar" role="progressbar" aria-valuemin="0" aria-valuemax="'+total
    +'" aria-valuenow="'+n+'" aria-label="'+esc(label)+'"><span style="width:'+(n/total*100)+'%"></span></div>';
}

/* Precies één tarief: hoogste score. Bij gelijke stand beslist het
   antwoord op de doelvraag, daarna de vaste volgorde van de tarieven. */
function advise(content,answers){
  var quiz=content.funnel.quiz, score={}, goalTier=null;
  quiz.questions.forEach(function(q){
    var option=by(q.options,'id',answers[q.id]);
    if(!option) return;
    score[option.tier]=(score[option.tier]||0)+option.points;
    if(q.id===quiz.tiebreakQuestion) goalTier=option.tier;
  });
  var tiers=sorted(content.pricingTiers).map(function(t){return t.slug;});
  var max=Math.max.apply(null,tiers.map(function(t){return score[t]||0;}));
  var top=tiers.filter(function(t){return (score[t]||0)===max;});
  return top.indexOf(goalTier)>=0?goalTier:top[0];
}

function quizHtml(){
  var Q=F.quiz, total=Q.questions.length;
  if(state.question<total){
    var q=Q.questions[state.question];
    var label=fill(Q.progress,{n:state.question+1,total:total});
    return '<p class="label">'+esc(label)+'</p>'+bar(state.question+1,total,label)
      +'<h3 class="fn-title" tabindex="-1" id="fnQuestion">'+esc(q.question)+'</h3>'
      +'<div class="fn-options" role="group" aria-labelledby="fnQuestion">'+q.options.map(function(o){
        return '<button type="button" class="fn-option" data-fn="answer" data-value="'+esc(o.id)+'" aria-pressed="'
          +(state.answers[q.id]===o.id)+'">'+esc(o.label)+'</button>';
      }).join('')+'</div>'
      +(state.question?'<div class="fn-actions">'+button('back',Q.back)+'</div>':'');
  }
  var slug=advise(C,state.answers), tier=by(C.pricingTiers,'slug',slug), fit=tier.detailBlocks[0];
  var reasons=Q.questions.map(function(x){return by(x.options,'id',state.answers[x.id]);})
    .filter(function(o){return o&&o.tier===slug;});
  return '<div class="fn-card fn-card--strong fn-result" data-advice="'+esc(slug)+'"><div><p class="label">'+esc(Q.resultLabel)+'</p>'
    +'<h3 class="fn-title" tabindex="-1">'+esc(tier.name)+'</h3>'
    +'<p class="fn-price">'+esc(tier.priceLabel)+'</p><p class="fn-muted">'+esc(tier.formatLabel)+'</p>'
    +'<p>'+linkify(tier.description)+'</p></div>'
    +'<div><h4>'+esc(fit.title)+'</h4><p>'+linkify(fit.text)+'</p>'
    +'<h4>'+esc(Q.whyLabel)+'</h4><ul class="fn-reasons">'+reasons.map(function(o){return '<li>'+esc(o.label)+'</li>';}).join('')+'</ul>'
    +'</div><p class="fn-muted">'+esc(Q.note)+'</p>'
    +'<div class="fn-actions"><a class="btn btn--solid" href="#contact" data-fn="contact" data-value="'+esc(slug)+'">'+esc(Q.contactCta)+'</a>'
    +link('#tarief-'+esc(slug),Q.tierCta)+button('back',Q.back)+button('restart',Q.restart)+'</div></div>';
}

function chips(name,legend,options){
  return '<div class="fn-filter" role="group" aria-label="'+esc(legend)+'"><p class="label">'+esc(legend)+'</p><div class="fn-chips">'
    +[{id:'all',label:F.stack.all}].concat(options).map(function(o){
      return '<button type="button" class="fn-chip" data-fn="'+name+'" data-value="'+esc(o.id)+'" aria-pressed="'
        +(state[name]===o.id)+'">'+esc(o.label)+'</button>';
    }).join('')+'</div></div>';
}
function stackHtml(){
  var S=F.stack;
  var tools=sorted(C.stackTools).filter(function(t){
    return (state.cost==='all'||t.costType===state.cost)&&(state.goal==='all'||t.goals.indexOf(state.goal)>=0);
  });
  return chips('goal',S.goalLabel,S.goals)+chips('cost',S.costLabel,S.costs)
    +'<div class="fn-count"><p>'+esc(fill(S.count,{n:tools.length,total:C.stackTools.length}))+'</p>'
    +(state.cost!=='all'||state.goal!=='all'?button('resetFilters',S.reset):'')+'</div>'
    +(tools.length?'<ul class="fn-tools">'+tools.map(function(t){
      return '<li><a class="fn-card" href="#tool-'+esc(t.slug)+'"><h3>'+esc(t.name)+'</h3><p>'+esc(t.plainName)+'</p>'
        +'<p class="fn-tag">'+esc(by(S.costs,'id',t.costType).label)+'</p><p class="fn-muted">'+esc(t.cost)+'</p></a></li>';
    }).join('')+'</ul>':'<p class="fn-card">'+esc(S.empty)+'</p>');
}

function demoHtml(){
  var D=F.demo, examples=sorted(C.assistantExamples);
  var ex=by(examples,'slug',state.demo)||examples[0], sc=by(D.scenarios,'slug',ex.slug);
  var draft=state.edited===null?sc.draft:state.edited, html;
  html='<p class="fn-notice">'+esc(D.notice)+'</p>'
    +'<div class="fn-filter" role="group" aria-label="'+esc(D.chooseLabel)+'"><p class="label">'+esc(D.chooseLabel)+'</p><div class="fn-chips">'
    +examples.map(function(e){
      return '<button type="button" class="fn-chip" data-fn="demo" data-value="'+esc(e.slug)+'" aria-pressed="'+(e===ex)+'">'+esc(e.title)+'</button>';
    }).join('')+'</div></div><p class="fn-lead">'+linkify(ex.description)+'</p><div class="fn-demo">'
    +'<div class="fn-card"><h3>'+esc(D.incomingTitle)+'</h3><p>'+esc(sc.incoming)+'</p>'
    +(state.phase==='start'?'<div class="fn-actions">'+button('run',D.run,{solid:true})+'</div>':'')+'</div>';
  if(state.phase!=='start'){
    html+='<div class="fn-card fn-card--strong"><h3 tabindex="-1" class="fn-focus">'+esc(D.draftTitle)+'</h3>';
    if(state.phase==='edit'){
      html+='<label class="fn-edit">'+esc(D.editLabel)+'<textarea rows="8" data-fn-draft>'+esc(draft)+'</textarea></label>'
        +'<div class="fn-actions">'+button('saveEdit',D.saveEdit,{solid:true})+'</div>';
    }else{
      html+='<p class="fn-draft">'+esc(draft)+'</p>';
    }
    if(state.phase==='review'){
      html+='<h4>'+esc(D.decideTitle)+'</h4><div class="fn-actions">'+button('approve',D.approve,{solid:true})
        +button('edit',D.edit)+button('reject',D.reject)+'</div>';
    }
    if(D.outcomes[state.phase]){
      html+='<p class="fn-outcome fn-focus" tabindex="-1">'+esc(D.outcomes[state.phase])+'</p>'
        +'<h4>'+esc(ex.detailBlocks[1].title)+'</h4><p>'+linkify(ex.detailBlocks[1].text)+'</p>'
        +'<div class="fn-actions"><a class="btn btn--solid" href="#contact">'+esc(D.contactCta)+'</a>'
        +link('#voorbeeld-'+esc(ex.slug),D.more)+button('again',D.again)+'</div>';
    }
    html+='</div>';
  }
  return html+'</div>';
}

function progressHtml(){
  var P=F.progress, steps=sorted(C.processSteps);
  var isDone=function(s){return state.done.indexOf(s.slug)>=0;};
  var n=steps.filter(isDone).length, next=steps.filter(function(s){return !isDone(s);})[0];
  var label=fill(P.count,{n:n,total:steps.length});
  return '<p class="fn-lead" role="status">'+esc(label)+'</p>'+bar(n,steps.length,label)
    +(next?'':'<p class="fn-outcome">'+esc(P.allDone)+'</p>')
    +'<ol class="fn-steps">'+steps.map(function(s){
      var done=isDone(s), current=s===next, help=s.detailBlocks[2];
      return '<li class="fn-card'+(current?' fn-card--strong':'')+'"'+(current?' aria-current="step"':'')+'>'
        +'<p class="label">'+esc(fill(P.step,{n:s.stepNumber}))+'</p>'
        +'<p class="fn-tag">'+esc(done?P.done:current?P.current:P.todo)+'</p>'
        +'<h3>'+esc(s.title)+'</h3><p>'+linkify(s.description)+'</p>'
        +(current?'<h4>'+esc(help.title)+'</h4><p>'+linkify(help.text)+'</p>':'')
        +'<div class="fn-actions"><button type="button" class="btn'+(current?' btn--solid':'')+'" data-fn="toggle" data-value="'
        +esc(s.slug)+'" aria-label="'+esc((done?P.undo:P.markDone)+': '+s.title)+'">'+esc(done?P.undo:P.markDone)+'</button>'
        +'<a class="fn-link" href="#stap-'+esc(s.slug)+'" aria-label="'+esc(P.more+': '+s.title)+'">'+esc(P.more)+'</a></div></li>';
    }).join('')+'</ol><p class="fn-muted">'+esc(P.storageNote)+'</p>'
    +'<div class="fn-actions"><a class="btn" href="#contact">'+esc(P.contactCta)+'</a>'+(n?button('resetRoute',P.reset):'')+'</div>';
}

var PANELS={'keuzehulp':quizHtml,'stack-kiezer':stackHtml,'ai-demo':demoHtml,'voortgang':progressHtml};
function draw(id,focus){
  var panel=document.querySelector('[data-fn-panel="'+id+'"]');
  if(!panel) return;
  panel.innerHTML=PANELS[id]();
  if(id==='stack-kiezer') document.getElementById('fnStackStatus').textContent=panel.querySelector('.fn-count p').textContent;
  var target=focus&&panel.querySelector(focus);
  if(target) target.focus();
}
/* Wat het contactformulier meestuurt: alleen een afgeronde keuzehulp en
   alleen filters die de bezoeker zelf heeft gekozen. */
function snapshot(){
  if(!F) return {quiz:null,stack:null,labels:[]};
  var quiz=state.question>=F.quiz.questions.length?Object.assign({},state.answers):null;
  var stack=state.cost!=='all'||state.goal!=='all'?{cost:state.cost,goal:state.goal}:null;
  var tab=function(id){ return by(F.views,'id',id).tab+': '; }, labels=[];
  if(quiz) labels.push(tab('keuzehulp')+by(C.pricingTiers,'slug',advise(C,quiz)).name);
  if(stack) labels.push(tab('stack-kiezer')+[by(F.stack.goals,'id',stack.goal),by(F.stack.costs,'id',stack.cost)]
    .filter(Boolean).map(function(x){return x.label;}).join(', '));
  return {quiz:quiz,stack:stack,labels:labels};
}

var ACTIONS={
  answer:function(v){
    state.answers[F.quiz.questions[state.question].id]=v; state.question++;
    draw('keuzehulp','.fn-title');
  },
  back:function(){ state.question=Math.max(0,state.question-1); draw('keuzehulp','.fn-title'); },
  restart:function(){ state.answers={}; state.question=0; draw('keuzehulp','.fn-title'); },
  contact:function(v){ if(window.dlcLeads) window.dlcLeads.choose(v); },
  cost:function(v){ state.cost=v; draw('stack-kiezer','[data-fn="cost"][data-value="'+v+'"]'); },
  goal:function(v){ state.goal=v; draw('stack-kiezer','[data-fn="goal"][data-value="'+v+'"]'); },
  resetFilters:function(){ state.cost='all'; state.goal='all'; draw('stack-kiezer','[data-fn="goal"]'); },
  demo:function(v){ state.demo=v; state.phase='start'; state.edited=null; draw('ai-demo','[data-fn="demo"][data-value="'+v+'"]'); },
  run:function(){ state.phase='review'; draw('ai-demo','.fn-focus'); },
  edit:function(){ state.phase='edit'; draw('ai-demo','textarea'); },
  saveEdit:function(){ state.phase='edited'; draw('ai-demo','.fn-outcome'); },
  approve:function(){ state.phase='approved'; draw('ai-demo','.fn-outcome'); },
  reject:function(){ state.phase='rejected'; draw('ai-demo','.fn-outcome'); },
  again:function(){ state.phase='start'; state.edited=null; draw('ai-demo','[data-fn="run"]'); },
  toggle:function(v){
    var i=state.done.indexOf(v);
    if(i>=0) state.done.splice(i,1); else state.done.push(v);
    saveDone(); draw('voortgang','[data-fn="toggle"][data-value="'+v+'"]');
  },
  resetRoute:function(){ state.done=[]; saveDone(); draw('voortgang','[data-fn="toggle"]'); }
};
document.addEventListener('click',function(ev){
  var el=ev.target.closest('[data-fn]');
  if(el&&F) ACTIONS[el.dataset.fn](el.dataset.value);
});
document.addEventListener('input',function(ev){
  if(ev.target.matches('[data-fn-draft]')) state.edited=ev.target.value;
});

window.dlcFunnel={
  advise:advise,
  snapshot:snapshot,
  viewIds:function(content){ return content.funnel.views.map(function(v){return v.id;}); },
  entry:function(content,place,href,escape){
    return '<p class="fn-entry"><a class="btn" href="#'+href+'">'+escape(content.funnel.links[place])+' <span aria-hidden="true">→</span></a></p>';
  },
  views:function(content,helpers){
    C=content; F=content.funnel; esc=helpers.esc; linkify=helpers.linkify;
    return F.views.map(function(view){
      return '<section class="sec view fn" id="'+esc(view.id)+'" data-view="'+esc(view.id)+'" hidden>'
        +'<nav class="fn-tabs" aria-label="'+esc(F.navLabel)+'">'+F.views.map(function(v){
          return '<a href="#'+esc(v.id)+'"'+(v===view?' aria-current="page"':'')+'>'+esc(v.tab)+'</a>';
        }).join('')+'</nav>'
        +'<div class="fn-head"><h2>'+helpers.headline(view.headline)+'</h2>'
        +'<p class="fn-muted">'+linkify(view.intro)+'</p></div>'
        +(view.id==='stack-kiezer'?'<p class="fn-sr" id="fnStackStatus" role="status"></p>':'')
        +'<div data-fn-panel="'+esc(view.id)+'"></div></section>';
    }).join('');
  },
  mount:function(){ Object.keys(PANELS).forEach(function(id){draw(id);}); }
};
})();
