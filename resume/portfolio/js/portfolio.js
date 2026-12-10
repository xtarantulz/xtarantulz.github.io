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

function initPortfolioFeatures() {
    if (typeof Fancybox !== 'undefined') {
        Fancybox.bind('[data-fancybox]', {});
    }

    document.querySelectorAll('.portfolio-slider').forEach((slider) => {
        const images = slider.querySelectorAll('a[data-fancybox]');
        const prevBtn = slider.querySelector('.prev');
        const nextBtn = slider.querySelector('.next');
        let currentIndex = 0;

        function showImage(index) {
            images.forEach((img, i) => {
                img.style.display = i === index ? 'block' : 'none';
            });
        }

        showImage(currentIndex);

        if (prevBtn && nextBtn && images.length > 0) {
            nextBtn.addEventListener('click', (e) => {
                e.preventDefault();
                currentIndex = (currentIndex + 1) % images.length;
                showImage(currentIndex);
            });

            prevBtn.addEventListener('click', (e) => {
                e.preventDefault();
                currentIndex = (currentIndex - 1 + images.length) % images.length;
                showImage(currentIndex);
            });
        }
    });
}
