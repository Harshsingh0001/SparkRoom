import React, { useState } from 'react';
import { Search, MessageSquare, Palette, Lock, UserPlus, Settings } from 'lucide-react';

export default function QuickSwitcherModal({ chats, getChatMeta, onSelectChat, onAction, onClose }) {
  const [query, setQuery] = useState('');
  const matchedChats = chats.filter((c) => getChatMeta(c).title.toLowerCase().includes(query.toLowerCase()));
  const actions = [
    { id: 'friends', label: 'Find Friends / Create Group', icon: UserPlus },
    { id: 'theme', label: 'Switch Appearance Theme', icon: Palette },
    { id: 'settings', label: 'Open Settings & Security', icon: Settings },
    { id: 'lock', label: 'Lock App (Ctrl+L)', icon: Lock },
  ].filter((a) => a.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-start justify-center pt-24 p-4">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="p-3.5 border-b border-[#1f281a]/20 flex items-center gap-2.5">
          <Search className="w-4 h-4 text-[#f25c3b]" />
          <input type="text" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Jump to conversation or run command..." className="flex-1 bg-transparent text-sm focus:outline-none" />
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#f4f1ea] border border-[#1f281a]/20">ESC</span>
        </div>
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {matchedChats.map((c) => (
            <button key={c._id} onClick={() => { onSelectChat(c._id); onClose(); }} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#f1fa9c] text-left text-sm font-medium">
              <MessageSquare className="w-4 h-4 text-[#f25c3b]" /> <span>{getChatMeta(c).title}</span>
            </button>
          ))}
          {actions.map((a) => {
            const Icon = a.icon;
            return (
              <button key={a.id} onClick={() => { onAction(a.id); onClose(); }} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#f4f1ea] text-left text-sm">
                <Icon className="w-4 h-4 text-[#1f281a]" /> <span>{a.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
