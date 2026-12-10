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
  '<article class="history-card"><div class="date">Antiquité tardive · VIe siècle</div><h3>Comodoliac, avant la naissance de Saint-Junien</h3><p>Au début du VIe siècle, le territoire est connu sous le nom de Comodoliac. Une ancienne voie d’origine romaine aurait relié le secteur de Limoges à Saintes. La tradition locale rattache les origines de la ville à deux ermites : Amand, qui fonde un lieu de retraite, puis Junien, venu vivre auprès de lui.</p></article>'+
  '<article class="history-card"><div class="date">Vers 500 – 540</div><h3>Amand, Junien et les débuts du pèlerinage</h3><p>Après la mort d’Amand, Junien poursuit sa vie d’ermite et attire des fidèles. À sa mort, traditionnellement datée du 16 octobre 540, l’évêque Rorice II fait édifier un oratoire sur son tombeau. Le culte de Junien contribue ensuite à faire du lieu un centre religieux et un lieu de pèlerinage.</p></article>'+
  '<article class="history-card"><div class="date">Xe – XIe siècles</div><h3>La ville se forme autour de l’établissement religieux</h3><p>La tradition historique situe la naissance de la ville autour de l’an mil, lorsque les chanoines s’installent hors de l’abbaye. À partir du XIIe siècle, l’église et la ville prennent officiellement le nom de Junien. Les pèlerinages favorisent l’arrivée d’habitants et le développement des échanges.</p></article>'+
  '<article class="history-card"><div class="date">XIIe – XIIIe siècles</div><h3>Remparts, rues médiévales et collégiale</h3><p>Face aux troubles, la ville s’entoure de murailles percées de quatre portes principales. Les habitations se concentrent autour de quelques rues, tandis que des faubourgs se développent vers Limoges, Rochechouart et la route de l’Atlantique. La collégiale romane est consacrée en 1100, puis agrandie entre 1200 et 1230. Le pont Notre-Dame et sa chapelle sont d’autres témoins majeurs du paysage ancien.</p></article>'+
  '<article class="history-card"><div class="date">XIVe – XVe siècles</div><h3>Maisons anciennes et chapelles</h3><p>La Maison des Consuls témoigne de l’architecture civile médiévale. La chapelle Notre-Dame-du-Pont, associée au vieux pont sur la Vienne, rappelle l’importance des passages et des circulations dans la ville. La collégiale conserve également des œuvres et du mobilier religieux de plusieurs périodes.</p></article>'+
  '<article class="history-card"><div class="date">1655</div><h3>Le plan Collin : les habitants et leurs métiers</h3><p>Réalisé sous le règne de Louis XIV par le chanoine Jean Collin, l’« Estat topographique » représente les maisons, jardins, églises et faubourgs. Il indique pour de nombreux habitants leur nom, leur prénom, parfois leur surnom et leur profession. C’est une source exceptionnelle pour étudier les rues et la population de Saint-Junien au XVIIe siècle.</p></article>'+
  '<article class="history-card"><div class="date">XVIe – XIXe siècles</div><h3>La ville du cuir, des gants et du papier</h3><p>Les eaux de la Vienne et de la Glane, ainsi que l’élevage régional, favorisent le travail des peaux. La ganterie et la mégisserie deviennent des activités majeures ; à la fin du XVIIe siècle, la ganterie est présentée comme l’activité principale de la ville. Dès le XVIe siècle, des moulins à papier et les activités du papier-carton se développent également le long des cours d’eau.</p></article>'+
  '<article class="history-card"><div class="date">XIXe – XXe siècles</div><h3>Transformations urbaines et mémoire ouvrière</h3><p>Sous l’intendant Turgot, la démolition des remparts est décidée dans la seconde moitié du XVIIIe siècle ; les fossés sont progressivement comblés. La ville conserve ensuite une forte identité ouvrière liée aux ganteries et mégisseries. La collégiale connaît plusieurs transformations : son clocher central s’effondre au XIXe siècle et est reconstruit avec une silhouette modifiée.</p></article>'+
  '<article class="history-card"><div class="date">Tradition toujours vivante</div><h3>Les Ostensions de Saint-Junien</h3><p>Tous les sept ans, les reliques de Junien et d’Amand sont présentées lors des Ostensions. Cette tradition religieuse et culturelle prolonge le lien entre la ville, ses saints fondateurs et son histoire médiévale.</p></article>'+
  '<article class="history-card"><h3>Quelques lieux qui racontent la ville</h3><p>La collégiale, l’ancienne abbaye de Saint-Amand, la Maison des Consuls, la chapelle Notre-Dame-du-Pont, le vieux pont, les anciennes demeures de gantiers et les bords de Glane permettent de lire différentes étapes de l’histoire locale.</p><p><a href="https://www.saint-junien.fr/decouvrir/histoire-et-patrimoine/historique/" target="_blank" rel="noopener">Histoire officielle de la mairie</a> · <a href="https://www.saint-junien.fr/decouvrir/histoire-et-patrimoine/monuments-et-architecture/" target="_blank" rel="noopener">Monuments et architecture</a> · <a href="https://www.saint-junien.fr/decouvrir/histoire-et-patrimoine/patrimoine-industriel-artisanal/" target="_blank" rel="noopener">Patrimoine artisanal et industriel</a> · <a href="https://www.saint-junien.fr/decouvrir/histoire-et-patrimoine/le-plan-collin/" target="_blank" rel="noopener">Le plan Collin de 1655</a></p></article>';
  $('names').innerHTML='<div class="notice">Comodoliac est la forme ancienne traditionnellement associée aux origines de Saint-Junien. Les documents consultés ne permettent pas d’établir ici une liste exhaustive des anciennes dénominations officielles.</div>';
  return;
 }
 notice('history','Recherche des notices historiques et patrimoniales…');
 try {
  let code=place.insee;
  if(!code){const g=await get('https://geo.api.gouv.fr/communes?nom='+encodeURIComponent(place.name)+'&codeDepartement='+encodeURIComponent(place.deptCode)+'&fields=nom,code&format=json');code=(g||[]).find(x=>norm(x.nom)===norm(place.name))?.code;}
  if(!code) throw Error('Code INSEE introuvable');
  const root='https://data.culture.gouv.fr/api/explore/v2.1/catalog/datasets/';
  const url=root+'liste-des-immeubles-proteges-au-titre-des-monuments-historiques/records?where='+encodeURIComponent('code_insee="'+code+'"')+'&limit=100';
  let data=await get(url), rows=data.results||[];
  if(!rows.length){
   try{
    const cat=await get(root+'?search=merimee&limit=50');
    const ids=(cat.datasets||[]).map(x=>x.dataset?.dataset_id||x.dataset_id).filter(x=>x&&/merimee/i.test(x)&&!/liste-des-immeubles-proteges/i.test(x)).slice(0,8);
    const extras=await Promise.all(ids.map(id=>get(root+encodeURIComponent(id)+'/records?where='+encodeURIComponent('code_insee="'+code+'"')+'&limit=40').catch(()=>({results:[]}))));
    rows=extras.flatMap(x=>x.results||[]);
   }catch(e){console.warn('Inventaire Mérimée complémentaire',e);}
  }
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
  $('gallery').innerHTML=
  '<figure><a href="https://www.geneanet.org/cartes-postales/view/41965" target="_blank" rel="noopener"><img loading="lazy" src="https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/4f/41965/large.jpg" alt="Vue générale ancienne de Saint-Junien"></a><figcaption><b>Vue générale de Saint-Junien</b><br>Carte postale ancienne · panorama de la ville.</figcaption></figure>'+
  '<figure><a href="https://www.geneanet.org/cartes-postales/view/8191742" target="_blank" rel="noopener"><img loading="lazy" src="https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/8c/8191742/large.jpg" alt="Rue Lucien-Dumas à Saint-Junien"></a><figcaption><b>Rue Lucien-Dumas</b><br>Commerces et vie quotidienne au début du XXe siècle.</figcaption></figure>'+
  '<figure><a href="https://www.geneanet.org/cartes-postales/view/8193378" target="_blank" rel="noopener"><img loading="lazy" src="https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/81/8193378/screen.jpg" alt="Portail de Notre-Dame et pont de Saint-Junien"></a><figcaption><b>Notre-Dame et le vieux pont</b><br>Carte postale ancienne des bords de Vienne.</figcaption></figure>'+
  '<figure><a href="https://cartorum.fr/carte-postale/431081/saint-junien-saint-junien-hte-vienne-pont-du-xiii-siecle-sur-la-vienne-et" target="_blank" rel="noopener"><img loading="lazy" src="https://p.cartorum.fr/recto/maxi/000/431/081-saint-junien-saint-junien-hte-vienne-pont-xiii-siecle-sur-vienne.jpg" alt="Pont du XIIIe siècle et chapelle Notre-Dame-du-Pont à Saint-Junien"></a><figcaption><b>Le pont du XIIIe siècle et Notre-Dame-du-Pont</b><br>Carte postale ancienne des bords de Vienne.</figcaption></figure>';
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