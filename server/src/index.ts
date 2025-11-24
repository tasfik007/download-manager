import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs-extra';
import dotenv from 'dotenv';
import { DownloadManager } from './DownloadManager';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;
const downloadDir = path.join(__dirname, '../downloads');

const manager = new DownloadManager(downloadDir);

app.use(cors());
app.use(express.json());

// Get all downloads
app.get('/api/downloads', (req, res) => {
    res.json(manager.getAllDownloads());
});

// Add a new download
app.post('/api/downloads', (req, res) => {
    const { url } = req.body;
    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }
    const id = manager.addDownload(url);
    res.json({ id, success: true });
});

// Download actions (pause, resume, cancel)
app.post('/api/downloads/:id/action', (req, res) => {
    const { id } = req.params;
    const { action } = req.body;

    if (!manager.getDownload(id)) {
        return res.status(404).json({ error: 'Download not found' });
    }

    switch (action) {
        case 'pause':
            manager.pauseDownload(id);
            break;
        case 'resume':
            manager.resumeDownload(id);
            break;
        case 'cancel':
            manager.cancelDownload(id);
            break;
        default:
            return res.status(400).json({ error: 'Invalid action' });
    }

    res.json({ success: true });
});

// Serve the downloaded file
app.get('/api/downloads/:id/file', (req, res) => {
    const { id } = req.params;
    const downloader = manager.getDownload(id);

    if (!downloader) {
        return res.status(404).json({ error: 'Download not found' });
    }

    if (downloader.state.status !== 'completed') {
        return res.status(400).json({ error: 'Download not completed yet' });
    }

    const filePath = path.join(downloadDir, downloader.state.filename);
    res.download(filePath, downloader.state.filename, (err) => {
        if (err) {
            console.error('Error sending file:', err);
            return;
        }

        // Cleanup after successful download
        manager.markAsSaved(id); // Update status to saved first

        try {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath); // Delete file
                console.log(`Cleaned up download ${id}`);
            }
        } catch (cleanupErr) {
            console.error('Error cleaning up file:', cleanupErr);
        }
    });
});

// Retry a download
app.post('/api/downloads/:id/retry', (req, res) => {
    const { id } = req.params;
    const downloader = manager.getDownload(id);

    if (!downloader) {
        return res.status(404).json({ error: 'Download not found' });
    }

    manager.restartDownload(id);
    res.json({ success: true });
});

app.listen(port, () => {
    console.log(`Download Manager Server running at http://localhost:${port}`);
    console.log(`Downloads will be saved to: ${downloadDir}`);
});
