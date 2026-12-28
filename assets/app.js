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
