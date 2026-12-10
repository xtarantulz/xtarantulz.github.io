const sliderIntervals = new Set();

function initSlider() {
    sliderIntervals.forEach(id => clearInterval(id));
    sliderIntervals.clear();

    // Only the header photo slider — not portfolio project sliders
    $('.resume-header .slider').each(function () {
        const slider = $(this);
        const slides = slider.find('img');
        if (slides.length === 0) return;

        let index = 0;
        let animating = false;

        slides.stop(true, true).hide().removeClass('active').eq(0).show().addClass('active');

        function showSlide(i) {
            if (animating || i === index) return;
            animating = true;
            const previous = index;
            slides.eq(previous).fadeOut(500);
            slides.eq(i).fadeIn(500, function () { animating = false; });
            slides.eq(previous).removeClass('active');
            slides.eq(i).addClass('active');
            index = i;
        }

        slider.find('.next, .prev').off('click');
        slider.off('mouseenter mouseleave');

        slider.find('.next').on('click', function () {
            showSlide((index + 1) % slides.length);
        });
        slider.find('.prev').on('click', function () {
            showSlide((index - 1 + slides.length) % slides.length);
        });

        function startAutoplay() {
            const interval = setInterval(function () {
                showSlide((index + 1) % slides.length);
            }, 5000);
            sliderIntervals.add(interval);
            slider.data('sliderInterval', interval);
        }

        startAutoplay();

        slider.on('mouseenter', function () {
            const interval = slider.data('sliderInterval');
            clearInterval(interval);
            sliderIntervals.delete(interval);
        });
        slider.on('mouseleave', startAutoplay);
    });
}