$(function () {
  const i18n = window.XCanvazI18n;
  const $grid = $('#worksGrid');
  const $category = $('#categoryFilter');
  const $tags = $('#tagList');
  const $catalogInfo = $('#catalogInfo');
  const $emptyState = $('#emptyState');
  const $worksCount = $('#worksCount');

  let works = [];
  let categories = [];
  let activeTag = '';
  let dataReady = false;

  function lang() {
    return i18n ? i18n.getLang() : 'uk';
  }

  function t(key, vars) {
    return i18n ? i18n.t(key, vars) : key;
  }

  function localized(value) {
    return i18n ? i18n.localized(value, lang()) : (
      typeof value === 'string' ? value : (value && (value.uk || value.en || '')) || ''
    );
  }

  function boot() {
    const start = i18n ? i18n.init() : Promise.resolve();

    start.then(function () {
      $.getJSON('data/works.json')
          .done(function (worksData) {
            works = (Array.isArray(worksData) ? worksData : []).sort((a, b) => {
              const dateDiff = new Date(b.addedAt || 0) - new Date(a.addedAt || 0);
              if (dateDiff !== 0) return dateDiff;
              return String(b.id).localeCompare(String(a.id), undefined, { numeric: true });
            });

            $.getJSON('data/categories.json')
                .done(function (categoriesData) {
                  categories = Array.isArray(categoriesData)
                      ? categoriesData
                      : [];

                  dataReady = true;
                  buildFilters();
                  renderWorks();
                })
                .fail(function (xhr, status, error) {
                  showLoadError('categories.json', xhr, status, error);
                });
          })
          .fail(function (xhr, status, error) {
            showLoadError('works.json', xhr, status, error);
          });
    });
  }

  function showLoadError(file, xhr, status, error) {
    console.error('Load error:', file, {
      status: status,
      error: error,
      response: xhr.responseText
    });

    $catalogInfo.text(t('catalog.loadError', { file: file }));
    $emptyState.prop('hidden', false);
    $emptyState.find('strong').text(t('catalog.loadErrorTitle'));
  }

  function formatDate(date) {
    if (!date) return '';

    const [year, month, day] = date.split('-');
    return `${day}.${month}.${year}`;
  }

  function buildFilters() {
    const currentCategory = $category.val() || '';

    $category.find('option:not([value=""])').remove();
    $category.find('option[value=""]').text(t('catalog.allCategories'));

    categories.forEach(category => {
      $('<option>')
          .val(category.id)
          .text(localized(category.title))
          .appendTo($category);
    });

    if (currentCategory) {
      $category.val(currentCategory);
    }

    const allTags = [
      ...new Set(works.flatMap(work => work.tags || []))
    ].sort((a, b) => a.localeCompare(b, lang()));

    const previousTag = activeTag;
    $tags.empty();

    allTags.forEach(tag => {
      $('<button>', {
        type: 'button',
        class: 'tag-filter' + (tag === previousTag ? ' active' : ''),
        text: tag,
        'data-tag': tag
      }).appendTo($tags);
    });
  }

  function renderWorks() {
    if (!dataReady) return;

    const categoryId = $category.val();

    const filtered = works.filter(work => {
      return (!categoryId || work.categoryId === categoryId)
          && (!activeTag || (work.tags || []).includes(activeTag));
    });

    $grid.empty();

    $catalogInfo.text(
        t('catalog.shown', {
          shown: filtered.length,
          total: works.length
        })
    );

    $worksCount.text(String(works.length).padStart(2, '0'));
    $emptyState.prop('hidden', filtered.length > 0);

    filtered.forEach(work => {
      const category = categories.find(
          item => item.id === work.categoryId
      );

      const title = localized(work.title) || t('catalog.untitled');

      const $card = $('<a>', {
        class: 'work-card',
        href: work.url || `works/${work.id}/`,
        'aria-label': t('catalog.openWork', { title: title })
      });

      const $preview = $('<div>', {
        class: 'work-preview'
      });

      if (work.previewImage) {
        const $img = $('<img>', {
          src: work.previewImage,
          alt: t('catalog.preview', { title: title }),
          loading: 'lazy',
          css: {
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block'
          }
        });
        $img.appendTo($preview);
      } else {
        const workUrl = work.url || `works/${work.id}/`;
        const previewUrl = new URL(workUrl, window.location.href);
        previewUrl.searchParams.set('preview', '1');
        previewUrl.searchParams.set('lang', lang());

        const $iframe = $('<iframe>', {
          src: previewUrl.href,
          title: t('catalog.preview', { title: title }),
          loading: 'lazy',
          tabindex: '-1'
        });

        $iframe.on('load', function () {
          $(this).addClass('loaded');
        });

        $iframe.appendTo($preview);
      }

      const $content = $('<div>', {
        class: 'work-content'
      });

      const $line = $('<div>', {
        class: 'work-topline'
      });

      $('<span>', {
        class: 'work-category',
        text: category ? localized(category.title) : t('catalog.noCategory')
      }).appendTo($line);

      $('<span>', {
        class: 'work-id',
        text: '#' + work.id
      }).appendTo($line);

      $('<div>', {
        class: 'work-title',
        text: title
      }).appendTo($content);

      if (work.addedAt) {
        $('<div>', {
          class: 'work-date',
          text: t('catalog.added', { date: formatDate(work.addedAt) })
        }).appendTo($content);
      }

      const $workTags = $('<div>', {
        class: 'work-tags'
      });

      (work.tags || []).forEach(tag => {
        $('<span>', {
          class: 'work-tag',
          text: tag
        }).appendTo($workTags);
      });

      $content.append($line, $workTags);
      $card.append($preview, $content);
      $grid.append($card);
    });
  }

  $category.on('change', renderWorks);

  $tags.on('click', '.tag-filter', function () {
    const clicked = $(this).data('tag');

    activeTag = activeTag === clicked ? '' : clicked;

    $tags.find('.tag-filter').removeClass('active');

    if (activeTag) {
      $(this).addClass('active');
    }

    renderWorks();
  });

  document.addEventListener('studio:langchange', function () {
    if (!dataReady) return;
    buildFilters();
    renderWorks();
  });

  boot();
});
