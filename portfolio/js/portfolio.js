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

    try {
        localStorage.setItem('resumeLang', lang);
    } catch (error) {
        // ignore storage errors
    }

    const backBtn = document.querySelector('.back-btn');
    if (backBtn) {
        const backHref = lang === 'uk' ? '../' : `../${lang}/`;
        backBtn.setAttribute('href', backHref);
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

            if (typeof startStudioBackground === 'function') {
                startStudioBackground('siteBgCanvas');
            } else if (typeof startShootEffect === 'function') {
                startShootEffect('siteBgCanvas');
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
        const href = link.getAttribute('href') || '';
        const isVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(href)
            || (link.getAttribute('data-type') || '').toLowerCase() === 'html5video';

        if (isVideo) {
            link.classList.add('is-video');
            let video = link.querySelector('video');
            if (!video) {
                const poster = link.querySelector('img');
                video = document.createElement('video');
                video.src = href;
                video.controls = true;
                video.playsInline = true;
                video.preload = 'metadata';
                video.muted = true;
                if (poster) {
                    video.poster = poster.currentSrc || poster.getAttribute('src') || '';
                    poster.style.display = 'none';
                }
                link.insertBefore(video, link.firstChild);
            }

            link.addEventListener('click', function (event) {
                if (event.target.closest('video')) {
                    event.preventDefault();
                    event.stopPropagation();
                }
            });
        }

        stage.appendChild(link);

        if (links.length < 2) {
            return;
        }

        const sourceImg = link.querySelector('img');
        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = 'portfolio-thumb' + (index === 0 ? ' active' : '') + (isVideo ? ' is-video' : '');
        thumb.setAttribute('role', 'listitem');
        thumb.setAttribute('aria-label', isVideo ? 'Gameplay video' : ('Screenshot ' + (index + 1)));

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

    function scrollActiveThumbIntoStrip() {
        const activeThumb = thumbButtons[currentIndex];
        if (!activeThumb || !thumbs || links.length <= 1) {
            return;
        }

        const left = activeThumb.offsetLeft;
        const right = left + activeThumb.offsetWidth;
        const viewLeft = thumbs.scrollLeft;
        const viewRight = viewLeft + thumbs.clientWidth;
        let nextLeft = viewLeft;

        if (left < viewLeft) {
            nextLeft = left;
        } else if (right > viewRight) {
            nextLeft = right - thumbs.clientWidth;
        } else {
            return;
        }

        thumbs.scrollTo({
            left: Math.max(0, nextLeft),
            behavior: 'smooth'
        });
    }

    function showImage(index, options) {
        const shouldScrollThumb = !options || options.scrollThumb !== false;
        currentIndex = (index + links.length) % links.length;

        links.forEach((link, i) => {
            const active = i === currentIndex;
            link.classList.toggle('is-active', active);
            link.style.display = active ? 'block' : 'none';

            const video = link.querySelector('video');
            if (!video) {
                return;
            }

            if (active) {
                video.play().catch(() => {});
            } else {
                video.pause();
            }
        });

        thumbButtons.forEach((thumb, i) => {
            thumb.classList.toggle('active', i === currentIndex);
        });

        if (shouldScrollThumb) {
            scrollActiveThumbIntoStrip();
        }
    }

    showImage(0, { scrollThumb: false });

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
