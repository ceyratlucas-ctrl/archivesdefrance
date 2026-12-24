const fs = require('node:fs');
const path = require('node:path');

module.exports = async function handler(req, res) {
  try {
    const htmlPath = path.join(process.cwd(), 'index.html');
    let html = fs.readFileSync(htmlPath, 'utf8');

    const supabaseUrl = 'https://mnxiffbjylkqmieidtci.supabase.co';
    const supabaseKey = 'sb_publishable_dWfyauORVF9i9Jr1TWZ3eA_e5e-UXxN';

    const response = await fetch(
      supabaseUrl + '/rest/v1/actes?select=id&public_visible=eq.true',
      {
        method: 'GET',
        headers: {
          apikey: supabaseKey,
          Authorization: 'Bearer ' + supabaseKey,
          Prefer: 'count=exact',
          Range: '0-0',
          'Range-Unit': 'items'
        },
        signal: AbortSignal.timeout(8000)
      }
    );

    if (response.ok) {
      const contentRange = response.headers.get('content-range') || '';
      const match = contentRange.match(/\/(\d+)$/);
      if (match) {
        const total = Number(match[1]);
        html = html.replace(
          /(<b id="st-a">)[^<]*(<\/b>)/,
          '$1' + total.toLocaleString('fr-FR') + '$2'
        );
      }
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.status(200).send(html);
  } catch (error) {
    res.status(500).send('Accueil temporairement indisponible.');
  }
};
