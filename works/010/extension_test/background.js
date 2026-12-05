chrome.action.onClicked.addListener(() => {
    chrome.windows.create({
        url: "http://xcanvaz.local/works/010/?preview=1",
        type: "popup",
        state: "maximized"
    }, (newWindow) => {
        if (!newWindow || !newWindow.id) return;

        const windowId = newWindow.id;

        setTimeout(() => {
            chrome.windows.update(windowId, {
                state: "fullscreen"
            });
        }, 300);
    });
});

// Выход из полноэкранного режима
chrome.runtime.onMessage.addListener((message, sender) => {
    if (message.action !== "toggle_fullscreen") return;

    const windowId = sender.tab?.windowId;

    if (windowId === undefined) return;

    chrome.windows.get(windowId, (win) => {
        if (chrome.runtime.lastError) return;

        if (win?.state === "fullscreen") {
            chrome.windows.update(windowId, {
                state: "maximized"
            });
        }
    });
});
