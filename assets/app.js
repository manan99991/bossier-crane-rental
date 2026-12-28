(function(){
  var btn=document.querySelector('.menu-btn'),mob=document.getElementById('nav-mobile');
  if(btn&&mob){btn.addEventListener('click',function(){var o=mob.classList.toggle('open');btn.setAttribute('aria-expanded',o?'true':'false');});}

  // Quote forms -> FormSubmit (AJAX), with normal form POST fallback
  var THANKS='https://bossiercranerental.com/thanks/';
  document.querySelectorAll('form.quote-form').forEach(function(form){
    form.addEventListener('submit',function(e){
      if(!window.fetch||!window.FormData){return;} // native fallback
      e.preventDefault();
      var status=form.querySelector('.form-status');
      var submit=form.querySelector('[type=submit]');
      var honey=form.querySelector('[name=_honey]');
      if(honey&&honey.value){window.location.href=THANKS;return;}
      var data={};
      new FormData(form).forEach(function(v,k){data[k]=v;});
      data._next=THANKS;
      if(submit){submit.disabled=true;submit.dataset.label=submit.textContent;submit.textContent='Sending\u2026';}
      if(status){status.className='form-status';status.textContent='';}
      fetch(form.dataset.ajax,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)})
        .then(function(r){return r.json().catch(function(){return {};}).then(function(j){return {ok:r.ok,j:j};});})
        .then(function(res){
          var s=res.j&&res.j.success;
          if(res.ok&&(s===true||s==='true')){window.location.href=THANKS;return;}
          var msg=(res.j&&res.j.message)||'';
          if(/activat/i.test(msg)){
            if(status){status.textContent='Thanks \u2014 your request was received and is pending a one-time form confirmation. You can also email quotes@bossiercranerental.com directly.';}
            if(submit){submit.disabled=false;submit.textContent=submit.dataset.label||'Request Quote';}
          } else { throw new Error(msg||'submit failed'); }
        })
        .catch(function(){
          // Fall back to a standard POST so the request still reaches the inbox
          form.submit();
        });
    });
  });

  // Crane sizing & rental cost estimator (planning estimates only)
  var est=document.getElementById('estimator');
  if(est){
    var TYPES={
      boom:{name:'Boom truck',base:650,perTon:9,setup:250},
      hydraulic:{name:'Mobile hydraulic truck crane',base:900,perTon:11,setup:400},
      rough:{name:'Rough terrain crane',base:1000,perTon:12,setup:600},
      allterrain:{name:'All terrain crane',base:1400,perTon:15,setup:900}
    };
    var el=function(id){return document.getElementById(id);};
    var money=function(n){return String.fromCharCode(36)+(Math.round(n/50)*50).toLocaleString('en-US');};
    function calc(){
      var w=parseFloat(el('est-weight').value)||0;
      var r=parseFloat(el('est-radius').value)||0;
      var h=parseFloat(el('est-height').value)||0;
      var days=Math.max(1,parseInt(el('est-days').value,10)||1);
      var typeKey=el('est-type').value;
      var rigging=el('est-rigging').checked;
      var permit=el('est-permit').checked;
      el('est-weight-out').textContent=w.toLocaleString('en-US')+' lbs';
      el('est-radius-out').textContent=r+' ft';
      el('est-height-out').textContent=h+' ft';

      // Planning rule of thumb only: required class grows with load and radius.
      var loadTons=w/2000;
      var reqTons=Math.ceil(loadTons*(1+r/25)*1.1 + (h>120? loadTons*0.5:0));
      var classes=[8,15,23,30,40,50,60,75,90,110,130,160,200,250,300,350,400,500];
      var cls=null;
      for(var i=0;i<classes.length;i++){if(classes[i]>=reqTons){cls=classes[i];break;}}

      var auto=typeKey==='auto';
      if(auto){
        if(reqTons<=23&&r<=60) typeKey='boom';
        else if(r>90||reqTons>160) typeKey='allterrain';
        else if(reqTons>60) typeKey='hydraulic';
        else typeKey='rough';
      }
      var t=TYPES[typeKey];
      var tons=cls||500;
      var daily=t.base + t.perTon*tons;
      var low=daily*days*0.85 + t.setup;
      var high=daily*days*1.35 + t.setup*1.8;
      if(rigging){low+=350*days;high+=1200*days;}
      if(permit){low+=150;high+=900;}
      if(days>=5){low*=0.9;high*=0.95;}

      el('est-crane').textContent=t.name+(auto?' (suggested)':'');
      el('est-capacity').textContent=cls?('Approx. '+cls+'-ton class or larger'):'500+ ton class \u2014 engineered lift';
      el('est-range').textContent=money(low)+' \u2013 '+money(high);
      el('est-days-out').textContent=days+(days===1?' day':' days');
    }
    est.addEventListener('input',calc);est.addEventListener('change',calc);calc();

    var useBtn=el('est-use');
    if(useBtn){useBtn.addEventListener('click',function(){
      var summary='Estimator inputs: '+el('est-weight-out').textContent+' load, '+el('est-radius-out').textContent+' radius, '+el('est-height-out').textContent+' lift height, '+el('est-days-out').textContent+'. Planning estimate: '+el('est-crane').textContent+', '+el('est-capacity').textContent+', '+el('est-range').textContent+'.';
      try{sessionStorage.setItem('bcr_estimate',summary);}catch(e){}
    });}
  }
  var details=document.getElementById('details');
  if(details&&!details.value){try{var s=sessionStorage.getItem('bcr_estimate');if(s){details.value=s+'\n\n';sessionStorage.removeItem('bcr_estimate');}}catch(e){}}
})();

