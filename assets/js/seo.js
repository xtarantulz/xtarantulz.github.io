(function (global) {
  const SITE_URL = 'https://xtarantulz.github.io';
  const SITE_NAME = 'xCanvaz Studio';
  const DEFAULT_IMAGE = SITE_URL + '/favicon.ico';
  const OG_LOCALE = {
    uk: 'uk_UA',
    ru: 'ru_RU',
    en: 'en_US'
  };

  function ensureMeta(selector, attrs) {
    let el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement(attrs.property ? 'meta' : 'meta');
      Object.keys(attrs).forEach((key) => {
        if (key !== 'content') el.setAttribute(key, attrs[key]);
      });
      document.head.appendChild(el);
    }
    if (attrs.content != null) {
      el.setAttribute('content', attrs.content);
    }
    return el;
  }

  function setNamedMeta(name, content) {
    if (!content) return;
    ensureMeta(`meta[name="${name}"]`, { name: name, content: content });
  }

  function setPropertyMeta(property, content) {
    if (!content) return;
    ensureMeta(`meta[property="${property}"]`, { property: property, content: content });
  }

  function setLink(rel, href, extra) {
    let selector = `link[rel="${rel}"]`;
    if (extra && extra.hreflang) {
      selector += `[hreflang="${extra.hreflang}"]`;
    }
    let el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement('link');
      el.setAttribute('rel', rel);
      if (extra && extra.hreflang) el.setAttribute('hreflang', extra.hreflang);
      document.head.appendChild(el);
    }
    el.setAttribute('href', href);
    return el;
  }

  function absoluteUrl(pathOrUrl) {
    if (!pathOrUrl) return SITE_URL + '/';
    try {
      return new URL(pathOrUrl, SITE_URL + '/').href;
    } catch (_) {
      return SITE_URL + '/';
    }
  }

  function pagePath() {
    const path = window.location.pathname || '/';
    return path.endsWith('/') || path.endsWith('.html') ? path : path + '/';
  }

  function langUrl(lang) {
    const url = new URL(absoluteUrl(pagePath()));
    url.searchParams.set('lang', lang);
    return url.href;
  }

  function upsertJsonLd(id, data) {
    let script = document.getElementById(id);
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = id;
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);
  }

  function apply(seo) {
    if (!seo) return;

    const lang = seo.lang || document.documentElement.lang || 'uk';
    const title = seo.title || document.title;
    const description = seo.description || '';
    const keywords = seo.keywords || '';
    const ogTitle = seo.ogTitle || title;
    const ogDescription = seo.ogDescription || description;
    const ogImage = absoluteUrl(seo.ogImage || DEFAULT_IMAGE);
    const ogImageAlt = seo.ogImageAlt || ogTitle;
    const canonical = seo.canonical || langUrl(lang);
    const pageType = seo.type || 'website';

    document.documentElement.lang = lang;
    if (title) document.title = title;

    setNamedMeta('description', description);
    setNamedMeta('keywords', keywords);
    setNamedMeta('author', seo.author || 'Volodymyr Batrakov · xCanvaz Studio');
    setNamedMeta('robots', seo.robots || 'index, follow');
    setNamedMeta('theme-color', seo.themeColor || '#030303');

    setPropertyMeta('og:type', pageType);
    setPropertyMeta('og:site_name', SITE_NAME);
    setPropertyMeta('og:locale', OG_LOCALE[lang] || 'uk_UA');
    setPropertyMeta('og:title', ogTitle);
    setPropertyMeta('og:description', ogDescription);
    setPropertyMeta('og:url', canonical);
    setPropertyMeta('og:image', ogImage);
    setPropertyMeta('og:image:alt', ogImageAlt);

    document.head.querySelectorAll('meta[property="og:locale:alternate"]').forEach((el) => el.remove());
    ['uk', 'ru', 'en'].forEach((altLang) => {
      if (altLang === lang) return;
      const alt = document.createElement('meta');
      alt.setAttribute('property', 'og:locale:alternate');
      alt.setAttribute('content', OG_LOCALE[altLang]);
      document.head.appendChild(alt);
    });

    setNamedMeta('twitter:card', seo.twitterCard || 'summary_large_image');
    setNamedMeta('twitter:title', ogTitle);
    setNamedMeta('twitter:description', ogDescription);
    setNamedMeta('twitter:image', ogImage);

    setLink('canonical', canonical);
    setLink('alternate', langUrl('uk'), { hreflang: 'uk' });
    setLink('alternate', langUrl('ru'), { hreflang: 'ru' });
    setLink('alternate', langUrl('en'), { hreflang: 'en' });
    setLink('alternate', langUrl('uk'), { hreflang: 'x-default' });

    const jsonLd = seo.jsonLd || {
      '@context': 'https://schema.org',
      '@type': seo.schemaType || 'WebPage',
      name: title,
      description: description,
      url: canonical,
      inLanguage: lang,
      isPartOf: {
        '@type': 'WebSite',
        name: SITE_NAME,
        url: SITE_URL + '/'
      },
      author: {
        '@type': 'Person',
        name: 'Volodymyr Batrakov',
        alternateName: 'xTaRaNTuLz',
        url: SITE_URL + '/resume/'
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: SITE_URL + '/',
        logo: absoluteUrl('/favicon.ico')
      },
      keywords: keywords
    };

    if (seo.tech && seo.tech.length) {
      jsonLd.about = seo.tech.map((name) => ({
        '@type': 'Thing',
        name: name
      }));
    }

    upsertJsonLd('xcanvaz-seo-jsonld', jsonLd);
  }

  global.XCanvazSEO = {
    SITE_URL: SITE_URL,
    SITE_NAME: SITE_NAME,
    apply: apply,
    absoluteUrl: absoluteUrl,
    langUrl: langUrl
  };
})(window);
