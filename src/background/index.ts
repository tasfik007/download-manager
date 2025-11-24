// Background script now acts as a proxy or simple event handler
// Most logic is moved to the server, but we might keep some messaging for the popup

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'ADD_DOWNLOAD') {
        fetch(`${import.meta.env.VITE_API_URL}/api/downloads`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: message.url })
        })
            .then(res => res.json())
            .then(data => sendResponse(data))
            .catch(err => sendResponse({ success: false, error: err.message }));
        return true;
    }

    if (message.type === 'PAUSE_DOWNLOAD' || message.type === 'RESUME_DOWNLOAD' || message.type === 'CANCEL_DOWNLOAD') {
        const action = message.type.split('_')[0].toLowerCase();
        fetch(`${import.meta.env.VITE_API_URL}/api/downloads/${message.id}/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action })
        })
            .then(res => res.json())
            .then(data => sendResponse(data))
            .catch(err => sendResponse({ success: false, error: err.message }));
        return true;
    }
});
