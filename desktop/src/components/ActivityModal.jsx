import React from 'react';
import { X, Bell } from 'lucide-react';

export default function ActivityModal({ activities, onSelectChat, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="px-5 py-4 border-b border-[#1f281a]/20 flex items-center justify-between">
          <h3 className="text-sm font-bold flex items-center gap-2"><Bell className="w-4 h-4 text-[#f25c3b]" /> Activity &amp; Mentions</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-[#6c7065]" /></button>
        </div>
        <div className="p-4 max-h-96 overflow-y-auto space-y-2">
          {activities.length === 0 ? <p className="text-center text-xs text-[#6c7065] py-10">No recent notifications.</p> : activities.map((a, idx) => (
            <button key={idx} onClick={() => { if (a.chatId) onSelectChat(a.chatId); onClose(); }} className="w-full text-left p-3 rounded-xl bg-[#f4f1ea] hover:bg-[#f1fa9c] border border-[#1f281a]/20 text-xs transition">
              <div className="font-bold text-[#181b15]">{a.title}</div>
              <div className="text-[#6c7065] mt-0.5 truncate">{a.body}</div>
              <div className="text-[10px] text-[#6c7065] mt-1">{new Date(a.at).toLocaleTimeString()}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
