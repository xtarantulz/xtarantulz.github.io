document.addEventListener('DOMContentLoaded', function () {
    const portfolioContainer = document.getElementById('portfolio-container');
    if (!portfolioContainer) {
        return;
    }

    const path = window.location.pathname;
    let lang = 'uk';

    if (path.includes('ru.html')) {
        lang = 'ru';
    } else if (path.includes('en.html')) {
        lang = 'en';
    }

    fetch(`../blocks/${lang}/portfolio.html`, { cache: 'no-store' })
        .then((response) => {
            if (!response.ok) {
                throw new Error('Не вдалося завантажити файл портфоліо');
            }
            return response.text();
        })
        .then((html) => {
            const fixedHtml = html
                .replace(/src="img\//g, 'src="../img/')
                .replace(/href="img\//g, 'href="../img/');

            portfolioContainer.innerHTML = fixedHtml;

            portfolioContainer.querySelectorAll('img').forEach((img) => {
                if (!img.hasAttribute('loading')) {
                    img.setAttribute('loading', 'lazy');
                }
                if (!img.hasAttribute('decoding')) {
                    img.setAttribute('decoding', 'async');
                }
            });

            initPortfolioFeatures();

            if (typeof startShootEffect === 'function') {
                startShootEffect();
            }
        })
        .catch((error) => {
            console.error('Помилка:', error);
            portfolioContainer.innerHTML = '<p>Помилка завантаження портфоліо.</p>';
        });
});

function enhancePortfolioSlider(slider) {
    const links = Array.from(slider.querySelectorAll('a[data-fancybox]'));
    if (!links.length) {
        return;
    }

    const prevBtn = slider.querySelector('.prev');
    const nextBtn = slider.querySelector('.next');

    const stage = document.createElement('div');
    stage.className = 'portfolio-stage';

    const thumbs = document.createElement('div');
    thumbs.className = 'portfolio-thumbs';
    thumbs.setAttribute('role', 'list');

    links.forEach((link, index) => {
        stage.appendChild(link);

        if (links.length < 2) {
            return;
        }

        const sourceImg = link.querySelector('img');
        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = 'portfolio-thumb' + (index === 0 ? ' active' : '');
        thumb.setAttribute('role', 'listitem');
        thumb.setAttribute('aria-label', 'Screenshot ' + (index + 1));

        if (sourceImg) {
            const thumbImg = document.createElement('img');
            thumbImg.src = sourceImg.currentSrc || sourceImg.getAttribute('src') || '';
            thumbImg.alt = '';
            thumbImg.loading = 'lazy';
            thumbImg.decoding = 'async';
            thumb.appendChild(thumbImg);
        }

        thumb.addEventListener('click', function () {
            showImage(index);
        });

        thumbs.appendChild(thumb);
    });

    if (prevBtn) {
        stage.appendChild(prevBtn);
    }
    if (nextBtn) {
        stage.appendChild(nextBtn);
    }

    slider.innerHTML = '';
    slider.appendChild(stage);

    if (links.length > 1) {
        slider.appendChild(thumbs);
    } else {
        slider.classList.add('no-thumbs');
    }

    let currentIndex = 0;
    const thumbButtons = Array.from(thumbs.querySelectorAll('.portfolio-thumb'));

    function showImage(index) {
        currentIndex = (index + links.length) % links.length;

        links.forEach((link, i) => {
            link.classList.toggle('is-active', i === currentIndex);
            link.style.display = i === currentIndex ? 'block' : 'none';
        });

        thumbButtons.forEach((thumb, i) => {
            thumb.classList.toggle('active', i === currentIndex);
        });

        const activeThumb = thumbButtons[currentIndex];
        if (activeThumb && typeof activeThumb.scrollIntoView === 'function') {
            activeThumb.scrollIntoView({
                behavior: 'smooth',
                inline: 'nearest',
                block: 'nearest'
            });
        }
    }

    showImage(0);

    if (prevBtn && nextBtn && links.length > 1) {
        nextBtn.addEventListener('click', function (event) {
            event.preventDefault();
            event.stopPropagation();
            showImage(currentIndex + 1);
        });

        prevBtn.addEventListener('click', function (event) {
            event.preventDefault();
            event.stopPropagation();
            showImage(currentIndex - 1);
        });
    } else if (prevBtn && nextBtn) {
        prevBtn.style.display = 'none';
        nextBtn.style.display = 'none';
    }
}

function initPortfolioFeatures() {
    document.querySelectorAll('.portfolio-slider').forEach(enhancePortfolioSlider);

    if (typeof Fancybox !== 'undefined') {
        Fancybox.bind('[data-fancybox]', {});
    }
}
