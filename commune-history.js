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
const aixe = norm(place.name)==='aixe sur vienne' && String(place.deptCode)==='87';
const oradour = norm(place.name)==='oradour sur glane' && String(place.deptCode)==='87';
const limoges = norm(place.name)==='limoges' && String(place.deptCode)==='87';
const saintYrieix = norm(place.name)==='saint yrieix la perche' && String(place.deptCode)==='87';
const rochechouart = norm(place.name)==='rochechouart' && String(place.deptCode)==='87';
async function facts(){
 const base=[['Commune',place.name],['Département',place.dept+' ('+place.deptCode+')'],['Région',place.region]];
 factRows([...base,['Code INSEE','Chargement…'],['Population municipale','Chargement…'],['Superficie','Chargement…']]);
 try {
  const rows=await get('https://geo.api.gouv.fr/communes?nom='+encodeURIComponent(place.name)+'&codeDepartement='+encodeURIComponent(place.deptCode)+'&fields=nom,code,population,surface,chefLieu,anciensCodes,associees,deleguees,zone&format=json');
  const x=(rows||[]).find(z=>norm(z.nom)===norm(place.name))||(rows||[])[0];
  const facts=[...base,['Code INSEE',x?.code||'Non renseigné'],['Population municipale',x?.population?Number(x.population).toLocaleString('fr-FR')+' habitants':'Non publiée'],['Superficie',x?.surface?(Number(x.surface)/100).toLocaleString('fr-FR',{maximumFractionDigits:2})+' km²':'Non publiée']];
  if(x?.zone)facts.push(['Zone géographique',x.zone]);
  if(x?.anciensCodes?.length)facts.push(['Anciens codes INSEE',x.anciensCodes.join(', ')]);
  const assoc=[...(x?.associees||[]),...(x?.deleguees||[])].map(z=>z.nom+(z.type?' ('+z.type+')':'')).filter(Boolean);
  if(assoc.length)facts.push(['Communes associées ou déléguées',assoc.join(' · ')]);
  factRows(facts);
  if(x?.code) place.insee=x.code;
 } catch(e){factRows([...base,['Code INSEE','Donnée indisponible'],['Population municipale','Donnée indisponible'],['Superficie','Donnée indisponible']]);}
}
async function history(){
 if(rochechouart){
  $('history').innerHTML=
  '<article class="history-card"><div class="date">Il y a environ 200 millions d’années · Géologie</div><h3>Un territoire façonné par un impact météoritique</h3><p>La région de Rochechouart-Chassenon conserve les traces d’un ancien impact d’astéroïde. Le choc a transformé les roches du sous-sol en brèches d’impact, aujourd’hui visibles dans les paysages et dans de nombreux bâtiments. Ces pierres particulières ont été utilisées pendant des siècles dans les constructions locales et donnent à la ville une identité architecturale singulière.</p><p><a href="https://www.rochechouart.com/decouvrir-la-ville/histoire-et-patrimoine" target="_blank" rel="noopener">Histoire et patrimoine · Ville de Rochechouart</a> · <a href="https://www.rochechouart.com/decouvrir-la-ville/maison-reserve" target="_blank" rel="noopener">Espace Météorite Paul Pellas</a></p></article>'+
  '<article class="history-card"><div class="date">Xe – XIe siècles</div><h3>Cavardus et la naissance de la cité des vicomtes</h3><p>Le site est mentionné dès le Xe siècle. Selon la tradition rapportée par la mairie, Cavardus occupe l’éperon rocheux au confluent de la Vayres et de la Graine. Au XIe siècle, le vicomte Aimery de Limoges, dit Ostofrancus, y fait édifier un château fort et prend le nom d’Aimery de Rochechouart. La cité devient le berceau d’une famille vicomtale qui conserve le château jusqu’en 1836.</p></article>'+
  '<article class="history-card"><div class="date">XIe – XIIe siècles</div><h3>L’église Saint-Sauveur et le prieuré de Charroux</h3><p>L’abbaye de Charroux établit un prieuré à l’emplacement de l’église actuelle au IXe siècle. L’église Saint-Sauveur est consacrée en 1060 ou 1067. Elle constitue un témoin important de l’art roman limousin. Le chœur et la façade sud sont remaniés au XIIIe siècle ; une tour octogonale est élevée à la fin du XVe siècle, puis coiffée d’une flèche hélicoïdale entre 1767 et 1774.</p></article>'+
  '<article class="history-card"><div class="date">XIIIe – XVe siècles</div><h3>Le château des vicomtes</h3><p>Le château se développe sur l’éperon rocheux. Les constructions du XIIIe siècle comprennent notamment le donjon et le pont-levis. Au XVe siècle, le logis est agrandi et embelli dans un style Renaissance : galerie à arcades, colonnes torses et façades plus élégantes. Le château conserve ainsi les traces de plusieurs siècles d’occupation seigneuriale.</p></article>'+
  '<article class="history-card"><div class="date">1836</div><h3>Le château devient propriété départementale</h3><p>Le département achète le château en 1836 et entreprend sa restauration. Le bâtiment accueille ensuite diverses administrations et les appartements sous-préfectoraux. Il abrite aujourd’hui le Musée départemental d’art contemporain, qui fait dialoguer le patrimoine historique et la création artistique.</p></article>'+
  '<article class="history-card"><div class="date">XVIIIe – XXe siècles</div><h3>Les brèches d’impact, de la pierre locale à la découverte scientifique</h3><p>Les habitants utilisent depuis longtemps les roches issues de l’impact pour bâtir maisons, églises et monuments. Leur origine reste longtemps discutée. Les recherches de François Kraut, à la fin des années 1960, permettent de reconnaître leur origine météoritique. L’astroblème de Rochechouart-Chassenon devient alors un site scientifique et patrimonial d’importance.</p></article>'+
  '<article class="history-card"><div class="date">Tradition septennale</div><h3>Les Ostensions de Rochechouart</h3><p>La ville célèbre notamment saint Julien de Brioude et conserve la tradition des Ostensions limousines. À Rochechouart, les cérémonies mettent en valeur le patrimoine religieux, les rues et les savoir-faire collectifs. Les Ostensions septennales limousines sont inscrites au patrimoine culturel immatériel de l’UNESCO.</p></article>'+
  '<article class="history-card"><h3>Un patrimoine à découvrir</h3><p>Le château-musée, l’église Saint-Sauveur, les maisons bâties en brèches d’impact et l’Espace Météorite permettent de parcourir plusieurs histoires à la fois : seigneuriale, religieuse, géologique et artistique.</p><p><a href="https://www.rochechouart.com/decouvrir-la-ville/histoire-et-patrimoine" target="_blank" rel="noopener">Lire la présentation historique de la mairie</a> · <a href="https://www.rochechouart.com/decouvrir-la-ville/sentiers-dinterpretation" target="_blank" rel="noopener">Sentier de l’astroblème</a></p></article>';
  return;
 }
 if(saintYrieix){
  $('history').innerHTML=
  '<article class="history-card"><div class="date">VIe siècle · Haut Moyen Âge</div><h3>Arédius, fondateur de la cité</h3><p>Le territoire de Saint-Yrieix doit son nom à Arédius, devenu saint Yrieix dans la tradition locale. Au VIe siècle, il fonde une communauté religieuse et un monastère sur le domaine de la villa Attanum. La renommée du saint conduit ensuite à la construction d’un édifice destiné à abriter son tombeau. L’abbaye devient le cœur de la future cité médiévale.</p></article>'+
  '<article class="history-card"><div class="date">Moyen Âge · autour de l’an mil</div><h3>La Tour du Plô et le pouvoir vicomtal</h3><p>La Tour du Plô est l’un des rares vestiges civils du monde féodal conservés dans la ville. Ce donjon de pierre, haut de plus de vingt mètres, permettait de protéger la population et d’affirmer les droits seigneuriaux. Le vicomte de Limoges y disposait d’un étage lors de ses séjours ; le rez-de-chaussée servait de prison et le dernier niveau accueillait la garnison chargée du guet. La tour est classée monument historique en 1998.</p><p><a href="https://saint-yrieix.fr/decouvrir/le-patrimoine/le-patrimoine-historique/" target="_blank" rel="noopener">Histoire officielle de la Tour du Plô</a></p></article>'+
  '<article class="history-card"><div class="date">XIIe – XIIIe siècles</div><h3>La collégiale et le trésor de saint Arédius</h3><p>De l’église romane du XIIe siècle subsiste notamment le clocher-porche. Dans la seconde moitié du XIIe siècle et jusqu’à la fin du XIIIe, les chanoines donnent à l’édifice une importance comparable à celle d’une cathédrale. La collégiale conserve un trésor remarquable, dont le chef-reliquaire de saint Arédius, une colombe eucharistique en cuivre et une châsse émaillée du XIIIe siècle.</p><p><a href="https://saint-yrieix.fr/decouvrir/le-patrimoine/le-patrimoine-religieux/" target="_blank" rel="noopener">Le patrimoine religieux de Saint-Yrieix</a></p></article>'+
  '<article class="history-card"><div class="date">Antiquité – époque moderne</div><h3>Un pays de mines et de commerce</h3><p>Le sous-sol du pays arédien renferme des ressources exploitées depuis l’Antiquité, notamment l’or. Les activités minières et les grands axes commerciaux contribuent à faire de Saint-Yrieix un carrefour économique. Cette histoire est aujourd’hui présentée au musée d’Art et d’Histoire, qui rassemble des collections archéologiques, artistiques et documentaires.</p></article>'+
  '<article class="history-card"><div class="date">Fin du XVIIIe siècle · 1768</div><h3>La découverte du kaolin et l’essor de la porcelaine</h3><p>La découverte du kaolin près de Saint-Yrieix, au lieu-dit Clos de Barre, ouvre une nouvelle page de l’histoire économique du Limousin. Le site de Marcognac devient l’un des principaux lieux d’extraction. À partir de la fin du XVIIIe siècle, cette argile blanche alimente les manufactures de porcelaine, d’abord à Sèvres puis dans la région de Limoges. Les bâtiments de Marcognac témoignent encore du travail des carriers et des ouvriers.</p><p><a href="https://saint-yrieix.fr/decouvrir/le-patrimoine/le-patrimoine-historique/" target="_blank" rel="noopener">Le site de Marcognac et l’histoire du kaolin</a></p></article>'+
  '<article class="history-card"><div class="date">Seconde moitié du XVIe siècle</div><h3>Le château de la Brégère</h3><p>Le château de la Brégère est probablement bâti dans la seconde moitié du XVIe siècle. Maison-forte et demeure seigneuriale, il est restauré par la Ville et retrouve une nouvelle vie en 2016 comme lieu d’exposition estival.</p><p><a href="https://saint-yrieix.fr/decouvrir/le-patrimoine/chateau-de-la-bregere/" target="_blank" rel="noopener">Découvrir le château de la Brégère</a></p></article>'+
  '<article class="history-card"><div class="date">1897 – 1901</div><h3>La construction de l’hôtel de ville</h3><p>À la fin du XIXe siècle, la municipalité décide de construire un nouvel hôtel de ville sur le Pré Boussaud. Après un débat public sur son emplacement, le projet est adopté en 1897. La première pierre est posée le 14 juillet 1899 et le bâtiment est inauguré le 7 juillet 1901. L’architecte Lemasson reprend certains codes de l’hôtel de ville de Limoges, donnant naissance à un édifice en granit rose.</p></article>'+
  '<article class="history-card"><div class="date">1903 – 1925</div><h3>La caserne, puis l’école</h3><p>La caserne construite à la fin du XIXe siècle est achevée en 1903. Après la Première Guerre mondiale, elle perd sa fonction militaire et la ville rachète les bâtiments en 1922. Le site est transformé en école de vingt-deux classes et logements de fonction ; la première rentrée a lieu en 1925.</p></article>'+
  '<article class="history-card"><div class="date">Depuis 2025</div><h3>Le musée d’Art et d’Histoire</h3><p>Installé place Attane, le musée d’Art et d’Histoire ouvre en 2025 après la réhabilitation du bâtiment. Son parcours retrace l’histoire du pays arédien, de la Préhistoire à nos jours, en réunissant archéologie, beaux-arts, porcelaine et archives. Le service municipal des archives conserve également des fonds anciens, privés et iconographiques, ainsi que des registres d’état civil anciens.</p><p><a href="https://saint-yrieix.fr/culture-et-loisirs/musee-dart-et-dhistoire/" target="_blank" rel="noopener">Musée d’Art et d’Histoire</a> · <a href="https://saint-yrieix.fr/mairie/services-municipaux-2/" target="_blank" rel="noopener">Archives municipales</a></p></article>';
  return;
 }
 if(limoges){
  $('history').innerHTML=
  '<article class="history-card"><div class="date">Vers 10 av. J.-C. · Antiquité romaine</div><h3>Augustoritum, la capitale des Lémovices</h3><p>Les Romains fondent Augustoritum sous le règne d’Auguste, vers 10 avant notre ère. Le nom est généralement interprété comme le « gué d’Auguste », en référence au passage de la Vienne. La ville est implantée au croisement de grands itinéraires et organisée selon un quadrillage régulier de rues. Elle possède un amphithéâtre, des thermes et un forum, dont les vestiges sont aujourd’hui en grande partie enfouis ou disparus.</p><p><a href="https://www.limoges.fr/nos-racines/lamphitheatre-daugustoritum" target="_blank" rel="noopener">L’amphithéâtre d’Augustoritum · Ville de Limoges</a></p></article>'+
  '<article class="history-card"><div class="date">IVe – VIe siècles</div><h3>Le déplacement de la ville et la naissance de Limoges</h3><p>À la fin de l’Antiquité, une partie de la population se replie sur le promontoire du Puy-Saint-Étienne, plus facile à défendre. Le développement du culte de saint Martial et de l’évêché donne naissance à la Cité, autour de la cathédrale. Au début du VIe siècle, le nom de Limoges remplace progressivement celui d’Augustoritum. Un second pôle urbain se développe au nord-ouest autour de l’abbaye Saint-Martial : le Château.</p></article>'+
  '<article class="history-card"><div class="date">IXe siècle</div><h3>Une ville marquée par les conflits d’Aquitaine</h3><p>Limoges connaît les tensions politiques et militaires qui touchent l’Aquitaine au haut Moyen Âge. La ville est notamment pillée lors des incursions vikings de 862. Malgré ces périodes de troubles, les deux pôles de la Cité et du Château poursuivent leur développement.</p></article>'+
  '<article class="history-card"><div class="date">XIe – XIIe siècles</div><h3>L’abbaye Saint-Martial et le rayonnement médiéval</h3><p>L’abbaye Saint-Martial devient l’un des grands centres intellectuels et artistiques de l’Occident médiéval. Son scriptorium, la musique de l’École de Saint-Martial, les chants polyphoniques et les arts de l’émail contribuent à la renommée de Limoges. Les sculptures romanes et les objets liturgiques conservés dans les collections du musée des Beaux-Arts témoignent de cette période.</p><p><a href="https://beauxarts.limoges.fr/galleries/daugustoritum-limoges-une-histoire-de-la-ville" target="_blank" rel="noopener">Parcours historique du musée des Beaux-Arts</a></p></article>'+
  '<article class="history-card"><div class="date">XIIe – XIIIe siècles</div><h3>Les ponts et les deux quartiers historiques</h3><p>La Cité épiscopale et le Château, lié à l’abbaye Saint-Martial et à la vicomté, forment deux centres complémentaires mais concurrents. Les ponts Saint-Martial et Saint-Étienne jouent un rôle essentiel dans les échanges et le passage des pèlerins vers Saint-Jacques-de-Compostelle. Le tissu urbain médiéval se développe autour de ces axes et des enceintes des deux quartiers.</p></article>'+
  '<article class="history-card"><div class="date">XVIIe – XVIIIe siècles</div><h3>Turgot, le pouvoir royal et les transformations urbaines</h3><p>Les intendants renforcent la présence du pouvoir royal dans la ville. Turgot, intendant du Limousin à partir de 1761, marque l’histoire économique et administrative de la région par ses réformes. La ville conserve encore de nombreuses demeures urbaines construites par les notables, officiers et négociants entre le XIIIe et le XVIIIe siècle.</p></article>'+
  '<article class="history-card"><div class="date">1768 · XIXe siècle</div><h3>Kaolin et naissance de la grande industrie porcelainière</h3><p>La découverte de kaolin près de Saint-Yrieix en 1768 permet l’essor de la porcelaine à Limoges. Les manufactures se développent et façonnent durablement l’identité économique et artistique de la ville. Au XIXe siècle, l’industrie porcelainière, les arts du feu et les métiers ouvriers transforment le paysage urbain et social.</p></article>'+
  '<article class="history-card"><div class="date">1895 – 1905</div><h3>Une ville ouvrière et sociale</h3><p>La croissance industrielle s’accompagne d’une forte organisation du monde ouvrier. La création de la CGT à Limoges en 1895 et les mouvements sociaux du début du XXe siècle témoignent de cette histoire ouvrière. Cette mémoire sociale fait partie de l’identité contemporaine de la ville.</p></article>'+
  '<article class="history-card"><h3>Collections et ressources pour approfondir</h3><p>Le musée des Beaux-Arts retrace l’évolution de Limoges depuis Augustoritum jusqu’au début du XXe siècle à travers l’archéologie, la sculpture, la peinture et les maquettes. La Bibliothèque francophone multimédia propose également une collection d’articles historiques consacrés à la ville et à la porcelaine.</p><p><a href="https://beauxarts.limoges.fr/publications/histoire-de-limoges" target="_blank" rel="noopener">Histoire de Limoges · Musée des Beaux-Arts</a> · <a href="https://bfm.limoges.fr/nos-racines" target="_blank" rel="noopener">Nos racines · BFM de Limoges</a> · <a href="https://sortir.limoges.fr/ville-creative/portrait-dune-ville" target="_blank" rel="noopener">Portrait historique de la ville</a></p></article>';
  return;
 }
 if(oradour){
  $('history').innerHTML=
  '<article class="history-card"><div class="date">Avant 1944</div><h3>L’ancien bourg d’Oradour-sur-Glane</h3><p>Avant la Seconde Guerre mondiale, Oradour-sur-Glane est un bourg rural du Limousin, organisé autour de ses rues, de ses commerces, de son église, de son école et des activités de la vallée de la Glane. Les vestiges conservés permettent aujourd’hui de lire la forme de ce village ancien et de comprendre son organisation quotidienne.</p></article>'+
  '<article class="history-card"><div class="date">10 juin 1944</div><h3>La destruction de l’ancien village et la mémoire des victimes</h3><p>Le 10 juin 1944, pendant l’Occupation, un massacre de civils est commis à Oradour-sur-Glane et l’ancien bourg est détruit. Les ruines ont été conservées afin de témoigner de ce crime et de transmettre la mémoire des habitants. Cette fiche rappelle le contexte historique sans transformer le lieu en simple récit de faits violents.</p></article>'+
  '<article class="history-card"><div class="date">À partir de 1944 – après-guerre</div><h3>La décision de préserver les ruines</h3><p>Dès la Libération, la conservation de l’ancien village est décidée. Les ruines sont protégées au titre des monuments historiques et deviennent un lieu national de mémoire. Elles sont maintenues dans leur état de destruction, comme témoignage matériel de l’histoire du village et de ses habitants.</p></article>'+
  '<article class="history-card"><div class="date">1947 – années 1950</div><h3>La reconstruction du nouveau village</h3><p>La reconstruction d’un nouveau bourg est décidée après la guerre afin de reloger les habitants. La première pierre est posée en 1947 par le président Vincent Auriol. Le nouveau centre est construit dans les années 1950, avec une architecture cohérente de l’après-guerre : maisons aux volumes homogènes, école moderne, mairie et nouvelle église.</p><p>Le nouveau bourg reçoit en 2007 le label « Patrimoine du XXe siècle ».</p></article>'+
  '<article class="history-card"><div class="date">Depuis juillet 1999</div><h3>Le Centre de la mémoire d’Oradour</h3><p>Le Centre de la mémoire ouvre en juillet 1999. Il accueille les visiteurs et propose une exposition documentée qui replace l’histoire d’Oradour dans le contexte de la Seconde Guerre mondiale. Les collections et parcours s’appuient sur des archives, des photographies, des films et des témoignages.</p><p><a href="https://www.oradour.org/" target="_blank" rel="noopener">Centre de la mémoire d’Oradour</a> · <a href="https://www.oradour.org/sites/default/files/2020-09/DP%20CENTRE%20DE%20LA%20MEMOIRE%202020.pdf" target="_blank" rel="noopener">Dossier historique et documentaire du Centre de la mémoire</a></p></article>'+
  '<article class="history-card"><h3>Deux lieux, deux histoires liées</h3><p>La visite permet de distinguer l’ancien village conservé comme lieu de mémoire et le nouveau bourg où la commune a poursuivi sa vie après-guerre. Les deux espaces racontent ensemble l’histoire d’Oradour-sur-Glane, la continuité de la vie communale et le travail de transmission.</p></article>';
  return;
 }
 if(aixe){
  $('history').innerHTML=
  '<article class="history-card"><div class="date">Avant l’époque médiévale · Lémovices</div><h3>Un carrefour de routes et de passages sur la Vienne</h3><p>Le territoire se trouve à la rencontre de la Vienne, de l’Aixette et de l’Aurence. L’inventaire patrimonial communal de 2022 rappelle que les anciens itinéraires nord-sud et est-ouest se rejoignaient près du hameau de Vienne, où un gué permettait de franchir la Vienne. Le secteur est associé aux Lémovices et à des croyances anciennes liées aux arbres, à l’eau et à la terre. Les traditions locales évoquent notamment la « pierre de la fée » et plusieurs sources de dévotion appelées bonnes fontaines.</p></article>'+
  '<article class="history-card"><div class="date">VIe – VIIe siècles</div><h3>Tarn, ancienne paroisse et culte de saint Alpinien</h3><p>Selon l’inventaire communal, Tarn devient une paroisse à l’époque franque, entre le VIe et le VIIe siècle. Une première église dédiée à saint Alpinien y est alors construite. La tradition raconte que le saint aurait lancé son marteau depuis les hauteurs de Reignefort et qu’une église devait être bâtie à l’endroit où il tomberait. De cette implantation seraient ensuite nés un prieuré, une abbaye et une fontaine.</p></article>'+
  '<article class="history-card"><div class="date">Xe siècle</div><h3>« Axia » et le premier poste fortifié</h3><p>Le nom « Axia » apparaît pour la première fois dans les sources cartographiques mentionnées par l’inventaire. Un poste fortifié est installé sur l’éperon rocheux qui domine la confluence de la Vienne et de l’Aixette. Un noyau d’habitat se forme autour de ce point de surveillance, le long d’un axe est-ouest qui correspondra plus tard à la rue Rochefroide. À cette époque, Tarn reste le centre paroissial tandis qu’Aixe joue un rôle défensif.</p></article>'+
  '<article class="history-card"><div class="date">XIIIe siècle</div><h3>Le pont, les remparts et l’essor du bourg</h3><p>La construction du pont sur la Vienne détourne progressivement les anciens itinéraires du gué et favorise le passage des voyageurs par Aixe. Le château devient une forteresse et la ville se protège derrière des remparts. Trois portes permettent alors d’y entrer : celles du Guingand, de La Vau et du Roux. Le bourg s’étend ensuite au-delà des anciennes fortifications.</p></article>'+
  '<article class="history-card"><div class="date">Xe – XIVe siècles</div><h3>Les chapelles de l’ancienne paroisse</h3><p>Les sources citées dans l’inventaire signalent la création de plusieurs chapelles sur les terrains dépendant de l’abbaye de Solignac : Saint-Georges, Sainte-Catherine, Sainte-Madeleine, Sainte-Anne, Saint-Jean du Dognon et Arliquet. Beaucoup disparaissent pendant la Révolution. La chapelle d’Arliquet est, elle, mentionnée pour la première fois au XIVe siècle, près d’une ancienne bonne fontaine.</p></article>'+
  '<article class="history-card"><div class="date">XVIe siècle</div><h3>Notre-Dame d’Arliquet et le développement du culte marial</h3><p>Une statue en bois de Notre-Dame d’Arliquet est sculptée au XVIe siècle. Conservée aujourd’hui sur le maître-autel de la chapelle, elle devient un point central du culte marial aixois. Le sanctuaire attire progressivement les pèlerins et les dévotions se diffusent dans les quartiers et les villages de la commune.</p></article>'+
  '<article class="history-card"><div class="date">1540 · XVIIe – XVIIIe siècles</div><h3>Le château de Losmonerie</h3><p>Le domaine de Losmonerie est attesté comme manse dans la seconde moitié du XIVe siècle. En 1540, Jean Chantois fait construire une demeure de campagne de style Renaissance, avec tour d’escalier, galerie et chapelle. Au début du XVIIe siècle, Jean de Lubersac agrandit l’ensemble. La chapelle privée est confirmée par l’évêque de Limoges en 1731. Le logis, les pavillons et le portail sont aujourd’hui protégés au titre des monuments historiques.</p><p><a href="https://www.sauvegardeartfrancais.fr/projets/aixe-sur-vienne-chapelle-du-chateau-de-losmonerie/" target="_blank" rel="noopener">Lire la notice historique de la chapelle de Losmonerie</a></p></article>'+
  '<article class="history-card"><div class="date">1868 – 1892</div><h3>Le nouveau sanctuaire d’Arliquet</h3><p>La nouvelle chapelle d’Arliquet est consacrée le 8 décembre 1868 et accueille de nouveau la statue de Notre-Dame. L’affluence des pèlerins conduit à aménager un autel extérieur. En 1892, la Piéta reçoit une couronne accordée par le pape. Le sanctuaire devient l’un des lieux emblématiques de l’histoire religieuse d’Aixe-sur-Vienne.</p></article>'+
  '<article class="history-card"><div class="date">Ostensions · Patrimoine culturel immatériel</div><h3>Les Ostensions aixoises</h3><p>Les Ostensions d’Aixe-sur-Vienne s’inscrivent dans une tradition limousine de processions et de célébrations. L’inventaire communal souligne la singularité du culte marial aixois et la place de Notre-Dame d’Arliquet. Les Ostensions septennales limousines ont été inscrites au patrimoine culturel immatériel de l’humanité par l’UNESCO en 2013.</p></article>'+
  '<article class="history-card"><div class="date">Patrimoine rural · Inventaire de 2022</div><h3>Fontaines, croix, oratoires, chapelles et lavoirs</h3><p>L’inventaire réalisé avec la municipalité recense le petit patrimoine spirituel et rural : croix privées et de chemin, statues, oratoires, chapelles, fontaines et lavoirs. Les sources anciennes évoquent jusqu’à huit bonnes fontaines sur la commune ; trois fontaines d’origine subsistent selon l’inventaire. Deux lavoirs ont également été identifiés, les lavandières ayant souvent utilisé directement la Vienne, l’Aixette et l’Aurence.</p></article>'+
  '<article class="history-card"><h3>Trois monuments protégés à découvrir</h3><p>Le patrimoine protégé comprend notamment le château de Losmonerie, les vestiges du château des vicomtes de Limoges et la chapelle du cimetière. Le territoire conserve aussi les traces de l’ancienne enceinte, du pont médiéval et de plusieurs itinéraires anciens.</p><p><a href="https://www.mairie-aixesurvienne.fr/wp-content/uploads/2023/01/Inventaire-des-ressources-patrimoniales-spirituelles-et-rurale-de-la-commune-dAixe-sur-Vienne-ISBN-978-2-9583925-0-5.pdf" target="_blank" rel="noopener">Lire l’inventaire patrimonial communal de 2022 (PDF)</a> · <a href="https://data.geopf.fr/annexes/gpu/documents/DU_248719288/179a6ca481101636012824be8ff35c0b/248719288_archeologie_20221004.pdf" target="_blank" rel="noopener">Consulter l’inventaire archéologique</a></p></article>';
  return;
 }
 if(saint){
  $('history').innerHTML=
  '<article class="history-card"><div class="date">Antiquité tardive · VIe siècle</div><h3>Comodoliac, avant la naissance de Saint-Junien</h3><p>Au début du VIe siècle, le territoire est connu sous le nom de Comodoliac. Une ancienne voie d’origine romaine aurait relié le secteur de Limoges à Saintes. La tradition locale rattache les origines de la ville à deux ermites : Amand, qui fonde un lieu de retraite, puis Junien, venu vivre auprès de lui.</p></article>'+
  '<article class="history-card"><div class="date">Vers 500 – 540</div><h3>Amand, Junien et les débuts du pèlerinage</h3><p>Après la mort d’Amand, Junien poursuit sa vie d’ermite et attire des fidèles. À sa mort, traditionnellement datée du 16 octobre 540, l’évêque Rorice II fait édifier un oratoire sur son tombeau. Le culte de Junien contribue ensuite à faire du lieu un centre religieux et un lieu de pèlerinage.</p></article>'+
  '<article class="history-card"><div class="date">VIIIe – IXe siècles</div><h3>Des châtellenies pour défendre l’abbaye</h3><p>Des places fortes apparaissent autour de l’abbaye, notamment Château-Morand, Rochebrune et le Châtelard. Elles participent à la défense du domaine religieux. La tradition historique locale rapporte ensuite le déclin de l’abbaye, aggravé par les invasions normandes.</p></article>'+
  '<article class="history-card"><div class="date">Xe – XIe siècles</div><h3>La ville se forme autour de l’établissement religieux</h3><p>La tradition historique situe la naissance de la ville autour de l’an mil, lorsque les chanoines s’installent hors de l’abbaye. À partir du XIIe siècle, l’église et la ville prennent officiellement le nom de Junien. Les pèlerinages favorisent l’arrivée d’habitants et le développement des échanges.</p></article>'+
  '<article class="history-card"><div class="date">XIIe – XIIIe siècles</div><h3>Remparts, rues médiévales et collégiale</h3><p>Face aux troubles, la ville s’entoure de murailles percées de quatre portes principales. Les habitations se concentrent autour de quelques rues, tandis que des faubourgs se développent vers Limoges, Rochechouart et la route de l’Atlantique. La collégiale romane est consacrée en 1100, puis agrandie entre 1200 et 1230. Le pont Notre-Dame et sa chapelle sont d’autres témoins majeurs du paysage ancien.</p></article>'+
  '<article class="history-card"><div class="date">XIIe – XVe siècles</div><h3>Le pont Sainte-Élisabeth et Notre-Dame-du-Pont</h3><p>Le pont Sainte-Élisabeth est établi au XIIe siècle sur un gué, sur un axe ancien reliant Saintes à Limoges. Il mesure 44 mètres et possède trois arcs brisés. À proximité, la chapelle Notre-Dame-du-Pont est édifiée en 1451 sur les vestiges d’un oratoire plus ancien. Elle accompagne un passage important pour les voyageurs et les marchandises. Pendant la Grande Peur de juillet 1789, des barricades sont dressées sur le pont.</p></article>'+
  '<article class="history-card"><div class="date">1655</div><h3>Le plan Collin : les habitants et leurs métiers</h3><p>Réalisé sous le règne de Louis XIV par le chanoine Jean Collin, l’« Estat topographique » représente les maisons, jardins, églises et faubourgs. Il indique pour de nombreux habitants leur nom, leur prénom, parfois leur surnom et leur profession. C’est une source exceptionnelle pour étudier les rues et la population de Saint-Junien au XVIIe siècle.</p></article>'+
  '<article class="history-card"><div class="date">Mémoire documentaire · depuis le XIXe siècle</div><h3>Les archives municipales et les journaux de la ville</h3><p>Le service des archives conserve des fonds anciens, modernes et privés. Une partie des collections est numérisée, notamment les journaux locaux <i>L’Abeille</i>, <i>Délivrance</i> et <i>Nouvelle Abeille</i>, publiés de 1881 à 2017, ainsi que le plan Collin de 1655. Les registres d’état civil de plus de cent ans sont consultables en salle de lecture.</p><p><a href="https://www.saint-junien.fr/decouvrir/service-archives-municipales/" target="_blank" rel="noopener">Consulter les informations des Archives municipales</a></p></article>'+
  '<article class="history-card"><div class="date">XVIe – XIXe siècles</div><h3>La ville du cuir, des gants et du papier</h3><p>Les eaux de la Vienne et de la Glane, ainsi que l’élevage régional, favorisent le travail des peaux. La ganterie et la mégisserie deviennent des activités majeures ; à la fin du XVIIe siècle, la ganterie est présentée comme l’activité principale de la ville. Dès le XVIe siècle, des moulins à papier et les activités du papier-carton se développent également le long des cours d’eau.</p></article>'+
  '<article class="history-card"><div class="date">1761 – 1774 et XIXe siècle</div><h3>La disparition progressive des remparts</h3><p>Sous l’intendant Turgot, la démolition des remparts est décidée entre 1761 et 1774. Les fossés sont progressivement comblés. Deux tours d’anciennes portes subsistent encore : la Tour du Bourreau et la Tour du Bœuf. À la fin du XIXe siècle, la ville conserve une forte identité ouvrière autour des métiers du cuir et du papier.</p></article>'+
  '<article class="history-card"><div class="date">Depuis le Moyen Âge · tradition septennale</div><h3>Les Ostensions limousines, une tradition reconnue par l’UNESCO</h3><p>À Saint-Junien, les reliques de Junien et d’Amand sont présentées tous les sept ans au cours de grandes cérémonies et d’un cortège historique. Les Ostensions limousines ont été inscrites au patrimoine culturel immatériel de l’humanité le 5 décembre 2013. La mairie annonce la prochaine édition en juin 2030.</p></article>'+
  '<article class="history-card"><h3>Quelques lieux qui racontent la ville</h3><p>La collégiale, l’ancienne abbaye de Saint-Amand, la Maison des Consuls, la chapelle Notre-Dame-du-Pont, le vieux pont, les anciennes demeures de gantiers et les bords de Glane permettent de lire différentes étapes de l’histoire locale.</p><p><a href="https://www.saint-junien.fr/decouvrir/histoire-et-patrimoine/historique/" target="_blank" rel="noopener">Histoire officielle de la mairie</a> · <a href="https://www.saint-junien.fr/decouvrir/histoire-et-patrimoine/monuments-et-architecture/" target="_blank" rel="noopener">Monuments et architecture</a> · <a href="https://www.saint-junien.fr/decouvrir/histoire-et-patrimoine/patrimoine-industriel-artisanal/" target="_blank" rel="noopener">Patrimoine artisanal et industriel</a> · <a href="https://www.saint-junien.fr/decouvrir/histoire-et-patrimoine/le-plan-collin/" target="_blank" rel="noopener">Le plan Collin de 1655</a></p></article>';
  $('names').innerHTML='<div class="notice">Comodoliac est la forme ancienne traditionnellement associée aux origines de Saint-Junien. Les documents consultés ne permettent pas d’établir ici une liste exhaustive des anciennes dénominations officielles.</div>';
  return;
 }

 notice('history','Recherche des notices patrimoniales et des repères historiques…');
 try {
  const gallicaPromise=gallicaDocs();
  let code=place.insee;
  if(!code){
   const g=await get('https://geo.api.gouv.fr/communes?nom='+encodeURIComponent(place.name)+'&codeDepartement='+encodeURIComponent(place.deptCode)+'&fields=nom,code&format=json');
   code=(g||[]).find(x=>norm(x.nom)===norm(place.name))?.code;
  }
  if(!code) throw Error('Code INSEE introuvable');
  place.insee=code;
  const root='https://data.culture.gouv.fr/api/explore/v2.1/catalog/datasets/';
  const query='?where='+encodeURIComponent('code_insee="'+code+'"')+'&limit=100';
  const dataset=async id=>{try{const d=await get(root+id+'/records'+query);return d.results||[];}catch(e){console.warn('Source patrimoniale indisponible',id,e);return [];}};
  const [monuments,spr,lieux]=await Promise.all([
   dataset('liste-des-immeubles-proteges-au-titre-des-monuments-historiques'),
   dataset('liste-des-sites-patrimoniaux-remarquables-spr'),
   dataset('base-des-lieux-et-des-equipements-culturels')
  ]);
  const pick=(o,keys)=>{for(const k of keys){const v=o[k];if(v!==undefined&&v!==null&&String(v).trim())return Array.isArray(v)?v.join(', '):String(v);}return '';};
  const any=(o,re)=>{for(const [k,v] of Object.entries(o||{})){if(v!==null&&v!==undefined&&String(v).trim()&&re.test(k))return String(Array.isArray(v)?v.join(', '):v);}return '';};
  let html='';
  const summary=[];
  if(monuments.length){
   const examples=monuments.slice(0,3).map(x=>pick(x,['titre_editorial_de_la_notice','denomination_de_l_edifice'])).filter(Boolean);
   const periods=monuments.map(x=>pick(x,['datation_de_l_edifice','format_abrege_du_siecle_de_construction'])).filter(Boolean);
   summary.push(monuments.length+' notice(s) d’édifices protégés'+(examples.length?' dont '+examples.join(', '):'')+(periods.length?' ; périodes indiquées : '+[...new Set(periods)].slice(0,4).join(', '):''));
  }
  if(spr.length)summary.push(spr.length+' notice(s) de site patrimonial remarquable');
  if(lieux.length){
   const examples=lieux.slice(0,3).map(x=>pick(x,['nom','nom_du_lieu','libelle'])).filter(Boolean);
   summary.push(lieux.length+' lieu(x) culturel(s) recensé(s)'+(examples.length?' dont '+examples.join(', '):''));
  }
  if(summary.length)html+='<article class="history-card"><div class="date">Synthèse des inventaires locaux</div><h3>Ce que les sources documentent à '+esc(place.name)+'</h3><p>'+summary.map(esc).join(' · ')+'.</p></article>';
  if(monuments.length){
   html+='<article class="history-card"><div class="date">Base Mérimée · Ministère de la Culture</div><h3>Monuments historiques et architecture ancienne</h3><p>'+monuments.length+' notice(s) officielle(s) sont rattachées à cette commune. Les fiches ci-dessous donnent les dénominations, périodes de construction et éléments historiques lorsqu’ils sont renseignés.</p></article>';
   html+=monuments.map(x=>{
    const title=pick(x,['titre_editorial_de_la_notice','denomination_de_l_edifice','commune_forme_editoriale'])||'Édifice patrimonial';
    const period=pick(x,['datation_de_l_edifice','format_abrege_du_siecle_de_construction','siecle_de_la_campagne_principale_de_construction']);
    const desc=pick(x,['description_de_l_edifice','precision_sur_la_denomination']);
    const story=pick(x,['historique','observations']);
    const domain=pick(x,['domaine','destination_actuelle_de_l_edifice']);
    const prot=pick(x,['date_et_typologie_de_la_protection','typologie_de_la_protection','nature_de_la_protection']);
    const address=pick(x,['adresse_forme_editoriale','lieudit','precision_de_la_localisation']);
    const reference=pick(x,['reference']);
    const notice=reference?'https://pop.culture.gouv.fr/notice/merimee/'+encodeURIComponent(reference):'';
    return '<article class="history-card">'+(period?'<div class="date">'+esc(period)+'</div>':'')+'<h3>'+esc(title)+'</h3>'+(address?'<p><b>Localisation :</b> '+esc(address)+'</p>':'')+(domain?'<p><b>Type :</b> '+esc(domain)+'</p>':'')+(desc?'<p>'+esc(desc)+'</p>':'')+(story?'<p>'+esc(story)+'</p>':'')+(prot?'<p><b>Protection :</b> '+esc(prot)+'</p>':'')+(notice?'<p><a href="'+esc(notice)+'" target="_blank" rel="noopener">Ouvrir la notice complète du ministère</a></p>':'')+'</article>';
   }).join('');
  } else {
   html+='<article class="history-card"><div class="date">Inventaire national · Mérimée</div><h3>Aucun monument protégé recensé dans cette liste pour '+esc(place.name)+'</h3><p>Cela ne signifie pas que la commune est dépourvue d’histoire ou de patrimoine : cette base recense les immeubles protégés au titre des monuments historiques, et non toutes les maisons anciennes, fermes, ateliers, moulins, écoles, paysages ou bâtiments remarquables.</p></article>';
  }
  if(spr.length){
   html+='<article class="history-card"><div class="date">Ministère de la Culture · Sites patrimoniaux remarquables</div><h3>Un périmètre patrimonial protégé concerne la commune</h3>';
   html+=spr.slice(0,20).map(x=>{
    const label=pick(x,['numero_du_spr'])||'Site patrimonial remarquable';
    const created=pick(x,['spr_initial_date_de_creation']);
    const regime=pick(x,['spr_initial_regime_de_creation']);
    const plan=pick(x,['type_de_plan_en_vigueur']);
    const planDate=pick(x,['date_du_plan_en_vigueur']);
    const others=pick(x,['autres_communes_dans_le_spr']);
    return '<p><b>'+esc(label)+'</b>'+(created?'<br>Création ou classement initial : '+esc(created):'')+(regime?'<br>Dispositif initial : '+esc(regime):'')+(plan?'<br>Plan de protection en vigueur : '+esc(plan):'')+(planDate?'<br>Date du plan : '+esc(planDate):'')+(others?'<br>Autres communes concernées : '+esc(others):'')+'</p>';
   }).join('')+'</article>';
  }
  if(lieux.length){
   html+='<article class="history-card"><div class="date">Base des lieux culturels · Ministère de la Culture</div><h3>Lieux culturels recensés dans la commune</h3>';
   html+=lieux.slice(0,24).map(x=>{
    const label=pick(x,['nom','nom_du_lieu','libelle','denomination','nom_de_l_equipement','appellation'])||any(x,/nom|libelle|denomination/i)||'Lieu culturel';
    const kind=pick(x,['type_equipement_ou_lieu']);
    const domain=pick(x,['domaine','sous_domaine']);
    const badge=pick(x,['label_et_appellation']);
    const protection=pick(x,['precision_protection_sites_et_monuments']);
    const year=pick(x,['annee_label_appellation']);
    const address=pick(x,['adresse_postale','adresse']);
    return '<p><b>'+esc(label)+'</b>'+(kind?'<br>'+esc(kind):'')+(domain?'<br>Domaine : '+esc(domain):'')+(badge?'<br>Label : '+esc(badge):'')+(protection?'<br>Protection : '+esc(protection):'')+(year?'<br>Année du label : '+esc(year):'')+(address?'<br>'+esc(address):'')+'</p>';
   }).join('')+'</article>';
  }
  let wdHtml='';
  try{
   const q=encodeURIComponent(place.name+' '+place.dept+' commune française');
   const search=await get('https://www.wikidata.org/w/api.php?action=wbsearchentities&search='+q+'&language=fr&uselang=fr&type=item&limit=10&format=json&origin=*');
   const hits=(search.search||[]).filter(x=>norm(x.label)===norm(place.name)&&/commune|municipalit|ville|village|France/i.test(x.description||''));
   let hit=hits.find(x=>norm(x.description).includes(norm(place.dept)))||hits[0];
   if(hits.length>1&&code){
    try{
     const all=await get('https://www.wikidata.org/w/api.php?action=wbgetentities&ids='+hits.map(x=>x.id).join('|')+'&props=claims&format=json&origin=*');
     const exact=hits.find(x=>(all.entities?.[x.id]?.claims?.P374||[]).some(z=>String(z.mainsnak?.datavalue?.value||'')===String(code)));
     if(exact)hit=exact;
    }catch(e){console.warn('Désambiguïsation Wikidata par code INSEE impossible',e);}
   }
   if(hit){
    const data=await get('https://www.wikidata.org/w/api.php?action=wbgetentities&ids='+hit.id+'&languages=fr&props=labels|descriptions|claims&format=json&origin=*');
    const entity=data.entities?.[hit.id],claims=entity?.claims||{};
    const date=claims.P571?.[0]?.mainsnak?.datavalue?.value?.time||'';
    const year=date.match(/[+-](\d{4})-/)?.[1]||'';
    const official=claims.P1448?.map(z=>z.mainsnak?.datavalue?.value?.text).filter(Boolean).slice(0,3)||[];
    const officialSite=claims.P856?.[0]?.mainsnak?.datavalue?.value||'';
    const ids=['P138','P793'].flatMap(p=>(claims[p]||[]).map(z=>z.mainsnak?.datavalue?.value?.id).filter(Boolean)).slice(0,8);
    let linked={};
    if(ids.length){const l=await get('https://www.wikidata.org/w/api.php?action=wbgetentities&ids='+ids.join('|')+'&languages=fr&props=labels&format=json&origin=*');linked=l.entities||{};}
    const named=(claims.P138||[]).map(z=>linked[z.mainsnak?.datavalue?.value?.id]?.labels?.fr?.value).filter(Boolean);
    const events=(claims.P793||[]).map(z=>linked[z.mainsnak?.datavalue?.value?.id]?.labels?.fr?.value).filter(Boolean);
    if(year||official.length||named.length||events.length||officialSite){
     wdHtml+='<article class="history-card"><div class="date">Repères complémentaires · Wikidata</div><h3>Éléments historiques répertoriés</h3>';
     if(year)wdHtml+='<p><b>Date de création indiquée :</b> '+esc(year)+' (date de la fiche de la commune, à distinguer de l’ancienneté du lieu habité).</p>';
     if(official.length)wdHtml+='<p><b>Formes officielles du nom :</b> '+esc(official.join(' · '))+'</p>';
     if(named.length)wdHtml+='<p><b>Nom associé à :</b> '+esc(named.join(' · '))+'</p>';
     if(events.length)wdHtml+='<p><b>Événements répertoriés :</b> '+esc(events.join(' · '))+'</p>';
     if(/^https?:\/\//i.test(officialSite))wdHtml+='<p><a href="'+esc(officialSite)+'" target="_blank" rel="noopener">Site officiel de la commune</a></p>';
     wdHtml+='</article>';
    }
    try{
     const sparql='SELECT DISTINCT ?item ?itemLabel ?itemDescription ?date WHERE { { ?item wdt:P131 wd:'+hit.id+' . } UNION { ?item wdt:P276 wd:'+hit.id+' . } OPTIONAL { ?item wdt:P571 ?date } SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". } FILTER(?item != wd:'+hit.id+') } LIMIT 50';
     const endpoint='https://query.wikidata.org/sparql?query='+encodeURIComponent(sparql)+'&format=json';
     const local=await get(endpoint,18000);
     const items=(local.results?.bindings||[]).filter(z=>z.itemLabel?.value&&z.itemDescription?.value).sort((a,b)=>(a.date?.value||'9999').localeCompare(b.date?.value||'9999')).slice(0,14);
     if(items.length){
      wdHtml+='<article class="history-card"><div class="date">Éléments localisés · Wikidata</div><h3>Monuments, lieux et éléments liés à '+esc(place.name)+'</h3>';
      wdHtml+=items.map(z=>{
       const y=(z.date?.value||'').match(/[+-](\d{4})-/)?.[1]||'';
       return '<p><b><a href="'+esc(z.item.value)+'" target="_blank" rel="noopener">'+esc(z.itemLabel.value)+'</a></b>'+(y?' · '+esc(y):'')+'<br>'+esc(z.itemDescription.value)+'</p>';
      }).join('');
      wdHtml+='</article>';
     }
    }catch(e){console.warn('Inventaire local Wikidata indisponible',e);}
   }
  }catch(e){console.warn('Repères Wikidata indisponibles',e);}
  html+=wdHtml;
  html+=await gallicaPromise;
  const archiveUrl='https://francearchives.gouv.fr/fr/search?es_search_query='+encodeURIComponent(place.name+' '+place.dept)+'&es_cw_etype=FindingAid';
  const popUrl='https://pop.culture.gouv.fr/recherche?q='+encodeURIComponent(place.name+' '+place.dept);
  html+='<article class="history-card"><div class="date">Pour aller plus loin dans les archives</div><h3>Retrouver les documents qui racontent '+esc(place.name)+'</h3><p>Les inventaires communaux, les anciens cadastres, les délibérations municipales, les archives paroissiales et les dossiers des bâtiments permettent de reconstituer l’histoire locale, même lorsque le patrimoine n’est pas protégé.</p><p><a href="'+esc(archiveUrl)+'" target="_blank" rel="noopener">Rechercher '+esc(place.name)+' dans FranceArchives</a> · <a href="https://www.data.gouv.fr/datasets/liste-des-inventaires-darchives-communales-sur-francearchives" target="_blank" rel="noopener">Inventaires des archives communales en open data</a> · <a href="https://www.insee.fr/fr/metadonnees/historique-commune?debut=0" target="_blank" rel="noopener">Historique officiel des communes depuis 1943 (INSEE)</a> · <a href="'+esc(popUrl)+'" target="_blank" rel="noopener">Rechercher la commune dans POP (Mérimée, Palissy, Mémoire, Muséofile)</a></p></article>';
  $('history').innerHTML=html;
 } catch(e){console.error('Histoire commune',e);notice('history','Les bases historiques sont momentanément inaccessibles. Les informations administratives restent affichées dans la fiche.');}
}
async function gallicaDocs(){
 let html='';
  try{
   const cql='gallica all "'+place.name+'" and access adj "fayes"';
   const url='https://gallica.bnf.fr/SRU?version=1.2&operation=searchRetrieve&maximumRecords=25&startRecord=1&query='+encodeURIComponent(cql);
   const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),9000);
   let body='';
   try{const response=await fetch(url,{signal:ctl.signal});if(!response.ok)throw Error('Gallica HTTP '+response.status);body=await response.text();}finally{clearTimeout(timer);}
   const xml=new DOMParser().parseFromString(body,'application/xml');
   const records=Array.from(xml.getElementsByTagNameNS('http://www.loc.gov/zing/srw/','record'));
   const dc='http://purl.org/dc/elements/1.1/';
   const read=(record,tag)=>Array.from(record.getElementsByTagNameNS(dc,tag)).map(n=>n.textContent||'').filter(Boolean);
   const docs=records.map(record=>{
    const title=read(record,'title')[0]||'Document ancien';
    const creator=read(record,'creator')[0]||'';
    const date=read(record,'date')[0]||'';
    const subjects=read(record,'subject').join(' · ');
    const coverage=read(record,'coverage').join(' · ');
    const description=read(record,'description')[0]||subjects||coverage;
    const type=read(record,'type')[0]||'';
    const identifiers=read(record,'identifier').join(' ');
    const ark=(identifiers.match(/ark:\/12148\/[a-zA-Z0-9]+/)||[])[0];
    const hay=norm([title,description,subjects,coverage].join(' '));
    const year=(date.match(/\d{4}/)||[])[0];
    return {title,creator,date,description,type,ark,hay,year};
   }).filter(x=>x.ark&&x.hay.includes(norm(place.name))&&(/monographie|fascicule|manuscrit|livre|periodique|périodique|journal|bulletin/i.test(x.type))&&((x.year&&Number(x.year)<1970)||/ancien|ancienne|historique|histoire/i.test(x.hay))).slice(0,8);
   if(docs.length){
    html+='<article class="history-card"><div class="date">Bibliothèque nationale de France · Gallica</div><h3>Ouvrages, journaux et documents anciens qui mentionnent '+esc(place.name)+'</h3>';
    html+=docs.map(x=>'<p><b><a href="https://gallica.bnf.fr/'+esc(x.ark)+'" target="_blank" rel="noopener">'+esc(x.title)+'</a></b>'+(x.creator?'<br>'+esc(x.creator):'')+(x.date?'<br>'+esc(x.date):'')+(x.description?'<br>'+esc(clean(x.description)):'')+'</p>').join('');
    html+='</article>';
   }
  }catch(e){console.warn('Recherche documentaire Gallica indisponible',e);}
 return html;
}
async function names(){
 if(rochechouart){
  $('names').innerHTML='<ul class="timeline"><li><b>RocaCavardi</b><br>Forme ancienne rattachée au nom de Cavardus, selon la présentation historique de la mairie.</li><li><b>Rochechavard / Rochecave</b><br>Formes intermédiaires évoquées par certains historiens ; elles ne sont pas présentées comme des dénominations officielles certaines.</li><li><b>Rochechouart</b><br>Nom actuel associé à la famille vicomtale de Rochechouart.</li></ul>';
  return;
 }
 if(saintYrieix){
  $('names').innerHTML='<ul class="timeline"><li><b>Arédius</b><br>Nom du fondateur religieux de la communauté au VIe siècle.</li><li><b>Yrieix / Saint-Yrieix</b><br>Le nom de la ville évolue à partir du nom populaire du saint fondateur, Aredius.</li></ul>';
  return;
 }
 if(limoges){
  $('names').innerHTML='<ul class="timeline"><li><b>Augustoritum</b><br>Nom antique de la ville romaine fondée vers 10 av. J.-C. sous Auguste.</li><li><b>Limoges</b><br>Le nom apparaît au début du VIe siècle, au moment où le centre urbain se réorganise autour de la Cité et du Château.</li></ul>';
  return;
 }
 if(aixe){
  $('names').innerHTML='<ul class="timeline"><li><b>Axia</b><br>Forme ancienne du nom mentionnée au Xe siècle dans l’inventaire patrimonial communal.</li><li><b>Tarn</b><br>Ancien centre paroissial, antérieur au développement du bourg d’Aixe.</li></ul><p>Ces formes renvoient à des lieux et étapes distincts de l’histoire du territoire ; Tarn n’est pas simplement une ancienne orthographe d’Aixe.</p>';
  return;
 }
 if(saint)return;
 try {
  const q=encodeURIComponent(place.name+' '+place.dept+' commune');
  const a=await get('https://www.wikidata.org/w/api.php?action=wbsearchentities&search='+q+'&language=fr&uselang=fr&type=item&limit=8&format=json&origin=*');
  const hits=(a.search||[]).filter(x=>norm(x.label)===norm(place.name));
  const hit=hits.find(x=>norm(x.description).includes(norm(place.dept)))||hits[0];
  if(!hit){$('names').textContent='Aucune forme ancienne suffisamment documentée dans la fiche consultée.';return;}
  const b=await get('https://www.wikidata.org/w/api.php?action=wbgetentities&ids='+hit.id+'&languages=fr&props=labels|descriptions|aliases|claims&format=json&origin=*');
  const x=b.entities?.[hit.id];if(!x)throw Error('Fiche absente');
  const aliases=(x.aliases?.fr||[]).map(z=>z.value).filter(Boolean);
  const official=(x.claims?.P1448||[]).map(z=>z.mainsnak?.datavalue?.value?.text).filter(Boolean);
  const forms=[...new Set([...official,...aliases])].filter(v=>norm(v)!==norm(place.name));
  $('names').innerHTML=forms.length?'<p>Formes du nom et variantes relevées dans les données documentaires. Leur présence ne signifie pas nécessairement qu’il s’agit d’un ancien nom officiel.</p><ul class="timeline">'+forms.map(v=>'<li><b>'+esc(v)+'</b><br>Forme répertoriée — période non précisée.</li>').join('')+'</ul>':'Aucune autre forme du nom suffisamment documentée dans la fiche consultée.';
 } catch(e){$('names').textContent='Les informations sur les anciennes dénominations ne sont pas accessibles actuellement.';}
}
async function images(){
 const geneanetCards = {
  "aixe sur vienne": [
   ["Avenue de la Gare (1909)","https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/9d/15118/large.jpg","genesy · carte postale ancienne"],
   ["Vue générale de la Ville Haute (vers 1921)","https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/18/6099685/large.jpg","cartespostales · CC BY-NC-SA 2.0"],
   ["Le pont sur la Vienne","https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/fb/7749944/large.jpg","ericf91 · CC BY-NC-SA 2.0"]
  ],
  "oradour sur glane": [
   ["Vue prise du pont, ancien village","https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/d5/5963126/large.jpg","cartespostales"],
   ["Grande rue de l'ancien village","https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/","oradour1944"],
   ["Vue aérienne des ruines après 1944","https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/","oradour1944"]
  ],
  "rochechouart": [
   ["Ancien hôpital de Rochechouart","https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/35/8191618/large.jpg","archives87"],
   ["Vue panoramique et château","https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/","cartespostales"]
  ]
 };
 const cards=geneanetCards[norm(place.name)];
 if(cards && cards[0] && cards[0][1].endsWith("/large.jpg")){
  $('gallery').innerHTML=cards.filter(x=>x[1].endsWith("/large.jpg")).map(x=>'<figure><img loading="lazy" src="'+esc(x[1])+'" alt="'+esc(x[0])+'"><figcaption><b>'+esc(x[0])+'</b><br><small>Carte postale ancienne · '+esc(x[2])+' · Geneanet</small></figcaption></figure>').join('');
  return;
 }
 if(saint){
  $('gallery').innerHTML=
  '<figure><img loading="lazy" src="https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/4a/8191741/large.jpg" alt="Rue Lucien-Dumas à Saint-Junien, carte postale ancienne"><figcaption><b>La rue Lucien-Dumas</b><br>Carte postale ancienne avec ses commerces et passants.<br><small>Archives87 · CC BY-NC-SA 2.0</small></figcaption></figure>'+
  '<figure><img loading="lazy" src="https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/81/8193378/large.jpg" alt="Portail de Notre-Dame et pont médiéval de Saint-Junien"><figcaption><b>Notre-Dame et le pont médiéval</b><br>Carte postale ancienne montrant le portail, le pont et la Vienne.<br><small>Archives87 · CC BY-NC-SA 2.0</small></figcaption></figure>'+
  '<figure><img loading="lazy" src="https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/31/8196995/large.jpg" alt="Pont sur la Vienne, chapelle Notre-Dame et quai des Mégisseries à Saint-Junien"><figcaption><b>Le pont et le quai des Mégisseries</b><br>Carte postale ancienne représentant la Vienne et les activités du bord de rivière.<br><small>Archives87 · CC BY-NC-SA 2.0</small></figcaption></figure>'+
  '<figure><img loading="lazy" src="https://en.geneanet.org/public/img/gallery/pictures/cartes_postales/73/8193368/large.jpg" alt="Montage de vues anciennes de Saint-Junien"><figcaption><b>Souvenir de Saint-Junien</b><br>Montage ancien avec plusieurs vues de rues et de la salle des fêtes.<br><small>Archives87 · CC BY-NC-SA 2.0</small></figcaption></figure>';
  return;
 }
 $('gallery').innerHTML='<div class="notice">Aucune carte postale Geneanet précise et réutilisable n’a encore été identifiée pour cette commune. Les images historiques d’autres catalogues seront affichées lorsqu’elles correspondent réellement au lieu.</div>';
 notice('gallery','Recherche de cartes postales et photographies anciennes…');
 try {
  const qs=['"'+place.name+'" "'+place.dept+'" carte postale ancienne','"'+place.name+'" "'+place.dept+'" carte postale 1900','"'+place.name+'" "'+place.dept+'" photographie ancienne'];
  const sets=await Promise.all(qs.map(q=>get('https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch='+encodeURIComponent(q)+'&gsrnamespace=6&gsrlimit=20&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=600&format=json&origin=*').catch(()=>({query:{pages:{}}}))));
  const seen=new Set(),all=sets.flatMap(a=>Object.values(a.query?.pages||{}));
  const rows=all.filter(p=>{
   if(!p.imageinfo?.[0]||seen.has(p.title))return false;seen.add(p.title);
   const i=p.imageinfo[0],m=i.extmetadata||{},h=(p.title+' '+clean(m.ImageDescription?.value)).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
   const exact=norm(h).includes(norm(place.name)); return exact&&/carte.?postale|cpa|photo ancienne|photographie ancienne|vue ancienne|photo d'archive|postcard|18[0-9][0-9]|190[0-9]|19[1-6][0-9]/.test(h)&&!/202[0-9]|201[0-9]|drone|street.?view|google.?maps/.test(h);
  }).slice(0,8);
  if(rows.length){
   $('gallery').innerHTML=rows.map(p=>{const i=p.imageinfo[0],m=i.extmetadata||{},caption=clean(m.ImageDescription?.value)||'Légende non fournie',date=clean(m.DateTimeOriginal?.value||m.DateTime?.value),credit=clean(m.Artist?.value||m.Credit?.value),license=clean(m.LicenseShortName?.value||m.License?.value);return '<figure><a href="'+esc(i.descriptionurl||i.url)+'" target="_blank" rel="noopener"><img loading="lazy" src="'+esc(i.thumburl||i.url)+'" alt="'+esc(p.title.replace(/^File:/,''))+'"></a><figcaption><b>'+esc(p.title.replace(/^File:/,''))+'</b><br>'+esc(caption)+(date?'<br><span class="small">'+esc(date)+'</span>':'')+(credit||license?'<br><small>'+esc([credit,license].filter(Boolean).join(' · '))+'</small>':'')+'</figcaption></figure>';}).join('');
   return;
  }
  try{
   const q=encodeURIComponent(place.name+' '+place.dept+' carte postale ancienne');
   const ov=await get('https://api.openverse.org/v1/images/?q='+q+'&page_size=40');
   const oldRows=(ov.results||[]).filter(x=>{
    const t=norm([x.title,x.description,x.tags?.map(z=>z.name).join(' ')].join(' '));
    return t.includes(norm(place.name))&&(/carte postale|postcard|photo ancienne|photographie ancienne|vue ancienne|photo d'archive|18[0-9][0-9]|190[0-9]|19[1-6][0-9]/.test(t));
   }).slice(0,8);
   if(oldRows.length){
    $('gallery').innerHTML=oldRows.map(x=>'<figure><a href="'+esc(x.foreign_landing_url||x.url)+'" target="_blank" rel="noopener"><img loading="lazy" src="'+esc(x.thumbnail||x.url)+'" alt="'+esc(x.title||('Image ancienne de '+place.name))+'"></a><figcaption><b>'+esc(x.title||'Photographie ancienne')+'</b><br>'+esc(clean(x.description)||'Document photographique ancien')+((x.creator||x.license)?'<br><small>'+esc([x.creator,x.license?String(x.license).toUpperCase()+' '+(x.license_version||''):'' ].filter(Boolean).join(' · '))+'</small>':'')+'</figcaption></figure>').join('');
    return;
   }
  }catch(e){console.warn('Openverse indisponible',e);}
  try{
   const cql='dc.type any "image" and gallica all "'+place.name+'" and access adj "fayes"';
   const gallicaUrl='https://gallica.bnf.fr/SRU?version=1.2&operation=searchRetrieve&maximumRecords=30&startRecord=1&query='+encodeURIComponent(cql);
   const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),14000);
   let xmlText='';
   try{const response=await fetch(gallicaUrl,{signal:ctl.signal});if(!response.ok)throw Error('Gallica HTTP '+response.status);xmlText=await response.text();}finally{clearTimeout(timer);}
   const xml=new DOMParser().parseFromString(xmlText,'application/xml');
   const records=Array.from(xml.getElementsByTagNameNS('http://www.loc.gov/zing/srw/','record'));
   const dc='http://purl.org/dc/elements/1.1/';
   const read=(record,tag)=>Array.from(record.getElementsByTagNameNS(dc,tag)).map(n=>n.textContent||'').filter(Boolean);
   const photos=records.map(record=>{
    const title=read(record,'title')[0]||'Photographie ancienne';
    const subjects=read(record,'subject').join(' · ');
    const coverage=read(record,'coverage').join(' · ');
    const description=read(record,'description')[0]||subjects||coverage;
    const date=read(record,'date')[0]||'';
    const rights=read(record,'rights')[0]||'Accès libre indiqué par Gallica';
    const identifiers=read(record,'identifier');
    const ark=(identifiers.join(' ').match(/ark:\/12148\/[a-zA-Z0-9]+/)||[])[0];
    const text=norm([title,description,subjects,coverage].join(' '));
        const year=(date.match(/\d{4}/)||[])[0];
    const old=/carte postale|postcard|photo ancienne|photographie ancienne|vue ancienne|photo d'archive|19[0-6][0-9]|18[0-9][0-9]/.test(text)||(year&&Number(year)<1970);
    return {title,description,date,rights,ark,text,old};
   }).filter(x=>x.ark&&x.old&&x.text.includes(norm(place.name))).slice(0,8);
   if(photos.length){
    $('gallery').innerHTML=photos.map(x=>'<figure><a href="https://gallica.bnf.fr/'+esc(x.ark)+'" target="_blank" rel="noopener"><img loading="lazy" src="https://gallica.bnf.fr/'+esc(x.ark)+'/thumbnail" alt="'+esc(x.title)+'"></a><figcaption><b>'+esc(x.title)+'</b><br>'+esc(clean(x.description)||'Document iconographique de Gallica')+(x.date?'<br><span class="small">'+esc(x.date)+'</span>':'')+'<br><small>BnF · Gallica · '+esc(clean(x.rights))+'</small></figcaption></figure>').join('');
    return;
   }
  }catch(e){console.warn('Gallica indisponible',e);}
  $('gallery').innerHTML='<div class="notice">Aucune image ancienne locale vérifiée n’a pu être intégrée automatiquement pour cette commune pour le moment.</div>';
 } catch(e){console.error('Images commune',e);notice('gallery','Les images anciennes ne sont pas accessibles actuellement.');}
}

