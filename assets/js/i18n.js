(function (global) {
  const STORAGE_KEY = 'studioLang';
  const LEGACY_KEYS = ['resumeLang', 'xcanvazLang'];
  const SUPPORTED = ['uk', 'ru', 'en'];
  const DEFAULT_LANG = 'uk';

  let currentLang = DEFAULT_LANG;
  let dictionary = null;
  let readyPromise = null;

  function normalizeLang(value) {
    if (!value) return null;
    const raw = String(value).toLowerCase().trim();
    if (raw === 'ua' || raw === 'uk-ua') return 'uk';
    if (raw === 'ru-ru') return 'ru';
    if (raw === 'en-us' || raw === 'en-gb') return 'en';
    return SUPPORTED.includes(raw) ? raw : null;
  }

  function detectLang() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = normalizeLang(params.get('lang'));
    if (fromQuery) return fromQuery;

    try {
      const stored = normalizeLang(localStorage.getItem(STORAGE_KEY));
      if (stored) return stored;

      for (const key of LEGACY_KEYS) {
        const legacy = normalizeLang(localStorage.getItem(key));
        if (legacy) return legacy;
      }
    } catch (_) {}

    const browser = normalizeLang((navigator.language || '').slice(0, 2));
    return browser || DEFAULT_LANG;
  }

  function persistLang(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
      localStorage.setItem('resumeLang', lang);
    } catch (_) {}
  }

  function getByPath(obj, path) {
    return path.split('.').reduce((acc, key) => {
      if (acc && Object.prototype.hasOwnProperty.call(acc, key)) {
        return acc[key];
      }
      return undefined;
    }, obj);
  }

  function format(template, vars) {
    if (!template) return '';
    return String(template).replace(/\{(\w+)\}/g, (_, key) => {
      return vars && vars[key] != null ? String(vars[key]) : '';
    });
  }

  function localized(value, lang) {
    if (value == null) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'object') {
      return value[lang] || value.uk || value.en || value.ru || '';
    }
    return String(value);
  }

  function applyAttr(el, attr, value) {
    if (value == null) return;
    if (attr === 'text') {
      el.textContent = value;
      return;
    }
    if (attr === 'html') {
      el.innerHTML = value;
      return;
    }
    el.setAttribute(attr, value);
  }

  function applyTranslations(root) {
    const scope = root || document;
    if (!dictionary) return;

    scope.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const value = getByPath(dictionary, key);
      if (typeof value === 'string') {
        el.textContent = value;
      }
    });

    scope.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      const value = getByPath(dictionary, key);
      if (typeof value === 'string') {
        el.innerHTML = value;
      }
    });

    scope.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      const mapping = el.getAttribute('data-i18n-attr');
      if (!mapping) return;

      mapping.split(';').forEach((pair) => {
        const [attr, key] = pair.split(':').map((part) => part && part.trim());
        if (!attr || !key) return;
        const value = getByPath(dictionary, key);
        if (typeof value === 'string') {
          applyAttr(el, attr, value);
        }
      });
    });

    scope.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      const value = getByPath(dictionary, key);
      if (typeof value === 'string') {
        el.setAttribute('aria-label', value);
      }
    });
  }

  function updateDocumentMeta() {
    if (!dictionary) return;

    document.documentElement.lang = currentLang;

    const meta = dictionary.meta || {};
    if (global.XCanvazSEO) {
      global.XCanvazSEO.apply({
        lang: currentLang,
        title: meta.title,
        description: meta.description,
        keywords: meta.keywords,
        ogTitle: meta.ogTitle || meta.title,
        ogDescription: meta.ogDescription || meta.description,
        ogImageAlt: meta.ogImageAlt,
        type: 'website',
        schemaType: meta.schemaType || 'WebSite',
        tech: meta.tech || [],
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'xCanvaz Studio',
          alternateName: 'xCanvaz',
          url: global.XCanvazSEO.SITE_URL + '/',
          description: meta.description,
          inLanguage: ['uk', 'ru', 'en'],
          keywords: meta.keywords,
          about: (meta.tech || []).map((name) => ({ '@type': 'Thing', name: name })),
          author: {
            '@type': 'Person',
            name: 'Volodymyr Batrakov',
            alternateName: 'xTaRaNTuLz',
            jobTitle: 'Senior Full-Stack Web Engineer',
            url: global.XCanvazSEO.SITE_URL + '/resume/'
          },
          publisher: {
            '@type': 'Organization',
            name: 'xCanvaz Studio',
            url: global.XCanvazSEO.SITE_URL + '/',
            logo: global.XCanvazSEO.absoluteUrl('/favicon.ico')
          }
        }
      });
      return;
    }

    if (meta.title) {
      document.title = meta.title;
    }

    if (meta.description) {
      let el = document.querySelector('meta[name="description"]');
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('name', 'description');
        document.head.appendChild(el);
      }
      el.setAttribute('content', meta.description);
    }
  }

  function updateSwitcher(root) {
    const scope = root || document;
    scope.querySelectorAll('.lang-switcher').forEach((switcher) => {
      const aria = getByPath(dictionary, 'lang.switcherAria');
      if (aria) {
        switcher.setAttribute('aria-label', aria);
      }

      switcher.querySelectorAll('[data-set-lang]').forEach((btn) => {
        const lang = btn.getAttribute('data-set-lang');
        const active = lang === currentLang;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    });
  }

  function syncResumeLinks(root) {
    const scope = root || document;
    scope.querySelectorAll('a[href*="resume"]').forEach((link) => {
      try {
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#')) return;

        const url = new URL(href, window.location.href);
        // Keep GitHub Pages / external resume hosts intact
        if (!/\/resume\/?$/i.test(url.pathname) && !url.pathname.includes('/resume/')) {
          return;
        }

        url.searchParams.set('lang', currentLang);
        link.setAttribute('href', url.href);
      } catch (_) {}
    });
  }

  function syncUrlLang() {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('lang') === currentLang) return;
      url.searchParams.set('lang', currentLang);
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    } catch (_) {}
  }

  function applyAll(root) {
    applyTranslations(root);
    updateDocumentMeta();
    updateSwitcher(root);
    syncResumeLinks(root);
    syncUrlLang();
    document.dispatchEvent(new CustomEvent('studio:langchange', {
      detail: { lang: currentLang, dict: dictionary }
    }));
  }

  async function loadDictionaryFromRoot(lang) {
    const script = document.querySelector('script[src*="assets/js/i18n.js"]');
    const base = script
      ? new URL('../../', script.src)
      : new URL('./', window.location.href);

    const response = await fetch(new URL(`data/i18n/${lang}.json`, base), {
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`i18n HTTP ${response.status}`);
    }

    return response.json();
  }

  async function setLang(lang, options) {
    const next = normalizeLang(lang) || DEFAULT_LANG;
    const dict = await loadDictionaryFromRoot(next);
    currentLang = next;
    dictionary = dict;
    persistLang(next);

    if (!options || options.apply !== false) {
      applyAll(options && options.root);
    }

    return dictionary;
  }

  function init() {
    if (readyPromise) return readyPromise;

    currentLang = detectLang();
    readyPromise = setLang(currentLang)
      .catch((error) => {
        console.error('i18n init failed:', error);
        currentLang = DEFAULT_LANG;
        dictionary = {};
        return dictionary;
      });

    return readyPromise;
  }

  function t(key, vars) {
    const value = getByPath(dictionary || {}, key);
    if (typeof value !== 'string') return key;
    return vars ? format(value, vars) : value;
  }

  function bindSwitcher(root) {
    const scope = root || document;
    scope.querySelectorAll('.lang-switcher').forEach((switcher) => {
      if (switcher.dataset.i18nBound === '1') return;
      switcher.dataset.i18nBound = '1';

      switcher.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-set-lang]');
        if (!btn || !switcher.contains(btn)) return;

        const lang = btn.getAttribute('data-set-lang');
        if (!lang || lang === currentLang) return;

        setLang(lang).catch((error) => {
          console.error('Language switch failed:', error);
        });
      });
    });
  }

  global.XCanvazI18n = {
    init,
    setLang,
    t,
    format,
    localized,
    applyAll,
    bindSwitcher,
    getLang: () => currentLang,
    getDict: () => dictionary,
    supported: SUPPORTED.slice()
  };
})(window);
