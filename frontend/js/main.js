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
  // The recommended card is selected by default. The focus outline moves
  // with the user's chosen card; actual checkout links retain their own intent.
  document.querySelectorAll('[data-plan-grid]').forEach(grid=>{
    const cards=[...grid.querySelectorAll('[data-plan-card]')];
    if(!cards.length)return;
    const status=grid.previousElementSibling;
    const ring=document.createElement('div');
    ring.className='plan-selection-outline';
    ring.setAttribute('aria-hidden','true');
    grid.append(ring);
    let current=cards.find(c=>c.classList.contains('is-selected'))||cards[0];
    const paint=(animate=false)=>{
      if(!current)return;
      ring.classList.toggle('is-animating',animate);
      ring.style.transform='translate('+current.offsetLeft+'px,'+current.offsetTop+'px)';
      ring.style.width=current.offsetWidth+'px';
      ring.style.height=current.offsetHeight+'px';
    };
    function select(card){
      if(card===current)return;
      current=card;
      cards.forEach(c=>{
        const active=c===card;
        c.classList.toggle('is-selected',active);
        const button=c.querySelector('.plan-select');
        button.setAttribute('aria-pressed',String(active));
        c.querySelector('[data-plan-choice-label]').textContent=active?'Sélectionnée':'Choisir';
      });
      if(status?.matches('[data-plan-status]')){
        status.querySelector('strong').textContent=card.dataset.planName;
        status.querySelector('span').textContent='· '+card.dataset.planPrice;
      }
      paint(true);
    }
    grid.addEventListener('click',e=>{
      const card=e.target.closest('[data-plan-card]');
      if(card&&grid.contains(card)&&!e.target.closest('a, input, select, textarea'))select(card);
    });
    grid.addEventListener('keydown',e=>{
      const btn=e.target.closest('.plan-select');
      if(!btn||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
      e.preventDefault();
      const i=cards.indexOf(btn.closest('[data-plan-card]'));
      const target=e.key==='Home'?cards[0]:e.key==='End'?cards.at(-1):cards[(i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+cards.length)%cards.length];
      select(target);target.querySelector('.plan-select').focus({preventScroll:false});
    });
    paint(false);grid.dataset.selectionReady='true';
    if('ResizeObserver' in window){
      let sizes=cards.map(c=>[c.offsetWidth,c.offsetHeight].join(':')).join('|');
      const observer=new ResizeObserver(()=>{
        const next=cards.map(c=>[c.offsetWidth,c.offsetHeight].join(':')).join('|');
        if(next!==sizes){sizes=next;paint(false)}
      });
      observer.observe(grid);cards.forEach(card=>observer.observe(card));
    }
    window.addEventListener('resize',()=>paint(false),{passive:true});
  });
  const form=document.querySelector('#quote-form');if(!form)return;
  const data=window.OPTIMUM_CATALOG||{}, service=form.elements.service,plan=form.elements.plan,selection=document.querySelector('#selection'),review=document.querySelector('#review');
  const params=new URLSearchParams(location.search);
  const intent=form.elements.intent, notice=document.querySelector('#request-notice'), heading=document.querySelector('#request-heading'), submit=document.querySelector('#submit-label');
  intent.value=params.get('intent')==='commande'?'commande':'devis';
  function plans(wanted=''){
    plan.replaceChildren(new Option('À déterminer ensemble',''));
    for(const [name,price] of data[service.value]?.plans||[])plan.add(new Option(name+' · '+price,name));
    if([...plan.options].some(o=>o.value===wanted))plan.value=wanted;
    updateSummary();
  }
  function updateSummary(){
    const order=intent.value==='commande';
    const v=data[service.value]?.plans?.find(x=>x[0]===plan.value);
    heading.textContent=order?'Préparez votre commande':'Préparez votre devis';
    submit.textContent=order?'Préparer ma commande':'Préparer mon devis';
    plan.required=order&&Boolean(data[service.value]?.plans?.length);
    document.querySelector('#plan-label').textContent=plan.required?'Formule *':'Formule';
    document.querySelector('#budget-field').hidden=order;
    form.elements.budget.disabled=order;
    form.elements.message.required=!order;
    document.querySelector('#message-label').textContent=order?'Précisions sur votre commande (facultatif)':'Décrivez votre projet *';
    notice.hidden=!order;
    notice.textContent=order?(v&&v[3]?'Le montant minimum est affiché. Le tarif définitif de cette formule sur devis sera confirmé avec Optimum. Aucun paiement sur le site.':'Votre commande est une demande à confirmer par Optimum. Aucun paiement sur le site.'):'';
    if(!service.value){selection.hidden=true;return;}
    selection.textContent='Votre choix : '+service.value+(v?' · '+v[0]+' · '+v[1]:'');selection.hidden=false;
  }
  const requestedService=window.OPTIMUM_SERVICE_ALIASES?.[params.get('service')]||params.get('service');
  const requestedPlan=window.OPTIMUM_PLAN_ALIASES?.[params.get('plan')]||params.get('plan');
  if([...service.options].some(o=>o.value===requestedService))service.value=requestedService;
  plans(requestedPlan||'');
  service.addEventListener('change',()=>plans());plan.addEventListener('change',updateSummary);
  form.querySelectorAll('[name=intent]').forEach(el=>el.addEventListener('change',updateSummary));
  form.addEventListener('input',()=>{review.hidden=true});
  form.addEventListener('submit',e=>{
    e.preventDefault();if(!form.reportValidity())return;
    const f=new FormData(form), order=f.get('intent')==='commande', v=data[f.get('service')]?.plans?.find(x=>x[0]===f.get('plan'));
    const kind=order?'Demande de commande':'Demande de devis';
    const lines=['Bonjour Optimum Entreprise,',order?'Je souhaite commander la formule ci-dessous. Merci de me confirmer les modalités et le tarif définitif.':'Je souhaite obtenir un devis personnalisé.','','Type : '+kind,'Solution : '+f.get('service'),'Formule : '+(f.get('plan')||'À définir')+(v?' ('+v[1]+')':''),'Nom / organisation : '+f.get('nom'),'Téléphone : '+(f.get('phone')||'Non renseigné'),'E-mail : '+(f.get('email')||'Non renseigné')];
    if(!order)lines.push('Budget : '+f.get('budget'));
    lines.push('',(order?'Précisions : ':'Projet : ')+(f.get('message')||'Aucune précision'));
    const msg=lines.join('\n');
    document.querySelector('#review-heading').textContent=order?'Votre demande de commande est prête':'Votre demande de devis est prête';
    document.querySelector('#review-notice').textContent=order?'Vérifiez votre commande, puis envoyez-la par WhatsApp ou e-mail. Elle ne sera confirmée qu’après accord avec Optimum.':'Vérifiez votre demande, puis envoyez-la par WhatsApp ou e-mail.';
    document.querySelector('#message-preview').textContent=msg;
    document.querySelector('#send-wa').href='https://wa.me/243816684426?text='+encodeURIComponent(msg);
    document.querySelector('#send-email').href='mailto:optimumentreprise1@gmail.com?subject='+encodeURIComponent(kind+' — '+f.get('service'))+'&body='+encodeURIComponent(msg);
    review.hidden=false;review.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
  });
  document.querySelector('#edit-message')?.addEventListener('click',()=>{review.hidden=true;form.elements.message.focus()});
})();
