const CACHE_TTL_MS = 15 * 60 * 1000;
const memoryCache = new Map();

function getFriendlyError(status, lang = 'es') {
  const messages = {
    es: {
      401: 'Clave de API no autorizada. Revisa NEWSDATA_API_KEY en tu entorno.',
      403: 'Acceso denegado por el proveedor de noticias.',
      422: 'Parámetros de consulta no válidos para NewsData.io.',
      429: 'Se alcanzó el límite de peticiones de NewsData.io. Se usará caché o respaldo dominicano.',
      504: 'Tiempo de espera agotado al consultar NewsData.io.',
      500: 'Error interno al obtener las noticias.'
    },
    en: {
      401: 'Unauthorized API key. Check NEWSDATA_API_KEY in your environment.',
      403: 'Access denied by the news provider.',
      422: 'Invalid query parameters for NewsData.io.',
      429: 'NewsData.io rate limit reached. Falling back to cache or Dominican backup.',
      504: 'Request to NewsData.io timed out.',
      500: 'Internal error while fetching news.'
    },
    fr: {
      401: 'Clé API non autorisée. Vérifiez NEWSDATA_API_KEY dans votre environnement.',
      403: 'Accès refusé par le fournisseur d’actualités.',
      422: 'Paramètres de requête invalides pour NewsData.io.',
      429: 'Limite de requêtes NewsData.io atteinte. Repli sur le cache ou la démo.',
      504: 'Délai d’attente dépassé lors de la requête NewsData.io.',
      500: 'Erreur interne lors de la récupération des actualités.'
    }
  };
  const dict = messages[lang] || messages.es;
  return dict[status] || dict[500];
}

module.exports = async function handler(req, res) {
  const apiKey = process.env.NEWSDATA_API_KEY;
  const {
    category = 'top',
    q = '',
    country = 'do',
    language = 'es',
    image = '1',
    page = ''
  } = req.query || {};

  const lang = ['es', 'en', 'fr'].includes(String(language).toLowerCase())
    ? String(language).toLowerCase()
    : 'es';

  if (!apiKey) {
    return res.status(200).json({
      status: 'demo',
      demoMode: true,
      message: getFriendlyError(401, lang),
      results: [],
      nextPage: null
    });
  }

  const params = new URLSearchParams({ apikey: apiKey });
  if (category && category !== 'all') params.set('category', category);
  if (q && String(q).trim()) params.set('q', String(q).trim());
  if (country && country !== 'all') params.set('country', country);
  if (language && language !== 'all') params.set('language', language);
  if (image === '1' || image === true) params.set('image', '1');
  if (page) params.set('page', String(page));

  const cacheKey = params.toString().replace(/apikey=[^&]+/, '');
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=300');
    return res.status(200).json({ ...cached.data, cached: true });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const url = `https://newsdata.io/api/1/latest?${params.toString()}`;
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      const statusCode = response.status;
      return res.status(statusCode).json({
        status: 'error',
        code: statusCode,
        error: getFriendlyError(statusCode, lang)
      });
    }

    const data = await response.json();
    const rawResults = Array.isArray(data.results) ? data.results : [];
    const filteredResults =
      image === '1' || image === true
        ? rawResults.filter((item) => Boolean(item.image_url))
        : rawResults;

    const payload = {
      status: data.status || 'success',
      totalResults: data.totalResults || filteredResults.length,
      results: filteredResults,
      nextPage: data.nextPage || null,
      cached: false
    };

    memoryCache.set(cacheKey, { timestamp: Date.now(), data: payload });
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=300');
    return res.status(200).json(payload);
  } catch (err) {
    clearTimeout(timeout);
    const isAbort = err && err.name === 'AbortError';
    const statusCode = isAbort ? 504 : 500;
    return res.status(statusCode).json({
      status: 'error',
      code: statusCode,
      error: getFriendlyError(statusCode, lang)
    });
  }
};