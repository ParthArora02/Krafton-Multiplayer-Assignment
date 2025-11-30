
# Krafton Multiplayer Assignment – Coin Collector

## Overview
This project is a real-time multiplayer **Coin Collector** game built to demonstrate:

- **Server-authoritative architecture**
- **Degraded network simulation (~200 ms latency)**
- **Smooth entity interpolation on clients (no stutter)**

No game engines or networking middleware are used. Networking is done with **raw WebSockets** on top of Node.js, and rendering is done with **HTML5 Canvas**.

---

## Features

- **Two or more players** can connect to a central game server.
- Each player controls a colored square using **WASD / Arrow keys**.
- **Coins** spawn at random positions every few seconds.
- When a player touches a coin:
  - The **server** validates the collision.
  - The coin disappears.
  - The player’s **score increases by 10**.
- **Server Authority**:
  - Server is the source of truth for:
    - Player positions
    - Coin positions
    - Scores
  - Clients only send **input intent** (e.g., `move left`, `move up`).
- **200 ms Latency Simulation**:
  - All client → server **inputs** are processed with a 200 ms delay.
  - All server → client **state updates** are sent with a 200 ms delay.
- **Entity Interpolation (Smoothness)**:
  - Clients buffer recent server snapshots.
  - Rendering happens slightly “in the past”.
  - Positions of remote players are interpolated between snapshots to avoid jitter.

---

## Tech Stack

- **Runtime:** Node.js
- **Server:** `express`, `ws` (raw WebSockets)
- **Client:** HTML5 + JavaScript + Canvas
- **Protocol:** JSON messages over WebSockets

---

## Project Structure

```text
.
├── index.js          # Authoritative game server (Node.js)
├── package.json      # Dependencies & scripts
└── public/
    ├── index.html    # Canvas-based client
    └── client.js     # Input, networking, interpolation, rendering
````

---

## Setup & Run Instructions

### Prerequisites

* Node.js (v14+ recommended)
* npm (comes with Node)

### Steps

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the server:

   ```bash
   node index.js
   ```

   The server will start on port **3000**.

3. Open the client in a browser:

   * Go to: `http://localhost:3000`

4. Open a second client (for multiplayer demo):

   * Open a **new tab** or **new window** and visit the same URL:
     `http://localhost:3000`

5. Controls:

   * **Arrow Keys** or **WASD** to move your square.
   * When you touch a coin, your **score increases by 10**.

---

## Networking & Interpolation Details

### Server Authority & Security

* Clients **never** send their position or score.
* Clients only send:

  ```json
  { "type": "input", "inputs": { "up": true, "down": false, ... } }
  ```
* The server:

  * Updates player positions based on inputs.
  * Performs **collision checks** between players and coins.
  * Updates **scores and coin list**.
  * Broadcasts the full game state to all connected clients at a fixed tick rate.

This prevents:

* Fake position updates
* Fake “I collected a coin” events
* Tampered scores

---

### Latency Simulation (200 ms)

All communication is artificially delayed to simulate poor network quality:

* **Client → Server (Input):**

  * Server waits ~200 ms before applying incoming input messages.

* **Server → Client (State Broadcast):**

  * Server waits ~200 ms before sending the latest game state.

Example pattern in the server:

```js
// Pseudo-pattern used in index.js:
setTimeout(() => {
  ws.send(JSON.stringify(gameState));
}, 200); // 200 ms simulated latency
```

This ensures:

* The game **must** handle delayed updates.
* Naive rendering would result in visible stutter.

---

### Entity Interpolation (Smooth Remote Motion)

On the client, we do **not** draw players at the latest received position directly.

Instead:

1. The client stores a **buffer of recent server states**:

   ```js
   serverUpdates.push({
     timestamp,
     players,
     coins
   });
   ```

2. The render loop computes a **target render time**:

   ```js
   const renderTimestamp = Date.now() - INTERPOLATION_OFFSET;
   ```

   where `INTERPOLATION_OFFSET` (e.g., 100 ms) is a small “look-back” window.

3. The client finds the two snapshots surrounding `renderTimestamp`:

   * `previousState.timestamp <= renderTimestamp <= nextState.timestamp`

4. For each player, it linearly interpolates:

   ```js
   const t = (renderTimestamp - previousState.timestamp) /
             (nextState.timestamp - previousState.timestamp);

   interpolatedX = prevX + (nextX - prevX) * t;
   interpolatedY = prevY + (nextY - prevY) * t;
   ```

5. The interpolated positions are rendered on the canvas.

Result:

* Remote players **move smoothly** even though all data is delayed by 200 ms.
* This directly addresses the “Smoothness (Interpolation)” criterion.

---

## Notes & Assumptions

* Map size is fixed at **800x600**.
* Max number of coins on the map is capped (e.g., 5 at a time).
* Game tick rate is **20 ticks per second**, balancing responsiveness and CPU usage.
* Client uses **no game engine**—just Canvas API and basic draw calls.

---

## How This Meets the Assignment Requirements

* **Authoritative Server:**
  All movement, collisions, and scoring are handled on the server only.
* **Degraded Network Simulation:**
  Explicit 200 ms delay on every send/receive path.
* **Interpolation for Smoothness:**
  Remote entities rendered with LERP between buffered states, reducing stutter.
* **Security:**
  No client-side authority over scores or state; only input intents are accepted.

This README, along with the provided code, forms a complete submission for the Krafton multiplayer state synchronization assignment.

```
```
