(function () {
    const scriptEl = document.currentScript;
    const gameSrc = scriptEl?.dataset.gameSrc || './main.js';
    const targetSelector = scriptEl?.dataset.gameTarget || '#game-root';
    const landscapeHint = scriptEl?.dataset.landscapeHint === 'true';

    const params = new URLSearchParams(window.location.search);
    const isStandalonePWA =
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;
    const isPreview = params.get('preview') === '1' || isStandalonePWA;
    const autoPlay = params.get('play') === '1';

    const UI_TEXT = {
        uk: {
            badge: 'Браузерна гра',
            play: 'Запустити гру',
            exit: '← На сторінку гри',
            screenshotsEyebrow: 'Галерея',
            screenshots: 'Скріншоти',
            landscapeNote: 'Найзручніше грати у горизонтальній орієнтації.',
            loading: 'Завантаження…',
            ctaTitle: 'Готові зіграти?',
            ctaSub: 'Запускається прямо у браузері — без завантаження.',
            videoEyebrow: 'Відео',
            videoTitle: 'Геймплей',
            playVideo: 'Відтворити відео'
        },
        ru: {
            badge: 'Браузерная игра',
            play: 'Запустить игру',
            exit: '← На страницу игры',
            screenshotsEyebrow: 'Галерея',
            screenshots: 'Скриншоты',
            landscapeNote: 'Удобнее всего играть в горизонтальной ориентации.',
            loading: 'Загрузка…',
            ctaTitle: 'Готовы сыграть?',
            ctaSub: 'Запускается прямо в браузере — без скачивания.',
            videoEyebrow: 'Видео',
            videoTitle: 'Геймплей',
            playVideo: 'Воспроизвести видео'
        },
        en: {
            badge: 'Browser Game',
            play: 'Launch Game',
            exit: '← Back to game page',
            screenshotsEyebrow: 'Gallery',
            screenshots: 'Screenshots',
            landscapeNote: 'Best played in landscape orientation.',
            loading: 'Loading…',
            ctaTitle: 'Ready to play?',
            ctaSub: 'Runs right in your browser — no download needed.',
            videoEyebrow: 'Video',
            videoTitle: 'Gameplay',
            playVideo: 'Play video'
        }
    };

    let gameLoaded = false;
    let i18nData = null;
    let launcherEl = null;
    let exitBtn = null;
    let lightboxEl = null;
    let lightboxShots = [];
    let lightboxIdx = 0;

    function getLang() {
        if (window.XCanvazI18n && typeof window.XCanvazI18n.getLang === 'function') {
            return window.XCanvazI18n.getLang();
        }
        const q = (params.get('lang') || '').toLowerCase();
        if (q === 'uk' || q === 'ru' || q === 'en') return q;
        const docLang = (document.documentElement.lang || '').toLowerCase().slice(0, 2);
        if (docLang === 'uk' || docLang === 'ru' || docLang === 'en') return docLang;
        return 'uk';
    }

    function tUi(key) {
        const lang = getLang();
        return (UI_TEXT[lang] || UI_TEXT.uk)[key] || UI_TEXT.uk[key];
    }

    function getGameTargets() {
        const targets = [];
        targetSelector.split(',').forEach(sel => {
            const trimmed = sel.trim();
            if (!trimmed) return;
            document.querySelectorAll(trimmed).forEach(el => targets.push(el));
        });
        return targets;
    }

    function ensureExitButton() {
        if (exitBtn) return;
        exitBtn = document.createElement('button');
        exitBtn.type = 'button';
        exitBtn.className = 'xc-launcher-exit';
        exitBtn.textContent = tUi('exit');
        exitBtn.addEventListener('click', () => {
            const url = new URL(window.location.href);
            url.searchParams.delete('play');
            window.location.href = url.href;
        });
        document.body.appendChild(exitBtn);
    }

    function loadGameScript(syncOrder) {
        if (gameLoaded) return;
        gameLoaded = true;

        const origDocAdd = document.addEventListener;
        const origWinAdd = window.addEventListener;
        const pendingDomReady = [];
        const pendingWinLoad = [];

        // If main.js finishes loading after DOMContentLoaded/load already fired
        // (common with dynamically injected scripts in ?preview=1 and ?play=1),
        // queue and invoke only the listeners registered by main.js itself.
        document.addEventListener = function (type, listener, options) {
            if (type === 'DOMContentLoaded' && document.readyState !== 'loading' && typeof listener === 'function') {
                pendingDomReady.push(listener);
                return;
            }
            return origDocAdd.call(document, type, listener, options);
        };
        window.addEventListener = function (type, listener, options) {
            if (type === 'load' && document.readyState === 'complete' && typeof listener === 'function') {
                pendingWinLoad.push(listener);
                return;
            }
            return origWinAdd.call(window, type, listener, options);
        };

        const flushAndRestore = () => {
            document.addEventListener = origDocAdd;
            window.addEventListener = origWinAdd;
            while (pendingDomReady.length) {
                const fn = pendingDomReady.shift();
                try { fn.call(document, new Event('DOMContentLoaded')); } catch (e) { console.error(e); }
            }
            while (pendingWinLoad.length) {
                const fn = pendingWinLoad.shift();
                try { fn.call(window, new Event('load')); } catch (e) { console.error(e); }
            }
        };

        const s = document.createElement('script');
        s.src = gameSrc;
        s.onload = flushAndRestore;
        s.onerror = flushAndRestore;
        if (syncOrder) {
            s.async = false;
        } else {
            s.defer = true;
        }
        document.body.appendChild(s);
    }

    // Immediate launch in catalog preview iframe, standalone PWA, or ?play=1
    if (isPreview || autoPlay) {
        // Load immediately while document.readyState is still 'loading'
        // so DOMContentLoaded / load listeners inside main.js always fire.
        loadGameScript(true);
        if (autoPlay && !isPreview) {
            const mountExit = () => {
                document.documentElement.classList.add('xc-game-launched');
                ensureExitButton();
            };
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', mountExit, { once: true });
            } else {
                mountExit();
            }
            document.addEventListener('studio:langchange', () => {
                if (exitBtn) exitBtn.textContent = tUi('exit');
            });
        }
        return;
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function escapeAttr(str) {
        return escapeHtml(str).replace(/'/g, '&#39;');
    }

    function cleanTitle(raw) {
        if (!raw) return document.title.split('|')[0].trim();
        return String(raw).replace(/\s*\|\s*xCanvaz Studio\s*$/i, '').trim();
    }

    function getMeta() {
        const lang = getLang();
        const entry = (i18nData && (i18nData[lang] || i18nData.uk || i18nData.en)) || {};
        const landing = entry.landing || {};
        const title = cleanTitle(landing.title || entry.ogTitle || entry.title || document.title);
        const description =
            landing.lead ||
            entry.description ||
            entry.ogDescription ||
            document.querySelector('meta[name="description"]')?.getAttribute('content') ||
            '';
        const icon =
            landing.icon ||
            entry.ogImage ||
            document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href') ||
            './assets/icons/icon512.png';
        const banner = landing.banner || '';
        const tech = Array.isArray(entry.tech) ? entry.tech : [];
        const screenshots = Array.isArray(landing.screenshots)
            ? landing.screenshots
            : (Array.isArray(entry.screenshots) ? entry.screenshots : []);
        const sections = Array.isArray(landing.sections) ? landing.sections : [];
        return { title, description, icon, banner, tech, screenshots, sections, landing };
    }

    const STORE_ICONS = {
        chrome: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#4285F4"/><path d="M12 2a10 10 0 0 1 8.66 5H12a5 5 0 0 0-4.33 2.5L3.34 5.5A10 10 0 0 1 12 2Z" fill="#EA4335"/><path d="M3.34 5.5 7.67 9.5A5 5 0 0 0 12 17l-4.33 4.5A10 10 0 0 1 3.34 5.5Z" fill="#FBBC05"/><path d="M20.66 7a10 10 0 0 1-12.99 14.5L12 17a5 5 0 0 0 4.33-7.5H20.66V7Z" fill="#34A853"/><circle cx="12" cy="12" r="4" fill="#4285F4" stroke="#fff" stroke-width="1.6"/></svg>',
        play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 2.3a1.2 1.2 0 0 0-.6 1.1v17.2c0 .5.2.9.6 1.1l.1.1 9.6-9.6v-.2L3.7 2.2l-.1.1Z" fill="#00D2FF"/><path d="m16.5 15.2-3.2-3.2v-.2l3.2-3.2.1.1 3.8 2.1c1.1.6 1.1 1.6 0 2.2l-3.8 2.1-.1.1Z" fill="#FFCE00"/><path d="M16.6 15.1 13.3 12 3.6 21.7c.4.4 1 .4 1.7 0l11.3-6.6Z" fill="#F44336"/><path d="M16.6 8.9 5.3 2.3c-.7-.4-1.3-.4-1.7 0L13.3 12l3.3-3.1Z" fill="#4CAF50"/></svg>',
        globe: '<svg viewBox="0 0 24 24" fill="none" stroke="#ff9638" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>'
    };

    function renderStoreButtons(links) {
        if (!Array.isArray(links) || !links.length) return '';
        return links
            .map(link => {
                const icon = STORE_ICONS[link.icon] || '';
                const label = escapeHtml(link.label || '');
                if (link.url) {
                    return `<a class="xc-launcher__store-btn" href="${escapeAttr(link.url)}" target="_blank" rel="noopener noreferrer">${icon}<span>${label}</span></a>`;
                }
                return `<button type="button" class="xc-launcher__store-btn" disabled aria-disabled="true">${icon}<span>${label}</span></button>`;
            })
            .join('');
    }

    function renderVideo(video, title) {
        if (!video) return '';
        let inner = '';
        if (video.youtubeId) {
            const poster = video.poster || `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`;
            inner = `
                <button type="button" class="xc-video__facade" data-xc-yt="${escapeAttr(video.youtubeId)}" aria-label="${escapeAttr(tUi('playVideo'))}: ${escapeAttr(title)}">
                    <img src="${escapeAttr(poster)}" alt="${escapeAttr(title)}" loading="lazy">
                    <span class="xc-video__play" aria-hidden="true">▶</span>
                </button>
            `;
        } else if (video.src) {
            inner = `<video controls preload="metadata" playsinline${video.poster ? ` poster="${escapeAttr(video.poster)}"` : ''}><source src="${escapeAttr(video.src)}" type="video/mp4"></video>`;
        } else {
            return '';
        }
        return `
            <section class="xc-section">
                <div class="xc-section__head">
                    <span class="xc-eyebrow">${escapeHtml(tUi('videoEyebrow'))}</span>
                    <h2 class="xc-section__title">${escapeHtml(tUi('videoTitle'))}</h2>
                </div>
                <div class="xc-video">${inner}</div>
            </section>
        `;
    }

    function renderSections(sections) {
        return sections
            .map(sec => {
                const items = Array.isArray(sec.items) ? sec.items : [];
                if (!items.length) return '';
                const cols = sec.cols === 2 ? 'xc-grid--2' : (sec.cols === 3 ? 'xc-grid--3' : 'xc-grid--4');
                const cardsHtml = items
                    .map(item => `
                        <article class="xc-info-card">
                            ${item.icon ? `<div class="xc-info-card__icon" aria-hidden="true">${escapeHtml(item.icon)}</div>` : ''}
                            ${item.num ? `<span class="xc-info-card__num">${escapeHtml(item.num)}</span>` : ''}
                            ${item.title ? `<h3 class="xc-info-card__title">${escapeHtml(item.title)}</h3>` : ''}
                            ${item.body ? `<p class="xc-info-card__body">${escapeHtml(item.body)}</p>` : ''}
                        </article>
                    `)
                    .join('');
                return `
                    <section class="xc-section">
                        <div class="xc-section__head">
                            ${sec.eyebrow ? `<span class="xc-eyebrow">${escapeHtml(sec.eyebrow)}</span>` : ''}
                            ${sec.title ? `<h2 class="xc-section__title">${escapeHtml(sec.title)}</h2>` : ''}
                        </div>
                        <div class="xc-grid ${cols}">${cardsHtml}</div>
                    </section>
                `;
            })
            .join('');
    }

    function ensureLightbox() {
        if (lightboxEl) return lightboxEl;
        lightboxEl = document.createElement('div');
        lightboxEl.className = 'xc-lightbox';
        lightboxEl.hidden = true;
        lightboxEl.innerHTML = `
            <button type="button" class="xc-lightbox__btn xc-lightbox__close" aria-label="Close">✕</button>
            <button type="button" class="xc-lightbox__btn xc-lightbox__prev" aria-label="Previous">‹</button>
            <img class="xc-lightbox__img" src="" alt="">
            <button type="button" class="xc-lightbox__btn xc-lightbox__next" aria-label="Next">›</button>
        `;
        document.body.appendChild(lightboxEl);

        const close = () => {
            lightboxEl.hidden = true;
        };
        const step = delta => {
            if (!lightboxShots.length) return;
            lightboxIdx = (lightboxIdx + delta + lightboxShots.length) % lightboxShots.length;
            updateLightboxImage();
        };

        lightboxEl.querySelector('.xc-lightbox__close').addEventListener('click', close);
        lightboxEl.querySelector('.xc-lightbox__prev').addEventListener('click', e => {
            e.stopPropagation();
            step(-1);
        });
        lightboxEl.querySelector('.xc-lightbox__next').addEventListener('click', e => {
            e.stopPropagation();
            step(1);
        });
        lightboxEl.addEventListener('click', e => {
            if (e.target === lightboxEl) close();
        });
        document.addEventListener('keydown', e => {
            if (lightboxEl.hidden) return;
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowLeft') step(-1);
            if (e.key === 'ArrowRight') step(1);
        });
        return lightboxEl;
    }

    function updateLightboxImage() {
        const el = ensureLightbox();
        const item = lightboxShots[lightboxIdx];
        if (!item) return;
        const img = el.querySelector('.xc-lightbox__img');
        img.src = item.src;
        img.alt = item.alt || '';
    }

    function openLightbox(index) {
        if (!lightboxShots.length) return;
        lightboxIdx = index;
        updateLightboxImage();
        ensureLightbox().hidden = false;
    }

    function renderLauncher() {
        const meta = getMeta();
        if (!launcherEl) {
            launcherEl = document.createElement('div');
            launcherEl.className = 'xc-launcher';

            const targets = getGameTargets();
            const anchor = targets[0];
            if (anchor && anchor.parentNode) {
                anchor.parentNode.insertBefore(launcherEl, anchor);
            } else {
                const footer = document.querySelector('#siteFooter, .site-footer');
                if (footer && footer.parentNode) {
                    footer.parentNode.insertBefore(launcherEl, footer);
                } else {
                    document.body.appendChild(launcherEl);
                }
            }
        }

        const tagsHtml = meta.tech
            .map(tag => `<span class="xc-launcher__tag">${escapeHtml(tag)}</span>`)
            .join('');

        lightboxShots = meta.screenshots.map(item => ({
            src: typeof item === 'string' ? item : item.src,
            alt: typeof item === 'string' ? meta.title : (item.alt || meta.title)
        }));

        const shotsHtml = lightboxShots.length
            ? `
                <section class="xc-section">
                    <div class="xc-section__head">
                        <span class="xc-eyebrow">${escapeHtml(tUi('screenshotsEyebrow'))}</span>
                        <h2 class="xc-section__title">${escapeHtml(tUi('screenshots'))}</h2>
                    </div>
                    <div class="xc-launcher__shots${lightboxShots.length > 5 ? ' xc-launcher__shots--grid' : ''}">
                        ${lightboxShots
                            .map((item, idx) => `
                                <button type="button" class="xc-launcher__shot" data-xc-shot="${idx}" aria-label="${escapeAttr(item.alt)}">
                                    <img src="${escapeAttr(item.src)}" alt="${escapeAttr(item.alt)}" loading="lazy">
                                </button>
                            `)
                            .join('')}
                    </div>
                </section>
            `
            : '';

        const videoHtml = renderVideo(meta.landing.video, meta.title);
        const sectionsHtml = renderSections(meta.sections);
        const storeButtonsHtml = renderStoreButtons(meta.landing.links);
        const noteHtml = landscapeHint
            ? `<p class="xc-launcher__note">${escapeHtml(tUi('landscapeNote'))}</p>`
            : '';

        const heroBodyHtml = `
            <div class="xc-launcher__media">
                <img class="xc-launcher__icon" src="${escapeAttr(meta.icon)}" alt="${escapeAttr(meta.title)}">
            </div>
            <div class="xc-launcher__body">
                <span class="xc-launcher__badge">🎮 ${escapeHtml(meta.landing.badge || tUi('badge'))}</span>
                <h1 class="xc-launcher__title">${escapeHtml(meta.title)}</h1>
                ${meta.description ? `<p class="xc-launcher__desc">${escapeHtml(meta.description)}</p>` : ''}
                ${tagsHtml ? `<div class="xc-launcher__tags">${tagsHtml}</div>` : ''}
            </div>
            <div class="xc-launcher__hero-footer">
                <div class="xc-launcher__actions">
                    <button type="button" class="xc-launcher__play" data-xc-play>
                        <span aria-hidden="true">▶</span>
                        <span>${escapeHtml(tUi('play'))}</span>
                    </button>
                    ${storeButtonsHtml}
                </div>
                ${noteHtml}
            </div>
        `;

        const heroHtml = meta.banner
            ? `
                <div class="xc-launcher__hero xc-launcher__hero--with-banner">
                    <div class="xc-launcher__hero-left">${heroBodyHtml}</div>
                    <figure class="xc-launcher__banner">
                        <img src="${escapeAttr(meta.banner)}" alt="${escapeAttr(meta.title)}">
                    </figure>
                </div>
            `
            : `<div class="xc-launcher__hero">${heroBodyHtml}</div>`;

        const bottomCtaHtml = (lightboxShots.length || meta.sections.length)
            ? `
                <section class="xc-cta">
                    <div class="xc-cta__text">
                        <h2 class="xc-cta__title">${escapeHtml(meta.landing.ctaTitle || tUi('ctaTitle'))}</h2>
                        <p class="xc-cta__sub">${escapeHtml(meta.landing.ctaSub || tUi('ctaSub'))}</p>
                    </div>
                    <button type="button" class="xc-launcher__play" data-xc-play>
                        <span aria-hidden="true">▶</span>
                        <span>${escapeHtml(tUi('play'))}</span>
                    </button>
                </section>
            `
            : '';

        launcherEl.innerHTML = `
            <section class="xc-launcher__card">${heroHtml}</section>
            ${videoHtml}
            ${shotsHtml}
            ${sectionsHtml}
            ${bottomCtaHtml}
        `;

        launcherEl.querySelectorAll('[data-xc-yt]').forEach(btn => {
            btn.addEventListener('click', () => {
                const ytId = btn.dataset.xcYt;
                if (!ytId) return;
                const iframe = document.createElement('iframe');
                iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0`;
                iframe.title = meta.title;
                iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
                iframe.allowFullscreen = true;
                btn.replaceWith(iframe);
            }, { once: true });
        });

        launcherEl.querySelectorAll('[data-xc-play]').forEach(btn => {
            btn.addEventListener('click', startGame, { once: true });
        });
        launcherEl.querySelectorAll('[data-xc-shot]').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.dataset.xcShot || 0);
                openLightbox(idx);
            });
        });

        if (exitBtn) {
            exitBtn.textContent = tUi('exit');
        }
    }

    function hideTargets() {
        getGameTargets().forEach(el => {
            el.classList.add('xc-launcher-hidden');
        });
    }

    function startGame() {
        if (launcherEl) {
            launcherEl.querySelectorAll('[data-xc-play]').forEach(btn => {
                btn.disabled = true;
                btn.textContent = tUi('loading');
            });
        }
        const url = new URL(window.location.href);
        url.searchParams.set('play', '1');
        window.location.href = url.href;
    }

    async function init() {
        hideTargets();
        renderLauncher();

        try {
            const res = await fetch('./i18n.json', { cache: 'no-store' });
            if (res.ok) {
                i18nData = await res.json();
                if (launcherEl) {
                    renderLauncher();
                }
            }
        } catch (err) {
            console.warn('game-launcher: i18n.json load failed', err);
        }

        document.addEventListener('studio:langchange', () => {
            if (launcherEl) {
                renderLauncher();
            } else if (exitBtn) {
                exitBtn.textContent = tUi('exit');
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
