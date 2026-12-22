import React, { useEffect, useState } from 'react';
import { X, Send } from 'lucide-react';
import { chatAPI } from '../services/api';

export default function ThreadDrawer({ chatId, parentMessage, socket, onClose }) {
  const [replies, setReplies] = useState([]);
  const [text, setText] = useState('');

  useEffect(() => {
    chatAPI.getThread(chatId, parentMessage._id).then((res) => setReplies(res.data.replies || []));
  }, [chatId, parentMessage._id]);

  useEffect(() => {
    if (!socket) return;
    const handler = ({ parentMessageId, message }) => {
      if (parentMessageId === parentMessage._id) {
        setReplies((prev) => (prev.some((r) => r._id === message._id) ? prev : [...prev, message]));
      }
    };
    socket.on('thread:new', handler);
    return () => socket.off('thread:new', handler);
  }, [socket, parentMessage._id]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const val = text.trim();
    setText('');
    await chatAPI.sendMessage(chatId, val, null, [], { parentMessageId: parentMessage._id });
  };

  return (
    <aside className="w-80 shrink-0 rounded-2xl bg-[#fdfcf9] border-[1.5px] border-[#1f281a] flex flex-col text-[#181b15] overflow-hidden">
      <div className="h-14 px-4 border-b border-[#1f281a]/20 flex items-center justify-between">
        <span className="text-sm font-bold">Thread</span>
        <button onClick={onClose}><X className="w-4 h-4 text-[#6c7065]" /></button>
      </div>
      <div className="p-3 border-b border-[#1f281a]/20 bg-[#f4f1ea] text-xs">
        <div className="font-bold text-[#f25c3b]">{parentMessage.sender?.displayName}</div>
        <div className="mt-1">{parentMessage.text || 'Attachment'}</div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {replies.map((r) => (
          <div key={r._id} className="p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/15 text-xs">
            <div className="font-bold">{r.sender?.displayName}</div>
            <div className="mt-1">{r.text}</div>
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="p-3 border-t border-[#1f281a]/20 flex gap-2">
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Reply in thread..." className="flex-1 px-3 py-2 bg-white border border-[#1f281a]/40 rounded-xl text-xs focus:outline-none" />
        <button type="submit" className="p-2 bg-[#f25c3b] text-white rounded-xl"><Send className="w-4 h-4" /></button>
      </form>
    </aside>
  );
}
