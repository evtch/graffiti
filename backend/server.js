import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage (simulating Arkiv database)
let graffitiTexts = [];
let messageIdCounter = 1;

// WebSocket server for real-time updates
const wss = new WebSocketServer({ port: 8080 });

// Broadcast to all connected clients
function broadcast(data) {
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(JSON.stringify(data));
    }
  });
}

// REST API Endpoints

// Get all active graffiti texts
app.get('/api/arkiv/text-graffiti', (req, res) => {
  const currentTime = Date.now();
  const activeGraffiti = graffitiTexts.filter(g => g.expires_at > currentTime);
  res.json(activeGraffiti);
});

// Add new graffiti text (simulating blockchain event)
app.post('/api/arkiv/text-graffiti', (req, res) => {
  const {
    text_content,
    font_style,
    color,
    size,
    position_x,
    position_y,
    rotation,
    artist = 'anonymous'
  } = req.body;

  const currentTime = Date.now();
  const newGraffiti = {
    message_id: messageIdCounter++,
    artist,
    text_content,
    font_style,
    color,
    size,
    position_x,
    position_y,
    rotation,
    timestamp: currentTime,
    expires_at: currentTime + (72 * 60 * 60 * 1000) // 72 hours from now
  };

  graffitiTexts.push(newGraffiti);

  // Broadcast to all WebSocket clients
  broadcast({
    type: 'new_graffiti',
    data: newGraffiti
  });

  res.json({ success: true, data: newGraffiti });
});

// Delete graffiti (for testing)
app.delete('/api/arkiv/text-graffiti/:id', (req, res) => {
  const id = parseInt(req.params.id);
  graffitiTexts = graffitiTexts.filter(g => g.message_id !== id);

  broadcast({
    type: 'delete_graffiti',
    data: { message_id: id }
  });

  res.json({ success: true });
});

// Clear all graffiti (for testing)
app.delete('/api/arkiv/text-graffiti', (req, res) => {
  graffitiTexts = [];
  messageIdCounter = 1;

  broadcast({
    type: 'clear_all',
    data: {}
  });

  res.json({ success: true });
});

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('New WebSocket client connected');

  // Send current graffiti state to new client
  const currentTime = Date.now();
  const activeGraffiti = graffitiTexts.filter(g => g.expires_at > currentTime);
  ws.send(JSON.stringify({
    type: 'initial_state',
    data: activeGraffiti
  }));

  ws.on('close', () => {
    console.log('Client disconnected');
  });
});

// Clean up expired graffiti every hour
setInterval(() => {
  const currentTime = Date.now();
  const beforeCount = graffitiTexts.length;
  graffitiTexts = graffitiTexts.filter(g => g.expires_at > currentTime);

  if (beforeCount !== graffitiTexts.length) {
    console.log(`Cleaned up ${beforeCount - graffitiTexts.length} expired graffiti`);
  }
}, 60 * 60 * 1000);

// Start server
app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
  console.log(`WebSocket server running at ws://localhost:8080`);
  console.log('\nEndpoints:');
  console.log('  GET  /api/arkiv/text-graffiti - Get all active graffiti');
  console.log('  POST /api/arkiv/text-graffiti - Add new graffiti');
  console.log('\nWebSocket: ws://localhost:8080 for real-time updates');
});