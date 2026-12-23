# xTaRaNTuLz — Резюме и портфолио

Персональный сайт-резюме и портфолио (отделён от студии `xCanvaz Studio`).
Локально: `D:\OSPanel\domains\xtarantulz.local`
Продакшн: `https://xtarantulz.github.io/`

## Правило разделения
Этот проект содержит **только** резюме и портфолио, распакованные в корень репозитория. Каталог студии и игры вынесены в отдельный проект (`xcanvaz-studio.local`).

## Стек
- Статический HTML / CSS / JavaScript (без сборщика).
- Локализация: `uk`, `ru`, `en`.
- Локальные библиотеки (`libs/`): jQuery, Fancybox, Font Awesome, Tippy, шрифты.

## Структура
- `index.html` — главная страница резюме.
- `blocks/{uk,ru,en}/` — локализованные HTML-блоки разделов (`about`, `experience`, `portfolio`, `skills`, `download` и др.).
- `css/` — `style.css`, `mobile.css`.
- `js/` — `main.js`, `accordion.js`, `back-to-top.js`, `background.js`, `canvas.js`, `footer-years.js`, `slider.js`.
- `portfolio/` — отдельные HTML-страницы портфолио (`en.html`, `ru.html`, `ua.html`).
- `pdf/` — печатные HTML-версии резюме (`en.html`, `ru.html`, `ua.html`).
- `files/` — файлы для скачивания (PDF и др.).
- `img/` — изображения, фото и скриншоты проектов портфолио.
- `libs/` — сторонние фронтенд-библиотеки.
- `assets/` — общие ресурсы (`icons/` для фавиконок, `js/background.js`).
- `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` — иконки сайта.
- `google*.html`, `robots.txt`, `sitemap.xml` — верификация Google Search Console и SEO.

## Заметки
- Ссылки на работы в `blocks/{en,ru,uk}/portfolio.html` указывают на продакшн-домен студии `https://xcanv.com/works/`.
