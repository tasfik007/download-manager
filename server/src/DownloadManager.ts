import { Downloader, DownloadState } from './Downloader';
import path from 'path';
import fs from 'fs-extra';
import { v4 as uuidv4 } from 'uuid';

export class DownloadManager {
    private downloads: Map<string, Downloader> = new Map();
    private downloadDir: string;
    private dbPath: string;

    constructor(downloadDir: string) {
        this.downloadDir = downloadDir;
        this.dbPath = path.join(downloadDir, 'downloads.json');
        fs.ensureDirSync(downloadDir);
        this.loadState();
    }

    private saveState() {
        const data = Array.from(this.downloads.values()).map(d => d.state);
        fs.writeJsonSync(this.dbPath, data, { spaces: 2 });
    }

    private loadState() {
        if (fs.existsSync(this.dbPath)) {
            try {
                const data: DownloadState[] = fs.readJsonSync(this.dbPath);
                data.forEach(state => {
                    // Rehydrate downloader
                    const downloader = new Downloader(state.id, state.url, this.downloadDir);
                    downloader.state = state;
                    // If it was downloading, pause it on restart (don't auto-resume to avoid chaos)
                    if (downloader.state.status === 'downloading') {
                        downloader.state.status = 'paused';
                    }
                    this.downloads.set(state.id, downloader);

                    // Listen for updates to save state
                    downloader.on('update', () => this.saveState());
                });
            } catch (error) {
                console.error('Failed to load state:', error);
            }
        }
    }

    addDownload(url: string): string {
        const id = uuidv4();
        const downloader = new Downloader(id, url, this.downloadDir);

        // Add timestamp
        (downloader.state as any).createdAt = Date.now();

        this.downloads.set(id, downloader);

        downloader.on('update', () => this.saveState());
        this.saveState();

        // Auto-start
        downloader.start();

        return id;
    }

    getDownload(id: string): Downloader | undefined {
        return this.downloads.get(id);
    }

    getAllDownloads(): DownloadState[] {
        return Array.from(this.downloads.values()).map(d => d.state);
    }

    pauseDownload(id: string) {
        const downloader = this.downloads.get(id);
        if (downloader) {
            downloader.pause();
            this.saveState();
        }
    }

    resumeDownload(id: string) {
        const downloader = this.downloads.get(id);
        if (downloader) {
            downloader.resume();
            this.saveState();
        }
    }

    cancelDownload(id: string) {
        const downloader = this.downloads.get(id);
        if (downloader) {
            downloader.pause(); // Stop active requests
            this.downloads.delete(id);
            this.saveState();
            // Cleanup temp files if any (Downloader handles temp dir cleanup on completion, but we might need manual here)
            // For now, we assume pause stops it and we just remove from memory. 
            // Ideally, we should call a cleanup method on downloader.
        }
    }

    markAsSaved(id: string) {
        const downloader = this.downloads.get(id);
        if (downloader) {
            // We don't delete from map, just update status
            // The file is already deleted by the caller (index.ts)
            downloader.state.status = 'saved';
            this.saveState();
        }
    }

    restartDownload(id: string) {
        const downloader = this.downloads.get(id);
        if (downloader) {
            // Reset state
            downloader.state.status = 'pending';
            downloader.state.downloaded = 0;
            downloader.state.progress = 0;
            downloader.state.error = undefined;

            this.saveState();
            downloader.start();
        }
    }
}
