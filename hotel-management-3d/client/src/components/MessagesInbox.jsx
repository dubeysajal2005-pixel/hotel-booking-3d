import React, { useMemo, useState } from 'react';
import {
  MailOpen,
  Send,
  Trash2,
  CheckCheck,
  Sparkles,
  MessageCircle
} from 'lucide-react';

const SIMULATED_GUESTS = [
  {
    sender_name: 'Nadia Kapoor',
    sender_email: 'nadia.k@example.com',
    room_number: '302',
    category: 'room_service',
    subject: 'Midnight Dessert & Espresso',
    body: 'Could we have two molten chocolate cakes and a double espresso sent up to Room 302?'
  },
  {
    sender_name: 'Liam O’Connor',
    sender_email: 'liam.oc@example.com',
    room_number: '201',
    category: 'concierge',
    subject: 'Private Yacht Charter Tomorrow',
    body: 'Hi Concierge, we would love to book a 3-hour sunset yacht charter for tomorrow evening.'
  },
  {
    sender_name: 'Hana Takahashi',
    sender_email: 'hana.t@example.com',
    room_number: '402',
    category: 'vip',
    subject: 'Early Airport Chauffeur',
    body: 'Please confirm our Rolls-Royce chauffeur pickup at 06:30 AM from the main lobby.'
  }
];

export default function MessagesInbox({
  messages,
  onSendMessage,
  onUpdateMessage,
  onDeleteMessage,
  onShowToast
}) {
  const [filter, setFilter] = useState('all');
  const [selectedThreadId, setSelectedThreadId] = useState(messages[0]?.thread_id || null);
  const [replyText, setReplyText] = useState('');

  // Group messages by thread_id
  const threads = useMemo(() => {
    const map = new Map();
    for (const m of messages) {
      if (!map.has(m.thread_id)) {
        map.set(m.thread_id, []);
      }
      map.get(m.thread_id).push(m);
    }
    const list = Array.from(map.entries()).map(([threadId, msgs]) => {
      const sorted = [...msgs].sort((a, b) => a.id - b.id);
      const latest = sorted[sorted.length - 1];
      const hasUnread = sorted.some((x) => !x.is_read && x.sender_role === 'guest');
      return { threadId, msgs: sorted, latest, hasUnread };
    });

    return list
      .filter((t) => {
        if (filter === 'unread') return t.hasUnread;
        if (filter === 'open') return t.latest.status === 'open';
        return true;
      })
      .sort((a, b) => b.latest.id - a.latest.id);
  }, [messages, filter]);

  const activeThread =
    threads.find((t) => t.threadId === selectedThreadId) || threads[0] || null;

  const handleSelectThread = async (thread) => {
    setSelectedThreadId(thread.threadId);
    const unreadMsgs = thread.msgs.filter((m) => !m.is_read && m.sender_role === 'guest');
    for (const m of unreadMsgs) {
      await onUpdateMessage(m.id, { is_read: true });
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    const first = activeThread.msgs[0];
    try {
      await onSendMessage({
        thread_id: activeThread.threadId,
        sender_name: 'Aurelia Concierge',
        sender_email: 'concierge@aureliahotel.com',
        sender_role: 'staff',
        room_number: first.room_number || '',
        category: first.category || 'concierge',
        subject: `Re: ${first.subject}`,
        body: replyText.trim()
      });
      setReplyText('');
      onShowToast('Reply sent to guest!');
    } catch (err) {
      onShowToast(err.message, 'error');
    }
  };

  const handleSimulateIncoming = async () => {
    const sample = SIMULATED_GUESTS[Math.floor(Math.random() * SIMULATED_GUESTS.length)];
    try {
      const created = await onSendMessage({
        ...sample,
        sender_role: 'guest'
      });
      setSelectedThreadId(created.thread_id);
    } catch (err) {
      onShowToast(err.message, 'error');
    }
  };

  const handleDeleteThread = async (thread) => {
    try {
      for (const m of thread.msgs) {
        await onDeleteMessage(m.id);
      }
      onShowToast('Conversation deleted');
    } catch (err) {
      onShowToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          {['all', 'unread', 'open'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                filter === f
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSimulateIncoming}
          className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
        >
          <Sparkles className="h-4 w-4" /> Simulate Incoming Guest Message
        </button>
      </div>

      {/* Split Inbox */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Thread List */}
        <div className="glass-panel max-h-[560px] space-y-2 overflow-y-auto rounded-2xl p-3 lg:col-span-5">
          {threads.map((thread) => {
            const isActive = activeThread?.threadId === thread.threadId;
            const first = thread.msgs[0];
            return (
              <button
                key={thread.threadId}
                type="button"
                onClick={() => handleSelectThread(thread)}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  isActive
                    ? 'border-amber-400/60 bg-amber-400/10'
                    : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {thread.hasUnread && (
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#FACC15]" />
                    )}
                    <span className="text-sm font-semibold text-white">{first.sender_name}</span>
                    {first.room_number && (
                      <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
                        Rm {first.room_number}
                      </span>
                    )}
                  </div>
                  <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] uppercase text-slate-400">
                    {first.category.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs font-medium text-amber-200">{first.subject}</p>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">{thread.latest.body}</p>
              </button>
            );
          })}
          {threads.length === 0 && (
            <div className="py-16 text-center text-sm text-slate-400">
              No messages in this view.
            </div>
          )}
        </div>

        {/* Thread Conversation & Reply */}
        <div className="glass-panel flex h-[560px] flex-col justify-between rounded-2xl p-5 lg:col-span-7">
          {activeThread ? (
            <>
              <div className="flex items-start justify-between border-b border-white/10 pb-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {activeThread.msgs[0].subject}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Guest: {activeThread.msgs[0].sender_name}
                    {activeThread.msgs[0].room_number
                      ? ` · Room ${activeThread.msgs[0].room_number}`
                      : ''}
                    {activeThread.msgs[0].sender_email
                      ? ` · ${activeThread.msgs[0].sender_email}`
                      : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    title="Mark Resolved"
                    onClick={() =>
                      onUpdateMessage(activeThread.latest.id, { status: 'resolved', is_read: true })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Resolve
                  </button>
                  <button
                    type="button"
                    title="Delete Thread"
                    onClick={() => handleDeleteThread(activeThread)}
                    className="rounded-lg bg-rose-500/15 p-1.5 text-rose-300 hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="my-4 flex-1 space-y-3 overflow-y-auto pr-2">
                {activeThread.msgs.map((m) => {
                  const isStaff = m.sender_role === 'staff';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isStaff ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                          isStaff
                            ? 'bg-amber-400/20 text-amber-50 border border-amber-400/30'
                            : 'bg-white/[0.06] text-slate-100 border border-white/10'
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold text-slate-300">
                          <span>{m.sender_name}</span>
                          <span className="font-normal text-slate-400">
                            {new Date(m.created_at + 'Z').toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        <p className="leading-relaxed">{m.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleReply} className="flex gap-2 border-t border-white/10 pt-3">
                <input
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a concierge reply to the guest..."
                  className="flex-1 rounded-xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
                >
                  <Send className="h-4 w-4" /> Reply
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-slate-400">
              <MessageCircle className="mb-2 h-10 w-10 opacity-40" />
              <p className="text-sm">Select a conversation to read and reply.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
