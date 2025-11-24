import React, { useState } from 'react';

export const AddDownload: React.FC = () => {
    const [url, setUrl] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!url) return;

        chrome.runtime.sendMessage({ type: 'ADD_DOWNLOAD', url }, (response: any) => {
            console.log('AddDownload response:', response);
            if (chrome.runtime.lastError) {
                console.error('Runtime error:', chrome.runtime.lastError);
                alert('Error: ' + chrome.runtime.lastError.message);
                return;
            }
            if (response && response.success) {
                setUrl('');
            } else {
                alert('Failed to start download: ' + (response?.error || 'Unknown error'));
            }
        });
    };

    return (
        <form className="add-download" onSubmit={handleSubmit}>
            <input
                type="url"
                placeholder="Enter URL to download..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
            />
            <button type="submit" className="primary">Download</button>
        </form>
    );
};
