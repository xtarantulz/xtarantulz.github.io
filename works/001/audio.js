document.addEventListener('DOMContentLoaded', function () {
    const backgroundMusic = document.getElementById('backgroundMusic');
    const musicButton = document.getElementById('musicButton');
    const i18n = window.WorkPageI18n;

    if (!backgroundMusic) {
        console.warn('backgroundMusic element not found');
        return;
    }

    backgroundMusic.volume = 0.4;

    function label(playing) {
        if (!i18n) {
            return playing ? '❚❚ Вимкнути музику' : '▶ Увімкнути музику';
        }
        return playing ? i18n.t('musicOff') : i18n.t('musicOn');
    }

    function syncButton() {
        if (!musicButton) return;
        musicButton.textContent = label(!backgroundMusic.paused);
    }

    if (musicButton) {
        const ready = i18n && i18n.ready ? i18n.ready : Promise.resolve();
        ready.then(syncButton);

        if (i18n && i18n.onChange) {
            i18n.onChange(syncButton);
        }

        musicButton.addEventListener('click', async function () {
            try {
                if (backgroundMusic.paused) {
                    await backgroundMusic.play();
                } else {
                    backgroundMusic.pause();
                }
                syncButton();
            } catch (error) {
                console.error('Playback error:', error);
            }
        });
    }

    backgroundMusic.addEventListener('error', function () {
        console.error('MP3 load error:', backgroundMusic.error);
    });

    backgroundMusic.addEventListener('ended', syncButton);
});
