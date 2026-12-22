import React, { useState } from 'react';
import { X, FileText, Sparkles, Plus, CheckSquare } from 'lucide-react';
import { chatAPI, taskAPI } from '../services/api';

export default function MeetingNotesModal({ user, friends = [], activeChat, onSaved, onClose }) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [actions, setActions] = useState([]); // [{ title, assignedTo, dueDate }]
  const [saving, setSaving] = useState(false);

  const allPeople = [{ id: user.id, displayName: `${user.displayName} (Me)` }, ...friends];

  const extractActionItems = () => {
    const lines = notes
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => /^(-|\*|•|\[ \]|todo:|action:)/i.test(l) || l.toLowerCase().includes('will '));

    const extracted = lines.map((line) => {
      const clean = line.replace(/^(-|\*|•|\[ \]|todo:|action:)\s*/i, '').trim();
      const matchedPerson = friends.find((f) => clean.toLowerCase().includes(f.displayName.toLowerCase()) || clean.toLowerCase().includes(f.username.toLowerCase()));
      return {
        title: clean,
        assignedTo: matchedPerson?.id || user.id,
        dueDate: '',
      };
    });

    if (extracted.length > 0) setActions(extracted);
  };

  const addBlankAction = () => {
    setActions((p) => [...p, { title: '', assignedTo: user.id, dueDate: '' }]);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      setSaving(true);
      const validActions = actions.filter((a) => a.title.trim());

      for (const item of validActions) {
        await taskAPI.createTask({
          title: item.title.trim(),
          description: `From meeting: ${title.trim()}\n\n${notes.trim()}`,
          assignedTo: item.assignedTo,
          dueDate: item.dueDate || null,
          chatId: activeChat?._id || null,
          priority: 'medium',
        });
      }

      if (activeChat?._id) {
        const actionSummary = validActions.length
          ? `\n\nAction Items (${validActions.length} Kanban tasks created):\n${validActions.map((a) => `• ${a.title}`).join('\n')}`
          : '';
        await chatAPI.sendMessage(
          activeChat._id,
          `📝 **Meeting Notes: ${title.trim()}**\n${notes.trim()}${actionSummary}`
        );
      }

      onSaved?.(validActions.length);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1f281a]/20">
          <h2 className="text-base font-bold flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#f25c3b]" /> Meeting Notes &amp; Auto-Action Items
          </h2>
          <button onClick={onClose} className="text-[#6c7065] hover:text-[#181b15]"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSave} className="p-5 max-h-[75vh] overflow-y-auto space-y-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Meeting Title (e.g., Weekly Product Sync)"
            className="w-full px-3.5 py-2.5 bg-[#f4f1ea] border border-[#1f281a]/30 rounded-xl text-sm font-semibold focus:outline-none focus:border-[#1f281a]"
          />

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold">Meeting Summary &amp; Notes</span>
              <button
                type="button"
                onClick={extractActionItems}
                className="px-2.5 py-1 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-[11px] font-bold flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3 text-[#f25c3b]" /> Auto-Extract Action Items
              </button>
            </div>
            <textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={"Write discussion notes...\nTip: Lines starting with '-', 'TODO:', or mentioning a teammate auto-extract into Kanban tasks!"}
              className="w-full px-3.5 py-2.5 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none focus:border-[#1f281a]"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-[#f25c3b]" /> Action Items → Auto-Create Kanban Tasks ({actions.length})
              </span>
              <button type="button" onClick={addBlankAction} className="text-xs font-bold text-[#f25c3b] flex items-center gap-0.5 hover:underline">
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>

            {actions.map((a, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={a.title}
                  onChange={(e) => setActions((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))}
                  placeholder="Task title..."
                  className="flex-1 px-2.5 py-1.5 bg-white border border-[#1f281a]/25 rounded-lg text-xs"
                />
                <select
                  value={a.assignedTo}
                  onChange={(e) => setActions((p) => p.map((x, i) => (i === idx ? { ...x, assignedTo: e.target.value } : x)))}
                  className="px-2 py-1.5 bg-white border border-[#1f281a]/25 rounded-lg text-xs"
                >
                  {allPeople.map((p) => <option key={p.id} value={p.id}>{p.displayName}</option>)}
                </select>
                <input
                  type="date"
                  value={a.dueDate}
                  onChange={(e) => setActions((p) => p.map((x, i) => (i === idx ? { ...x, dueDate: e.target.value } : x)))}
                  className="px-2 py-1.5 bg-white border border-[#1f281a]/25 rounded-lg text-xs"
                />
                <button type="button" onClick={() => setActions((p) => p.filter((_, i) => i !== idx))} className="text-rose-600"><X className="w-4 h-4" /></button>
              </div>
            ))}
          </div>

          <button type="submit" disabled={saving} className="w-full py-2.5 bg-[#f25c3b] hover:bg-[#df4c2c] text-white font-semibold rounded-xl text-sm transition">
            {saving ? 'Saving...' : 'Post Meeting Notes & Create Kanban Tasks'}
          </button>
        </form>
      </div>
    </div>
  );
}
