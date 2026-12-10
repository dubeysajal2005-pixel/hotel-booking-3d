import { Router } from 'express';
import db from '../db.js';
import { broadcast, createNotification } from '../realtime.js';

const router = Router();

const ROOM_STATUS_BY_BOOKING = {
  confirmed: { status: 'reserved', color: '#F59E0B' },
  checked_in: { status: 'occupied', color: '#38BDF8' },
  checked_out: { status: 'available', color: '#10B981' },
  cancelled: { status: 'available', color: '#10B981' }
};

function getNights(checkIn, checkOut) {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

function hydrateBooking(row) {
  if (!row) return null;
  const room = db.prepare('SELECT room_number, name, type, floor, price_per_night FROM rooms WHERE id = ?').get(row.room_id);
  return {
    ...row,
    room_number: room?.room_number ?? 'N/A',
    room_name: room?.name ?? 'Unknown Room',
    room_type: room?.type ?? '',
    floor: room?.floor ?? 1
  };
}

function syncRoomForBooking(roomId, bookingStatus) {
  const mapping = ROOM_STATUS_BY_BOOKING[bookingStatus];
  if (!mapping) return;
  const hk = bookingStatus === 'checked_out' ? 'needs_cleaning' : 'clean';
  db.prepare('UPDATE rooms SET status = ?, accent_color = ?, housekeeping_status = ? WHERE id = ?')
    .run(mapping.status, mapping.color, hk, roomId);
  const updatedRoom = db.prepare('SELECT * FROM rooms WHERE id = ?').get(roomId);
  if (updatedRoom) {
    updatedRoom.amenities = JSON.parse(updatedRoom.amenities || '[]');
    broadcast('ROOM_UPDATED', updatedRoom);
  }
}

router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC, id DESC').all();
  res.json(rows.map(hydrateBooking));
});

router.post('/', (req, res) => {
  try {
    const {
      room_id,
      guest_name,
      guest_email,
      guest_phone = '',
      guests_count = 1,
      check_in,
      check_out,
      status = 'confirmed',
      special_requests = ''
    } = req.body;

    if (!room_id || !guest_name || !guest_email || !check_in || !check_out) {
      return res.status(400).json({ error: 'room_id, guest_name, guest_email, check_in, and check_out are required.' });
    }

    const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(Number(room_id));
    if (!room) return res.status(404).json({ error: 'Selected room does not exist.' });

    const nights = getNights(check_in, check_out);
    const total_amount = Number((nights * room.price_per_night).toFixed(2));
    const booking_code = `AUR-${Math.floor(1000 + Math.random() * 9000)}`;

    const info = db.prepare(`
      INSERT INTO bookings (booking_code, room_id, guest_name, guest_email, guest_phone, guests_count, check_in, check_out, total_amount, status, special_requests)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      booking_code,
      room.id,
      guest_name.trim(),
      guest_email.trim(),
      guest_phone.trim(),
      Number(guests_count),
      check_in,
      check_out,
      total_amount,
      status,
      special_requests
    );

    syncRoomForBooking(room.id, status);

    // Auto-generate invoice for the new booking
    const tax = Number((total_amount * 0.12).toFixed(2));
    const grandTotal = Number((total_amount + tax).toFixed(2));
    const invNo = `INV-${new Date().getFullYear()}-${String(info.lastInsertRowid).padStart(3, '0')}`;
    const invInfo = db.prepare(`
      INSERT INTO invoices (invoice_number, booking_id, guest_name, room_number, room_charges, service_charges, tax_amount, total_amount, status, notes)
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, 'unpaid', ?)
    `).run(invNo, info.lastInsertRowid, guest_name.trim(), room.room_number, total_amount, tax, grandTotal, `${nights} night(s) in ${room.name}`);

    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invInfo.lastInsertRowid);
    broadcast('INVOICE_CREATED', invoice);

    const created = hydrateBooking(db.prepare('SELECT * FROM bookings WHERE id = ?').get(info.lastInsertRowid));
    broadcast('BOOKING_CREATED', created);
    createNotification(
      'booking',
      `New Booking ${created.booking_code}`,
      `${created.guest_name} reserved Room ${created.room_number} (${nights} nights · $${total_amount}).`
    );

    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Booking not found.' });

    const nextRoomId = req.body.room_id !== undefined ? Number(req.body.room_id) : existing.room_id;
    const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(nextRoomId);
    if (!room) return res.status(404).json({ error: 'Target room not found.' });

    const nextCheckIn = req.body.check_in ?? existing.check_in;
    const nextCheckOut = req.body.check_out ?? existing.check_out;
    const nextStatus = req.body.status ?? existing.status;

    const nights = getNights(nextCheckIn, nextCheckOut);
    const recalculatedTotal = req.body.total_amount !== undefined
      ? Number(req.body.total_amount)
      : Number((nights * room.price_per_night).toFixed(2));

    // Free old room if room changed
    if (nextRoomId !== existing.room_id) {
      syncRoomForBooking(existing.room_id, 'cancelled');
    }

    db.prepare(`
      UPDATE bookings
      SET room_id = ?, guest_name = ?, guest_email = ?, guest_phone = ?,
          guests_count = ?, check_in = ?, check_out = ?, total_amount = ?,
          status = ?, special_requests = ?
      WHERE id = ?
    `).run(
      nextRoomId,
      req.body.guest_name ?? existing.guest_name,
      req.body.guest_email ?? existing.guest_email,
      req.body.guest_phone ?? existing.guest_phone,
      req.body.guests_count !== undefined ? Number(req.body.guests_count) : existing.guests_count,
      nextCheckIn,
      nextCheckOut,
      recalculatedTotal,
      nextStatus,
      req.body.special_requests ?? existing.special_requests,
      existing.id
    );

    syncRoomForBooking(nextRoomId, nextStatus);

    if (nextStatus === 'checked_out') {
      db.prepare(`
        INSERT INTO housekeeping_tasks (room_id, title, assigned_to, priority, status, notes)
        VALUES (?, ?, 'Elena R.', 'high', 'pending', 'Auto-created on guest checkout.')
      `).run(nextRoomId, `Checkout Turnover — Room ${room.room_number}`);
      const tasks = db.prepare(`
        SELECT ht.*, r.room_number, r.name as room_name
        FROM housekeeping_tasks ht JOIN rooms r ON r.id = ht.room_id
        ORDER BY ht.id DESC LIMIT 1
      `).get();
      broadcast('TASK_CREATED', tasks);
    }

    const updated = hydrateBooking(db.prepare('SELECT * FROM bookings WHERE id = ?').get(existing.id));
    broadcast('BOOKING_UPDATED', updated);
    createNotification('booking', `Booking ${updated.booking_code} Updated`, `Status is now "${updated.status.replace('_', ' ')}" for Room ${updated.room_number}.`);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Booking not found.' });

  db.prepare('DELETE FROM bookings WHERE id = ?').run(existing.id);
  syncRoomForBooking(existing.room_id, 'cancelled');
  broadcast('BOOKING_DELETED', { id: existing.id, booking_code: existing.booking_code });
  createNotification('booking', `Booking ${existing.booking_code} Deleted`, `Reservation for ${existing.guest_name} was removed.`);
  res.json({ deleted: true, id: existing.id });
});

export default router;
