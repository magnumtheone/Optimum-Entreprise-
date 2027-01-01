(() => {
  'use strict';
  const $=id=>document.getElementById(id),catalog=window.OPTIMUM_CATALOG||{};
  const CART='optimum-cart-v1', HISTORY='optimum-requests-v1';
  const known=(s,p)=>Object.prototype.hasOwnProperty.call(catalog,s)?catalog[s].plans.find(x=>x[0]===p):undefined;
  const read=k=>{try{const v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v:[]}catch{return []}};
  const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
  const valid=x=>x&&typeof x.service==='string'&&typeof x.plan==='string'&&known(x.service,x.plan);
  const normalize=x=>({service:window.OPTIMUM_SERVICE_ALIASES?.[x?.service]||x?.service,plan:window.OPTIMUM_PLAN_ALIASES?.[x?.plan]||x?.plan});
  let cart=read(CART).map(normalize).filter(valid).filter((x,i,a)=>a.findIndex(y=>y.service===x.service&&y.plan===x.plan)===i).slice(0,24);
  let history=read(HISTORY).filter(x=>x&&typeof x.ref==='string'&&typeof x.date==='string'&&['prepared','sent'].includes(x.state)).slice(0,30);
  const link=(ref)=>'/frontend/pages/suivi.html?ref='+encodeURIComponent(ref);
  const format=n=>new Intl.NumberFormat('fr-FR').format(n)+' $';
  const price=x=>known(x.service,x.plan)?.[1]||'Tarif à confirmer';
  const subtotal=()=>cart.reduce((n,x)=>n+(known(x.service,x.plan)?.[2]||0),0);
  const custom=()=>cart.filter(x=>known(x.service,x.plan)?.[3]).length;
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
  function badge(){document.querySelectorAll('[data-cart-count]').forEach(x=>x.textContent=String(cart.length))}
  function warn(msg){const a=$('cart-error');if(a){a.hidden=false;a.textContent=msg}}
  function saveCart(){if(!put(CART,cart))warn('Le stockage local est indisponible. Gardez cette page ouverte pour conserver votre panier.');badge()}
  const cartRoot=$('cart-items');
  function resetReview(){current=null;if($('cart-review'))$('cart-review').hidden=true}
  let current=null;
  if(cartRoot){
    const params=new URLSearchParams(location.search),{service,plan}=normalize({service:params.get('service'),plan:params.get('plan')});
    if(service||plan){
      if(known(service,plan)){
        if(!cart.some(x=>x.service===service&&x.plan===plan)){
          if(cart.length>=24)warn('Le panier contient déjà 24 prestations. Retirez un élément avant d’en ajouter un autre.');
          else {cart.push({service,plan});saveCart()}
        }
      }else warn('Cette formule n’est pas reconnue. Choisissez-la dans le catalogue.');
      // Avoid re-adding on refresh or after removal.
      window.history.replaceState(null,'',location.pathname);
    }
    function render(){
      badge();cartRoot.replaceChildren();
      cart.forEach((x,i)=>{
        const row=el('article',undefined,'cart-row'),info=el('div'),title=el('h3',x.service),sub=el('p',x.plan,'muted');
        info.append(title,sub);
        const right=el('div',undefined,'cart-row-right'),p=el('strong',price(x)),remove=el('button','Retirer','text-link');
        remove.type='button';remove.setAttribute('aria-label','Retirer '+x.service+' — '+x.plan);
        remove.addEventListener('click',()=>{cart.splice(i,1);saveCart();resetReview();render()});
        right.append(p,remove);row.append(info,right);cartRoot.append(row);
      });
      $('cart-empty').hidden=cart.length!==0;
      $('cart-form-card').hidden=!cart.length;
      $('cart-total').textContent=format(subtotal());
      $('cart-custom').textContent=custom()===0?'':custom()+' prestation(s) sur devis : seuls leurs minima sont inclus.';
    }
    render();
    $('cart-form').addEventListener('input',resetReview);
    $('cart-form').addEventListener('submit',e=>{
      e.preventDefault();if(!cart.length||!e.currentTarget.reportValidity())return;
      const f=new FormData(e.currentTarget);
      if(!String(f.get('phone')).trim()&&!String(f.get('email')).trim()){
        warn('Indiquez au moins un numéro de téléphone ou un e-mail pour recevoir une réponse.');$('cart-phone').focus();return
      }
      // A random reference indexes a request only; it is not evidence of server receipt.
      const ref='OPT-'+new Date().toISOString().slice(0,10).replaceAll('-','')+'-'+Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
      const lines=['OPTIMUM ENTREPRISE — BON DE DEMANDE DE COMMANDE','Référence de demande : '+ref,'Date : '+new Date().toLocaleDateString('fr-FR'),'Statut : demande préparée, à envoyer et à confirmer.','',...cart.map((x,i)=>(i+1)+'. '+x.service+' — '+x.plan+' — '+price(x)),'','Minimum indicatif : '+format(subtotal()),...(custom()?['Prestations sur devis : '+custom()+' (seuls les minima sont inclus).']:[]),'Options, intégrations, frais éventuels et modalités à confirmer.','','Nom / organisation : '+f.get('name'),'Téléphone : '+(f.get('phone')||'Non renseigné'),'E-mail : '+(f.get('email')||'Non renseigné'),'Précisions : '+(f.get('details')||'Aucune'),'','Merci de confirmer la réception, le périmètre et le montant définitif. Aucun paiement effectué.'];
      const msg=lines.join('\n');
      current={ref,date:new Date().toISOString(),state:'prepared'};
      history=[current,...history.filter(x=>x.ref!==ref)].slice(0,30);
      const saved=put(HISTORY,history);
      $('cart-preview').textContent=msg;
      $('cart-wa').href='https://wa.me/243816684426?text='+encodeURIComponent(msg);
      $('cart-mail').href='mailto:optimumentreprise1@gmail.com?subject='+encodeURIComponent('Demande de commande '+ref)+'&body='+encodeURIComponent(msg);
      $('cart-confirm').textContent=saved?'Référence conservée sur cet appareil. Vérifiez puis envoyez par le canal de votre choix.':'Conservez cette référence : stockage local indisponible.';
      $('cart-review').hidden=false;$('cart-review').scrollIntoView({block:'nearest'});
    });
    $('cart-print').addEventListener('click',()=>{if(current)window.print()});
    $('cart-sent').addEventListener('click',()=>{
      if(!current)return;
      current.state='sent';put(HISTORY,history);
      $('cart-confirm').replaceChildren(el('span','Vous avez indiqué avoir envoyé la demande. La réception reste à confirmer par Optimum. '));
      const a=el('a','Demander le statut →');a.href=link(current.ref);$('cart-confirm').append(a);
    });
  }
  badge();
  const hist=$('request-history'),trackForm=$('tracking-form');
  if(hist&&trackForm){
    if(!history.length)hist.append(el('p','Aucune référence locale. Si vous avez reçu un numéro par e-mail ou WhatsApp, utilisez le formulaire de suivi.','muted'));
    history.forEach(x=>{
      const row=el('article',undefined,'history-row'),name=el('strong',x.ref),status=el('span',x.state==='sent'?'Envoi déclaré · réception à confirmer':'Brouillon préparé · envoi non confirmé','tag'),date=el('small',new Date(x.date).toLocaleDateString('fr-FR'),'muted'),a=el('button','Demander le statut','btn outline');
      a.type='button';a.addEventListener('click',()=>{$('tracking-ref').value=x.ref;trackForm.requestSubmit()});
      row.append(name,status,date,a);hist.append(row);
    });
    trackForm.addEventListener('submit',e=>{
      e.preventDefault();const ref=$('tracking-ref').value.trim();if(!ref)return;
      const msg='Bonjour Optimum Entreprise,\nPouvez-vous me confirmer le statut de ma demande de commande ?\nRéférence : '+ref+'\nMerci.';
      $('tracking-message').textContent=msg;$('track-wa').href='https://wa.me/243816684426?text='+encodeURIComponent(msg);$('track-mail').href='mailto:optimumentreprise1@gmail.com?subject='+encodeURIComponent('Suivi de demande '+ref)+'&body='+encodeURIComponent(msg);$('tracking-review').hidden=false;
    });
    const ref=new URLSearchParams(location.search).get('ref');if(ref){$('tracking-ref').value=ref.slice(0,80);trackForm.requestSubmit()}
  }
})();
