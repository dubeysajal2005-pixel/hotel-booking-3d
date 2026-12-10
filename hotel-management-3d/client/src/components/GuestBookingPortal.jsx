import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Send, Sparkles, Users } from 'lucide-react';
import HotelScene3D from './three/HotelScene3D';

function daysBetween(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24));
  return Number.isFinite(diff) && diff > 0 ? diff : 1;
}

export default function GuestBookingPortal({
  rooms,
  preselectedRoom,
  onCreateBooking,
  onSendMessage,
  onShowToast
}) {
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

  const availableRooms = useMemo(
    () => rooms.filter((r) => r.status === 'available' || r.id === preselectedRoom?.id),
    [rooms, preselectedRoom]
  );

  const [selectedRoomId, setSelectedRoomId] = useState(
    preselectedRoom?.id || availableRooms[0]?.id || rooms[0]?.id || ''
  );

  const activeRoom = useMemo(
    () => rooms.find((r) => Number(r.id) === Number(selectedRoomId)) || availableRooms[0] || rooms[0],
    [rooms, selectedRoomId, availableRooms]
  );

  const [bookingForm, setBookingForm] = useState({
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    guests_count: 2,
    check_in: today,
    check_out: nextWeek,
    special_requests: ''
  });

  const [msgForm, setMsgForm] = useState({
    sender_name: '',
    sender_email: '',
    room_number: '',
    category: 'concierge',
    subject: '',
    body: ''
  });

  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [submittingMsg, setSubmittingMsg] = useState(false);

  const nights = daysBetween(bookingForm.check_in, bookingForm.check_out);
  const estTotal = activeRoom ? nights * activeRoom.price_per_night : 0;

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!activeRoom) return;
    setSubmittingBooking(true);
    try {
      const created = await onCreateBooking({
        ...bookingForm,
        room_id: activeRoom.id,
        status: 'confirmed'
      });
      onShowToast(`Reservation ${created.booking_code} confirmed for Room ${activeRoom.room_number}!`);
      setBookingForm((prev) => ({
        ...prev,
        guest_name: '',
        guest_email: '',
        guest_phone: '',
        special_requests: ''
      }));
    } catch (err) {
      onShowToast(err.message, 'error');
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleMsgSubmit = async (e) => {
    e.preventDefault();
    setSubmittingMsg(true);
    try {
      await onSendMessage({
        ...msgForm,
        sender_role: 'guest'
      });
      onShowToast('Message delivered live to the Hotel Concierge Inbox!');
      setMsgForm({
        sender_name: '',
        sender_email: '',
        room_number: '',
        category: 'concierge',
        subject: '',
        body: ''
      });
    } catch (err) {
      onShowToast(err.message, 'error');
    } finally {
      setSubmittingMsg(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Interactive 3D Suite Preview */}
        <div className="space-y-4 xl:col-span-6">
          <div className="glass-panel rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" /> Interactive 3D Suite Tour
                </span>
                <h2 className="font-display mt-1 text-2xl font-bold text-white">
                  {activeRoom ? `${activeRoom.name} (Room ${activeRoom.room_number})` : 'Select a Room'}
                </h2>
              </div>
              {activeRoom && (
                <div className="text-right">
                  <div className="text-xl font-bold text-amber-300">${activeRoom.price_per_night}</div>
                  <div className="text-xs text-slate-400">per night</div>
                </div>
              )}
            </div>

            <HotelScene3D
              rooms={rooms}
              selectedRoom={activeRoom}
              onSelectRoom={(r) => setSelectedRoomId(r.id)}
              heightClass="h-[360px]"
              initialViewMode="interior"
            />

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Choose Suite / Room from Inventory
              </label>
              <div className="grid max-h-40 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {rooms.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRoomId(r.id)}
                    className={`flex items-center justify-between rounded-xl border p-2.5 text-left transition ${
                      Number(activeRoom?.id) === Number(r.id)
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Room {r.room_number} · {r.type}
                      </div>
                      <div className="text-[11px] text-slate-400">{r.name}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-amber-300">${r.price_per_night}</div>
                      <div
                        className={`text-[10px] capitalize ${
                          r.status === 'available' ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {r.status}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Guest Booking & Concierge Message Forms */}
        <div className="space-y-6 xl:col-span-6">
          {/* Book a Stay Form */}
          <form onSubmit={handleBookSubmit} className="glass-panel rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-amber-300" />
                <h3 className="font-display text-xl font-bold text-white">Instant Room Reservation</h3>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
                Live Confirmation
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Guest Full Name *"
                value={bookingForm.guest_name}
                onChange={(e) => setBookingForm({ ...bookingForm, guest_name: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
              />
              <input
                required
                type="email"
                placeholder="Email Address *"
                value={bookingForm.guest_email}
                onChange={(e) => setBookingForm({ ...bookingForm, guest_email: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
              />
              <input
                placeholder="Phone Number"
                value={bookingForm.guest_phone}
                onChange={(e) => setBookingForm({ ...bookingForm, guest_phone: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
              />
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2.5">
                <Users className="h-4 w-4 text-slate-400" />
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={bookingForm.guests_count}
                  onChange={(e) => setBookingForm({ ...bookingForm, guests_count: e.target.value })}
                  className="w-full bg-transparent text-sm text-white outline-none"
                />
                <span className="text-xs text-slate-400">Guests</span>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Check-In Date</label>
                <input
                  required
                  type="date"
                  value={bookingForm.check_in}
                  onChange={(e) => setBookingForm({ ...bookingForm, check_in: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Check-Out Date</label>
                <input
                  required
                  type="date"
                  value={bookingForm.check_out}
                  onChange={(e) => setBookingForm({ ...bookingForm, check_out: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <textarea
              rows={2}
              placeholder="Special requests (airport pickup, champagne, dietary notes...)"
              value={bookingForm.special_requests}
              onChange={(e) => setBookingForm({ ...bookingForm, special_requests: e.target.value })}
              className="mt-3 w-full rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-3">
              <div>
                <div className="text-xs text-slate-400">
                  {nights} night(s) × ${activeRoom?.price_per_night ?? 0}
                </div>
                <div className="text-lg font-bold text-amber-300">Total: ${estTotal.toLocaleString()}</div>
              </div>
              <button
                type="submit"
                disabled={submittingBooking || !activeRoom}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submittingBooking ? 'Booking...' : 'Confirm Reservation'}
              </button>
            </div>
          </form>

          {/* Direct Guest Message -> Live Inbox */}
          <form onSubmit={handleMsgSubmit} className="glass-panel rounded-2xl p-6">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send className="h-5 w-5 text-sky-300" />
                <h3 className="font-display text-lg font-bold text-white">Message Concierge / Front Desk</h3>
              </div>
              <span className="text-xs text-slate-400">Real-time WebSocket delivery</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                required
                placeholder="Your Name *"
                value={msgForm.sender_name}
                onChange={(e) => setMsgForm({ ...msgForm, sender_name: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
              />
              <input
                placeholder="Room # (optional)"
                value={msgForm.room_number}
                onChange={(e) => setMsgForm({ ...msgForm, room_number: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
              />
              <select
                value={msgForm.category}
                onChange={(e) => setMsgForm({ ...msgForm, category: e.target.value })}
                className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
              >
                <option value="concierge">Concierge</option>
                <option value="room_service">Room Service</option>
                <option value="booking">Booking Inquiry</option>
                <option value="vip">VIP Request</option>
              </select>
            </div>

            <input
              required
              placeholder="Subject *"
              value={msgForm.subject}
              onChange={(e) => setMsgForm({ ...msgForm, subject: e.target.value })}
              className="mt-3 w-full rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2 text-sm text-white outline-none focus:border-sky-400"
            />
            <textarea
              required
              rows={2}
              placeholder="Write your request or message..."
              value={msgForm.body}
              onChange={(e) => setMsgForm({ ...msgForm, body: e.target.value })}
              className="mt-3 w-full rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2 text-sm text-white outline-none focus:border-sky-400"
            />
            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={submittingMsg}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {submittingMsg ? 'Sending...' : 'Send Live Message'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
