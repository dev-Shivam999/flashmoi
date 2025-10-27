const WebSocket = require('ws');
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 8080;

// Enable CORS for web interface
app.use(cors());
app.use(express.static('public'));

// Create HTTP server
const server = require('http').createServer(app);

// Create WebSocket server
const wss = new WebSocket.Server({
    server,
    path: '/screen'
});

let connectedClients = new Set();
let latestScreenData = null;
let frameCounter = 0;

console.log(`Starting ScreenCast server on port ${PORT}...`);

// WebSocket connection handling
wss.on('connection', (ws, req) => {
    const clientIP = req.socket.remoteAddress;
    console.log(`New client connected from ${clientIP}`);

    connectedClients.add(ws);

    // Send latest screen data to new client if available
    if (latestScreenData) {
        ws.send(JSON.stringify({
            type: 'screen_data',
            data: latestScreenData.toString('base64'),
            timestamp: Date.now(),
            frameId: frameCounter
        }));
    }

    ws.on('message', (data) => {
        try {
            // Check if it's binary data (screen capture)
            if (Buffer.isBuffer(data)) {
                frameCounter++;
                console.log(`Received screen data: ${data.length} bytes, Frame: ${frameCounter}`);
                latestScreenData = data;

                // Broadcast to all connected web clients
                broadcastToWebClients({
                    type: 'screen_data',
                    data: data.toString('base64'),
                    timestamp: Date.now(),
                    frameId: frameCounter
                });

                // Optional: Temporary storage for latest frame only (auto-delete old ones)
                // This keeps only the most recent frame in memory
                manageTemporaryStorage(data);
            } else {
                // Handle text messages
                const message = JSON.parse(data.toString());
                console.log('Received message:', message);

                // Echo back to sender
                ws.send(JSON.stringify({
                    type: 'ack',
                    message: 'Data received successfully',
                    frameId: frameCounter
                }));
            }
        } catch (error) {
            console.error('Error processing message:', error);
        }
    });

    ws.on('close', () => {
        console.log(`Client ${clientIP} disconnected`);
        connectedClients.delete(ws);
    });

    ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        connectedClients.delete(ws);
    });
});

// Broadcast data to all web clients
function broadcastToWebClients(data) {
    const message = JSON.stringify(data);
    connectedClients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

// Manage temporary storage (optional - only if you need to serve latest frame via HTTP)
function manageTemporaryStorage(data) {
    // In this implementation, we only keep the latest frame in memory
    // No disk storage to avoid filling up the server
    latestScreenData = data;

    // If you want to implement a rolling buffer for last N frames:
    // const MAX_FRAMES_IN_MEMORY = 10;
    // if (!frameBuffer) frameBuffer = [];
    // frameBuffer.push(data);
    // if (frameBuffer.length > MAX_FRAMES_IN_MEMORY) {
    //     frameBuffer.shift(); // Remove oldest frame
    // }
}

// REST API endpoints
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'home.html'));
});

app.get('/api/status', (req, res) => {
    res.json({
        status: 'running',
        connectedClients: connectedClients.size,
        hasScreenData: !!latestScreenData,
        totalFramesReceived: frameCounter,
        uptime: process.uptime()
    });
});

// Serve latest frame without storing it permanently
app.get('/api/latest-frame', (req, res) => {
    if (latestScreenData) {
        res.set({
            'Content-Type': 'image/jpeg',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0',
            'Frame-ID': frameCounter.toString()
        });
        res.send(latestScreenData);
    } else {
        res.status(404).json({ error: 'No screen data available' });
    }
});

// Optional: Clear memory cache endpoint
app.delete('/api/clear-cache', (req, res) => {
    const previousFrames = frameCounter;
    frameCounter = 0;
    latestScreenData = null;
    res.json({
        message: 'Cache cleared successfully',
        previousFrames: previousFrames
    });
});

// Start server
server.listen(PORT, '0.0.0.0', () => {
    console.log(`ScreenCast server running on http://0.0.0.0:${PORT}`);
    console.log(`WebSocket endpoint: ws://0.0.0.0:${PORT}/screen`);
    console.log(`Web interface: http://0.0.0.0:${PORT}`);
    console.log('Storage mode: Memory-only (no persistent storage)');
});

// Graceful shutdown
// process.on('SIGINT', () => {
//     console.log('\nShutting down server...');
//     console.log(`Total frames processed: ${frameCounter}`);
//     server.close(() => {
//         console.log('Server closed');
//         process.exit(0);
//     });
// });