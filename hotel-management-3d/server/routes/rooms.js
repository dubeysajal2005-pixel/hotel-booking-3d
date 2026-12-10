import { Router } from 'express';
import db from '../db.js';
import { broadcast, createNotification } from '../realtime.js';

const router = Router();

const STATUS_COLORS = {
  available: '#10B981',
  reserved: '#F59E0B',
  occupied: '#38BDF8',
  maintenance: '#F43F5E'
};

function parseRoom(row) {
  if (!row) return null;
  let amenities = [];
  try {
    amenities = JSON.parse(row.amenities || '[]');
  } catch {
    amenities = [];
  }
  return { ...row, amenities };
}

router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM rooms ORDER BY floor ASC, room_number ASC').all();
  res.json(rows.map(parseRoom));
});

router.post('/', (req, res) => {
  try {
    const {
      room_number,
      floor,
      wing = 'North',
      name,
      type = 'Deluxe',
      price_per_night,
      capacity = 2,
      status = 'available',
      housekeeping_status = 'clean',
      amenities = [],
      description = ''
    } = req.body;

    if (!room_number || !floor || !name || price_per_night == null) {
      return res.status(400).json({ error: 'room_number, floor, name, and price_per_night are required.' });
    }

    const accent_color = STATUS_COLORS[status] || '#10B981';
    const info = db
      .prepare(`
        INSERT INTO rooms (room_number, floor, wing, name, type, price_per_night, capacity, status, housekeeping_status, amenities, description, accent_color)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        String(room_number).trim(),
        Number(floor),
        wing,
        name.trim(),
        type,
        Number(price_per_night),
        Number(capacity),
        status,
        housekeeping_status,
        JSON.stringify(Array.isArray(amenities) ? amenities : []),
        description,
        accent_color
      );

    const created = parseRoom(db.prepare('SELECT * FROM rooms WHERE id = ?').get(info.lastInsertRowid));
    broadcast('ROOM_CREATED', created);
    createNotification('room', `New Room ${created.room_number} Added`, `${created.name} (${created.type}) is now live in the 3D tower.`);
    res.status(201).json(created);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'A room with that room_number already exists.' });
    }
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM rooms WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Room not found.' });

    const fields = req.body;
    const nextStatus = fields.status ?? existing.status;
    const nextColor = fields.accent_color ?? STATUS_COLORS[nextStatus] ?? existing.accent_color;
    const nextAmenities = fields.amenities !== undefined
      ? JSON.stringify(Array.isArray(fields.amenities) ? fields.amenities : [])
      : existing.amenities;

    db.prepare(`
      UPDATE rooms
      SET room_number = ?, floor = ?, wing = ?, name = ?, type = ?,
          price_per_night = ?, capacity = ?, status = ?, housekeeping_status = ?,
          amenities = ?, description = ?, accent_color = ?
      WHERE id = ?
    `).run(
      fields.room_number ?? existing.room_number,
      fields.floor !== undefined ? Number(fields.floor) : existing.floor,
      fields.wing ?? existing.wing,
      fields.name ?? existing.name,
      fields.type ?? existing.type,
      fields.price_per_night !== undefined ? Number(fields.price_per_night) : existing.price_per_night,
      fields.capacity !== undefined ? Number(fields.capacity) : existing.capacity,
      nextStatus,
      fields.housekeeping_status ?? existing.housekeeping_status,
      nextAmenities,
      fields.description ?? existing.description,
      nextColor,
      existing.id
    );

    const updated = parseRoom(db.prepare('SELECT * FROM rooms WHERE id = ?').get(existing.id));
    broadcast('ROOM_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM rooms WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Room not found.' });

  db.prepare('DELETE FROM rooms WHERE id = ?').run(existing.id);
  broadcast('ROOM_DELETED', { id: existing.id, room_number: existing.room_number });
  createNotification('room', `Room ${existing.room_number} Removed`, `${existing.name} was deleted from inventory.`);
  res.json({ deleted: true, id: existing.id });
});

export default router;
