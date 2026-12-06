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
    const exitConfirmButton = document.getElementById('exit-confirm');

    if (!canvas || !startButton) {
      console.error('Game elements not found.');
      return;
    }

    // Сохранение и возврат шапки и футера (подгруженных через AJAX)
    let savedHeader = null;
    let savedFooter = null;
    const headerPlaceholder = document.createComment('site-header-placeholder');
    const footerPlaceholder = document.createComment('site-footer-placeholder');

    const hideHeaderAndFooter = () => {
      const header = document.querySelector('#site-header, #siteHeader, .site-header');
      const footer = document.querySelector('#site-footer, #siteFooter, .site-footer');

      if (header && header.parentNode) {
        savedHeader = header;
        header.parentNode.replaceChild(headerPlaceholder, header);
      }

      if (footer && footer.parentNode) {
        savedFooter = footer;
        footer.parentNode.replaceChild(footerPlaceholder, footer);
      }
    };

    const restoreHeaderAndFooter = () => {
      if (savedHeader && headerPlaceholder.parentNode) {
        headerPlaceholder.parentNode.replaceChild(savedHeader, headerPlaceholder);
        savedHeader = null;
      }

      if (savedFooter && footerPlaceholder.parentNode) {
        footerPlaceholder.parentNode.replaceChild(savedFooter, footerPlaceholder);
        savedFooter = null;
      }
    };

    startButton.addEventListener('click', hideHeaderAndFooter);
    touchPauseButton?.addEventListener('click', hideHeaderAndFooter);
    exitButton?.addEventListener('click', restoreHeaderAndFooter);
    exitConfirmButton?.addEventListener('click', restoreHeaderAndFooter);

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
