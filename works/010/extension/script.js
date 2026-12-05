
import { initGame } from './modules/game.js';

document.addEventListener('DOMContentLoaded', () => {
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
});
