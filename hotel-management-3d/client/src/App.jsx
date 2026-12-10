import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Building2,
  CalendarCheck,
  Compass,
  Hotel,
  MessageSquare,
  Receipt,
  Sparkles,
  Wifi,
  WifiOff
} from 'lucide-react';
import { api, connectHotelWebSocket } from './api/client';
import OverviewView from './components/OverviewView';
import GuestBookingPortal from './components/GuestBookingPortal';
import BookingsManager from './components/BookingsManager';
import RoomsManager from './components/RoomsManager';
import MessagesInbox from './components/MessagesInbox';
import OperationsBilling from './components/OperationsBilling';

const TABS = [
  { id: 'overview', label: '3D Command Center', icon: Building2 },
  { id: 'guest', label: 'Guest Portal & Tour', icon: Compass },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'rooms', label: 'Rooms', icon: Hotel },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'operations', label: 'Housekeeping & Billing', icon: Receipt }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [preselectedBookingRoom, setPreselectedBookingRoom] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(true);

  const showToast = useCallback((message, tone = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshAnalytics = useCallback(async () => {
    try {
      const data = await api.getAnalytics();
      setAnalytics(data);
    } catch {
      // Ignore transient analytics error
    }
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [r, b, m, t, inv, notif, stats] = await Promise.all([
        api.getRooms(),
        api.getBookings(),
        api.getMessages(),
        api.getTasks(),
        api.getInvoices(),
        api.getNotifications(),
        api.getAnalytics()
      ]);
      setRooms(r);
      setBookings(b);
      setMessages(m);
      setTasks(t);
      setInvoices(inv);
      setNotifications(notif);
      setAnalytics(stats);
      setSelectedRoom((prev) => prev || r[0] || null);
    } catch (err) {
      showToast(`Failed to load hotel data: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const disconnect = connectHotelWebSocket(
      ({ event, payload }) => {
        switch (event) {
          case 'ROOM_CREATED':
            setRooms((prev) => (prev.some((x) => x.id === payload.id) ? prev : [...prev, payload]));
            refreshAnalytics();
            break;
          case 'ROOM_UPDATED':
            setRooms((prev) => prev.map((x) => (x.id === payload.id ? payload : x)));
            setSelectedRoom((prev) => (prev?.id === payload.id ? payload : prev));
            refreshAnalytics();
            break;
          case 'ROOM_DELETED':
            setRooms((prev) => prev.filter((x) => x.id !== payload.id));
            refreshAnalytics();
            break;
          case 'BOOKING_CREATED':
            setBookings((prev) => (prev.some((x) => x.id === payload.id) ? prev : [payload, ...prev]));
            refreshAnalytics();
            break;
          case 'BOOKING_UPDATED':
            setBookings((prev) => prev.map((x) => (x.id === payload.id ? payload : x)));
            refreshAnalytics();
            break;
          case 'BOOKING_DELETED':
            setBookings((prev) => prev.filter((x) => x.id !== payload.id));
            refreshAnalytics();
            break;
          case 'MESSAGE_RECEIVED':
            setMessages((prev) => (prev.some((x) => x.id === payload.id) ? prev : [payload, ...prev]));
            if (payload.sender_role === 'guest') {
              showToast(`New guest message from ${payload.sender_name}: "${payload.subject}"`);
            }
            refreshAnalytics();
            break;
          case 'MESSAGE_UPDATED':
            setMessages((prev) => prev.map((x) => (x.id === payload.id ? payload : x)));
            refreshAnalytics();
            break;
          case 'MESSAGE_DELETED':
            setMessages((prev) => prev.filter((x) => x.id !== payload.id));
            refreshAnalytics();
            break;
          case 'TASK_CREATED':
            setTasks((prev) => (prev.some((x) => x.id === payload.id) ? prev : [payload, ...prev]));
            refreshAnalytics();
            break;
          case 'TASK_UPDATED':
            setTasks((prev) => prev.map((x) => (x.id === payload.id ? payload : x)));
            refreshAnalytics();
            break;
          case 'TASK_DELETED':
            setTasks((prev) => prev.filter((x) => x.id !== payload.id));
            refreshAnalytics();
            break;
          case 'INVOICE_CREATED':
            setInvoices((prev) => (prev.some((x) => x.id === payload.id) ? prev : [payload, ...prev]));
            refreshAnalytics();
            break;
          case 'INVOICE_UPDATED':
            setInvoices((prev) => prev.map((x) => (x.id === payload.id ? payload : x)));
            refreshAnalytics();
            break;
          case 'INVOICE_DELETED':
            setInvoices((prev) => prev.filter((x) => x.id !== payload.id));
            refreshAnalytics();
            break;
          case 'NOTIFICATION':
            setNotifications((prev) =>
              prev.some((x) => x.id === payload.id) ? prev : [payload, ...prev].slice(0, 30)
            );
            break;
          case 'NOTIFICATIONS_READ':
            setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
            break;
          default:
            break;
        }
      },
      setWsConnected
    );

    return disconnect;
  }, [refreshAnalytics, showToast]);

  const unreadMsgCount = messages.filter((m) => !m.is_read && m.sender_role === 'guest').length;
  const unreadNotifCount = notifications.filter((n) => !n.is_read).length;

  const handleToggleNotifs = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && unreadNotifCount > 0) {
      await api.markNotificationsRead();
    }
  };

  return (
    <div className="min-h-screen pb-10">
      {/* Top Navigation Shell */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060913]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 text-slate-950 shadow-lg shadow-amber-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold tracking-wide text-white sm:text-xl">
                <span className="gold-gradient-text">AURELIA</span> 3D HOTEL OS
              </h1>
              <p className="text-[11px] text-slate-400">
                Unified Reservations · 3D Digital Twin · Live Guest Messaging
              </p>
            </div>
          </div>

          {/* Nav Tabs */}
          <nav className="flex flex-wrap items-center gap-1.5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                    isActive
                      ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.id === 'messages' && unreadMsgCount > 0 && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        isActive ? 'bg-slate-950 text-amber-300' : 'bg-rose-500 text-white'
                      }`}
                    >
                      {unreadMsgCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Status & Notification Bell */}
          <div className="relative flex items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                wsConnected
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}
            >
              {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {wsConnected ? 'Live Sync' : 'Reconnecting'}
            </div>

            <button
              type="button"
              onClick={handleToggleNotifs}
              className="relative rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 transition hover:border-amber-400/40"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-bold text-slate-950">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="glass-panel absolute right-0 top-12 z-50 w-80 rounded-2xl p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Notifications
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="rounded-xl border border-white/5 bg-white/[0.03] p-2.5">
                      <p className="text-xs font-semibold text-white">{n.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{n.detail}</p>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <p className="py-4 text-center text-xs text-slate-400">No notifications yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6">
        {loading ? (
          <div className="flex h-[60vh] items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
              <p className="text-sm text-slate-300">Initializing 3D Hotel Digital Twin...</p>
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewView
                rooms={rooms}
                analytics={analytics}
                notifications={notifications}
                selectedRoom={selectedRoom}
                onSelectRoom={setSelectedRoom}
                onQuickStatusChange={async (roomId, status) => {
                  await api.updateRoom(roomId, { status });
                  showToast(`Room status updated to ${status}`);
                }}
                onNavigate={setActiveTab}
                onQuickBookRoom={(room) => {
                  setPreselectedBookingRoom(room);
                  setActiveTab('guest');
                }}
              />
            )}

            {activeTab === 'guest' && (
              <GuestBookingPortal
                rooms={rooms}
                preselectedRoom={preselectedBookingRoom || selectedRoom}
                onCreateBooking={(payload) => api.createBooking(payload)}
                onSendMessage={(payload) => api.sendMessage(payload)}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'bookings' && (
              <BookingsManager
                bookings={bookings}
                rooms={rooms}
                onCreateBooking={(payload) => api.createBooking(payload)}
                onUpdateBooking={(id, payload) => api.updateBooking(id, payload)}
                onDeleteBooking={(id) => api.deleteBooking(id)}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'rooms' && (
              <RoomsManager
                rooms={rooms}
                onCreateRoom={(payload) => api.createRoom(payload)}
                onUpdateRoom={(id, payload) => api.updateRoom(id, payload)}
                onDeleteRoom={(id) => api.deleteRoom(id)}
                onFocusIn3D={(room) => {
                  setSelectedRoom(room);
                  setActiveTab('overview');
                }}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'messages' && (
              <MessagesInbox
                messages={messages}
                onSendMessage={(payload) => api.sendMessage(payload)}
                onUpdateMessage={(id, payload) => api.updateMessage(id, payload)}
                onDeleteMessage={(id) => api.deleteMessage(id)}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'operations' && (
              <OperationsBilling
                rooms={rooms}
                tasks={tasks}
                invoices={invoices}
                onCreateTask={(payload) => api.createTask(payload)}
                onUpdateTask={(id, payload) => api.updateTask(id, payload)}
                onDeleteTask={(id) => api.deleteTask(id)}
                onUpdateInvoice={(id, payload) => api.updateInvoice(id, payload)}
                onDeleteInvoice={(id) => api.deleteInvoice(id)}
                onShowToast={showToast}
              />
            )}
          </>
        )}
      </main>

      {/* Live Toast Alerts */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-md transition ${
              t.tone === 'error'
                ? 'border-rose-500/40 bg-rose-950/90 text-rose-100'
                : 'border-amber-400/40 bg-slate-950/90 text-amber-100'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
