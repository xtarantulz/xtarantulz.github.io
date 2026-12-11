(function () {
    const startYear = 2010;
    const currentYear = new Date().getFullYear();
    const range = startYear + ' \u2013 ' + currentYear;

    document.querySelectorAll('[data-year-range]').forEach((el) => {
        el.textContent = range;
    });

    document.querySelectorAll('[data-year-now]').forEach((el) => {
        el.textContent = String(currentYear);
    });
})();
