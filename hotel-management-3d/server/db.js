import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'hotel.db');

const db = new DatabaseSync(dbPath);

// Enable foreign keys and WAL mode for reliable concurrent reads/writes
db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
`);

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_number TEXT NOT NULL UNIQUE,
      floor INTEGER NOT NULL,
      wing TEXT NOT NULL DEFAULT 'North',
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      price_per_night REAL NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 2,
      status TEXT NOT NULL DEFAULT 'available',
      housekeeping_status TEXT NOT NULL DEFAULT 'clean',
      amenities TEXT NOT NULL DEFAULT '[]',
      description TEXT NOT NULL DEFAULT '',
      accent_color TEXT NOT NULL DEFAULT '#D4AF37',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      room_id INTEGER NOT NULL,
      guest_name TEXT NOT NULL,
      guest_email TEXT NOT NULL,
      guest_phone TEXT NOT NULL DEFAULT '',
      guests_count INTEGER NOT NULL DEFAULT 1,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      total_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      special_requests TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      thread_id TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      sender_email TEXT NOT NULL DEFAULT '',
      sender_role TEXT NOT NULL DEFAULT 'guest',
      room_number TEXT DEFAULT '',
      category TEXT NOT NULL DEFAULT 'inquiry',
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS housekeeping_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      assigned_to TEXT NOT NULL DEFAULT 'Elena R.',
      priority TEXT NOT NULL DEFAULT 'normal',
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL UNIQUE,
      booking_id INTEGER,
      guest_name TEXT NOT NULL,
      room_number TEXT NOT NULL,
      room_charges REAL NOT NULL DEFAULT 0,
      service_charges REAL NOT NULL DEFAULT 0,
      tax_amount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'unpaid',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) as count FROM rooms').get();
  if (countRow.count === 0) {
    seedInitialData();
  }
}

function seedInitialData() {
  const rooms = [
    // Floor 1 - Deluxe Garden & Atrium
    ['101', 1, 'West', 'Atrium Deluxe King', 'Deluxe', 195, 2, 'available', 'clean', JSON.stringify(['King Bed', 'Rain Shower', '55" Smart TV', 'Espresso Bar']), 'Serene courtyard-facing deluxe suite with warm oak finishes.', '#10B981'],
    ['102', 1, 'West', 'Garden Terrace Queen', 'Deluxe', 180, 2, 'occupied', 'clean', JSON.stringify(['Queen Bed', 'Private Patio', 'High-Speed Wi-Fi', 'Mini Bar']), 'Direct garden terrace access with private lounge seating.', '#38BDF8'],
    ['103', 1, 'East', 'Botanical Twin', 'Standard', 155, 2, 'available', 'clean', JSON.stringify(['Twin Beds', 'Workspace', 'Acoustic Glass', 'Tea Station']), 'Bright minimalist room overlooking the illuminated palm court.', '#10B981'],
    ['104', 1, 'East', 'Courtyard Studio', 'Standard', 165, 2, 'maintenance', 'needs_cleaning', JSON.stringify(['King Bed', 'Walk-in Closet', 'Bluetooth Audio']), 'Scheduled lighting calibration and deep refreshment.', '#F43F5E'],

    // Floor 2 - Executive Skyview
    ['201', 2, 'West', 'Executive Skyline King', 'Executive', 285, 2, 'reserved', 'clean', JSON.stringify(['King Bed', 'Lounge Sofa', 'City Panorama', 'Nespresso']), 'Elevated corner views with dedicated executive workspace.', '#F59E0B'],
    ['202', 2, 'West', 'Harbor Executive Suite', 'Executive', 310, 3, 'occupied', 'clean', JSON.stringify(['King Bed', 'Soaking Tub', 'Balcony', 'Club Access']), 'Includes Executive Lounge breakfast and twilight cocktails.', '#38BDF8'],
    ['203', 2, 'East', 'Horizon Club Queen', 'Executive', 265, 2, 'available', 'clean', JSON.stringify(['Queen Bed', 'Marble Bath', 'Smart Blinds', 'Air Purifier']), 'Automated circadian lighting and floor-to-ceiling windows.', '#10B981'],
    ['204', 2, 'East', 'Metropolitan Corner', 'Executive', 295, 3, 'available', 'needs_cleaning', JSON.stringify(['King Bed', 'Wrap Glass', 'Bar Cart', '65" OLED']), 'Dual-aspect city views with bespoke brass lighting.', '#10B981'],

    // Floor 3 - Panoramic Suites
    ['301', 3, 'West', 'Aurelia Panoramic Suite', 'Suite', 440, 4, 'occupied', 'clean', JSON.stringify(['Master King', 'Living Salon', 'Jacuzzi', 'Butler Call']), 'Signature 950 sq ft suite with private dining salon.', '#38BDF8'],
    ['302', 3, 'West', 'Velvet Horizon Suite', 'Suite', 420, 3, 'available', 'clean', JSON.stringify(['King Bed', 'Private Terrace', 'Wine Fridge', 'Dyson Suite']), 'Curated contemporary art and sunset balcony views.', '#10B981'],
    ['303', 3, 'East', 'Celestial Spa Suite', 'Suite', 475, 2, 'reserved', 'clean', JSON.stringify(['King Bed', 'Private Sauna', 'Chromotherapy', 'Lounge']), 'In-suite cedar sauna and aromatherapy rain shower.', '#F59E0B'],
    ['304', 3, 'East', 'Ambassador Two-Bedroom', 'Suite', 540, 4, 'available', 'clean', JSON.stringify(['2 King Beds', 'Kitchenette', 'Dining Table', '2 Baths']), 'Ideal for families or VIP delegations seeking privacy.', '#10B981'],

    // Floor 4 - Presidential Penthouses
    ['401', 4, 'West', 'Sovereign Sky Penthouse', 'Penthouse', 890, 4, 'reserved', 'clean', JSON.stringify(['Private Pool Access', 'Grand Piano', '24/7 Butler', 'Helipad Transfer']), 'Crown jewel penthouse directly below the rooftop infinity deck.', '#F59E0B'],
    ['402', 4, 'East', 'Imperial Crown Penthouse', 'Penthouse', 980, 6, 'available', 'clean', JSON.stringify(['360° Terrace', 'Private Chef', 'Cinema Room', 'Bar']), 'Full-wing rooftop sanctuary with panoramic skyline views.', '#10B981']
  ];

  const insertRoom = db.prepare(`
    INSERT INTO rooms (room_number, floor, wing, name, type, price_per_night, capacity, status, housekeeping_status, amenities, description, accent_color)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const r of rooms) insertRoom.run(...r);

  const today = new Date();
  const fmt = (offset) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  };

  const bookings = [
    ['AUR-1042', 2, 'Aarav Mehta', 'aarav.mehta@example.com', '+91 98201 44120', 2, fmt(-1), fmt(2), 540, 'checked_in', 'Extra hypoallergenic pillows and late checkout request.'],
    ['AUR-1043', 6, 'Sophia Laurent', 'sophia.laurent@example.com', '+33 6 42 18 90 11', 2, fmt(-2), fmt(1), 930, 'checked_in', 'Champagne on arrival; quiet upper corner preferred.'],
    ['AUR-1044', 9, 'Vikramaditya Rao', 'vikram.rao@example.com', '+91 98112 77890', 3, fmt(-1), fmt(3), 1760, 'checked_in', 'Private airport sedan pickup arranged.'],
    ['AUR-1045', 5, 'Elena Rostova', 'elena.r@example.com', '+44 7700 900412', 1, fmt(1), fmt(4), 855, 'confirmed', 'Early check-in around 11:00 AM if possible.'],
    ['AUR-1046', 11, 'Marcus Vance', 'mvance@example.com', '+1 415 555 0198', 2, fmt(2), fmt(5), 1425, 'confirmed', 'Anniversary stay — rose petals setup requested.'],
    ['AUR-1047', 13, 'Zara Al-Mansoor', 'zara.m@example.com', '+971 50 441 9920', 4, fmt(1), fmt(4), 2670, 'confirmed', 'VIP security coordination and vegan dining menu.']
  ];

  const insertBooking = db.prepare(`
    INSERT INTO bookings (booking_code, room_id, guest_name, guest_email, guest_phone, guests_count, check_in, check_out, total_amount, status, special_requests)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const b of bookings) insertBooking.run(...b);

  const messages = [
    ['thread-102', 'Aarav Mehta', 'aarav.mehta@example.com', 'guest', '102', 'room_service', 'Late Checkout & Breakfast Tray', 'Hi Concierge! Could we extend our checkout to 2:00 PM tomorrow and schedule an espresso & croissant tray at 8:30 AM?', 0, 'open'],
    ['thread-202', 'Sophia Laurent', 'sophia.laurent@example.com', 'guest', '202', 'concierge', 'Spa Reservation Request', 'Hello! Is there availability for a couples aromatherapy massage at 6:00 PM today?', 0, 'open'],
    ['thread-301', 'Vikramaditya Rao', 'vikram.rao@example.com', 'guest', '301', 'vip', 'Private Cabana at Rooftop Pool', 'We would love to reserve the sunset cabana by the rooftop infinity pool for tonight at 7 PM.', 1, 'replied'],
    ['thread-301', 'Aurelia Concierge', 'concierge@aureliahotel.com', 'staff', '301', 'vip', 'Re: Private Cabana at Rooftop Pool', 'Confirmed, Mr. Rao! Cabana #1 is reserved for you at 7:00 PM with complimentary sparkling refreshments.', 1, 'replied'],
    ['thread-401', 'Zara Al-Mansoor', 'zara.m@example.com', 'guest', '401', 'booking', 'Helipad Arrival Timing', 'Our private transfer arrives at 15:30 local time tomorrow. Please share the rooftop access protocol.', 0, 'open']
  ];

  const insertMsg = db.prepare(`
    INSERT INTO messages (thread_id, sender_name, sender_email, sender_role, room_number, category, subject, body, is_read, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const m of messages) insertMsg.run(...m);

  const tasks = [
    [4, 'Smart Lighting & HVAC Calibration', 'Marcus K.', 'high', 'in_progress', 'Testing dimmer relay before reopening room 104.'],
    [8, 'Turnover Deep Clean & Linen Refresh', 'Elena R.', 'normal', 'pending', 'Guest checked out early; prepare for walk-in readiness.'],
    [9, 'Evening Turndown & Floral Refresh', 'Priya S.', 'normal', 'pending', 'VIP suite turndown at 6:30 PM.'],
    [13, 'Penthouse Pre-Arrival Inspection', 'Elena R.', 'high', 'completed', 'Private pool deck & piano tuned for tomorrow arrival.']
  ];

  const insertTask = db.prepare(`
    INSERT INTO housekeeping_tasks (room_id, title, assigned_to, priority, status, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const t of tasks) insertTask.run(...t);

  const invoices = [
    ['INV-2026-001', 1, 'Aarav Mehta', '102', 540, 45, 70.20, 655.20, 'unpaid', 'Includes mini-bar & espresso service'],
    ['INV-2026-002', 2, 'Sophia Laurent', '202', 930, 140, 128.40, 1198.40, 'unpaid', 'Includes welcome champagne'],
    ['INV-2026-003', 3, 'Vikramaditya Rao', '301', 1760, 220, 237.60, 2217.60, 'paid', 'Settled via corporate card'],
    ['INV-2026-004', 4, 'Elena Rostova', '201', 855, 0, 102.60, 957.60, 'unpaid', 'Pre-arrival reservation deposit pending']
  ];

  const insertInv = db.prepare(`
    INSERT INTO invoices (invoice_number, booking_id, guest_name, room_number, room_charges, service_charges, tax_amount, total_amount, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const inv of invoices) insertInv.run(...inv);

  const notifications = [
    ['message', 'New Message from Room 102', 'Aarav Mehta requested a 2:00 PM late checkout and breakfast tray.', 0],
    ['message', 'VIP Inquiry for Penthouse 401', 'Zara Al-Mansoor sent helipad arrival details for tomorrow.', 0],
    ['booking', 'Checked-In: Room 301', 'Vikramaditya Rao checked into Aurelia Panoramic Suite.', 1]
  ];

  const insertNotif = db.prepare(`
    INSERT INTO notifications (type, title, detail, is_read)
    VALUES (?, ?, ?, ?)
  `);
  for (const n of notifications) insertNotif.run(...n);
}

export default db;
