$(document).ready(function() {
    let loadGeneration = 0;
    let tippyInstances = [];

    const LANG_STORAGE_KEY = 'resumeLang';
    const allowedLangs = ['uk', 'ru', 'en'];

    const htmlLangByTab = {
        uk: 'uk',
        ru: 'ru',
        en: 'en'
    };

    function normalizeLang(lang) {
        return allowedLangs.includes(lang) ? lang : 'uk';
    }

    function saveLang(lang) {
        const nextLang = normalizeLang(lang);
        try {
            localStorage.setItem(LANG_STORAGE_KEY, nextLang);
        } catch (error) {
            // ignore storage errors
        }
        return nextLang;
    }

    function readStoredLang() {
        try {
            return normalizeLang(localStorage.getItem(LANG_STORAGE_KEY));
        } catch (error) {
            return 'uk';
        }
    }

    function getLangFromPath() {
        const match = window.location.pathname.match(/\/(ru|en)(\/|$)/);
        return match ? match[1] : null;
    }

    function getLangUrl(lang) {
        const normalized = normalizeLang(lang);
        const onSubPage = Boolean(getLangFromPath());
        const root = onSubPage ? '../' : './';
        if (normalized === 'ru') return root + 'ru/';
        if (normalized === 'en') return root + 'en/';
        return root;
    }

    function readInitialLang() {
        const fromPath = getLangFromPath();
        if (fromPath) {
            return saveLang(fromPath);
        }

        const params = new URLSearchParams(window.location.search);
        const fromQuery = params.get('lang');
        if (fromQuery) {
            const normalized = normalizeLang(fromQuery);
            if (normalized === 'ru' || normalized === 'en') {
                window.location.replace(getLangUrl(normalized) + window.location.hash);
                return normalized;
            }
            return saveLang('uk');
        }

        return saveLang('uk');
    }

    function activateLangTab(lang) {
        const $tabs = $('.tab[data-lang]');
        $tabs.removeClass('active');
        const $active = $tabs.filter(`[data-lang="${lang}"]`);
        if ($active.length) {
            $active.addClass('active');
        } else {
            $tabs.filter('[data-lang="uk"]').addClass('active');
        }
    }

    const screenshotHashes = {
        'portfolio-cineblip-1': { group: 'portfolio-cineblip', index: 0 },
        'portfolio-drimvex-1': { group: 'portfolio-drimvex', index: 0 },
        'portfolio-zorvolta-1': { group: 'portfolio-zorvolta', index: 0 },
        'portfolio-meme-bomb-1': { group: 'portfolio-meme-bomb', index: 0 },
        'portfolio-sleep-safe-1': { group: 'portfolio-sleep-safe', index: 0 },
        'portfolio-moleclash-1': { group: 'portfolio-moleclash', index: 0 },
        'portfolio-omaster-1': { group: 'portfolio-omaster', index: 0 },
        'portfolio-volley-1': { group: 'portfolio-volley', index: 1 },
        'portfolio-tanks-1': { group: 'portfolio-tanks', index: 1 },
        'portfolio-igaming-1': { group: 'portfolio-igaming', index: 0 },
        'portfolio-rank-1': { group: 'portfolio-rank', index: 0 },
        'portfolio-istok-1': { group: 'portfolio-istok', index: 0 },
        'portfolio1-1': { group: 'portfolio1', index: 0 },
        'portfolio2-1': { group: 'portfolio2', index: 0 },
        'tuberanker-1': { group: 'tuberanker', index: 0 },
        'portfolio3-1': { group: 'portfolio3', index: 0 },
        'locumPlanet-2': { group: 'locumPlanet', index: 1 },
        'portfolio4-1': { group: 'portfolio4', index: 0 },
        'portfolio4-3': { group: 'portfolio4', index: 2 },
        'portfolio5': { group: 'portfolio5', index: 0 },
        'portfolio6': { group: 'portfolio6', index: 0 }
    };

    function destroyTooltips() {
        tippyInstances.forEach((instance) => {
            try {
                instance.destroy();
            } catch (e) {}
        });
        tippyInstances = [];
    }

    function initTooltips() {
        destroyTooltips();

        document.querySelectorAll('.download-section a[title], .skills span[title]').forEach((el) => {
            el.dataset.tooltip = el.getAttribute('title');
            el.removeAttribute('title');
        });

        tippyInstances = tippy('.download-section a[data-tooltip], .skills span', {
            content(reference) {
                return reference.dataset.tooltip;
            },
            animation: 'shift-away',
            theme: 'dark',
            delay: [0, 0],
            duration: [500, 0],
        }) || [];

        if (!Array.isArray(tippyInstances)) {
            tippyInstances = [tippyInstances];
        }
    }

    function bindFancybox() {
        if (typeof Fancybox === 'undefined') {
            return;
        }

        Fancybox.unbind('[data-fancybox]');
        Fancybox.bind('[data-fancybox]', {});
    }

    function openScreenshotGallery(hashId) {
        const target = screenshotHashes[hashId];
        if (!target) {
            return false;
        }

        const nodes = document.querySelectorAll('[data-fancybox="' + target.group + '"]');
        if (!nodes.length) {
            return false;
        }

        const index = Math.max(0, Math.min(target.index, nodes.length - 1));
        nodes[index].click();
        return true;
    }

    const seoMetaByLang = {
        uk: {
            title: 'Резюме Батраков Володимир - Senior Web Engineer / Architect | PHP (Laravel, Yii2) • Node.js',
            description: 'Резюме Володимира Батракова (xtarantulz). Понад 15 років створюю складну backend-архітектуру, високонавантажені API та інтегрую будь-які платіжні системи.'
        },
        ru: {
            title: 'Резюме Батраков Владимир - Senior Web Engineer / Architect | PHP (Laravel, Yii2) • Node.js',
            description: 'Резюме Владимира Батракова (xtarantulz). Более 15 лет создаю сложную backend-архитектуру, высоконагруженные API и интегрирую любые платежные системы.'
        },
        en: {
            title: 'Resume Volodymyr Batrakov - Senior Web Engineer / Architect | PHP (Laravel, Yii2) • Node.js',
            description: 'Resume of Volodymyr Batrakov (xtarantulz). Over 15 years of experience building complex backend architecture, high-load APIs, and integrating payment systems.'
        }
    };

    function setDocumentLang(lang) {
        const normalized = normalizeLang(lang);
        document.documentElement.lang = htmlLangByTab[normalized] || 'uk';
        const seo = seoMetaByLang[normalized];
        if (seo) {
            document.title = seo.title;
            const desc = document.querySelector('meta[name="description"]');
            if (desc) {
                desc.setAttribute('content', seo.description);
            }
        }
    }

    function preparePortfolioBlock($block) {
        $block.hide();
        $block.find('img').attr({
            loading: 'lazy',
            decoding: 'async'
        });
    }

    async function loadBlocks(lang) {
        const generation = ++loadGeneration;
        const files = [
            'download.html',
            'about.html',
            'skills.html',
            'experience.html',
            'portfolio.html'
        ];

        const $area = $('#content-area');

        $area.css({
            opacity: 0,
            transition: 'opacity 0.25s ease'
        });

        try {
            const cacheBust = Date.now();
            const chunks = await Promise.all(
                files.map((file) => $.get(`blocks/${lang}/${file}`, { _: cacheBust }))
            );

            if (generation !== loadGeneration) {
                return;
            }

            destroyTooltips();
            $area.empty();
            $('#header-actions').empty();

            chunks.forEach((html, index) => {
                const file = files[index];

                if (file === 'download.html') {
                    $('#header-actions').html(html);
                    return;
                }

                const $block = $('<div class="block"></div>');
                $block.html(html);

                if (file === 'portfolio.html') {
                    preparePortfolioBlock($block);
                }

                if (file === 'about.html') {
                    $block.find('h2').addClass('active');
                    $block.find('.content').show();
                }

                $area.append($block);
            });

            saveLang(lang);
            setDocumentLang(lang);
            initAll();

            requestAnimationFrame(() => {
                if (generation === loadGeneration) {
                    $area.css('opacity', 1);
                }
            });
        } catch (error) {
            if (generation !== loadGeneration) {
                return;
            }

            console.error('Resume blocks load failed:', error);
            $area.html('<div class="block"><p>Не вдалося завантажити контент резюме.</p></div>');
            $area.css('opacity', 1);
        }
    }

    function initAll() {
        initSlider();
        initAccordion();
        initTooltips();
        bindFancybox();
    }

    $(document).on('click', '.experience a[href^="#"]', function (event) {
        const hashId = (this.getAttribute('href') || '').replace(/^#/, '');
        if (!screenshotHashes[hashId]) {
            return;
        }

        event.preventDefault();
        openScreenshotGallery(hashId);
    });

    initSlider();
    bindFancybox();

    const initialLang = readInitialLang();
    activateLangTab(initialLang);
    loadBlocks(initialLang);

    $('.tab').on('click', function () {
        const lang = normalizeLang($(this).data('lang'));
        if (lang === getLangFromPath() || (!getLangFromPath() && lang === 'uk')) {
            return;
        }
        saveLang(lang);
        window.location.href = getLangUrl(lang);
    });

    if (typeof startStudioBackground === 'function') {
        startStudioBackground('siteBgCanvas');
    } else if (typeof startShootEffect === 'function') {
        startShootEffect('siteBgCanvas');
    }
    startScrambleEffect();
});
