
chrome.action.onClicked.addListener(() => {
    chrome.windows.create({
        url: chrome.runtime.getURL("index.html"),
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
chrome.runtime.onMessage.addListener((message) => {
    if (message.action !== "toggle_fullscreen") return;
    if (typeof message.windowId !== "number") return;

    chrome.windows.get(message.windowId, (win) => {
        if (chrome.runtime.lastError) return;

        if (win?.state === "fullscreen") {
            chrome.windows.update(message.windowId, {
                state: "maximized"
            });
        }
    });
});
