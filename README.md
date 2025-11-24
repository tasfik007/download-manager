# Download Manager Extension (Node.js Backend)

A robust download manager extension that offloads downloading to a local Node.js server.

## Architecture

- **Frontend**: Chrome Extension (React + Vite) acting as a remote control.
- **Backend**: Node.js Server (Express + Axios) handling multi-threaded downloads.
- **Communication**: REST API (`http://localhost:3000`).

## Features

- **Multi-threaded Downloading**: Server downloads files in parallel chunks.
- **Pause/Resume**: Full control over download state.
- **Persistence**: Downloads are saved to the `downloads/` folder in the project root.

## Installation

### 1. Backend Server
The server must be running for the extension to work.

```bash
cd server
npm install
npm start
```
The server runs on `http://localhost:3000`.

### 2. Extension
1.  Build the extension:
    ```bash
    npm install
    npm run build
    ```
2.  Load in Chrome:
    -   Open `chrome://extensions/`
    -   Enable **Developer mode**.
    -   Click **Load unpacked**.
    -   Select the `dist` directory in the project root.

## Usage

1.  Ensure the server is running (`npm start` in `server/`).
2.  Open the extension popup.
3.  Enter a URL and click **Download**.
4.  The file will be downloaded to the `downloads/` folder in your project directory.
