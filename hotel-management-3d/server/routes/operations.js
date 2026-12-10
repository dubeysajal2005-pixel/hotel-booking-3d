import { Router } from 'express';
import db from '../db.js';
import { broadcast, createNotification } from '../realtime.js';

const router = Router();

// --- Analytics Overview ---
router.get('/analytics', (_req, res) => {
  const rooms = db.prepare('SELECT status, price_per_night FROM rooms').all();
  const bookings = db.prepare('SELECT status, total_amount FROM bookings').all();
  const invoices = db.prepare('SELECT total_amount, status FROM invoices').all();
  const unreadMessages = db.prepare("SELECT COUNT(*) as c FROM messages WHERE is_read = 0 AND sender_role = 'guest'").get().c;
  const pendingTasks = db.prepare("SELECT COUNT(*) as c FROM housekeeping_tasks WHERE status != 'completed'").get().c;

  const totalRooms = rooms.length;
  const occupiedCount = rooms.filter((r) => r.status === 'occupied').length;
  const reservedCount = rooms.filter((r) => r.status === 'reserved').length;
  const availableCount = rooms.filter((r) => r.status === 'available').length;
  const maintenanceCount = rooms.filter((r) => r.status === 'maintenance').length;
  const occupancyRate = totalRooms ? Math.round(((occupiedCount + reservedCount) / totalRooms) * 100) : 0;

  const totalRevenue = invoices.reduce((sum, inv) => sum + Number(inv.total_amount || 0), 0);
  const paidRevenue = invoices.filter((i) => i.status === 'paid').reduce((sum, i) => sum + Number(i.total_amount || 0), 0);

  res.json({
    totalRooms,
    occupiedCount,
    reservedCount,
    availableCount,
    maintenanceCount,
    occupancyRate,
    activeBookings: bookings.filter((b) => b.status === 'confirmed' || b.status === 'checked_in').length,
    totalRevenue: Number(totalRevenue.toFixed(2)),
    paidRevenue: Number(paidRevenue.toFixed(2)),
    unreadMessages,
    pendingTasks
  });
});

// --- Housekeeping Tasks CRUD ---
router.get('/tasks', (_req, res) => {
  const rows = db.prepare(`
    SELECT ht.*, r.room_number, r.name as room_name
    FROM housekeeping_tasks ht
    JOIN rooms r ON r.id = ht.room_id
    ORDER BY ht.id DESC
  `).all();
  res.json(rows);
});

router.post('/tasks', (req, res) => {
  const { room_id, title, assigned_to = 'Elena R.', priority = 'normal', notes = '' } = req.body;
  if (!room_id || !title) {
    return res.status(400).json({ error: 'room_id and title are required.' });
  }
  const info = db.prepare(`
    INSERT INTO housekeeping_tasks (room_id, title, assigned_to, priority, status, notes)
    VALUES (?, ?, ?, ?, 'pending', ?)
  `).run(Number(room_id), title.trim(), assigned_to.trim(), priority, notes);

  const created = db.prepare(`
    SELECT ht.*, r.room_number, r.name as room_name
    FROM housekeeping_tasks ht JOIN rooms r ON r.id = ht.room_id
    WHERE ht.id = ?
  `).get(info.lastInsertRowid);
  broadcast('TASK_CREATED', created);
  res.status(201).json(created);
});

router.patch('/tasks/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM housekeeping_tasks WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Task not found.' });

  const nextStatus = req.body.status ?? existing.status;
  db.prepare(`
    UPDATE housekeeping_tasks SET title = ?, assigned_to = ?, priority = ?, status = ?, notes = ? WHERE id = ?
  `).run(
    req.body.title ?? existing.title,
    req.body.assigned_to ?? existing.assigned_to,
    req.body.priority ?? existing.priority,
    nextStatus,
    req.body.notes ?? existing.notes,
    existing.id
  );

  if (nextStatus === 'completed') {
    db.prepare("UPDATE rooms SET housekeeping_status = 'clean' WHERE id = ?").run(existing.room_id);
    const updatedRoom = db.prepare('SELECT * FROM rooms WHERE id = ?').get(existing.room_id);
    if (updatedRoom) {
      updatedRoom.amenities = JSON.parse(updatedRoom.amenities || '[]');
      broadcast('ROOM_UPDATED', updatedRoom);
    }
  }

  const updated = db.prepare(`
    SELECT ht.*, r.room_number, r.name as room_name
    FROM housekeeping_tasks ht JOIN rooms r ON r.id = ht.room_id
    WHERE ht.id = ?
  `).get(existing.id);
  broadcast('TASK_UPDATED', updated);
  res.json(updated);
});

router.delete('/tasks/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM housekeeping_tasks WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Task not found.' });
  db.prepare('DELETE FROM housekeeping_tasks WHERE id = ?').run(existing.id);
  broadcast('TASK_DELETED', { id: existing.id });
  res.json({ deleted: true, id: existing.id });
});

// --- Invoices CRUD ---
router.get('/invoices', (_req, res) => {
  const rows = db.prepare('SELECT * FROM invoices ORDER BY id DESC').all();
  res.json(rows);
});

router.patch('/invoices/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Invoice not found.' });

  const addCharge = Number(req.body.add_service_charge || 0);
  const service_charges = req.body.service_charges !== undefined
    ? Number(req.body.service_charges)
    : Number((existing.service_charges + addCharge).toFixed(2));
  const subtotal = Number(existing.room_charges) + service_charges;
  const tax_amount = Number((subtotal * 0.12).toFixed(2));
  const total_amount = Number((subtotal + tax_amount).toFixed(2));
  const status = req.body.status ?? existing.status;
  const notes = req.body.notes ?? existing.notes;

  db.prepare(`
    UPDATE invoices SET service_charges = ?, tax_amount = ?, total_amount = ?, status = ?, notes = ? WHERE id = ?
  `).run(service_charges, tax_amount, total_amount, status, notes, existing.id);

  const updated = db.prepare('SELECT * FROM invoices WHERE id = ?').get(existing.id);
  broadcast('INVOICE_UPDATED', updated);
  if (status === 'paid' && existing.status !== 'paid') {
    createNotification('billing', `Invoice ${updated.invoice_number} Paid`, `${updated.guest_name} settled $${updated.total_amount}.`);
  }
  res.json(updated);
});

router.delete('/invoices/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Invoice not found.' });
  db.prepare('DELETE FROM invoices WHERE id = ?').run(existing.id);
  broadcast('INVOICE_DELETED', { id: existing.id });
  res.json({ deleted: true, id: existing.id });
});

// --- Notifications ---
router.get('/notifications', (_req, res) => {
  const rows = db.prepare('SELECT * FROM notifications ORDER BY id DESC LIMIT 30').all();
  res.json(rows);
});

router.post('/notifications/mark-read', (_req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1').run();
  broadcast('NOTIFICATIONS_READ', {});
  res.json({ ok: true });
});

export default router;