async function addUploadedPhotos(){
 try{
  const base=window.ARCHIVE_SUPABASE_URL,key=window.ARCHIVE_SUPABASE_KEY;
  if(!base||!key||!$('gallery'))return;
  const types='("Photo de monument","Photo de personne","Photo de famille","Photo de tombe")';
  const departments=[String(place.deptCode||''),String(place.dept||'').replace(/\\s*\\([^)]*\\)\\s*$/,'').trim()].filter(Boolean);
  const deptFilter='('+[...new Set(departments)].join(',')+')';
  const url=base+'/rest/v1/actes?select=id,nom,prenom,year,commune,dept,image_url,thumb_url,type&public_visible=eq.true&commune=eq.'+encodeURIComponent(place.name)+'&dept=in.'+encodeURIComponent(deptFilter)+'&type=in.'+encodeURIComponent(types)+'&order=created_at.desc';
  const rows=await get(url);
  const photos=(rows||[]).filter(x=>x.image_url||x.thumb_url);
  if(!photos.length)return;
  const html=photos.map(x=>{
   const src=x.thumb_url||x.image_url,title=x.nom||'Photographie ancienne',caption=x.prenom||'',year=x.year?String(x.year):'';
   return '<figure><img loading="lazy" src="'+esc(src)+'" alt="'+esc(title)+'"><figcaption><b>'+esc(title)+'</b>'+(caption?'<br>'+esc(caption):'')+(year?'<br><small>'+esc(year)+'</small>':'')+'<br><small>Contribution Archives de France</small></figcaption></figure>';
  }).join('');
  $('gallery').insertAdjacentHTML('beforeend',html);
 }catch(e){console.warn('Photos ajoutées par les contributeurs indisponibles',e);}
}

Promise.allSettled([facts(),history(),names(),images().then(addUploadedPhotos)]);
})();