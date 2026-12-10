import db from './db.js';

const clients = new Set();

export function registerClient(ws) {
  clients.add(ws);
  ws.on('close', () => clients.delete(ws));
}

export function broadcast(event, payload) {
  const message = JSON.stringify({ event, payload, timestamp: new Date().toISOString() });
  for (const ws of clients) {
    if (ws.readyState === 1) {
      ws.send(message);
    }
  }
}

export function createNotification(type, title, detail) {
  const info = db
    .prepare('INSERT INTO notifications (type, title, detail, is_read) VALUES (?, ?, ?, 0)')
    .run(type, title, detail);
  const notification = db
    .prepare('SELECT * FROM notifications WHERE id = ?')
    .get(info.lastInsertRowid);
  broadcast('NOTIFICATION', notification);
  return notification;
}
