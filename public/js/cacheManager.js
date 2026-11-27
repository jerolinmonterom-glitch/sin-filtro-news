const FALLBACK_IMAGE_DATA_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#141836"/>
          <stop offset="50%" stop-color="#28164d"/>
          <stop offset="100%" stop-color="#0b2438"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#g)"/>
      <text x="400" y="215" fill="#00f0ff" font-family="system-ui,sans-serif" font-size="38" font-weight="800" text-anchor="middle">SIN FILTRO NEWS</text>
      <text x="400" y="258" fill="#fbbf24" font-family="system-ui,sans-serif" font-size="18" font-weight="600" text-anchor="middle">REPÚBLICA DOMINICANA · CURADURÍA JEROLIN MONTERO</text>
    </svg>`
  );

const CacheManager = (() => {
  const CUSTOM_IMAGES_KEY = 'sf_custom_article_images_v1';
  const CURATOR_PHOTO_KEY = 'sf_curator_photo_v1';

  function normalizeTitle(title = '') {
    return title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function deduplicateArticles(articles = []) {
    const seenIds = new Set();
    const seenTitles = new Set();
    const unique = [];

    for (const item of articles) {
      if (!item || !item.title) continue;
      const id = String(item.article_id || '').trim();
      const normTitle = normalizeTitle(item.title);

      if ((id && seenIds.has(id)) || (normTitle && seenTitles.has(normTitle))) {
        continue;
      }

      if (id) seenIds.add(id);
      if (normTitle) seenTitles.add(normTitle);
      unique.push(item);
    }

    return unique;
  }

  function getCustomImages() {
    try {
      return JSON.parse(localStorage.getItem(CUSTOM_IMAGES_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function setCustomArticleImage(articleId, dataUrl) {
    if (!articleId || !dataUrl) return;
    const map = getCustomImages();
    map[articleId] = dataUrl;
    localStorage.setItem(CUSTOM_IMAGES_KEY, JSON.stringify(map));
  }

  function resolveArticleImage(article) {
    const customMap = getCustomImages();
    if (article && article.article_id && customMap[article.article_id]) {
      return customMap[article.article_id];
    }
    return (article && article.image_url) || FALLBACK_IMAGE_DATA_URI;
  }

  function getCuratorPhoto(defaultPhoto) {
    return localStorage.getItem(CURATOR_PHOTO_KEY) || defaultPhoto || FALLBACK_IMAGE_DATA_URI;
  }

  function setCuratorPhoto(dataUrl) {
    if (!dataUrl) return;
    localStorage.setItem(CURATOR_PHOTO_KEY, dataUrl);
  }

  function clearAllCache() {
    localStorage.removeItem(CUSTOM_IMAGES_KEY);
    localStorage.removeItem(CURATOR_PHOTO_KEY);
  }

  return {
    FALLBACK_IMAGE_DATA_URI,
    normalizeTitle,
    deduplicateArticles,
    setCustomArticleImage,
    resolveArticleImage,
    getCuratorPhoto,
    setCuratorPhoto,
    clearAllCache
  };
})();

if (typeof window !== 'undefined') {
  window.CacheManager = CacheManager;
}