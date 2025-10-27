const WebSocket = require('ws');
const express = require('express');
const cors = require('cors');
const fs = require('fs');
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
            timestamp: Date.now()
        }));
    }

    ws.on('message', (data) => {
        try {
            // Check if it's binary data (screen capture)
            if (Buffer.isBuffer(data)) {
                console.log(`Received screen data: ${data.length} bytes`);
                latestScreenData = data;

                // Broadcast to all connected web clients
                broadcastToWebClients({
                    type: 'screen_data',
                    data: data.toString('base64'),
                    timestamp: Date.now()
                });

                // Optionally save frame to disk
                saveFrame(data);
            } else {
                // Handle text messages
                const message = JSON.parse(data.toString());
                console.log('Received message:', message);

                // Echo back to sender
                ws.send(JSON.stringify({
                    type: 'ack',
                    message: 'Data received successfully'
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

// Save frame to disk (optional)
function saveFrame(data) {
    const framesDir = path.join(__dirname, 'frames');
    if (!fs.existsSync(framesDir)) {
        fs.mkdirSync(framesDir);
    }

    const timestamp = Date.now();
    const filename = path.join(framesDir, `frame_${timestamp}.jpg`);

    fs.writeFile(filename, data, (err) => {
        if (err) {
            console.error('Error saving frame:', err);
        } else {
            console.log(`Frame saved: ${filename}`);
        }
    });
}

// REST API endpoints
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/status', (req, res) => {
    res.json({
        status: 'running',
        connectedClients: connectedClients.size,
        hasScreenData: !!latestScreenData,
        uptime: process.uptime()
    });
});

app.get('/api/latest-frame', (req, res) => {
    if (latestScreenData) {
        res.set('Content-Type', 'image/jpeg');
        res.send(latestScreenData);
    } else {
        res.status(404).json({ error: 'No screen data available' });
    }
});

// Start server
server.listen(PORT, '0.0.0.0', () => {
    console.log(`ScreenCast server running on http://0.0.0.0:${PORT}`);
    console.log(`WebSocket endpoint: ws://0.0.0.0:${PORT}/screen`);
    console.log(`Web interface: http://0.0.0.0:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down server...');
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});