(function (global) {
  const PAGE_DICT_URL = new URL('i18n.json', window.location.href);
  let pageBundle = null;
  let pageDict = {};
  let readyPromise = null;
  const changeListeners = [];

  function getStudio() {
    return global.XCanvazI18n || null;
  }

  function detectLangFallback() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = (params.get('lang') || '').toLowerCase();
    if (fromQuery === 'ua') return 'uk';
    if (['uk', 'ru', 'en'].includes(fromQuery)) return fromQuery;

    try {
      const stored = (localStorage.getItem('studioLang')
          || localStorage.getItem('resumeLang')
          || '').toLowerCase();
      if (stored === 'ua') return 'uk';
      if (['uk', 'ru', 'en'].includes(stored)) return stored;
    } catch (_) {}

    return 'uk';
  }

  function getLang() {
    const studio = getStudio();
    return studio ? studio.getLang() : detectLangFallback();
  }

  function getByPath(obj, path) {
    return String(path).split('.').reduce((acc, key) => {
      if (acc && Object.prototype.hasOwnProperty.call(acc, key)) {
        return acc[key];
      }
      return undefined;
    }, obj);
  }

  function format(template, vars) {
    if (template == null) return '';
    return String(template).replace(/\{(\w+)\}/g, (_, key) => (
      vars && vars[key] != null ? String(vars[key]) : ''
    ));
  }

  function t(key, vars) {
    const value = getByPath(pageDict, key);
    if (typeof value !== 'string') return key;
    return vars ? format(value, vars) : value;
  }

  function apply(root) {
    const scope = root || document;

    scope.querySelectorAll('[data-work-i18n]').forEach((el) => {
      const key = el.getAttribute('data-work-i18n');
      const value = getByPath(pageDict, key);
      if (typeof value === 'string') {
        el.textContent = value;
      }
    });

    scope.querySelectorAll('[data-work-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-work-i18n-html');
      const value = getByPath(pageDict, key);
      if (typeof value === 'string') {
        el.innerHTML = value;
      }
    });

    scope.querySelectorAll('[data-work-i18n-attr]').forEach((el) => {
      const mapping = el.getAttribute('data-work-i18n-attr');
      if (!mapping) return;

      mapping.split(';').forEach((pair) => {
        const [attr, key] = pair.split(':').map((part) => part && part.trim());
        if (!attr || !key) return;
        const value = getByPath(pageDict, key);
        if (typeof value !== 'string') return;
        if (attr === 'text') el.textContent = value;
        else if (attr === 'html') el.innerHTML = value;
        else el.setAttribute(attr, value);
      });
    });

    const lang = getLang();
    document.documentElement.lang = lang;

    if (global.XCanvazSEO) {
      global.XCanvazSEO.apply({
        lang: lang,
        title: pageDict.title,
        description: pageDict.description,
        keywords: pageDict.keywords,
        ogTitle: pageDict.ogTitle || pageDict.title,
        ogDescription: pageDict.ogDescription || pageDict.description,
        ogImage: pageDict.ogImage,
        ogImageAlt: pageDict.ogImageAlt || pageDict.title,
        type: pageDict.ogType || 'website',
        schemaType: pageDict.schemaType || 'CreativeWork',
        tech: pageDict.tech || [],
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': pageDict.schemaType || 'CreativeWork',
          name: pageDict.title,
          description: pageDict.description,
          keywords: pageDict.keywords,
          inLanguage: lang,
          url: global.XCanvazSEO.langUrl(lang),
          isPartOf: {
            '@type': 'WebSite',
            name: 'xCanvaz Studio',
            url: global.XCanvazSEO.SITE_URL + '/'
          },
          author: {
            '@type': 'Person',
            name: 'Volodymyr Batrakov',
            alternateName: 'xTaRaNTuLz',
            url: global.XCanvazSEO.SITE_URL + '/resume/'
          },
          creator: {
            '@type': 'Organization',
            name: 'xCanvaz Studio',
            url: global.XCanvazSEO.SITE_URL + '/'
          },
          about: (pageDict.tech || []).map((name) => ({
            '@type': 'Thing',
            name: name
          }))
        }
      });
    } else {
      if (typeof pageDict.title === 'string') {
        document.title = pageDict.title;
      }
      if (typeof pageDict.description === 'string') {
        let meta = document.querySelector('meta[name="description"]');
        if (!meta) {
          meta = document.createElement('meta');
          meta.setAttribute('name', 'description');
          document.head.appendChild(meta);
        }
        meta.setAttribute('content', pageDict.description);
      }
    }
  }

  function notify() {
    const detail = { lang: getLang(), dict: pageDict };
    changeListeners.forEach((fn) => {
      try { fn(detail); } catch (e) { console.error(e); }
    });
    document.dispatchEvent(new CustomEvent('work:langchange', { detail }));
  }

  function useLang(lang) {
    if (!pageBundle) return;
    pageDict = pageBundle[lang] || pageBundle.uk || pageBundle.en || {};
    apply();
    notify();
  }

  async function loadBundle() {
    const response = await fetch(PAGE_DICT_URL.href, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error('work i18n HTTP ' + response.status);
    }
    return response.json();
  }

  function onChange(fn) {
    if (typeof fn === 'function') {
      changeListeners.push(fn);
    }
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`) && global.XCanvazSEO) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load ' + src));
      document.head.appendChild(script);
    });
  }

  async function ensureSeo() {
    if (global.XCanvazSEO) return;
    const ref = document.querySelector('script[src*="assets/js/work-page-i18n.js"]')
        || document.querySelector('script[src*="assets/js/layout.js"]');
    const base = ref ? new URL('.', ref.src) : new URL('../../assets/js/', window.location.href);
    try {
      await loadScript(new URL('seo.js', base).href);
    } catch (error) {
      console.error('seo load failed:', error);
    }
  }

  async function init() {
    if (readyPromise) return readyPromise;

    readyPromise = (async () => {
      await ensureSeo();

      const studio = getStudio();
      if (studio) {
        await studio.init();
      }

      try {
        pageBundle = await loadBundle();
      } catch (error) {
        console.error('Work page i18n failed:', error);
        pageBundle = { uk: {}, ru: {}, en: {} };
      }

      useLang(getLang());

      document.addEventListener('studio:langchange', (event) => {
        const lang = (event.detail && event.detail.lang) || getLang();
        useLang(lang);
      });

      return pageDict;
    })();

    return readyPromise;
  }

  global.WorkPageI18n = {
    init,
    t,
    apply,
    onChange,
    getDict: () => pageDict,
    getLang,
    ready: null
  };

  global.WorkPageI18n.ready = init();
})(window);
