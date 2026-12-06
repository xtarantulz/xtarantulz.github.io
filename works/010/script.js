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

    if (!canvas || !startButton) {
      console.error('Game elements not found.');
      return;
    }

    // Удаление шапки и футера при старте игры
    const removeHeaderAndFooter = () => {
      document.querySelector('#site-header, #siteHeader, .site-header')?.remove();
      document.querySelector('#site-footer, #siteFooter, .site-footer')?.remove();
    };

    startButton.addEventListener('click', removeHeaderAndFooter, { once: true });
    touchPauseButton?.addEventListener('click', removeHeaderAndFooter, { once: true });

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

    // Инициализация игры
    initGame({
      canvas,
      startButton
    });

  } catch (error) {
    console.error('Game initialization error:', error);
  }
});
