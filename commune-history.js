(() => {
'use strict';
const place = window.ARCHIVE_PLACE || {};
const $ = id => document.getElementById(id);
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean = s => String(s || '').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
async function get(url, ms=14000) {
 const controller = new AbortController(), timer = setTimeout(()=>controller.abort(),ms);
 try { const r=await fetch(url,{signal:controller.signal}); if(!r.ok) throw Error('HTTP '+r.status); return await r.json(); }
 finally { clearTimeout(timer); }
}
function notice(id,msg){ if($(id)) $(id).innerHTML='<div class="notice">'+esc(msg)+'</div>'; }
function factRows(rows){ $('facts').innerHTML=rows.map(([k,v])=>'<div class="fact"><b>'+esc(k)+'</b><strong>'+esc(v)+'</strong></div>').join(''); }
const saint = norm(place.name)==='saint junien' && String(place.deptCode)==='87';
async function facts(){
 const base=[['Commune',place.name],['Département',place.dept+' ('+place.deptCode+')'],['Région',place.region]];
 factRows([...base,['Code INSEE','Chargement…'],['Population municipale','Chargement…'],['Superficie','Chargement…']]);
 try {
  const rows=await get('https://geo.api.gouv.fr/communes?nom='+encodeURIComponent(place.name)+'&codeDepartement='+encodeURIComponent(place.deptCode)+'&fields=nom,code,population,surface,chefLieu&format=json');
  const x=(rows||[]).find(z=>norm(z.nom)===norm(place.name))||(rows||[])[0];
  factRows([...base,['Code INSEE',x?.code||'Non renseigné'],['Population municipale',x?.population?Number(x.population).toLocaleString('fr-FR')+' habitants':'Non publiée'],['Superficie',x?.surface?(Number(x.surface)/100).toLocaleString('fr-FR',{maximumFractionDigits:2})+' km²':'Non publiée']]);
  if(x?.code) place.insee=x.code;
 } catch(e){factRows([...base,['Code INSEE','Donnée indisponible'],['Population municipale','Donnée indisponible'],['Superficie','Donnée indisponible']]);}
}
async function history(){
 if(saint){
  $('history').innerHTML=
  '<article class="history-card"><div class="date">Ve – VIe siècle · Origines</div><h3>Comodoliac, Junien et Amand</h3><p>Le territoire est connu sous le nom de Comodoliac. Selon la tradition locale, l’ermite Amand s’installe dans la région à la fin du Ve siècle, puis accueille Junien. Le récit traditionnel associe le développement du lieu au culte de Junien.</p></article>'+
  '<article class="history-card"><div class="date">Vers l’an 1000</div><h3>La ville se développe autour de l’abbaye</h3><p>Le regroupement des chanoines et des activités religieuses contribue à la formation du noyau urbain médiéval.</p></article>'+
  '<article class="history-card"><div class="date">XIIe – XIIIe siècles</div><h3>Une cité fortifiée et une collégiale romane</h3><p>La ville médiévale se protège derrière des murailles et se développe autour de la collégiale, consacrée au début du XIIe siècle puis agrandie au siècle suivant.</p></article>'+
  '<article class="history-card"><div class="date">1655</div><h3>Le plan Collin : une ville détaillée</h3><p>Le chanoine Jean Collin réalise un plan décrivant les églises, maisons, jardins, faubourgs et équipements de la ville. Ce document est un témoignage précieux sur le paysage urbain et la société locale du XVIIe siècle.</p></article>'+
  '<article class="history-card"><div class="date">XVIe – XIXe siècles</div><h3>Cuir, ganterie et moulins à papier</h3><p>Les eaux de la Vienne et de la Glane favorisent les activités liées au travail des peaux. La ganterie, la mégisserie et les moulins à papier participent durablement à l’économie de Saint-Junien.</p></article>'+
  '<article class="history-card"><div class="date">1902</div><h3>Une histoire ouvrière et coopérative</h3><p>La ville connaît une forte tradition ouvrière liée aux métiers du cuir. En 1902, des ouvriers créent une organisation coopérative dans le contexte des conflits sociaux des mégisseries.</p></article>'+
  '<article class="history-card"><div class="date">XIXe – XXe siècles</div><h3>Transformations de la collégiale</h3><p>La collégiale connaît des accidents structurels et plusieurs campagnes de reconstruction, qui modifient son aspect au cours des XIXe et XXe siècles.</p></article>';
  $('names').innerHTML='<div class="notice">Comodoliac est la forme ancienne traditionnellement associée aux origines de Saint-Junien. Les documents consultés ne permettent pas d’établir ici une liste exhaustive des anciennes dénominations officielles.</div>';
  return;
 }
 notice('history','Recherche des notices historiques et patrimoniales…');
 try {
  let code=place.insee;
  if(!code){const g=await get('https://geo.api.gouv.fr/communes?nom='+encodeURIComponent(place.name)+'&codeDepartement='+encodeURIComponent(place.deptCode)+'&fields=nom,code&format=json');code=(g||[]).find(x=>norm(x.nom)===norm(place.name))?.code;}
  if(!code) throw Error('Code INSEE introuvable');
  const url='https://data.culture.gouv.fr/api/explore/v2.1/catalog/datasets/liste-des-immeubles-proteges-au-titre-des-monuments-historiques/records?where='+encodeURIComponent('code_insee="'+code+'"')+'&limit=100';
  const data=await get(url), rows=data.results||[];
  if(!rows.length){
   $('history').innerHTML='<article class="history-card"><div class="date">Patrimoine et mémoire locale</div><h3>'+esc(place.name)+' : repères historiques</h3><p>Les notices nationales de monuments protégés ne recensent pas, à elles seules, toute l’histoire d’une commune. Pour éviter d’inventer des dates ou des anecdotes, cette fiche distingue les faits documentés des pistes de recherche. Les fonds communaux, les anciens cadastres, les délibérations municipales et les archives paroissiales permettent de retrouver l’histoire des quartiers, des métiers, des écoles et des familles.</p><p>Le patrimoine local comprend aussi les bâtiments non protégés, les paysages, les anciens lieux-dits et les traces des activités agricoles ou artisanales.</p></article><article class="history-card"><h3>Les sources historiques à consulter</h3><p>Les archives départementales conservent notamment les fonds des communes (série O), les archives religieuses (séries G et H) et des dossiers liés aux bâtiments et à la vie locale.</p><p><a href="https://pop.culture.gouv.fr/" target="_blank" rel="noopener">Plateforme ouverte du patrimoine (POP)</a> · <a href="https://www.culture.gouv.fr/thematiques/monuments-sites/ressources/les-sources-pour-l-histoire-des-chantiers" target="_blank" rel="noopener">Guide officiel des sources historiques</a></p></article>';
   return;
  }
  const pick=(o,keys)=>{for(const k of keys){const v=o[k];if(v!==undefined&&v!==null&&String(v).trim())return Array.isArray(v)?v.join(', '):String(v);}return '';};
  $('history').innerHTML='<article class="history-card"><h3>Le patrimoine historique de '+esc(place.name)+'</h3><p>Les notices nationales recensent les édifices protégés de la commune. Elles donnent des repères concrets sur son architecture, ses périodes de construction et les éléments patrimoniaux conservés.</p></article>'+rows.map(x=>{
   const title=pick(x,['titre_editorial_de_la_notice','denomination_de_l_edifice'])||'Édifice patrimonial',period=pick(x,['datation_de_l_edifice','format_abrege_du_siecle_de_construction','siecle_de_la_campagne_principale_de_construction']),desc=pick(x,['description_de_l_edifice']),story=pick(x,['historique']),domain=pick(x,['domaine']),prot=pick(x,['date_et_typologie_de_la_protection','typologie_de_la_protection','nature_de_la_protection']);
   return '<article class="history-card">'+(period?'<div class="date">'+esc(period)+'</div>':'')+'<h3>'+esc(title)+'</h3>'+(domain?'<p><b>Type :</b> '+esc(domain)+'</p>':'')+(desc?'<p>'+esc(desc)+'</p>':'')+(story?'<p>'+esc(story)+'</p>':'')+(prot?'<p><b>Protection :</b> '+esc(prot)+'</p>':'')+'</article>';
  }).join('');
 } catch(e){console.error('Histoire commune',e);notice('history','Les notices patrimoniales ne sont pas accessibles actuellement. Réessaie dans quelques instants.');}
}
async function names(){
 if(saint)return;
 try {
  const q=encodeURIComponent(place.name+' '+place.dept+' commune');
  const a=await get('https://www.wikidata.org/w/api.php?action=wbsearchentities&search='+q+'&language=fr&uselang=fr&type=item&limit=8&format=json&origin=*');
  const hit=(a.search||[]).find(x=>norm(x.label)===norm(place.name));
  if(!hit){$('names').textContent='Aucune forme ancienne suffisamment documentée dans la fiche consultée.';return;}
  const b=await get('https://www.wikidata.org/w/api.php?action=wbgetentities&ids='+hit.id+'&languages=fr&props=labels|descriptions|aliases|claims&format=json&origin=*');
  const x=b.entities?.[hit.id];if(!x)throw Error('Fiche absente');
  const aliases=(x.aliases?.fr||[]).map(z=>z.value).filter(Boolean);
  $('names').innerHTML=aliases.length?'<ul class="timeline">'+aliases.map(v=>'<li><b>'+esc(v)+'</b><br>Forme alternative répertoriée — période non précisée.</li>').join('')+'</ul>':'Aucune forme ancienne suffisamment documentée dans la fiche consultée.';
 } catch(e){$('names').textContent='Les informations sur les anciennes dénominations ne sont pas accessibles actuellement.';}
}
async function images(){
 if(saint){
  $('gallery').innerHTML='<figure><a href="https://www.geneanet.org/cartes-postales/view/7808770" target="_blank" rel="noopener"><img loading="lazy" src="https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/00/7808770/large.jpg" alt="Carte postale ancienne de la chapelle Notre-Dame-du-Pont et du pont sur la Vienne"></a><figcaption><b>Chapelle Notre-Dame-du-Pont et pont sur la Vienne</b><br>Carte postale ancienne de Saint-Junien.</figcaption></figure>';
  return;
 }
 notice('gallery','Recherche de cartes postales et photographies anciennes…');
 try {
  const qs=['"'+place.name+'" "'+place.dept+'" carte postale ancienne','"'+place.name+'" "'+place.dept+'" carte postale 1900','"'+place.name+'" "'+place.dept+'" photographie ancienne'];
  const sets=await Promise.all(qs.map(q=>get('https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch='+encodeURIComponent(q)+'&gsrnamespace=6&gsrlimit=35&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json&origin=*').catch(()=>({query:{pages:{}}}))));
  const seen=new Set(),all=sets.flatMap(a=>Object.values(a.query?.pages||{}));
  const rows=all.filter(p=>{
   if(!p.imageinfo?.[0]||seen.has(p.title))return false;seen.add(p.title);
   const i=p.imageinfo[0],m=i.extmetadata||{},h=(p.title+' '+clean(m.ImageDescription?.value)).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
   const exact=norm(h).includes(norm(place.name)); return exact&&/carte.?postale|cpa|ancienne|ancien|postcard|190[0-9]|19[1-6][0-9]/.test(h)&&!/202[0-9]|201[0-9]|drone|street.?view|google.?maps/.test(h);
  }).slice(0,8);
  if(!rows.length){notice('gallery','Aucune carte postale ancienne correctement identifiée pour cette commune dans ce catalogue. La fiche ne montrera pas de photo d’une autre ville à sa place.');return;}
  $('gallery').innerHTML=rows.map(p=>{const i=p.imageinfo[0],m=i.extmetadata||{},caption=clean(m.ImageDescription?.value)||'Légende non fournie',date=clean(m.DateTimeOriginal?.value||m.DateTime?.value);return '<figure><a href="'+esc(i.descriptionurl||i.url)+'" target="_blank" rel="noopener"><img loading="lazy" src="'+esc(i.thumburl||i.url)+'" alt="'+esc(p.title.replace(/^File:/,''))+'"></a><figcaption><b>'+esc(p.title.replace(/^File:/,''))+'</b><br>'+esc(caption)+(date?'<br><span class="small">'+esc(date)+'</span>':'')+'</figcaption></figure>';}).join('');
 } catch(e){console.error('Images commune',e);notice('gallery','Les images anciennes ne sont pas accessibles actuellement.');}
}
Promise.allSettled([facts(),history(),names(),images()]);
})();