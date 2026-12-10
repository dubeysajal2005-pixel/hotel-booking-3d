import React, { useState } from 'react';
import { CheckCircle2, Plus, Receipt, Trash2, Wrench } from 'lucide-react';

export default function OperationsBilling({
  rooms,
  tasks,
  invoices,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onUpdateInvoice,
  onDeleteInvoice,
  onShowToast
}) {
  const [taskForm, setTaskForm] = useState({
    room_id: rooms[0]?.id || '',
    title: '',
    assigned_to: 'Elena R.',
    priority: 'normal'
  });

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await onCreateTask(taskForm);
      setTaskForm((prev) => ({ ...prev, title: '' }));
      onShowToast('Housekeeping task assigned');
    } catch (err) {
      onShowToast(err.message, 'error');
    }
  };

  const handleAddCharge = async (inv) => {
    try {
      await onUpdateInvoice(inv.id, { add_service_charge: 45 });
      onShowToast(`Added $45 room service charge to ${inv.invoice_number}`);
    } catch (err) {
      onShowToast(err.message, 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Housekeeping Task Board */}
      <div className="glass-panel rounded-2xl p-5 xl:col-span-5">
        <div className="mb-4 flex items-center gap-2">
          <Wrench className="h-5 w-5 text-amber-300" />
          <h2 className="font-display text-xl font-bold text-white">Housekeeping & Maintenance</h2>
        </div>

        <form onSubmit={handleCreateTask} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <select
            value={taskForm.room_id}
            onChange={(e) => setTaskForm({ ...taskForm, room_id: e.target.value })}
            className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                Room {r.room_number} ({r.type})
              </option>
            ))}
          </select>
          <select
            value={taskForm.priority}
            onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
            className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
          >
            <option value="normal">Normal Priority</option>
            <option value="high">High Priority</option>
          </select>
          <input
            required
            placeholder="Task title (e.g. Deep Clean)"
            value={taskForm.title}
            onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
            className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
          />
          <div className="flex gap-2">
            <input
              placeholder="Staff"
              value={taskForm.assigned_to}
              onChange={(e) => setTaskForm({ ...taskForm, assigned_to: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </form>

        <div className="max-h-[430px] space-y-2.5 overflow-y-auto pr-1">
          {tasks.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                    Room {t.room_number}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${
                      t.priority === 'high'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {t.priority}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-white">{t.title}</p>
                <p className="text-[11px] text-slate-400">Assigned: {t.assigned_to}</p>
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  value={t.status}
                  onChange={(e) => onUpdateTask(t.id, { status: e.target.value })}
                  className="rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-xs text-slate-200 outline-none"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
                <button
                  type="button"
                  onClick={() => onDeleteTask(t.id)}
                  className="rounded-lg bg-rose-500/15 p-1.5 text-rose-300 hover:bg-rose-500/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Invoices & Billing */}
      <div className="glass-panel rounded-2xl p-5 xl:col-span-7">
        <div className="mb-4 flex items-center gap-2">
          <Receipt className="h-5 w-5 text-emerald-300" />
          <h2 className="font-display text-xl font-bold text-white">Guest Invoices & Folios</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 pr-3">Invoice</th>
                <th className="py-3 pr-3">Guest / Room</th>
                <th className="py-3 pr-3">Room</th>
                <th className="py-3 pr-3">Extras</th>
                <th className="py-3 pr-3">Total (inc. Tax)</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-3 font-mono font-semibold text-amber-300">
                    {inv.invoice_number}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-medium text-white">{inv.guest_name}</div>
                    <div className="text-[11px] text-slate-400">Room {inv.room_number}</div>
                  </td>
                  <td className="py-3 pr-3 text-slate-300">${inv.room_charges}</td>
                  <td className="py-3 pr-3 text-slate-300">${inv.service_charges}</td>
                  <td className="py-3 pr-3 font-bold text-white">${inv.total_amount}</td>
                  <td className="py-3 pr-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                        inv.status === 'paid'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {inv.status !== 'paid' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAddCharge(inv)}
                            className="rounded-lg bg-white/5 px-2 py-1 text-[11px] text-slate-200 hover:bg-white/15"
                          >
                            +$45 Service
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateInvoice(inv.id, { status: 'paid' })}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/30"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Mark Paid
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteInvoice(inv.id)}
                        className="rounded-lg bg-rose-500/15 p-1.5 text-rose-300 hover:bg-rose-500/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
