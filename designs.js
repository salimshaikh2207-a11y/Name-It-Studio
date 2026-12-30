(()=>{
 'use strict';
 const $=id=>document.getElementById(id);let cards=[],selected,opener,collections=new Set(),visibleLimit=24;
 const money=n=>'₹'+Number(n).toLocaleString('en-IN');
 const loaded=window.nisCatalogue.data;loaded.catch(()=>{});
 function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 function cardMarkup(d){return window.nisCatalogue.card(d,true);}
 function bindCard(card){card.querySelectorAll('[data-design-open]').forEach(b=>b.onclick=()=>open(b.dataset.designOpen,b));}
 async function build(){
   const data=await loaded;collections=new Set(data.map(d=>d.collection));const grid=document.querySelector('.design-grid');if(!grid)return;
   grid.innerHTML=data.map(cardMarkup).join('');
   cards=[...grid.querySelectorAll('.design-card')];cards.forEach((c,i)=>{const d=data[i];c.dataset.designSearch=(d.name+' '+d.description+' '+(d.productionNotes||'')).toLowerCase();c.dataset.designCategory=d.category;c.dataset.designShape=['House','Custom','Polygon'].includes(d.shape)?'Custom Shape':d.shape||'Custom Shape';c.dataset.designCollection=d.collection||'';c.dataset.designNew=String(!!d.isNew);c.dataset.designLighting=d.pricePerSqInWithoutLED?d.lightingOptions.join('|'):(d.lighting||'');c.dataset.price=window.nisCatalogue.fromPrice(d);c.dataset.studioTier=window.nisCatalogue.tier(d).toLowerCase();c.dataset.studioEdit=String(window.nisCatalogue.studioEdit.includes(d.id));bindCard(c);});
   $('design-count').textContent=data.length+' designs · '+data.reduce((n,d)=>n+(d.images?.length||0),0)+' images';
   const params=new URLSearchParams(location.search),requested=params.get('material');
   if(requested&&['Acrylic','Glass','Engraved Mandala'].includes(requested))$('design-category').value=requested;
   const shape=params.get('shape');if(shape&&[...$('design-shape').options].some(o=>o.value===shape))$('design-shape').value=shape;
   $('design-search').value=params.get('q')||'';if(['essential','signature','statement'].includes(params.get('tier')))$('filter-tier').value=params.get('tier');if(params.get('edit')==='studio')$('filter-edit').value='studio';filter();linked();
 }
 function filter(reset=true){
   if(reset)visibleLimit=24;
   const q=$('design-search').value.toLowerCase().trim(),cat=$('design-category').value,shape=$('design-shape').value;
   const params=new URLSearchParams(location.search),collection=params.get('category'),light=$('filter-lighting').value,budget=Number($('filter-budget').value),sort=$('filter-sort').value,tier=$('filter-tier').value,edit=$('filter-edit').value;
   const matching=cards.filter(c=>(!q||c.dataset.designSearch.includes(q))&&(!cat||c.dataset.designCategory===cat)&&(!shape||c.dataset.designShape===shape)&&(!collections.has(collection)||c.dataset.designCollection===collection)&&(params.get('new')!=='1'||c.dataset.designNew==='true')&&(!light||c.dataset.designLighting.split('|').includes(light))&&(!budget||Number(c.dataset.price)<=budget)&&(!tier||c.dataset.studioTier===tier)&&(!edit||c.dataset.studioEdit==='true'));
   if(edit==='studio'&&sort==='newest')matching.sort((a,b)=>window.nisCatalogue.studioEdit.indexOf(a.dataset.currentDesign)-window.nisCatalogue.studioEdit.indexOf(b.dataset.currentDesign));
   if(sort==='price-up')matching.sort((a,b)=>Number(a.dataset.price)-Number(b.dataset.price));
   if(sort==='price-down')matching.sort((a,b)=>Number(b.dataset.price)-Number(a.dataset.price));
   cards.forEach(c=>c.hidden=true);
   const grid=document.querySelector('.design-grid');matching.forEach((c,i)=>{grid.append(c);c.hidden=i>=visibleLimit;});
   $('design-count').textContent=Math.min(visibleLimit,matching.length)+' of '+matching.length+' designs shown';
   $('design-empty').hidden=matching.length>0;$('design-more').hidden=matching.length<=visibleLimit;
 }
 ['design-search','design-category','design-shape','filter-lighting','filter-budget','filter-sort','filter-tier','filter-edit'].forEach(id=>$(id).addEventListener('input',()=>filter()));
 $('design-more').onclick=()=>{visibleLimit+=24;filter(false);};
 let lastEstimateKey='';
 function estimate(track=false){
   if(!selected)return;
   const w=Number($('design-width')?.value||0),h=Number($('design-height')?.value||0),out=$('design-estimate');
   if(!out)return;
   $('design-height').setCustomValidity(selected.minDimension&&selected.shape==='Round'&&w!==h?'Use the same diameter in both fields.':'');if(w>=Number(selected.minDimension||1)&&h>=Number(selected.minDimension||1)&&(!selected.minDimension||selected.shape!=='Round'||w===h)){
     const rate=Number($('design-lighting').value==='Without LED'?(selected.pricePerSqInWithoutLED||selected.pricePerSqIn):selected.pricePerSqIn);
     const area=w*h,extra=Number(selected.priceExtra||0),total=Math.round(area*rate+extra);
     out.innerHTML='<strong>Estimated price: '+money(total)+'</strong><span>'+w+' × '+h+' in = '+area.toFixed(2)+' sq in × '+money(rate)+(extra ? ' + '+money(extra)+' top-light fixture' : '')+'</span><small>Estimate only. Final price is confirmed after artwork, shape, lighting and production details are approved.</small>';
     if(selected.shippingCharge!=null){out.innerHTML+='<small>Delivery: '+money(selected.shippingCharge)+' · Total with delivery: '+money(total+Number(selected.shippingCharge))+'</small>';}out.dataset.estimate=String(total);out.dataset.area=area.toFixed(2);out.dataset.rate=String(rate);
     const key=selected.id+'|'+w+'|'+h+'|'+rate;
     if(track&&key!==lastEstimateKey){lastEstimateKey=key;window.nis_track_event?.('price_estimate',{design_id:selected.id,material:selected.category,width_in:w,height_in:h,area_sq_in:Number(area.toFixed(2)),rate_per_sq_in:rate,estimated_price:total});}
   }else{
     out.innerHTML='<strong>Enter width and height to estimate the price.</strong><small>For round designs, enter the diameter in both fields.</small>';
     delete out.dataset.estimate;delete out.dataset.area;delete out.dataset.rate;lastEstimateKey='';
   }
 }
 function view(i){const im=selected.images[i];$('design-image').src=im.src;$('design-image').alt=selected.name+' — image '+(i+1);[...$('design-views').children].forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))}
 async function open(id,b){try{selected=(await loaded).find(d=>d.id===id);if(!selected){$('design-count').textContent='This design is no longer listed. Please choose another design or contact us for a custom order.';return;}opener=b;$('design-form').reset();for(const key of ['width','height']){$('design-'+key).min=String(selected.minDimension||1);$('design-'+key).required=!!selected.minDimension;}if(selected.sizeOptions){const [w,h]=selected.sizeOptions[0].split('x');$('design-width').value=w;$('design-height').value=h;}else if(selected.exampleWidth){$('design-width').value=selected.exampleWidth;$('design-height').value=selected.exampleHeight;}const light=$('design-lighting');if(!light.dataset.original)light.dataset.original=light.innerHTML;light.innerHTML=selected.pricePerSqInWithoutLED?selected.lightingOptions.map(option=>'<option>'+esc(option)+'</option>').join(''):(selected.minDimension||selected.lightingLocked||selected.lighting)?'<option>'+selected.lighting+'</option>':light.dataset.original;lastEstimateKey='';$('design-ready').hidden=true;$('design-title').textContent=selected.name;$('design-code').textContent=selected.category+' · '+selected.id;$('design-description').textContent=selected.description;$('design-production').innerHTML='<strong>'+money(selected.pricePerSqIn)+' / sq in'+(selected.pricePerSqInWithoutLED?' with LED · '+money(selected.pricePerSqInWithoutLED)+' / sq in without LED':'')+'</strong><br>'+esc(selected.productionNotes||'Final material, finish and lighting confirmed with your quote.')+'<br><small>Includes 4 artwork options before production · final total confirmed before you pay.</small>';$('design-views').replaceChildren();selected.images.forEach((im,i)=>{if(selected.images.length===1)return;const button=document.createElement('button');button.type='button';button.textContent='View '+(i+1);button.onclick=()=>view(i);$('design-views').append(button)});view(0);estimate(false);window.nis_track_event?.('design_view',{design_id:selected.id,material:selected.category,source:'catalogue_dialog'});$('design-dialog').showModal()}catch{$('design-count').textContent='Unable to load design details. Please reload or contact info@nameitstudio.in.'}}
 $('design-close').onclick=()=>$('design-dialog').close();$('design-dialog').addEventListener('close',()=>opener?.focus());$('design-form').addEventListener('input',()=>{$('design-ready').hidden=true;estimate(false);});$('design-width')?.addEventListener('change',()=>estimate(true));$('design-height')?.addEventListener('change',()=>estimate(true));$('design-category')?.addEventListener('change',()=>window.nis_track_event?.('material_select',{material:$('design-category').value||'all',source:'catalogue_filter'}));
 $('design-form').onsubmit=e=>{e.preventDefault();estimate(false);if(!$('design-width').reportValidity()||!$('design-height').reportValidity()||!$('design-form').reportValidity())return;const w=$('design-width').value.trim(),h=$('design-height').value.trim(),est=$('design-estimate');const lines=['Hello Name It Studio, I would like a quote for '+selected.name+' ('+selected.id+').','Design: https://nameitstudio.in/catalogue/#design-'+selected.id,'Reference image: '+new URL(selected.images[0].src,location.origin).href,'Category: '+selected.category,'Rate: '+money(Number(est.dataset.rate||selected.pricePerSqIn))+' per sq in','Additional product charge: '+money(selected.priceExtra||0),'Delivery charge: '+(selected.shippingCharge!=null?money(selected.shippingCharge):'Confirm with quote'),'Build: '+selected.productionNotes,'My text: '+($('design-text').value.trim()||'Please help me finalise it.'),'Preferred size: '+(w&&h?w+' × '+h+' inches':'Please advise.'),'Estimated price: '+(est.dataset.estimate?money(Number(est.dataset.estimate))+' ('+est.dataset.area+' sq in × '+money(Number(est.dataset.rate))+'/sq in'+(selected.priceExtra?' + '+money(selected.priceExtra)+' extra':'')+')':'Not calculated'),'Lighting: '+$('design-lighting').value,'Changes: '+($('design-notes').value.trim()||'None specified.'),'Please prepare 4 artwork options based on this design and my details, then confirm the final dimensions and total price.','Payment: 30% after design finalisation, remaining 70% on delivery. Delivery within 3–5 working days from order confirmation.'];const payload={method:'catalogue_design',lead_type:'design_quote',design_id:selected.id,material:selected.category,estimated_price:Number(est.dataset.estimate||0)};window.nis_track_event?.('whatsapp_quote_click',payload);window.nis_track_event?.('quote_request_initiated',{form_name:'catalogue_design',...payload});window.nis_track_event?.('enquiry_handoff',{form_name:'catalogue_design',channel:'whatsapp',...payload});const link=$('design-whatsapp');link.href='https://wa.me/919082405720?text='+encodeURIComponent(lines.join('\n\n'));$('design-ready').hidden=false;link.click()};
 function linked(){const match=location.hash.match(/^#design-((?:D|P|N)\d{2,})$/);if(match)open(match[1],document.querySelector('[data-design-open="'+match[1]+'"]'))}
 document.querySelector('.design-grid')?.addEventListener('click',e=>{const a=e.target.closest('a[href^="#design-"]');if(a&&a.hash===location.hash){e.preventDefault();linked();}});
 window.addEventListener('hashchange',linked);build().catch(()=>{$('design-count').textContent='Unable to load designs. Please reload or contact info@nameitstudio.in.';});
})();

