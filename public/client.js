const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// --- REPLIT FIX START ---
// Automatically detect if we need 'ws' (local) or 'wss' (replit/https)
const protocol = window.location.protocol === "https:" ? "wss" : "ws";
const socket = new WebSocket(`${protocol}://${window.location.host}`);
// --- REPLIT FIX END ---

// GAME VARIABLES
let inputs = { up: false, down: false, left: false, right: false };
let serverUpdates = [];
const INTERPOLATION_OFFSET = 100;

// --- INPUT HANDLING ---
window.addEventListener("keydown", (e) => updateInput(e.key, true));
window.addEventListener("keyup", (e) => updateInput(e.key, false));

function updateInput(key, isPressed) {
    if (key === "w" || key === "ArrowUp") inputs.up = isPressed;
    if (key === "s" || key === "ArrowDown") inputs.down = isPressed;
    if (key === "a" || key === "ArrowLeft") inputs.left = isPressed;
    if (key === "d" || key === "ArrowRight") inputs.right = isPressed;

    if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "input", inputs }));
    }
}

// --- NETWORK HANDLING ---
socket.onmessage = (event) => {
    const state = JSON.parse(event.data);
    serverUpdates.push(state);
    if (serverUpdates.length > 30) {
        serverUpdates.shift();
    }
};

// --- INTERPOLATION LOGIC ---
function getInterpolatedState() {
    const renderTimestamp = Date.now() - INTERPOLATION_OFFSET;

    if (serverUpdates.length === 0) return null;
    if (serverUpdates.length === 1) return serverUpdates[0];

    let previousState = null;
    let nextState = null;

    for (let i = 0; i < serverUpdates.length - 1; i++) {
        if (
            serverUpdates[i].timestamp <= renderTimestamp &&
            serverUpdates[i + 1].timestamp >= renderTimestamp
        ) {
            previousState = serverUpdates[i];
            nextState = serverUpdates[i + 1];
            break;
        }
    }

    if (!previousState) {
        return serverUpdates[serverUpdates.length - 1];
    }

    const timeDiff = nextState.timestamp - previousState.timestamp;
    const timeSincePrev = renderTimestamp - previousState.timestamp;
    const t = timeSincePrev / timeDiff;

    const interpolatedPlayers = {};

    for (let id in nextState.players) {
        const p1 = previousState.players[id];
        const p2 = nextState.players[id];

        if (p1 && p2) {
            interpolatedPlayers[id] = {
                id: p2.id,
                color: p2.color,
                score: p2.score,
                x: p1.x + (p2.x - p1.x) * t,
                y: p1.y + (p2.y - p1.y) * t,
            };
        } else {
            interpolatedPlayers[id] = p2;
        }
    }

    return {
        players: interpolatedPlayers,
        coins: nextState.coins,
    };
}

// --- RENDER LOOP ---
function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const state = getInterpolatedState();

    if (state) {
        ctx.fillStyle = "gold";
        state.coins.forEach((coin) => {
            ctx.beginPath();
            ctx.arc(coin.x, coin.y, 10, 0, Math.PI * 2);
            ctx.fill();
        });

        for (let id in state.players) {
            const p = state.players[id];
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - 10, p.y - 10, 20, 20);
            ctx.fillStyle = "white";
            ctx.font = "12px Arial";
            ctx.fillText(`Score: ${p.score}`, p.x - 10, p.y - 15);
        }
    }
    requestAnimationFrame(render);
}
render();
