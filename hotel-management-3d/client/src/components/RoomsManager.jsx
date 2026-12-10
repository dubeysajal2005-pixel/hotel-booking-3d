import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Box, X } from 'lucide-react';

const STATUS_BADGE = {
  available: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  reserved: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  occupied: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  maintenance: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
};

export default function RoomsManager({
  rooms,
  onCreateRoom,
  onUpdateRoom,
  onDeleteRoom,
  onFocusIn3D,
  onShowToast
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    room_number: '',
    floor: 1,
    wing: 'West',
    name: '',
    type: 'Deluxe',
    price_per_night: 220,
    capacity: 2,
    status: 'available',
    housekeeping_status: 'clean',
    amenitiesText: 'King Bed, Smart TV, Rain Shower',
    description: ''
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      room_number: '',
      floor: 2,
      wing: 'East',
      name: '',
      type: 'Deluxe',
      price_per_night: 240,
      capacity: 2,
      status: 'available',
      housekeeping_status: 'clean',
      amenitiesText: 'King Bed, Smart TV, Espresso Bar',
      description: ''
    });
    setModalOpen(true);
  };

  const openEdit = (room) => {
    setEditing(room);
    setForm({
      room_number: room.room_number,
      floor: room.floor,
      wing: room.wing,
      name: room.name,
      type: room.type,
      price_per_night: room.price_per_night,
      capacity: room.capacity,
      status: room.status,
      housekeeping_status: room.housekeeping_status,
      amenitiesText: (room.amenities || []).join(', '),
      description: room.description || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      room_number: form.room_number,
      floor: Number(form.floor),
      wing: form.wing,
      name: form.name,
      type: form.type,
      price_per_night: Number(form.price_per_night),
      capacity: Number(form.capacity),
      status: form.status,
      housekeeping_status: form.housekeeping_status,
      amenities: form.amenitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description: form.description
    };

    try {
      if (editing) {
        await onUpdateRoom(editing.id, payload);
        onShowToast(`Room ${payload.room_number} updated (3D model synced)`);
      } else {
        await onCreateRoom(payload);
        onShowToast(`Room ${payload.room_number} added to 3D Hotel Tower`);
      }
      setModalOpen(false);
    } catch (err) {
      onShowToast(err.message, 'error');
    }
  };

  const handleDelete = async (room) => {
    try {
      await onDeleteRoom(room.id);
      onShowToast(`Room ${room.room_number} deleted`);
    } catch (err) {
      onShowToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Rooms & 3D Floor Inventory</h2>
          <p className="text-xs text-slate-400">
            Adding, updating, or deleting a room dynamically updates the live 3D Hotel Tower.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
        >
          <Plus className="h-4 w-4" /> Add Room to 3D Tower
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rooms.map((room) => (
          <div key={room.id} className="glass-panel flex flex-col justify-between rounded-2xl p-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Floor {room.floor} · {room.wing} Wing
                  </span>
                  <h3 className="mt-0.5 text-lg font-bold text-white">
                    Room {room.room_number} — {room.name}
                  </h3>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                    STATUS_BADGE[room.status] || STATUS_BADGE.available
                  }`}
                >
                  {room.status}
                </span>
              </div>

              <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
                <span>{room.type}</span>
                <span>•</span>
                <span>Up to {room.capacity} guests</span>
                <span>•</span>
                <span className="font-semibold text-amber-300">${room.price_per_night}/night</span>
              </div>

              <p className="mt-3 line-clamp-2 text-xs text-slate-300">{room.description}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {(room.amenities || []).map((am) => (
                  <span key={am} className="rounded-lg bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
                    {am}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => onFocusIn3D(room)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:underline"
              >
                <Box className="h-3.5 w-3.5" /> View in 3D
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(room)}
                  className="rounded-lg bg-white/5 p-1.5 text-slate-300 hover:bg-white/15 hover:text-white"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(room)}
                  className="rounded-lg bg-rose-500/15 p-1.5 text-rose-300 hover:bg-rose-500/30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form onSubmit={handleSave} className="glass-panel w-full max-w-lg rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">
                {editing ? `Edit Room ${editing.room_number}` : 'Add New Room'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Room Number (e.g. 205)"
                value={form.room_number}
                onChange={(e) => setForm({ ...form, room_number: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              />
              <input
                required
                placeholder="Room Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              />
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Floor</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={10}
                  value={form.floor}
                  onChange={(e) => setForm({ ...form, floor: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Wing</label>
                <select
                  value={form.wing}
                  onChange={(e) => setForm({ ...form, wing: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                >
                  <option value="West">West</option>
                  <option value="East">East</option>
                  <option value="North">North</option>
                  <option value="South">South</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Category</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                >
                  <option value="Standard">Standard</option>
                  <option value="Deluxe">Deluxe</option>
                  <option value="Executive">Executive</option>
                  <option value="Suite">Suite</option>
                  <option value="Penthouse">Penthouse</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Price / Night ($)</label>
                <input
                  required
                  type="number"
                  min={50}
                  value={form.price_per_night}
                  onChange={(e) => setForm({ ...form, price_per_night: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                >
                  <option value="available">Available</option>
                  <option value="reserved">Reserved</option>
                  <option value="occupied">Occupied</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Max Guests</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
              <input
                placeholder="Amenities (comma-separated)"
                value={form.amenitiesText}
                onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })}
                className="sm:col-span-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              />
              <textarea
                rows={2}
                placeholder="Room description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="sm:col-span-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
              >
                {editing ? 'Save Changes' : 'Create Room'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
