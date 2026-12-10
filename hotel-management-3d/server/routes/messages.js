import { Router } from 'express';
import db from '../db.js';
import { broadcast, createNotification } from '../realtime.js';

const router = Router();

router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM messages ORDER BY id DESC').all();
  res.json(rows);
});

router.post('/', (req, res) => {
  try {
    const {
      thread_id,
      sender_name,
      sender_email = '',
      sender_role = 'guest',
      room_number = '',
      category = 'inquiry',
      subject,
      body
    } = req.body;

    if (!sender_name || !subject || !body) {
      return res.status(400).json({ error: 'sender_name, subject, and body are required.' });
    }

    const resolvedThread = thread_id || `thread-${Date.now()}`;
    const isRead = sender_role === 'staff' ? 1 : 0;
    const status = sender_role === 'staff' ? 'replied' : 'open';

    if (sender_role === 'staff' && thread_id) {
      db.prepare("UPDATE messages SET status = 'replied', is_read = 1 WHERE thread_id = ?").run(thread_id);
    }

    const info = db.prepare(`
      INSERT INTO messages (thread_id, sender_name, sender_email, sender_role, room_number, category, subject, body, is_read, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      resolvedThread,
      sender_name.trim(),
      sender_email.trim(),
      sender_role,
      String(room_number || '').trim(),
      category,
      subject.trim(),
      body.trim(),
      isRead,
      status
    );

    const created = db.prepare('SELECT * FROM messages WHERE id = ?').get(info.lastInsertRowid);
    broadcast('MESSAGE_RECEIVED', created);

    if (sender_role === 'guest') {
      createNotification(
        'message',
        `Message from ${created.sender_name}${created.room_number ? ` (Room ${created.room_number})` : ''}`,
        created.subject
      );
    }

    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM messages WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Message not found.' });

  const is_read = req.body.is_read !== undefined ? (req.body.is_read ? 1 : 0) : existing.is_read;
  const status = req.body.status ?? existing.status;

  db.prepare('UPDATE messages SET is_read = ?, status = ? WHERE id = ?').run(is_read, status, existing.id);
  const updated = db.prepare('SELECT * FROM messages WHERE id = ?').get(existing.id);
  broadcast('MESSAGE_UPDATED', updated);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM messages WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Message not found.' });

  db.prepare('DELETE FROM messages WHERE id = ?').run(existing.id);
  broadcast('MESSAGE_DELETED', { id: existing.id });
  res.json({ deleted: true, id: existing.id });
});

export default router;
