
document.addEventListener('DOMContentLoaded', () => {
    // Проверка режима установленного приложения
    const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.navigator.standalone === true;

    if (isStandalone) {
        return;
    }

    // Создание кнопки установки
    const installButton = document.createElement('button');

    installButton.id = 'pwa-install-button';
    installButton.className = 'pwa-install-button';
    installButton.type = 'button';
    installButton.textContent = 'ВСТАНОВИТИ ГРУ';
    installButton.hidden = true;

    document.body.appendChild(installButton);

    let deferredInstallPrompt = null;

    // Браузер сообщил о возможности установки
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();

        deferredInstallPrompt = event;
        installButton.hidden = false;
    });

    // Установка приложения
    installButton.addEventListener('click', async () => {
        if (!deferredInstallPrompt) {
            return;
        }

        installButton.disabled = true;

        try {
            await deferredInstallPrompt.prompt();

            const { outcome } = await deferredInstallPrompt.userChoice;

            if (outcome === 'accepted') {
                installButton.hidden = true;
            }
        } catch (error) {
            console.error('PWA installation error:', error);
        } finally {
            deferredInstallPrompt = null;
            installButton.disabled = false;
        }
    });

    // Приложение установлено
    window.addEventListener('appinstalled', () => {
        installButton.remove();
        deferredInstallPrompt = null;
    });
});
