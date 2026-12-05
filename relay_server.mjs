import http from "node:http";
import { WebSocketServer } from "ws";

const PORT = Number(process.env.PORT || 8765);

/**
 * Simple room-based WebSocket relay for Dead Tide online squads & group voice chat.
 * Godot WebSocketMultiplayerPeer connects with ?room=<squad_id>&role=host|client.
 */
const rooms = new Map();

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Dead Tide Online Relay OK\n");
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws, req) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const roomId = url.searchParams.get("room") || "default";
  const role = url.searchParams.get("role") || "client";

  if (!rooms.has(roomId)) {
    rooms.set(roomId, new Set());
  }
  const peers = rooms.get(roomId);
  ws.roomId = roomId;
  ws.role = role;
  peers.add(ws);

  ws.on("message", (data, isBinary) => {
    for (const peer of peers) {
      if (peer !== ws && peer.readyState === 1) {
        peer.send(data, { binary: isBinary });
      }
    }
  });

  ws.on("close", () => {
    peers.delete(ws);
    if (peers.size === 0) {
      rooms.delete(roomId);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Dead Tide online relay listening on port ${PORT}`);
});
