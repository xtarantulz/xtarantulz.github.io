import fs from 'fs';
import path from 'path';

const root = path.resolve('D:/OSPanel/domains/xcanvaz.local');

const works = [
  {
    id: '001',
    title: 'Новорічний Canvas-фон | xCanvaz Studio',
    desc: 'Новорічний анімований фон на HTML5 Canvas: Санта, сніг, комети та феєрверки. Демо фронтенд-анімації від xCanvaz Studio.',
    kw: 'новорічний фон, Canvas, HTML5, JavaScript, анімація, xCanvaz Studio'
  },
  {
    id: '002',
    title: 'Робот шукає шлях — DFS лабіринт | xCanvaz Studio',
    desc: 'Інтерактивне демо алгоритму DFS: робот шукає шлях у випадковому лабіринті. HTML, CSS, JavaScript — експеримент xCanvaz Studio.',
    kw: 'DFS, pathfinding, алгоритм, лабіринт, JavaScript, xCanvaz Studio'
  },
  {
    id: '003',
    title: 'Салют на Canvas — інтерактивні феєрверки | xCanvaz Studio',
    desc: 'Інтерактивна Canvas-анімація салюту: клікай і запускай феєрверки. HTML5, JavaScript, particle effects від xCanvaz Studio.',
    kw: 'салют, феєрверки, Canvas, HTML5, JavaScript, particles, xCanvaz Studio'
  },
  {
    id: '004',
    title: 'Анімаційні кулі на Canvas | xCanvaz Studio',
    desc: 'Мʼяка Canvas-анімація напівпрозорих куль і градієнтів. Демо фонових ефектів на HTML5/JavaScript від xCanvaz Studio.',
    kw: 'анімаційні кулі, Canvas, HTML5, JavaScript, particles, xCanvaz Studio'
  },
  {
    id: '005',
    title: 'Анімація логотипа частинками | xCanvaz Studio',
    desc: 'Логотип розпадається на частинки й збирається знову на HTML5 Canvas. Particle-анімація від xCanvaz Studio.',
    kw: 'анімація логотипа, particles, Canvas, HTML5, JavaScript, xCanvaz Studio'
  },
  {
    id: '006',
    title: 'Matrix Explosion — цифровий дощ на Canvas | xCanvaz Studio',
    desc: 'Matrix-ефект і вибух частинок на HTML5 Canvas. Фронтенд-демо цифрового дощу від xCanvaz Studio.',
    kw: 'Matrix Explosion, Canvas, HTML5, JavaScript, particles, xCanvaz Studio'
  },
  {
    id: '007',
    title: '3D Сонячна система на Three.js | xCanvaz Studio',
    desc: 'Інтерактивна 3D Сонячна система: WebGL, Three.js, орбіти, планети та супутники. Фронтенд-експеримент xCanvaz Studio.',
    kw: 'Three.js, WebGL, 3D, Сонячна система, JavaScript, xCanvaz Studio'
  },
  {
    id: '008',
    title: 'Неонові стільники на Canvas | xCanvaz Studio',
    desc: 'Інтерактивна неонова гекс-сітка на HTML5 Canvas: хвилі енергії між комірками. Експеримент xCanvaz Studio.',
    kw: 'неонові стільники, hex grid, Canvas, HTML5, JavaScript, xCanvaz Studio'
  },
  {
    id: '009',
    title: 'Електричний лабіринт на Canvas | xCanvaz Studio',
    desc: 'Неоновий електричний лабіринт на Canvas 2D: імпульси енергії, генерація мапи, інтерактив. xCanvaz Studio.',
    kw: 'електричний лабіринт, Canvas, neon, HTML5, JavaScript, xCanvaz Studio'
  }
];

function seoBlock(w) {
  const id = w.id;
  return `  <meta name="author" content="Volodymyr Batrakov · xCanvaz Studio">
  <meta name="robots" content="index, follow">
  <meta name="description" content="${w.desc}">
  <meta name="keywords" content="${w.kw}">
  <title>${w.title}</title>
  <link rel="canonical" href="https://xtarantulz.github.io/works/${id}/?lang=uk">
  <link rel="alternate" hreflang="uk" href="https://xtarantulz.github.io/works/${id}/?lang=uk">
  <link rel="alternate" hreflang="ru" href="https://xtarantulz.github.io/works/${id}/?lang=ru">
  <link rel="alternate" hreflang="en" href="https://xtarantulz.github.io/works/${id}/?lang=en">
  <link rel="alternate" hreflang="x-default" href="https://xtarantulz.github.io/works/${id}/?lang=uk">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="xCanvaz Studio">
  <meta property="og:locale" content="uk_UA">
  <meta property="og:title" content="${w.title}">
  <meta property="og:description" content="${w.desc}">
  <meta property="og:url" content="https://xtarantulz.github.io/works/${id}/?lang=uk">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${w.title}">
  <meta name="twitter:description" content="${w.desc}">`;
}

for (const w of works) {
  const file = path.join(root, 'works', w.id, 'index.html');
  let html = fs.readFileSync(file, 'utf8');

  const replaced = html.replace(
    /<meta name="description"[^>]*>\s*<title>[^<]*<\/title>/,
    seoBlock(w)
  );

  if (replaced === html) {
    console.log('WARN no title/desc match', w.id);
  } else {
    html = replaced;
    console.log('SEO head OK', w.id);
  }

  if (!html.includes('assets/js/seo.js')) {
    html = html.replace(
      '<script src="../../assets/js/layout.js"></script>',
      '<script src="../../assets/js/layout.js"></script>\n<script src="../../assets/js/seo.js"></script>'
    );
    console.log('seo.js added', w.id);
  }

  fs.writeFileSync(file, html, 'utf8');
}
