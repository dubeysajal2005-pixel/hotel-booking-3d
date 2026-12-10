import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  LogIn,
  LogOut,
  XCircle,
  X
} from 'lucide-react';

const STATUS_STYLES = {
  confirmed: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  checked_in: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  checked_out: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
};

export default function BookingsManager({
  bookings,
  rooms,
  onCreateBooking,
  onUpdateBooking,
  onDeleteBooking,
  onShowToast
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const today = new Date().toISOString().slice(0, 10);
  const twoDays = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    room_id: rooms[0]?.id || '',
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    guests_count: 2,
    check_in: today,
    check_out: twoDays,
    status: 'confirmed',
    special_requests: ''
  });

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        b.guest_name.toLowerCase().includes(q) ||
        b.booking_code.toLowerCase().includes(q) ||
        String(b.room_number).toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [bookings, search, statusFilter]);

  const openCreateModal = () => {
    setEditing(null);
    setForm({
      room_id: rooms.find((r) => r.status === 'available')?.id || rooms[0]?.id || '',
      guest_name: '',
      guest_email: '',
      guest_phone: '',
      guests_count: 2,
      check_in: today,
      check_out: twoDays,
      status: 'confirmed',
      special_requests: ''
    });
    setModalOpen(true);
  };

  const openEditModal = (booking) => {
    setEditing(booking);
    setForm({
      room_id: booking.room_id,
      guest_name: booking.guest_name,
      guest_email: booking.guest_email,
      guest_phone: booking.guest_phone || '',
      guests_count: booking.guests_count,
      check_in: booking.check_in,
      check_out: booking.check_out,
      status: booking.status,
      special_requests: booking.special_requests || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await onUpdateBooking(editing.id, form);
        onShowToast(`Updated booking ${editing.booking_code}`);
      } else {
        const created = await onCreateBooking(form);
        onShowToast(`Created booking ${created.booking_code}`);
      }
      setModalOpen(false);
    } catch (err) {
      onShowToast(err.message, 'error');
    }
  };

  const handleQuickAction = async (booking, nextStatus) => {
    try {
      await onUpdateBooking(booking.id, { status: nextStatus });
      onShowToast(`Booking ${booking.booking_code} marked as ${nextStatus.replace('_', ' ')}`);
    } catch (err) {
      onShowToast(err.message, 'error');
    }
  };

  const handleDelete = async (booking) => {
    try {
      await onDeleteBooking(booking.id);
      onShowToast(`Deleted booking ${booking.booking_code}`);
    } catch (err) {
      onShowToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[230px] flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest, code, or room..."
              className="w-full rounded-xl border border-white/10 bg-slate-900/70 py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['all', 'confirmed', 'checked_in', 'checked_out', 'cancelled'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium capitalize transition ${
                  statusFilter === st
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
        >
          <Plus className="h-4 w-4" /> New Booking
        </button>
      </div>

      {/* Table */}
      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Guest</th>
                <th className="px-4 py-3.5">Room</th>
                <th className="px-4 py-3.5">Stay Dates</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((b) => (
                <tr key={b.id} className="transition hover:bg-white/[0.02]">
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold text-amber-300">
                    {b.booking_code}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-white">{b.guest_name}</div>
                    <div className="text-xs text-slate-400">{b.guest_email}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-slate-200">Room {b.room_number}</div>
                    <div className="text-xs text-slate-400">{b.room_name}</div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-300">
                    <div>In: {b.check_in}</div>
                    <div className="text-slate-400">Out: {b.check_out}</div>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-white">
                    ${Number(b.total_amount).toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                        STATUS_STYLES[b.status] || STATUS_STYLES.confirmed
                      }`}
                    >
                      {b.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      {b.status === 'confirmed' && (
                        <button
                          type="button"
                          title="Check In"
                          onClick={() => handleQuickAction(b, 'checked_in')}
                          className="rounded-lg bg-sky-500/15 p-1.5 text-sky-300 transition hover:bg-sky-500/30"
                        >
                          <LogIn className="h-4 w-4" />
                        </button>
                      )}
                      {b.status === 'checked_in' && (
                        <button
                          type="button"
                          title="Check Out"
                          onClick={() => handleQuickAction(b, 'checked_out')}
                          className="rounded-lg bg-emerald-500/15 p-1.5 text-emerald-300 transition hover:bg-emerald-500/30"
                        >
                          <LogOut className="h-4 w-4" />
                        </button>
                      )}
                      {b.status === 'confirmed' && (
                        <button
                          type="button"
                          title="Cancel Booking"
                          onClick={() => handleQuickAction(b, 'cancelled')}
                          className="rounded-lg bg-amber-500/15 p-1.5 text-amber-300 transition hover:bg-amber-500/30"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Edit Booking"
                        onClick={() => openEditModal(b)}
                        className="rounded-lg bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="Delete Booking"
                        onClick={() => handleDelete(b)}
                        className="rounded-lg bg-rose-500/15 p-1.5 text-rose-300 transition hover:bg-rose-500/30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-400">
                    No bookings match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form onSubmit={handleSave} className="glass-panel w-full max-w-lg rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">
                {editing ? `Edit Booking ${editing.booking_code}` : 'Create New Booking'}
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
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-slate-400">Room</label>
                <select
                  required
                  value={form.room_id}
                  onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      Room {r.room_number} — {r.name} (${r.price_per_night}/nt · {r.status})
                    </option>
                  ))}
                </select>
              </div>
              <input
                required
                placeholder="Guest Full Name"
                value={form.guest_name}
                onChange={(e) => setForm({ ...form, guest_name: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              />
              <input
                required
                type="email"
                placeholder="Guest Email"
                value={form.guest_email}
                onChange={(e) => setForm({ ...form, guest_email: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              />
              <input
                placeholder="Phone"
                value={form.guest_phone}
                onChange={(e) => setForm({ ...form, guest_phone: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              />
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              >
                <option value="confirmed">Confirmed</option>
                <option value="checked_in">Checked In</option>
                <option value="checked_out">Checked Out</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Check In</label>
                <input
                  required
                  type="date"
                  value={form.check_in}
                  onChange={(e) => setForm({ ...form, check_in: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Check Out</label>
                <input
                  required
                  type="date"
                  value={form.check_out}
                  onChange={(e) => setForm({ ...form, check_out: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Special Requests"
                value={form.special_requests}
                onChange={(e) => setForm({ ...form, special_requests: e.target.value })}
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
                {editing ? 'Save Changes' : 'Create Booking'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
