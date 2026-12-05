
import { initGame } from './modules/game.js';

document.addEventListener('DOMContentLoaded', async () => {
  const gameRoot = document.getElementById('game-root');

  if (!gameRoot) {
    console.error('Не знайдено контейнер гри.');
    return;
  }

  try {
    // Загрузка общей HTML-разметки
    const response = await fetch('./blocks/game.html');

    if (!response.ok) {
      throw new Error('Не вдалося завантажити blocks/game.html');
    }

    gameRoot.outerHTML = await response.text();

    // Поиск элементов игры
    const canvas = document.getElementById('game');
    const startButton = document.getElementById('start-button');
    const exitButton = document.getElementById('exit-button');

    if (!canvas || !startButton) {
      console.error('Не вдалося знайти елементи гри.');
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

    // Выход из игры
    if (exitButton) {
      exitButton.addEventListener('click', () => {
        window.close();
      });
    }

    // Инициализация игры
    initGame({
      canvas,
      startButton
    });

  } catch (error) {
    console.error('Ошибка загрузки игры:', error);
  }
});
