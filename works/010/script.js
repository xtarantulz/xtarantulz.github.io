import { initGame } from './modules/game.js';
import { initI18n } from './modules/i18n.js';

// PWA Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
        .catch(error => {
          console.error('Service Worker registration failed:', error);
        });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const gameRoot = document.getElementById('game-root');

  if (!gameRoot) {
    console.error('Game root not found.');
    return;
  }

  try {
    // Загрузка общей HTML-разметки
    const response = await fetch('./blocks/game.html');

    if (!response.ok) {
      throw new Error('Failed to load blocks/game.html');
    }

    gameRoot.outerHTML = await response.text();

    // Инициализация локализации
    await initI18n();

    // Поиск элементов игры
    const canvas = document.getElementById('game');
    const startButton = document.getElementById('start-button');
    const touchPauseButton = document.getElementById('touch-pause');
    const exitButton = document.getElementById('exit-button');

    if (!canvas || !startButton) {
      console.error('Game elements not found.');
      return;
    }

    // Синхронизация высоты окна
    const syncViewportHeight = () => {
      document.documentElement.style.setProperty(
          '--app-height',
          `${window.innerHeight}px`
      );
    };

    syncViewportHeight();

    window.addEventListener('resize', syncViewportHeight);
    document.addEventListener('fullscreenchange', syncViewportHeight);

    // Принудительный поворот в альбомный режим на мобильных и планшетах
    const lockLandscapeOnMobile = async () => {
      const isTouchDevice =
          window.matchMedia('(pointer: coarse)').matches ||
          'ontouchstart' in window;

      if (!isTouchDevice) return;

      try {
        if (
            !document.fullscreenElement &&
            document.documentElement.requestFullscreen
        ) {
          await document.documentElement.requestFullscreen();
        }

        if (screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock('landscape');
        }
      } catch (err) {
        // Игнорируем, если браузер или устройство запрещает программный поворот
      }
    };

    // Срабатывает при первом касании экрана или нажатии СТАРТ на геймпаде
    document.addEventListener('pointerdown', lockLandscapeOnMobile, {
      once: true
    });

    if (touchPauseButton) {
      touchPauseButton.addEventListener('click', lockLandscapeOnMobile, {
        once: true
      });
    }

    // Инициализация игры
    initGame({
      canvas,
      startButton
    });

  } catch (error) {
    console.error('Game initialization error:', error);
  }
});
