import React, { useEffect, useState } from 'react';
import { X, Calendar, Plus, Trash2, Clock } from 'lucide-react';
import { eventAPI } from '../services/api';

export default function EventsModal({ chats = [], defaultChatId = null, onEventsChanged, onClose }) {
  const [events, setEvents] = useState([]);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [chatId, setChatId] = useState(defaultChatId || '');
  const [startAt, setStartAt] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await eventAPI.getEvents();
    const list = res.data?.events || [];
    setEvents(list);
    onEventsChanged?.(list);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim() || !startAt) return;
    try {
      setSaving(true);
      await eventAPI.createEvent({ title: title.trim(), notes: notes.trim(), chatId: chatId || null, startAt });
      setTitle('');
      setNotes('');
      setStartAt('');
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await eventAPI.deleteEvent(id);
    await load();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1f281a]/20">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#f25c3b]" /> Team Events &amp; Meeting Scheduler
          </h2>
          <button onClick={onClose} className="text-[#6c7065] hover:text-[#181b15]"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-4">
          <form onSubmit={handleCreate} className="p-4 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/25 space-y-2.5">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-[#f25c3b]" /> Schedule Meeting / Event
            </div>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting / Event Title (e.g., Sprint Standup)"
              className="w-full px-3 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="datetime-local"
                required
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="px-3 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none"
              />
              <select
                value={chatId}
                onChange={(e) => setChatId(e.target.value)}
                className="px-3 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none"
              >
                <option value="">Personal Reminder</option>
                {chats.filter((c) => c.isGroup || c.isChannel).map((c) => (
                  <option key={c._id} value={c._id}>{c.isChannel ? '📢 ' : '👥 '}{c.name}</option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Agenda or link..."
              className="w-full px-3 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none"
            />
            <button type="submit" disabled={saving} className="w-full py-2 bg-[#f25c3b] hover:bg-[#df4c2c] text-white font-semibold rounded-xl text-xs transition">
              {saving ? 'Scheduling...' : 'Schedule & Notify Dynamic Island'}
            </button>
          </form>

          <div className="space-y-2">
            {events.length === 0 ? (
              <p className="text-center text-xs text-[#6c7065] py-6">No upcoming events scheduled.</p>
            ) : (
              events.map((ev) => {
                const diffMin = Math.round((new Date(ev.startAt).getTime() - Date.now()) / 60000);
                return (
                  <div key={ev._id} className="p-3.5 rounded-xl bg-white border border-[#1f281a]/25 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold truncate">{ev.title}</span>
                        {diffMin >= 0 && diffMin <= 15 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#f1fa9c] border border-[#1f281a] text-[10px] font-bold">
                            In {diffMin}m
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#6c7065] flex items-center gap-2 mt-0.5">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(ev.startAt).toLocaleString()}</span>
                      </div>
                      {ev.notes && <p className="text-xs text-[#6c7065] mt-1">{ev.notes}</p>}
                    </div>
                    <button onClick={() => handleDelete(ev._id)} className="p-1.5 rounded-lg text-[#6c7065] hover:text-rose-600 hover:bg-rose-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
