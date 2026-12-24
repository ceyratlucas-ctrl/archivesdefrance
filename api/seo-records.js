const SUPABASE = 'https://mnxiffbjylkqmieidtci.supabase.co';
const KEY = 'sb_publishable_dWfyauORVF9i9Jr1TWZ3eA_e5e-UXxN';
const PAGE_SIZE = 500;

// Seules les lignes explicitement publiques sont exposées.
// Les champs internes éventuels de la table ne sont jamais renvoyés.
const PUBLIC_FIELDS = [
  'id', 'type', 'nom', 'prenom', 'epPre', 'epoux', 'commune',
  'deptName', 'dept', 'year', 'dmar', 'naiss', 'deces',
  'pays_acte_nom', 'pays_acte', 'prenom_pere', 'nom_pere',
  'prenom_mere', 'nom_mere', 'epNaiss', 'ep_lieu', 'lieu',
  'lieu_naissance', 'lieu_deces', 'image_url', 'description',
  'caption', 'notes'
];

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const rawOffset = Array.isArray(req.query.offset) ? req.query.offset[0] : req.query.offset;
  const offset = Number(rawOffset || 0);
  if (!Number.isSafeInteger(offset) || offset < 0) {
    return res.status(400).json({ error: 'Offset invalide.' });
  }

  const end = offset + PAGE_SIZE - 1;
  const url = SUPABASE + '/rest/v1/actes?select=*&public_visible=eq.true&order=id.asc';
  try {
    const response = await fetch(url, {
      headers: {
        apikey: KEY,
        Authorization: 'Bearer ' + KEY,
        Prefer: 'count=exact',
        Range: offset + '-' + end,
        'Range-Unit': 'items'
      },
      signal: AbortSignal.timeout(25000)
    });

    if (!response.ok) {
      console.error('Lecture Supabase impossible : HTTP', response.status);
      return res.status(502).json({ error: 'La source des archives est temporairement indisponible.' });
    }

    const rows = await response.json();
    const range = response.headers.get('content-range') || '';
    const match = range.match(/\/(\d+)$/);
    const total = match ? Number(match[1]) : offset + rows.length;
    const safeRows = rows.map(row => {
      const safe = {};
      for (const field of PUBLIC_FIELDS) {
        if (Object.prototype.hasOwnProperty.call(row, field)) safe[field] = row[field];
      }
      return safe;
    });

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json({ rows: safeRows, total });
  } catch (error) {
    console.error('Erreur de connexion à Supabase :', error);
    return res.status(502).json({ error: 'Connexion temporairement impossible à la source des archives.' });
  }
};
