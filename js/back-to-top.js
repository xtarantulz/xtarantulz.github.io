(function () {
    const labels = {
        uk: 'Нагору',
        ru: 'Наверх',
        en: 'Back to top'
    };

    function currentLang() {
        const activeTab = document.querySelector('.tab.active[data-lang]');
        if (activeTab) {
            return activeTab.getAttribute('data-lang') || 'uk';
        }

        const path = window.location.pathname || '';
        if (path.includes('ru.html')) {
            return 'ru';
        }
        if (path.includes('en.html')) {
            return 'en';
        }
        return 'uk';
    }

    function createButton() {
        let btn = document.getElementById('backToTop');
        if (btn) {
            return btn;
        }

        btn = document.createElement('button');
        btn.id = 'backToTop';
        btn.type = 'button';
        btn.className = 'back-to-top';
        btn.innerHTML = '<span class="back-to-top-icon" aria-hidden="true">↑</span><span class="back-to-top-label"></span>';
        document.body.appendChild(btn);

        btn.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        return btn;
    }

    function updateLabel(btn) {
        const lang = currentLang();
        const label = labels[lang] || labels.uk;
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        const text = btn.querySelector('.back-to-top-label');
        if (text) {
            text.textContent = label;
        }
    }

    function updateVisibility(btn) {
        btn.classList.toggle('is-visible', window.scrollY > 400);
    }

    const btn = createButton();
    updateLabel(btn);
    updateVisibility(btn);

    window.addEventListener('scroll', function () {
        updateVisibility(btn);
    }, { passive: true });

    document.addEventListener('click', function (event) {
        if (event.target.closest('.tab[data-lang]')) {
            setTimeout(function () {
                updateLabel(btn);
            }, 0);
        }
    });
})();
