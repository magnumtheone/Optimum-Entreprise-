(() => {
  'use strict';
  const root=document.documentElement;
  const theme=document.querySelector('.theme-toggle');
  function syncTheme(){
    const dark=root.dataset.theme==='dark';
    theme?.setAttribute('aria-label',dark?'Activer le mode clair':'Activer le mode sombre');
    theme?.setAttribute('aria-pressed',String(dark));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#131313':'#faf8f4');
  }
  syncTheme();
  theme?.addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('optimum-theme',root.dataset.theme)}catch{}syncTheme()});
  document.querySelectorAll('[data-year]').forEach(e=>e.textContent=new Date().getFullYear());
  const menu=document.querySelector('.menu-toggle'), nav=document.querySelector('#nav');
  function closeMenu(){nav?.classList.remove('open');menu?.setAttribute('aria-expanded','false');menu?.setAttribute('aria-label','Ouvrir le menu')}
  menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu')});
  nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu()}});
  window.addEventListener('resize',()=>{if(innerWidth>820)closeMenu()});
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  document.querySelectorAll('[data-catalog]').forEach(c=>{
    const btns=[...c.querySelectorAll('[data-filter]')];if(!btns.length)return;
    const search=c.querySelector('[data-product-search]'),cards=[...c.querySelectorAll('[data-product]')],empty=c.querySelector('[data-no-results]');
    let category='all';
    function filter(){const q=norm(search.value.trim());let count=0;cards.forEach(card=>{const show=(category==='all'||card.dataset.group===category)&&norm(card.dataset.search).includes(q);card.hidden=!show;if(show)count++});empty.hidden=count!==0}
    function select(cat){category=cat;btns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===cat)));filter()}
    btns.forEach(b=>b.addEventListener('click',()=>select(b.dataset.filter)));
    search.addEventListener('input',filter);
    document.querySelectorAll('[data-home-filter]').forEach(a=>a.addEventListener('click',()=>{search.value='';select(a.dataset.homeFilter)}));
  });
  const form=document.querySelector('#quote-form');if(!form)return;
  const data=window.OPTIMUM_CATALOG||{}, service=form.elements.service,plan=form.elements.plan,selection=document.querySelector('#selection'),review=document.querySelector('#review');
  function plans(wanted=''){
    plan.replaceChildren(new Option('À déterminer ensemble',''));
    for(const [name,price] of data[service.value]?.plans||[])plan.add(new Option(name+' · '+price,name));
    if([...plan.options].some(o=>o.value===wanted))plan.value=wanted;
    updateSummary();
  }
  function updateSummary(){
    if(!service.value){selection.hidden=true;return;}
    const v=data[service.value]?.plans?.find(x=>x[0]===plan.value);
    selection.textContent='Votre choix : '+service.value+(v?' · '+v[0]+' · '+v[1]:'');selection.hidden=false;
  }
  const params=new URLSearchParams(location.search);
  if([...service.options].some(o=>o.value===params.get('service')))service.value=params.get('service');
  plans(params.get('plan')||'');
  service.addEventListener('change',()=>plans());plan.addEventListener('change',updateSummary);
  form.addEventListener('input',()=>{review.hidden=true});
  form.addEventListener('submit',e=>{
    e.preventDefault();if(!form.reportValidity())return;
    const f=new FormData(form), v=data[f.get('service')]?.plans?.find(x=>x[0]===f.get('plan'));
    const lines=['Bonjour Optimum Entreprise,','Je souhaite obtenir une proposition.','','Solution : '+f.get('service'),'Formule : '+(f.get('plan')||'À définir')+(v?' ('+v[1]+')':''),'Nom / organisation : '+f.get('nom'), 'Téléphone : '+(f.get('phone')||'Non renseigné'),'E-mail : '+(f.get('email')||'Non renseigné'),'Budget : '+f.get('budget'),'','Projet : '+f.get('message')];
    const msg=lines.join('\n');
    document.querySelector('#message-preview').textContent=msg;
    document.querySelector('#send-wa').href='https://wa.me/243840665620?text='+encodeURIComponent(msg);
    document.querySelector('#send-email').href='mailto:optimumentreprise1@gmail.com?subject='+encodeURIComponent('Demande — '+f.get('service'))+'&body='+encodeURIComponent(msg);
    review.hidden=false;review.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
  });
  document.querySelector('#edit-message')?.addEventListener('click',()=>{review.hidden=true;form.elements.message.focus()});
})();
