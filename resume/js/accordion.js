function initAccordion() {
    const $headers = $('.block h2');
    const $contents = $('.block .content');

    // Keep currently active section if set by loader; otherwise open first content block with body.
    if (!$headers.filter('.active').length) {
        $contents.hide();
        const $first = $contents.first();
        $first.show();
        $first.prev('h2').addClass('active');
    } else {
        $contents.each(function () {
            const $content = $(this);
            const isActive = $content.prev('h2').hasClass('active');
            $content.toggle(isActive);
        });
    }

    $headers.off('click').on('click', function () {
        const $header = $(this);
        const $content = $header.next('.content');

        $contents.not($content).slideUp(300).prev('h2').removeClass('active');
        $content.slideToggle(300);
        $header.toggleClass('active');
    });
}
