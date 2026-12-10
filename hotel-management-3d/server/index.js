import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';

import { initDatabase } from './db.js';
import { registerClient } from './realtime.js';
import roomsRouter from './routes/rooms.js';
import bookingsRouter from './routes/bookings.js';
import messagesRouter from './routes/messages.js';
import operationsRouter from './routes/operations.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);

initDatabase();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'Aurelia 3D Hotel OS', timestamp: new Date().toISOString() });
});

app.use('/api/rooms', roomsRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api', operationsRouter);

// Serve built React app if available (single-port production deployment)
const clientDist = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  registerClient(ws);
  ws.send(JSON.stringify({ event: 'CONNECTED', payload: { message: 'Live hotel telemetry active' } }));
});

server.listen(PORT, () => {
  console.log(`Aurelia 3D Hotel OS server listening on http://localhost:${PORT}`);
});
