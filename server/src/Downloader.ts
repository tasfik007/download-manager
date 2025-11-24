import axios from 'axios';
import fs from 'fs-extra';
import path from 'path';
import { EventEmitter } from 'events';

export interface DownloadState {
    id: string;
    url: string;
    filename: string;
    size: number;
    downloaded: number;
    status: 'pending' | 'downloading' | 'paused' | 'completed' | 'error' | 'saved';
    error?: string;
    progress: number;
    createdAt?: number;
}

export class Downloader extends EventEmitter {
    public state: DownloadState;
    private downloadDir: string;
    private tempDir: string;
    private abortController: AbortController | null = null;
    private concurrency: number = 4;

    constructor(id: string, url: string, downloadDir: string) {
        super();
        this.downloadDir = downloadDir;
        this.tempDir = path.join(downloadDir, 'temp', id);
        this.state = {
            id,
            url,
            filename: '',
            size: 0,
            downloaded: 0,
            status: 'pending',
            progress: 0
        };
    }

    async start() {
        try {
            if (this.state.status === 'downloading' || this.state.status === 'completed') return;

            this.state.status = 'downloading';
            this.emit('update', this.state);

            // 1. Get Metadata
            const headResponse = await axios.head(this.state.url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                }
            });
            this.state.size = parseInt(headResponse.headers['content-length'] || '0');

            // Determine filename
            const disposition = headResponse.headers['content-disposition'];
            if (disposition && disposition.includes('filename=')) {
                this.state.filename = disposition.split('filename=')[1].replace(/"/g, '');
            } else {
                this.state.filename = this.state.url.split('/').pop() || 'download';
            }

            await fs.ensureDir(this.tempDir);
            this.abortController = new AbortController();

            // 2. Calculate Chunks
            const chunkSize = Math.ceil(this.state.size / this.concurrency);
            const promises = [];

            for (let i = 0; i < this.concurrency; i++) {
                const start = i * chunkSize;
                const end = Math.min(start + chunkSize - 1, this.state.size - 1);
                promises.push(this.downloadChunk(i, start, end));
            }

            await Promise.all(promises);

            // 3. Merge Files
            await this.mergeChunks();

            this.state.status = 'completed';
            this.state.progress = 100;
            this.emit('update', this.state);

            // Cleanup
            await fs.remove(this.tempDir);

        } catch (error: any) {
            if (error.name === 'CanceledError' || error.message === 'canceled') {
                this.state.status = 'paused';
            } else {
                this.state.status = 'error';
                this.state.error = error.message;
            }
            this.emit('update', this.state);
        }
    }

    private async downloadChunk(index: number, start: number, end: number) {
        const chunkPath = path.join(this.tempDir, `chunk-${index}`);

        // Check if chunk already exists (resume)
        let downloadedBytes = 0;
        if (await fs.pathExists(chunkPath)) {
            const stats = await fs.stat(chunkPath);
            downloadedBytes = stats.size;
            this.state.downloaded += downloadedBytes;
        }

        if (downloadedBytes >= (end - start + 1)) {
            return; // Chunk already complete
        }

        const currentStart = start + downloadedBytes;

        const response = await axios.get(this.state.url, {
            headers: {
                Range: `bytes=${currentStart}-${end}`,
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            },
            responseType: 'stream',
            signal: this.abortController?.signal
        });

        const writer = fs.createWriteStream(chunkPath, { flags: 'a' });

        return new Promise((resolve, reject) => {
            response.data.on('data', (chunk: Buffer) => {
                this.state.downloaded += chunk.length;
                this.state.progress = (this.state.downloaded / this.state.size) * 100;
                this.emit('update', this.state);
            });

            response.data.pipe(writer);

            writer.on('finish', () => resolve(undefined));
            writer.on('error', reject);
            response.data.on('error', reject);
        });
    }

    private async mergeChunks() {
        const finalPath = path.join(this.downloadDir, this.state.filename);
        const writer = fs.createWriteStream(finalPath);

        for (let i = 0; i < this.concurrency; i++) {
            const chunkPath = path.join(this.tempDir, `chunk-${i}`);
            const content = await fs.readFile(chunkPath);
            writer.write(content);
        }

        writer.end();
    }

    pause() {
        if (this.state.status === 'downloading') {
            this.abortController?.abort();
            this.state.status = 'paused';
            this.emit('update', this.state);
        }
    }

    resume() {
        if (this.state.status === 'paused') {
            this.start();
        }
    }
}
