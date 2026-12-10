import React from 'react';
import {
  BedDouble,
  CalendarCheck,
  DollarSign,
  MessageSquareDot,
  Sparkles,
  ArrowUpRight,
  Wrench,
  CheckCircle2
} from 'lucide-react';
import HotelScene3D from './three/HotelScene3D';

const STATUS_BADGE = {
  available: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  reserved: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  occupied: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  maintenance: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
};

export default function OverviewView({
  rooms,
  analytics,
  notifications,
  selectedRoom,
  onSelectRoom,
  onQuickStatusChange,
  onNavigate,
  onQuickBookRoom
}) {
  const kpis = [
    {
      label: 'Occupancy Rate',
      value: `${analytics?.occupancyRate ?? 0}%`,
      sub: `${(analytics?.occupiedCount ?? 0) + (analytics?.reservedCount ?? 0)} / ${analytics?.totalRooms ?? 0} rooms active`,
      icon: BedDouble,
      accent: 'text-sky-300 bg-sky-500/15'
    },
    {
      label: 'Active Bookings',
      value: analytics?.activeBookings ?? 0,
      sub: `${analytics?.availableCount ?? 0} rooms ready now`,
      icon: CalendarCheck,
      accent: 'text-emerald-300 bg-emerald-500/15'
    },
    {
      label: 'Total Billing',
      value: `$${(analytics?.totalRevenue ?? 0).toLocaleString()}`,
      sub: `$${(analytics?.paidRevenue ?? 0).toLocaleString()} settled`,
      icon: DollarSign,
      accent: 'text-amber-300 bg-amber-500/15'
    },
    {
      label: 'Unread Guest Messages',
      value: analytics?.unreadMessages ?? 0,
      sub: `${analytics?.pendingTasks ?? 0} housekeeping tasks open`,
      icon: MessageSquareDot,
      accent: 'text-rose-300 bg-rose-500/15'
    }
  ];

  const activeRoom = selectedRoom || rooms[0];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="glass-panel rounded-2xl p-5 transition hover:border-amber-400/30">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{item.label}</p>
                  <p className="mt-2 text-2xl font-bold text-white">{item.value}</p>
                  <p className="mt-1 text-xs text-slate-400">{item.sub}</p>
                </div>
                <div className={`rounded-xl p-2.5 ${item.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main 3D Tower + Selected Room Inspector */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <HotelScene3D
            rooms={rooms}
            selectedRoom={activeRoom}
            onSelectRoom={onSelectRoom}
            heightClass="h-[520px]"
          />
        </div>

        <div className="flex flex-col gap-4 xl:col-span-4">
          {/* Selected 3D Room Inspector Card */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-3.5 w-3.5" /> 3D Room Inspector
              </span>
              {activeRoom && (
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                    STATUS_BADGE[activeRoom.status] || STATUS_BADGE.available
                  }`}
                >
                  {activeRoom.status}
                </span>
              )}
            </div>

            {activeRoom ? (
              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-display text-xl font-bold text-white">
                      Room {activeRoom.room_number}
                    </h3>
                    <span className="text-lg font-bold text-amber-300">
                      ${activeRoom.price_per_night}
                      <span className="text-xs font-normal text-slate-400"> / night</span>
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-200">{activeRoom.name}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Floor {activeRoom.floor} · {activeRoom.wing} Wing · {activeRoom.type} · Up to{' '}
                    {activeRoom.capacity} guests
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">{activeRoom.description}</p>

                <div className="flex flex-wrap gap-1.5">
                  {(activeRoom.amenities || []).map((am) => (
                    <span
                      key={am}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300"
                    >
                      {am}
                    </span>
                  ))}
                </div>

                {/* Instant Status Switcher (updates 3D Tower live) */}
                <div>
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Instant Status Control
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {['available', 'reserved', 'occupied', 'maintenance'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onQuickStatusChange(activeRoom.id, st)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-medium capitalize transition ${
                          activeRoom.status === st
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onQuickBookRoom(activeRoom)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
                  >
                    Book This Room <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('rooms')}
                    className="rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                  >
                    Edit Room
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-400">Select any room in the 3D tower to inspect.</p>
            )}
          </div>

          {/* Live Notifications Feed */}
          <div className="glass-panel flex-1 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Live Hotel Feed
              </h4>
              <button
                type="button"
                onClick={() => onNavigate('messages')}
                className="text-xs text-amber-300 hover:underline"
              >
                Open Inbox
              </button>
            </div>
            <div className="mt-3 max-h-44 space-y-2.5 overflow-y-auto pr-1">
              {notifications.slice(0, 6).map((n) => (
                <div
                  key={n.id}
                  className="flex items-start gap-2.5 rounded-xl border border-white/5 bg-white/[0.03] p-2.5"
                >
                  {n.type === 'message' ? (
                    <MessageSquareDot className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  ) : n.type === 'room' ? (
                    <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{n.title}</p>
                    <p className="line-clamp-2 text-[11px] text-slate-400">{n.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
