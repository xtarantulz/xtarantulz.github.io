
import { initGame } from './modules/game.js';
import { initI18n } from './modules/i18n.js';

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

    // Инициализация игры
    initGame({
      canvas,
      startButton
    });

  } catch (error) {
    console.error('Game initialization error:', error);
  }
});