/* v2 interactions */
(function(){
  var header=document.querySelector('.site-header');
  function onScroll(){if(header){header.classList.toggle('scrolled',window.scrollY>8);}}
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();

  var mob=document.getElementById('nav-mobile'),btn=document.querySelector('.menu-btn');
  if(mob&&btn){
    mob.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){mob.classList.remove('open');btn.setAttribute('aria-expanded','false');});});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&mob.classList.contains('open')){mob.classList.remove('open');btn.setAttribute('aria-expanded','false');btn.focus();}});
  }

  // Crane-class quick-select pills <-> select
  document.querySelectorAll('.pills[data-target]').forEach(function(group){
    var sel=document.getElementById(group.getAttribute('data-target'));
    var pills=group.querySelectorAll('.pill');
    function sync(v){pills.forEach(function(p){var on=p.getAttribute('data-value')===v;p.classList.toggle('is-selected',on);p.setAttribute('aria-pressed',on?'true':'false');});}
    pills.forEach(function(p){p.addEventListener('click',function(){
      var v=p.getAttribute('data-value');
      if(sel&&sel.tagName==='INPUT'){sel.value=v;}else if(sel){for(var i=0;i<sel.options.length;i++){if(sel.options[i].text===v||sel.options[i].value===v){sel.selectedIndex=i;break;}}sel.dispatchEvent(new Event('change',{bubbles:true}));}
      sync(v);
    });});
    if(sel&&sel.tagName==='SELECT'){sel.addEventListener('change',function(){sync(sel.options[sel.selectedIndex].text);});
      if(sel.selectedIndex>0){sync(sel.options[sel.selectedIndex].text);}}
  });

  // Range fill
  function fill(r){var min=+r.min||0,max=+r.max||100,pct=((+r.value-min)/(max-min))*100;r.style.setProperty('--pct',pct+'%');}
  document.querySelectorAll('input[type=range]').forEach(function(r){fill(r);r.addEventListener('input',function(){fill(r);});});

  // FAQ: one open at a time within a group
  document.querySelectorAll('.faq, .content, .faq-wrap, section .wrap').forEach(function(scope){
    var ds=scope.querySelectorAll(':scope > details');
    if(ds.length<2)return;
    ds.forEach(function(d){d.addEventListener('toggle',function(){if(d.open){ds.forEach(function(o){if(o!==d)o.open=false;});}});});
  });

  // Reveal on scroll
  if('IntersectionObserver' in window){
    var els=document.querySelectorAll('.fleet-card,.t-step,.ind-tile,.area-card,.estimator,.closing-band,.card');
    var io=new IntersectionObserver(function(entries){entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}});},{rootMargin:'0px 0px -40px 0px',threshold:.08});
    els.forEach(function(el){if(el.getBoundingClientRect().top>window.innerHeight){el.classList.add('reveal');io.observe(el);}});
  }
})();

/* v4: quote links scroll to hero form and focus first field */
(function(){
  var form=document.getElementById('quote');if(!form||form.tagName!=='FORM')return;
  var first=form.querySelector('input:not([type=hidden]):not([name=_honey])');
  document.querySelectorAll('a[href="#quote"]').forEach(function(a){a.addEventListener('click',function(e){
    e.preventDefault();
    form.scrollIntoView({behavior:'smooth',block:'center'});
    if(history.replaceState)history.replaceState(null,'','#quote');
    setTimeout(function(){if(first)first.focus({preventScroll:true});},500);
  });});
})();
