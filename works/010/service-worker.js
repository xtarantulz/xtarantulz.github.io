
const CACHE_NAME = 'pixel-tanks-v13';

const APP_SHELL = [
    './',
    './index.html',
    './blocks/game.html',

    // Styles
    './css/style.css',
    './css/game-layout.css',
    './css/gamepad.css',
    './css/responsive.css',

    // Main scripts
    './script.js',

    // Game modules
    './modules/bonuses.js',
    './modules/bullets.js',
    './modules/collision.js',
    './modules/config.js',
    './modules/controls.js',
    './modules/effects.js',
    './modules/enemies.js',
    './modules/events.js',
    './modules/explosions.js',
    './modules/game.js',
    './modules/i18n.js',
    './modules/level-generator.js',
    './modules/map.js',
    './modules/player.js',
    './modules/renderer.js',
    './modules/sounds.js',

    // Locales
    './locales/en.json',
    './locales/de.json',
    './locales/es.json',
    './locales/fr.json',
    './locales/it.json',
    './locales/ja.json',
    './locales/pl.json',
    './locales/pt.json',
    './locales/ru.json',
    './locales/uk.json',

    // Sounds
    './sounds/game-over.mp3',
    './sounds/game-start.mp3',
    './sounds/move.mp3',
    './sounds/shoot.mp3',
    './sounds/tank-engine.mp3',

    // PWA
    './pwa/manifest.json',
    './pwa/pwa.js',
    './pwa/pwa.css',
    './pwa/icons/icon192.png',
    './pwa/icons/icon512.png'
];

// Install
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

// Activate
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key =>
                        key.startsWith('pixel-tanks-') &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// Fetch
self.addEventListener('fetch', event => {
    const request = event.request;

    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);
    const appScope = new URL(self.registration.scope);

    // Only handle requests from this application
    if (
        url.origin !== self.location.origin ||
        !url.pathname.startsWith(appScope.pathname)
    ) {
        return;
    }

    // Ignore Chrome extension
    if (url.pathname.includes('/extension/')) {
        return;
    }

    // Navigation: network first, cache fallback
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then(response => {
                    if (response.ok) {
                        const copy = response.clone();
                        const indexUrl = new URL(
                            './index.html',
                            self.registration.scope
                        ).href;

                        caches.open(CACHE_NAME)
                            .then(cache => cache.put(indexUrl, copy));
                    }

                    return response;
                })
                .catch(async () => {
                    const indexUrl = new URL(
                        './index.html',
                        self.registration.scope
                    ).href;

                    const cached = await caches.match(indexUrl);

                    if (cached) {
                        return cached;
                    }

                    return new Response('Offline', {
                        status: 503,
                        statusText: 'Service Unavailable'
                    });
                })
        );

        return;
    }

    // Static resources: cache first
    event.respondWith(
        caches.match(request)
            .then(cached => {
                if (cached) {
                    return cached;
                }

                return fetch(request).then(response => {
                    if (
                        response.ok &&
                        response.type === 'basic'
                    ) {
                        const copy = response.clone();

                        caches.open(CACHE_NAME)
                            .then(cache => cache.put(request, copy));
                    }

                    return response;
                });
            })
    );
});
