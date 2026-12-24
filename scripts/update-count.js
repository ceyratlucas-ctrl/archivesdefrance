const fs = require('node:fs');
const path = require('node:path');

const SITE = 'https://archivesdefrance.vercel.app';
const SUPABASE = 'https://mnxiffbjylqmieidtci.supabase.co';
const KEY = 'sb_publishable_dWfyauORVF9i9Jr1TWZ3eA_e5e-UXxN';
const BATCH = 500;

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}
function plain(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}
function dateFr(value) {
  const s = plain(value);
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/) && [null, s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)[3], s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)[2], s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)[1]];
  if (!m) return s;
  const months = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  const day = Number(m[3]), month = Number(m[2]), year = m[1];
  return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? day + ' ' + months[month - 1] + ' ' + year : s;
}
function isPhoto(a) {
  return /^photo de /i.test(plain(a.type));
}
function titleFor(a) {
  const person = [a.prenom, a.nom].map(plain).filter(Boolean).join(' ');
  const spouse = [a.epPre, a.epoux].map(plain).filter(Boolean).join(' ');
  const place = [a.commune, a.deptName || a.dept].map(plain).filter(Boolean).join(' · ');
  const year = plain(a.year || a.dmar || a.naiss || a.deces);
  if (/^mariage/i.test(plain(a.type))) return 'Mariage' + (person ? ' de ' + person : '') + (spouse ? ' et ' + spouse : '') + (place ? ' à ' + place : '') + (year ? ' en ' + year : '') + ' — Archives de France';
  if (/^naissance/i.test(plain(a.type))) return 'Naissance' + (person ? ' de ' + person : '') + (place ? ' à ' + place : '') + (year ? ' en ' + year : '') + ' — Archives de France';
  if (/^décès|^deces/i.test(plain(a.type))) return 'Décès' + (person ? ' de ' + person : '') + (place ? ' à ' + place : '') + (year ? ' en ' + year : '') + ' — Archives de France';
  return [plain(a.type) || 'Document d’archives', person, place, year].filter(Boolean).join(' · ') + ' — Archives de France';
}
function recordRows(a) {
  const rows = [];
  const add = (label, value) => {
    const v = plain(value);
    if (v) rows.push([label, v]);
  };
  add('Type de document', a.type);
  add('Nom', a.nom);
  add('Prénom', a.prenom);
  add('Date de naissance', dateFr(a.naiss));
  add('Date de décès', dateFr(a.deces));
  add('Date du mariage', dateFr(a.dmar));
  add('Année', a.year);
  add('Commune', a.commune);
  add('Département', [a.deptName, a.dept ? '(' + a.dept + ')' : ''].filter(Boolean).join(' '));
  add('Région', a.region);
  add('Pays', a.pays_acte_nom || a.pays_acte);
  add('Prénom du père', a.prenom_pere);
  add('Nom du père', a.nom_pere);
  add('Prénom de la mère', a.prenom_mere);
  add('Nom de naissance de la mère', a.nom_mere);
  if (/^mariage|^divorce/i.test(plain(a.type))) {
    add('Époux ou épouse', [a.epPre, a.epoux].filter(Boolean).join(' '));
    add('Date de naissance du conjoint', dateFr(a.epNaiss));
    add('Lieu de naissance du conjoint', a.ep_lieu);
  }
  add('Lieu de naissance', a.lieu || a.lieu_naissance);
  add('Lieu de décès', a.lieu_deces);
  return rows;
}
function makePage(a) {
  const id = String(a.id);
  const url = SITE + '/acte/' + encodeURIComponent(id) + '/';
  const title = titleFor(a);
  const rows = recordRows(a);
  const person = [a.prenom, a.nom].map(plain).filter(Boolean).join(' ');
  const place = [a.commune, a.deptName || a.dept].map(plain).filter(Boolean).join(' · ');
  const summary = [plain(a.type) || 'Document d’archives', person, place, plain(a.year || a.dmar || a.naiss)].filter(Boolean).join(' — ');
  const description = (summary || 'Fiche d’archive généalogique') + '. Consultez les informations indexées gratuitement sur Archives de France.';
  const image = typeof a.image_url === 'string' && /^https:\/\/[^"'<> ]+$/i.test(a.image_url) ? a.image_url : '';
  const notes = [a.description, a.caption, a.notes].map(plain).filter(Boolean).join('\n\n');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url,
    inLanguage: 'fr-FR',
    isPartOf: { '@type': 'WebSite', name: 'Archives de France', url: SITE + '/' },
    mainEntity: {
      '@type': 'CreativeWork',
      name: title,
      identifier: 'ADF-' + id,
      dateCreated: plain(a.year || a.dmar || a.naiss),
      spatialCoverage: place || undefined,
      about: person || undefined,
      isPartOf: { '@type': 'CreativeWorkSeries', name: 'Archives de France' }
    }
  };
  const details = rows.map(([label, value]) => '<tr><th scope="row">' + esc(label) + '</th><td>' + esc(value) + '</td></tr>').join('');
  return '<!doctype html>\n<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(title) + '</title><meta name="description" content="' + esc(description.slice(0, 300)) + '">' +
    '<meta name="robots" content="index,follow"><link rel="canonical" href="' + esc(url) + '">' +
    '<meta property="og:type" content="article"><meta property="og:site_name" content="Archives de France">' +
    '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(description.slice(0, 300)) + '">' +
    '<meta property="og:url" content="' + esc(url) + '">' +
    (image ? '<meta property="og:image" content="' + esc(image) + '">' : '') +
    '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, '\\u003c') + '</script>' +
    '<style> :root{color-scheme:light;--bg:#ece2cb;--panel:#fffaf0;--ink:#2a1f16;--muted:#715d49;--line:#c8b78f;--accent:#76502f}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Georgia,"Times New Roman",serif}.wrap{max-width:900px;margin:0 auto;padding:32px 18px 60px}.brand{font-size:13px;letter-spacing:2px;text-transform:uppercase;color:var(--muted)}h1{font-size:clamp(25px,4vw,38px);line-height:1.2;margin:12px 0}.intro{color:var(--muted);margin:0 0 24px}.panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:22px;box-shadow:0 5px 20px #4b332411}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid #e6dcc8;vertical-align:top}th{width:38%;color:var(--muted);font-weight:normal}tr:last-child th,tr:last-child td{border-bottom:0}.scan{display:block;max-width:100%;height:auto;margin:22px auto 0;border:1px solid var(--line);border-radius:8px}.notes{white-space:pre-line;margin-top:22px}.back{display:inline-block;margin-top:22px;color:var(--accent);font-weight:bold}footer{margin-top:30px;color:var(--muted);font-size:13px}@media(max-width:560px){th{width:42%}.panel{padding:14px}}</style></head><body><main class="wrap">' +
    '<div class="brand">Archives de France · Archives généalogiques gratuites</div><h1>' + esc(title.replace(/ — Archives de France$/, '')) + '</h1>' +
    '<p class="intro">Fiche publique d’archive · Identifiant ADF-' + esc(id) + '</p><section class="panel"><h2>Informations indexées</h2>' +
    (rows.length ? '<table><tbody>' + details + '</tbody></table>' : '<p>Les informations détaillées de ce document ne sont pas encore renseignées.</p>') +
    (image ? '<img class="scan" src="' + esc(image) + '" alt="Document d’archive : ' + esc(title.replace(/ — Archives de France$/, '')) + '" loading="lazy">' : '') +
    (notes ? '<div class="notes"><h2>Notes et description</h2><p>' + esc(notes) + '</p></div>' : '') +
    '</section><a class="back" href="' + SITE + '/">← Revenir à la recherche sur Archives de France</a>' +
    '<footer>Archives de France · Fiche générée à partir des informations publiques indexées sur la plateforme.</footer></main></body></html>';
}
async function fetchAll() {
  const url = SUPABASE + '/rest/v1/actes?select=*&public_visible=eq.true&order=id.asc';
  const rows = [];
  let total = null;
  for (let start = 0; ; start += BATCH) {
    let response;
    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        response = await fetch(url, {
          headers: {
            apikey: KEY,
            Authorization: 'Bearer ' + KEY,
            Prefer: 'count=exact',
            Range: start + '-' + (start + BATCH - 1),
            'Range-Unit': 'items'
          },
          signal: AbortSignal.timeout(30000)
        });
        break;
      } catch (error) {
        if (attempt === 5) throw error;
        const delay = Math.min(3000 * (2 ** (attempt - 1)), 24000);
        console.warn('Connexion Supabase impossible (tentative ' + attempt + '/5) : ' +
          (error.cause && error.cause.code ? error.cause.code : error.message) +
          '. Nouvelle tentative dans ' + Math.round(delay / 1000) + ' s.');
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    if (!response.ok) throw new Error('Supabase HTTP ' + response.status + ' pendant la lecture des fiches');
    const range = response.headers.get('content-range') || '';
    const match = range.match(/\/(\d+)$/);
    if (match) total = Number(match[1]);
    const page = await response.json();
    rows.push(...page);
    if (page.length < BATCH || (total !== null && rows.length >= total)) break;
  }
  return { rows, total: total === null ? rows.length : total };
}
async function loadData() {
  if (process.env.ADF_SYNC_REMOTE === '1') {
    const data = await fetchAll();
    fs.writeFileSync('.seo-public-records.json', JSON.stringify(data), 'utf8');
    return data;
  }
  if (!fs.existsSync('.seo-public-records.json')) {
    console.warn('Instantané SEO absent : conservation du sitemap et du compteur existants.');
    return null;
  }
  return JSON.parse(fs.readFileSync('.seo-public-records.json', 'utf8'));
}
async function main() {
  const data = await loadData();
  if (!data) return;
  const { rows, total } = data;
  const counterFile = 'index.html';
  const html = fs.readFileSync(counterFile, 'utf8');
  const pattern = /(<b id="st-a">)[^<]*(<\/b>)/;
  if (!pattern.test(html)) throw new Error('Compteur st-a introuvable dans index.html');
  fs.writeFileSync(counterFile, html.replace(pattern, (_, open, close) =>
    open + new Intl.NumberFormat('fr-FR').format(total) + close));

  const acts = rows.filter(a => a && a.id != null && /^\d+$/.test(String(a.id)) && !isPhoto(a));
  const root = path.join('acte');
  fs.rmSync(root, { recursive: true, force: true });
  const generated = [];
  for (const acte of acts) {
    const dir = path.join(root, String(acte.id));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), makePage(acte), 'utf8');
    generated.push(SITE + '/acte/' + encodeURIComponent(String(acte.id)) + '/');
  }
  const urls = [SITE + '/', ...generated];
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(url => '  <url><loc>' + esc(url) + '</loc></url>').join('\n') +
    '\n</urlset>\n';
  fs.writeFileSync('sitemap.xml', xml, 'utf8');
  console.log('Compteur HTML SEO actualisé : ' + total + ' documents publics.');
  console.log('Fiches individuelles générées : ' + acts.length + ' actes publics (photos exclues).');
  console.log('Sitemap généré : ' + urls.length + ' URL.');
}
main().catch(error => {
  console.error('Échec de la génération des fiches SEO :', error);
  process.exitCode = 1;
});
