(() => {
  const DEFAULT_CURATOR_PHOTO = './img/jerolin-perfil.jpg';

  const CATEGORIES = [
    { id: 'top', label: { es: 'Top', en: 'Top', fr: 'À la une' } },
    { id: 'entertainment', label: { es: 'Farándula RD', en: 'Entertainment RD', fr: 'Divertissement RD' } },
    { id: 'business', label: { es: 'Negocios', en: 'Business', fr: 'Affaires' } },
    { id: 'technology', label: { es: 'Tecnología', en: 'Technology', fr: 'Technologie' } },
    { id: 'science', label: { es: 'Ciencia', en: 'Science', fr: 'Science' } },
    { id: 'health', label: { es: 'Salud', en: 'Health', fr: 'Santé' } },
    { id: 'sports', label: { es: 'Deportes', en: 'Sports', fr: 'Sports' } },
    { id: 'world', label: { es: 'Mundo', en: 'World', fr: 'Monde' } }
  ];

  const UI_STRINGS = {
    es: {
      subtitle: 'REPÚBLICA DOMINICANA · NOTICIAS & FARÁNDULA',
      searchPlaceholder: 'Buscar noticia, equipo, institución...',
      heroBadge: 'EDICIÓN EN VIVO · PULSO DOMINICANO',
      heroTitleHtml: 'La calle, el país y la farándula al desnudo en <span>SIN FILTRO NEWS</span>',
      heroDesc: 'Cobertura directa sin rodeos desde República Dominicana — de la noticia urgente al espectáculo, con lectura completa en modal, audio TTS y cambio de idioma (ES / EN / FR).',
      curatorRole: 'Estudiante de Ingeniería en Sistemas (cohorte 2024) y Técnica en Soporte de Redes y Sistemas Informáticos egresada del Politécnico Las Américas, enfocada en curaduría digital, desarrollo web y gestión de información en República Dominicana.',
      categoryPrefix: 'Categoría',
      readMore: 'Leer nota'
    },
    en: {
      subtitle: 'DOMINICAN REPUBLIC · NEWS & ENTERTAINMENT',
      searchPlaceholder: 'Search news, team, institution...',
      heroBadge: 'LIVE EDITION · DOMINICAN PULSE',
      heroTitleHtml: 'The streets, the country and showbiz unfiltered on <span>SIN FILTRO NEWS</span>',
      heroDesc: 'Direct coverage from the Dominican Republic — from breaking news to entertainment, with full modal reading, TTS audio and language switch (ES / EN / FR).',
      curatorRole: 'Systems Engineering Student (2024 cohort) and Network & IT Support Technician graduated from Politécnico Las Américas, focused on digital curation, web development and information management in the Dominican Republic.',
      categoryPrefix: 'Category',
      readMore: 'Read article'
    },
    fr: {
      subtitle: 'RÉPUBLIQUE DOMINICAINE · ACTUALITÉS & DIVERTISSEMENT',
      searchPlaceholder: 'Rechercher une actualité, équipe...',
      heroBadge: 'ÉDITION EN DIRECT · POULS DOMINICAINE',
      heroTitleHtml: 'La rue, le pays et le showbiz sans filtre sur <span>SIN FILTRO NEWS</span>',
      heroDesc: 'Couverture directe depuis la République dominicaine — de l’actu urgente au divertissement, avec lecture modale, audio TTS et langues (ES / EN / FR).',
      curatorRole: 'Étudiante en Génie Informatique (promotion 2024) et Technicienne en Support Réseaux & Systèmes Informatiques diplômée du Politécnico Las Américas, spécialisée en curation numérique, développement web et gestion de l’information en République dominicaine.',
      categoryPrefix: 'Catégorie',
      readMore: 'Lire l’article'
    }
  };

  let currentCategory = 'top';
  let currentLang = 'es';
  let searchQuery = '';
  let activeArticle = null;
  let allArticles = [];

  const els = {
    categoryNav: document.getElementById('categoryNav'),
    searchInput: document.getElementById('searchInput'),
    langSelect: document.getElementById('langSelect'),
    brandSubtitle: document.getElementById('brandSubtitle'),
    heroBadge: document.getElementById('heroBadge'),
    heroTitle: document.getElementById('heroTitle'),
    heroDesc: document.getElementById('heroDesc'),
    curatorAvatar: document.getElementById('curatorAvatar'),
    curatorRole: document.getElementById('curatorRole'),
    resultsCount: document.getElementById('resultsCount'),
    activeCategoryLabel: document.getElementById('activeCategoryLabel'),
    newsGrid: document.getElementById('newsGrid'),
    articleModal: document.getElementById('articleModal'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    modalImage: document.getElementById('modalImage'),
    modalSource: document.getElementById('modalSource'),
    modalDate: document.getElementById('modalDate'),
    modalTitle: document.getElementById('modalTitle'),
    modalContent: document.getElementById('modalContent'),
    ttsPlayBtn: document.getElementById('ttsPlayBtn'),
    ttsStopBtn: document.getElementById('ttsStopBtn'),
    modalExternalLink: document.getElementById('modalExternalLink')
  };

  function getCategoryLabel(catId, lang = currentLang) {
    const found = CATEGORIES.find((c) => c.id === catId);
    return found ? (found.label[lang] || found.label.es) : catId;
  }

  function renderCategories() {
    els.categoryNav.innerHTML = '';
    for (const cat of CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sf-cat-btn ${cat.id === currentCategory ? 'active' : ''}`;
      btn.textContent = cat.label[currentLang] || cat.label.es;
      btn.addEventListener('click', () => {
        currentCategory = cat.id;
        renderCategories();
        renderNews();
      });
      els.categoryNav.appendChild(btn);
    }
  }

  function applyLocalization() {
    const strings = UI_STRINGS[currentLang] || UI_STRINGS.es;
    document.documentElement.lang = currentLang;
    els.brandSubtitle.textContent = strings.subtitle;
    els.searchInput.placeholder = strings.searchPlaceholder;
    els.heroBadge.textContent = strings.heroBadge;
    els.heroTitle.innerHTML = strings.heroTitleHtml;
    els.heroDesc.textContent = strings.heroDesc;
    els.curatorRole.textContent = strings.curatorRole;
    renderCategories();
    renderNews();
  }

  function getFilteredArticles() {
    const q = CacheManager.normalizeTitle(searchQuery);
    return allArticles.filter((art) => {
      const cats = Array.isArray(art.category) ? art.category : [art.category];
      const matchesCat = currentCategory === 'top' || cats.includes(currentCategory);
      if (!matchesCat) return false;
      if (!q) return true;
      const hay = CacheManager.normalizeTitle(
        `${art.title} ${art.description || ''} ${art.content || ''} ${art.source_name || ''}`
      );
      return hay.includes(q);
    });
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleString(
        currentLang === 'en' ? 'en-US' : currentLang === 'fr' ? 'fr-FR' : 'es-DO',
        { dateStyle: 'medium', timeStyle: 'short' }
      );
    } catch {
      return '';
    }
  }

  function renderNews() {
    const list = getFilteredArticles();
    const strings = UI_STRINGS[currentLang] || UI_STRINGS.es;
    els.resultsCount.textContent = `${list.length} ${currentLang === 'en' ? 'articles' : currentLang === 'fr' ? 'articles' : 'noticias'}`;
    els.activeCategoryLabel.textContent = `${strings.categoryPrefix}: ${getCategoryLabel(currentCategory)}`;

    els.newsGrid.innerHTML = '';
    for (const art of list) {
      const card = document.createElement('article');
      card.className = 'sf-card';

      const img = document.createElement('img');
      img.className = 'sf-card-img';
      img.src = CacheManager.resolveArticleImage(art);
      img.alt = art.title;
      img.loading = 'lazy';
      img.onerror = () => {
        img.src = CacheManager.FALLBACK_IMAGE_DATA_URI;
      };

      const body = document.createElement('div');
      body.className = 'sf-card-body';

      const meta = document.createElement('div');
      meta.className = 'sf-card-meta';
      const primaryCat = Array.isArray(art.category) ? art.category[0] : art.category;
      meta.innerHTML = `<span>${getCategoryLabel(primaryCat)}</span><span>${art.source_name || 'RD'}</span>`;

      const title = document.createElement('h2');
      title.className = 'sf-card-title';
      title.textContent = art.title;

      const desc = document.createElement('p');
      desc.className = 'sf-card-desc';
      desc.textContent = art.description || '';

      const footer = document.createElement('div');
      footer.className = 'sf-card-footer';
      footer.innerHTML = `<span>${formatDate(art.pubDate)}</span>`;

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'sf-btn sf-btn-neon';
      openBtn.textContent = strings.readMore;
      openBtn.addEventListener('click', () => openArticleModal(art));

      footer.appendChild(openBtn);
      body.append(meta, title, desc, footer);
      card.append(img, body);
      els.newsGrid.appendChild(card);
    }
  }

  function stopSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function openArticleModal(art) {
    stopSpeech();
    activeArticle = art;
    els.modalImage.src = CacheManager.resolveArticleImage(art);
    els.modalImage.alt = art.title;
    els.modalImage.onerror = () => {
      els.modalImage.src = CacheManager.FALLBACK_IMAGE_DATA_URI;
    };
    els.modalSource.textContent = art.source_name || 'SIN FILTRO NEWS';
    els.modalDate.textContent = formatDate(art.pubDate);
    els.modalTitle.textContent = art.title;
    els.modalContent.textContent = art.content || art.description || '';
    els.modalExternalLink.href = art.link || '#';
    els.articleModal.hidden = false;
  }

  function closeArticleModal() {
    stopSpeech();
    els.articleModal.hidden = true;
    activeArticle = null;
  }

  function bindEvents() {
    els.searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value || '';
      renderNews();
    });

    els.langSelect.addEventListener('change', (e) => {
      currentLang = e.target.value || 'es';
      applyLocalization();
    });

    els.closeModalBtn.addEventListener('click', closeArticleModal);
    els.articleModal.addEventListener('click', (e) => {
      if (e.target === els.articleModal) closeArticleModal();
    });

    els.ttsPlayBtn.addEventListener('click', () => {
      if (!activeArticle || !('speechSynthesis' in window)) return;
      stopSpeech();
      const utter = new SpeechSynthesisUtterance(
        `${activeArticle.title}. ${activeArticle.content || activeArticle.description || ''}`
      );
      utter.lang = currentLang === 'en' ? 'en-US' : currentLang === 'fr' ? 'fr-FR' : 'es-DO';
      window.speechSynthesis.speak(utter);
    });

    els.ttsStopBtn.addEventListener('click', stopSpeech);
  }

  function init() {
    const rawPool = Array.isArray(window.MOCK_DOMINICAN_NEWS) ? window.MOCK_DOMINICAN_NEWS : [];
    allArticles = CacheManager.deduplicateArticles(rawPool);
    els.curatorAvatar.src = DEFAULT_CURATOR_PHOTO;
    els.curatorAvatar.onerror = () => {
      els.curatorAvatar.src = CacheManager.FALLBACK_IMAGE_DATA_URI;
    };
    bindEvents();
    applyLocalization();
  }

  document.addEventListener('DOMContentLoaded', init);
})();