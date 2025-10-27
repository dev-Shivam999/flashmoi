# ScreenCast WebSocket Server

A Node.js WebSocket server that receives real-time screen data from the Android app and displays it in a web interface.

## Features

- **WebSocket Server**: Receives binary screen data from Android app
- **Web Interface**: Real-time display of screen cast in browser
- **Frame Storage**: Optionally saves received frames to disk
- **Multiple Clients**: Supports multiple viewers simultaneously
- **REST API**: Status endpoints for monitoring

## Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Start the server:**

   ```bash
   npm start
   ```

   Or for development with auto-reload:

   ```bash
   npm run dev
   ```

3. **Access the web interface:**
   ```
   http://localhost:8080
   ```

## Server Endpoints

### WebSocket

- **URL**: `ws://your-server:8080/screen`
- **Purpose**: Receives screen data from Android app

### Web Interface

- **URL**: `http://your-server:8080`
- **Purpose**: View live screen cast in browser

### REST API

- **GET** `/api/status` - Server status and client count
- **GET** `/api/latest-frame` - Download latest screen frame as JPEG

## Configuration

The server runs on port 8080 by default. To change:

```javascript
const PORT = 8080; // Change this in server.js
```

## Android App Configuration

In your Android app, use this WebSocket URL:

```
ws://YOUR_SERVER_IP:8080/screen
```

Replace `YOUR_SERVER_IP` with your server's actual IP address.

## Frame Storage

Received frames are automatically saved to the `frames/` directory with timestamps. To disable this feature, comment out the `saveFrame(data)` call in `server.js`.

## Usage

1. Start the server
2. Open the web interface in your browser
3. Launch the Android app and enter your server URL
4. Start screen casting from the Android app
5. View the live stream in your browser

## Network Requirements

- **Local Network**: Both server and Android device should be on the same network
- **Firewall**: Ensure port 8080 is open
- **IP Address**: Use the server's local IP address (not localhost) in the Android app

## Troubleshooting

- **Connection Issues**: Check firewall settings and network connectivity
- **Performance**: Adjust frame rate in Android app if needed
- **Memory Usage**: Server stores latest frame in memory; restart if needed
