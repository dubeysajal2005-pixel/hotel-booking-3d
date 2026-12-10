const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // Rooms
  getRooms: () => request('/rooms'),
  createRoom: (payload) => request('/rooms', { method: 'POST', body: JSON.stringify(payload) }),
  updateRoom: (id, payload) => request(`/rooms/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteRoom: (id) => request(`/rooms/${id}`, { method: 'DELETE' }),

  // Bookings
  getBookings: () => request('/bookings'),
  createBooking: (payload) => request('/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  updateBooking: (id, payload) => request(`/bookings/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteBooking: (id) => request(`/bookings/${id}`, { method: 'DELETE' }),

  // Messages
  getMessages: () => request('/messages'),
  sendMessage: (payload) => request('/messages', { method: 'POST', body: JSON.stringify(payload) }),
  updateMessage: (id, payload) => request(`/messages/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteMessage: (id) => request(`/messages/${id}`, { method: 'DELETE' }),

  // Operations, Billing, Analytics, Notifications
  getAnalytics: () => request('/analytics'),
  getTasks: () => request('/tasks'),
  createTask: (payload) => request('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id, payload) => request(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
  getInvoices: () => request('/invoices'),
  updateInvoice: (id, payload) => request(`/invoices/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteInvoice: (id) => request(`/invoices/${id}`, { method: 'DELETE' }),
  getNotifications: () => request('/notifications'),
  markNotificationsRead: () => request('/notifications/mark-read', { method: 'POST' })
};

export function connectHotelWebSocket(onEvent, onStatusChange) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}/ws`;
  let socket = null;
  let reconnectTimer = null;
  let closedByApp = false;

  const connect = () => {
    socket = new WebSocket(wsUrl);
    socket.onopen = () => onStatusChange?.(true);
    socket.onclose = () => {
      onStatusChange?.(false);
      if (!closedByApp) {
        reconnectTimer = setTimeout(connect, 2500);
      }
    };
    socket.onerror = () => {
      onStatusChange?.(false);
    };
    socket.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        onEvent?.(parsed);
      } catch {
        // Ignore malformed frames
      }
    };
  };

  connect();

  return () => {
    closedByApp = true;
    clearTimeout(reconnectTimer);
    socket?.close();
  };
}
