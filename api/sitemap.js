const SUPABASE_URL = 'https://mnxiffbjylqmieidtci.supabase.co';
const SUPABASE_KEY = 'sb_publishable_dWfyauORVF9i9Jr1TWZ3eA_e5e-UXxN';
const SITE = 'https://archivesdefrance.vercel.app';

const norm = value => String(value || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('fr').replace(/[^a-z0-9]+/g, ' ').trim();

const xml = value => String(value).replace(/[<>&"']/g, ch => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
}[ch]));

module.exports = async function handler(req, res) {
  try {
    const headers = {
      apikey: SUPABASE_KEY,
      Authorization: 'Bearer ' + SUPABASE_KEY
    };
    const rows = [];
    const batch = 1000;
    for (let start = 0; ; start += batch) {
      const url = SUPABASE_URL + '/rest/v1/actes?select=commune,dept,deptName,pays_acte&public_visible=eq.true&order=id.asc';
      const response = await fetch(url, {
        headers: { ...headers, Range: start + '-' + (start + batch - 1), 'Range-Unit': 'items' }
      });
      if (!response.ok) throw new Error('Supabase HTTP ' + response.status);
      const page = await response.json();
      rows.push(...page);
      if (page.length < batch) break;
    }

    const [departmentsResponse, regionsResponse] = await Promise.all([
      fetch('https://geo.api.gouv.fr/departements?fields=nom,code,codeRegion&format=json'),
      fetch('https://geo.api.gouv.fr/regions?fields=nom,code&format=json')
    ]);
    if (!departmentsResponse.ok || !regionsResponse.ok) throw new Error('API géographique indisponible');
    const departments = await departmentsResponse.json();
    const regions = await regionsResponse.json();
    const regionByCode = new Map(regions.map(region => [String(region.code), region.nom]));
    const departmentByCode = new Map(departments.map(dept => [String(dept.code), dept]));

    const unique = new Map();
    for (const row of rows) {
      if (!row.commune || !row.dept || !row.deptName) continue;
      if (row.pays_acte && row.pays_acte !== 'FR') continue;
      const dept = departmentByCode.get(String(row.dept));
      if (!dept || norm(dept.nom) !== norm(row.deptName)) continue;
      const region = regionByCode.get(String(dept.codeRegion));
      if (!region) continue;
      const key = String(dept.code) + '|' + norm(row.commune);
      if (!unique.has(key)) {
        const params = new URLSearchParams({
          name: String(row.commune),
          dept: dept.nom,
          deptCode: String(dept.code),
          region
        });
        params.sort();
        unique.set(key, SITE + '/commune-history.html?' + params.toString());
      }
    }

    const urls = [
      SITE + '/',
      SITE + '/a-propos.html',
      ...unique.values()
    ];
    const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map(url => '  <url><loc>' + xml(url) + '</loc></url>').join('\n') +
      '\n</urlset>';
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(body);
  } catch (error) {
    console.error('Sitemap generation failed:', error);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).send('Sitemap temporairement indisponible. Réessayez plus tard.');
  }
};
