const fs = require('node:fs');

async function main() {
  const file = 'index.html';
  const html = fs.readFileSync(file, 'utf8');
  const pattern = /(<b id="st-a">)[^<]*(<\/b>)/;
  if (!pattern.test(html)) throw new Error('Compteur st-a introuvable dans index.html');

  const url = 'https://mnxiffbjylkqmieidtci.supabase.co/rest/v1/actes?select=id&public_visible=eq.true';
  const key = 'sb_publishable_dWfyauORVF9i9Jr1TWZ3eA_e5e-UXxN';

  try {
    const response = await fetch(url, {
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key,
        Prefer: 'count=exact',
        Range: '0-0',
        'Range-Unit': 'items'
      },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error('Supabase HTTP ' + response.status);
    const range = response.headers.get('content-range') || '';
    const match = range.match(/\/(\d+)$/);
    if (!match) throw new Error('Total exact absent de Content-Range: ' + range);

    const total = Number(match[1]);
    if (!Number.isSafeInteger(total) || total < 0) throw new Error('Total invalide');

    const formatted = new Intl.NumberFormat('fr-FR').format(total);
    fs.writeFileSync(file, html.replace(pattern, (_, open, close) => open + formatted + close));
    console.log('Compteur HTML SEO actualisé : ' + formatted + ' documents publics.');
  } catch (error) {
    console.warn('Compteur SEO non actualisé pendant ce build ; conservation de la valeur existante. ' + error.message);
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
