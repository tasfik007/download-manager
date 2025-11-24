import React from 'react';

interface Props {
    download: any; // Using any for simplicity during migration, ideally shared type
}

export const DownloadItem: React.FC<Props> = ({ download }) => {
    // Server sends progress as 0-100
    const progress = download.progress;

    const handlePause = () => {
        chrome.runtime.sendMessage({ type: 'PAUSE_DOWNLOAD', id: download.id });
    };

    const handleResume = () => {
        chrome.runtime.sendMessage({ type: 'RESUME_DOWNLOAD', id: download.id });
    };

    const handleCancel = () => {
        chrome.runtime.sendMessage({ type: 'CANCEL_DOWNLOAD', id: download.id });
    };

    const handleSave = () => {
        // Trigger browser download from server
        const fileUrl = `${import.meta.env.VITE_API_URL}/api/downloads/${download.id}/file`;
        chrome.downloads.download({
            url: fileUrl,
            filename: download.filename, // Suggest filename to Chrome
            saveAs: true // Prompt user for location
        });
    };

    const handleRetry = async () => {
        try {
            await fetch(`${import.meta.env.VITE_API_URL}/api/downloads/${download.id}/retry`, { method: 'POST' });
        } catch (error) {
            console.error('Failed to retry download:', error);
        }
    };

    const copyUrl = () => {
        navigator.clipboard.writeText(download.url);
    };

    const formatDate = (timestamp?: number) => {
        if (!timestamp) return '';
        return new Date(timestamp).toLocaleString();
    };

    return (
        <div className="download-item">
            <div className="download-header">
                <div className="filename" title={download.filename}>{download.filename || download.url}</div>
                <div className="status">
                    {download.status === 'saved' ? 'Saved' : download.status}
                </div>
            </div>

            <div className="meta-info" style={{ fontSize: '10px', color: '#888', marginBottom: '5px', display: 'flex', justifyContent: 'space-between' }}>
                <span>{formatDate(download.createdAt)}</span>
                <button className="text-btn" onClick={copyUrl} title="Copy URL">Copy URL</button>
            </div>

            <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progress}%` }}></div>
            </div>

            <div className="controls">
                {download.status === 'downloading' && (
                    <button onClick={handlePause}>Pause</button>
                )}
                {download.status === 'paused' && (
                    <button onClick={handleResume}>Resume</button>
                )}
                {(download.status === 'downloading' || download.status === 'paused') && (
                    <button className="danger" onClick={handleCancel}>Cancel</button>
                )}
                {download.status === 'completed' && (
                    <button className="primary" onClick={handleSave}>Save to Disk</button>
                )}
                {download.status === 'saved' && (
                    <>
                        <span style={{ fontSize: '11px', color: 'green', marginRight: '5px' }}>Saved to disk</span>
                        <button onClick={handleRetry}>Re-download</button>
                    </>
                )}
                {download.status === 'error' && (
                    <span style={{ color: 'red', fontSize: '12px' }}>{download.error}</span>
                )}
            </div>
        </div>
    );
};
