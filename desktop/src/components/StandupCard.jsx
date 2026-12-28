import React, { useState } from 'react';
import { ClipboardCheck, Send, CheckCircle2 } from 'lucide-react';
import { chatAPI } from '../services/api';

export default function StandupCard({ chatId, messageId, standup, currentUserId }) {
  const entries = standup?.entries || [];
  const mine = entries.find((e) => e.userId === String(currentUserId));
  const [editing, setEditing] = useState(!mine);
  const [yesterday, setYesterday] = useState(mine?.yesterday || '');
  const [today, setToday] = useState(mine?.today || '');
  const [blockers, setBlockers] = useState(mine?.blockers || 'None');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!yesterday.trim() && !today.trim()) return;
    try {
      setSaving(true);
      await chatAPI.submitStandup(chatId, messageId, { yesterday, today, blockers });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-3.5 rounded-2xl bg-[#fdfcf9] border-[1.5px] border-[#1f281a] space-y-2.5 min-w-[270px] max-w-[360px] text-[#181b15]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold flex items-center gap-1.5">
          <ClipboardCheck className="w-4 h-4 text-[#f25c3b]" /> {standup?.title || 'Daily Standup'}
        </span>
        <span className="px-2 py-0.5 rounded-full bg-[#f1fa9c] border border-[#1f281a] text-[10px] font-bold">
          {entries.length} Check-ins
        </span>
      </div>

      {entries.length > 0 && (
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {entries.map((ent) => (
            <div key={ent.userId} className="p-2 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/15 text-[11px] space-y-0.5">
              <div className="font-bold flex items-center gap-1 text-[#181b15]">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {ent.name}
              </div>
              {ent.yesterday && <div><strong>Yesterday:</strong> {ent.yesterday}</div>}
              {ent.today && <div><strong>Today:</strong> {ent.today}</div>}
              {ent.blockers && ent.blockers !== 'None' && (
                <div className="text-[#f25c3b]"><strong>Blockers:</strong> {ent.blockers}</div>
              )}
            </div>
          ))}
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSubmit} className="space-y-1.5 pt-1 border-t border-[#1f281a]/10">
          <input value={yesterday} onChange={(e) => setYesterday(e.target.value)} placeholder="Yesterday: what did you finish?" className="w-full px-2.5 py-1.5 rounded-lg bg-[#f4f1ea] border border-[#1f281a]/25 text-xs outline-none" />
          <input value={today} onChange={(e) => setToday(e.target.value)} placeholder="Today: what's your main focus?" className="w-full px-2.5 py-1.5 rounded-lg bg-[#f4f1ea] border border-[#1f281a]/25 text-xs outline-none" />
          <input value={blockers} onChange={(e) => setBlockers(e.target.value)} placeholder="Blockers (or None)..." className="w-full px-2.5 py-1.5 rounded-lg bg-[#f4f1ea] border border-[#1f281a]/25 text-xs outline-none" />
          <button type="submit" disabled={saving} className="w-full py-1.5 rounded-lg bg-[#f25c3b] text-white text-xs font-bold flex items-center justify-center gap-1">
            <Send className="w-3 h-3" /> {saving ? 'Saving...' : mine ? 'Update My Standup' : 'Submit Check-In'}
          </button>
        </form>
      ) : (
        <button type="button" onClick={() => setEditing(true)} className="w-full py-1.5 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-xs font-bold">
          Edit My Standup
        </button>
      )}
    </div>
  );
}
