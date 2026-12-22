# GEMINI.md — Карта проекта xCanvaz Studio

**xCanvaz Studio** — персональная коллекция фронтенд-работ, Canvas/WebGL-экспериментов, браузерных игр и резюме **Володимира Батракова (`xtarantulz`)**.
Продакшн: `https://xtarantulz.github.io/` (локально: `d:\OSPanel\domains\xcanvaz.local`).

## Стек и архитектура
- **Тип проекта:** статический мультиязычный сайт без сборщика (Vanilla HTML5 / CSS3 / ES-модули и скрипты).
- **Языки интерфейса:** `uk` (по умолчанию), `ru`, `en`.
- **Точка входа:** [index.html](file:///d:/OSPanel/domains/xcanvaz.local/index.html) — главная страница каталога работ.
- **Локальные библиотеки:** jQuery (`assets/libs/jquery`), а также Fancybox, Font Awesome, Tippy в разделе резюме (`resume/libs/`).

## Структура директорий

### Корень
- `index.html` — главная страница (каталог работ, баннер резюме, блок доната, фильтры).
- `partials/` — переиспользуемые HTML-фрагменты (`header.html`, `footer.html`), подгружаемые через `assets/js/layout.js`.
- `sitemap.xml`, `robots.txt`, `favicon.*`, `apple-touch-icon.png`, `google*.html` — SEO и иконки.

### `assets/` — общие ресурсы главной и страниц работ
- `assets/css/` — `layout.css` (сетка, шапка/подвал), `style.css` (основные стили).
- `assets/js/`:
  - `app.js` — загрузка и рендер каталога работ и фильтров категорий.
  - `layout.js` — подгрузка `partials/header.html` и `partials/footer.html`.
  - `i18n.js` — переключение языков (`uk`, `ru`, `en`) на главной.
  - `work-page-i18n.js` — локализация на страницах отдельных работ.
  - `background.js` — анимированный Canvas-фон (`#siteBgCanvas`).
  - `seo.js` — динамическое обновление SEO-метаданных.
- `assets/icons/` — иконки приложения (PNG).
- `assets/libs/jquery/` — локальный jQuery.

### `data/` — данные и переводы
- `data/works.json` — список всех работ каталога (ID, названия, описания, категории, ссылки).
- `data/categories.json` — категории для фильтрации в каталоге.
- `data/i18n/` — словари интерфейса (`uk.json`, `ru.json`, `en.json`).

### `works/` — отдельные проекты (`001` – `013`)
Каждая папка (`works/001/` … `works/013/`) — самостоятельное демо, игра или Canvas/Three.js-эксперимент со своим `index.html` и локальными ресурсами (`css/`, `assets/`, `sounds/` и т.д.).

### `resume/` — раздел резюме и портфолио
- `resume/index.html` — основная страница резюме.
- `resume/blocks/{uk,ru,en}/` — локализованные HTML-блоки резюме.
- `resume/css/`, `resume/js/` — стили и скрипты резюме.
- `resume/portfolio/`, `resume/img/portfolio/` — портфолио и скриншоты проектов.
- `resume/pdf/`, `resume/files/pdf/` — PDF-версия и стили печати.
- `resume/libs/` — `jquery`, `fancybox`, `font-awesome`, `tippy`, `fonts`.

### `scripts/` — служебные скрипты
- `scripts/patch-works-seo.mjs` — Node.js-скрипт (ESM) для пакетного обновления SEO-метатегов на страницах в `works/`.

## Основные сценарии работы
- **Добавление новой работы:** создать папку `works/0XX/` с `index.html`, добавить запись в `data/works.json`, при необходимости обновить `sitemap.xml` и прогнать `scripts/patch-works-seo.mjs`.
- **Локальный запуск:** открывается через локальный веб-сервер (OSPanel / Live Server), так как `fetch()` для `partials/` и `data/*.json` требует HTTP-протокола.
