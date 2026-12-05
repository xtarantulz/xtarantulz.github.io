document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        chrome.runtime.sendMessage({
            action: "toggle_fullscreen"
        });
    }
});
