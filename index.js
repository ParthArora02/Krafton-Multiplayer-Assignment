const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Serve static client files
app.use(express.static(path.join(__dirname, 'public')));

// GAME CONSTANTS
const TICK_RATE = 20; 
const MAP_WIDTH = 800;
const MAP_HEIGHT = 600;
const PLAYER_SIZE = 20;
const COIN_SIZE = 10;
const SPEED = 5;
const SIMULATED_LATENCY_MS = 200; // REQUIRED BY ASSIGNMENT

// GAME STATE
let players = {}; 
let coins = [];
let coinIdCounter = 0;

function getRandomPos(max) {
    return Math.floor(Math.random() * (max - 40)) + 20;
}

// Spawn coins
setInterval(() => {
    if (coins.length < 5) { 
        coins.push({
            id: coinIdCounter++,
            x: getRandomPos(MAP_WIDTH),
            y: getRandomPos(MAP_HEIGHT)
        });
    }
}, 2000);

// Helper: Simulate poor network (Server -> Client)
function sendWithLatency(ws, data) {
    setTimeout(() => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(data));
        }
    }, SIMULATED_LATENCY_MS);
}

wss.on('connection', (ws) => {
    const playerId = Date.now().toString();
    const color = `hsl(${Math.random() * 360}, 70%, 50%)`;

    players[playerId] = {
        id: playerId,
        x: getRandomPos(MAP_WIDTH),
        y: getRandomPos(MAP_HEIGHT),
        color: color,
        score: 0,
        inputs: { up: false, down: false, left: false, right: false }
    };

    ws.on('message', (message) => {
        // Simulate Latency on Incoming Data (Client Input)
        setTimeout(() => {
            try {
                const data = JSON.parse(message);
                if (data.type === 'input') {
                    if (players[playerId]) {
                        players[playerId].inputs = data.inputs;
                    }
                }
            } catch (e) {
                console.error("Invalid JSON", e);
            }
        }, SIMULATED_LATENCY_MS);
    });

    ws.on('close', () => {
        delete players[playerId];
    });
});

setInterval(() => {
    for (let id in players) {
        let p = players[id];
        if (p.inputs.up) p.y = Math.max(0, p.y - SPEED);
        if (p.inputs.down) p.y = Math.min(MAP_HEIGHT, p.y + SPEED);
        if (p.inputs.left) p.x = Math.max(0, p.x - SPEED);
        if (p.inputs.right) p.x = Math.min(MAP_WIDTH, p.x + SPEED);

        coins = coins.filter(coin => {
            const dx = p.x - coin.x;
            const dy = p.y - coin.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < PLAYER_SIZE + COIN_SIZE) {
                p.score += 10;
                return false; 
            }
            return true; 
        });
    }

    const gameState = {
        timestamp: Date.now(), 
        players: players,
        coins: coins
    };

    wss.clients.forEach(client => {
        sendWithLatency(client, gameState);
    });

}, 1000 / TICK_RATE);

// Replit handles ports automatically, but 3000 is standard
const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});