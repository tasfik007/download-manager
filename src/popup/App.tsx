import React from 'react';
import { DownloadItem } from '../components/DownloadItem';
import { AddDownload } from '../components/AddDownload';
import './index.css';

const App: React.FC = () => {
    const [downloads, setDownloads] = React.useState<any[]>([]);

    React.useEffect(() => {
        const fetchDownloads = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_URL}/api/downloads`);
                const data = await response.json();
                setDownloads(data);
            } catch (error) {
                console.error('Failed to fetch downloads:', error);
            }
        };

        fetchDownloads();
        const interval = setInterval(fetchDownloads, 1000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="container">
            <header>
                <h1>Download Manager (Server)</h1>
            </header>

            <div className="download-list">
                {downloads.map(download => (
                    <DownloadItem key={download.id} download={download} />
                ))}
                {downloads.length === 0 && (
                    <div style={{ textAlign: 'center', color: '#888', marginTop: '20px' }}>
                        No downloads yet.
                    </div>
                )}
            </div>

            <AddDownload />
        </div>
    );
};

export default App;
