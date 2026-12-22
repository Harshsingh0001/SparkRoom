import React, { useEffect, useState } from 'react';
import { X, Phone, Video, PhoneIncoming, PhoneOutgoing, PhoneMissed, Users } from 'lucide-react';
import { callAPI } from '../services/api';

export default function CallsModal({ currentUserId, friends = [], onRedial, onClose }) {
  const [calls, setCalls] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'video' | 'voice' | 'missed'

  useEffect(() => {
    callAPI.getCalls().then((res) => setCalls(res.data?.calls || [])).catch(() => {});
  }, []);

  const filtered = calls.filter((c) => {
    if (filter === 'video') return c.isVideo;
    if (filter === 'voice') return !c.isVideo;
    if (filter === 'missed') return c.status === 'missed' || c.status === 'rejected';
    return true;
  });

  const videoCount = calls.filter((c) => c.isVideo).length;
  const voiceCount = calls.filter((c) => !c.isVideo).length;
  const missedCount = calls.filter((c) => c.status === 'missed' || c.status === 'rejected').length;

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="px-5 py-4 border-b border-[#1f281a]/20 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#f25c3b]" /> Calls &amp; Quick Dial
            </h3>
            <p className="text-[11px] text-[#6c7065]">
              {calls.length} total · {videoCount} video · {voiceCount} voice · {missedCount} missed
            </p>
          </div>
          <button onClick={onClose} className="text-[#6c7065] hover:text-[#181b15]"><X className="w-5 h-5" /></button>
        </div>

        {/* Quick Dial Friends Strip */}
        {friends.length > 0 && (
          <div className="px-5 py-3 bg-[#f4f1ea]/70 border-b border-[#1f281a]/15 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#6c7065] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#f25c3b]" /> Quick Start Call
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {friends.map((f) => (
                <div key={f.id} className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-[#1f281a]/25 shrink-0">
                  <div className="relative w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold" style={{ backgroundColor: f.avatarColor || '#f25c3b' }}>
                    {f.displayName?.[0]?.toUpperCase()}
                    {f.isOnline && <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-white" />}
                  </div>
                  <span className="text-xs font-semibold max-w-[90px] truncate">{f.displayName}</span>
                  <button onClick={() => { onRedial(String(f.id), f.displayName, false); onClose(); }} className="p-1 rounded-lg bg-[#f4f1ea] hover:bg-[#f1fa9c]" title="Voice Call">
                    <Phone className="w-3 h-3" />
                  </button>
                  <button onClick={() => { onRedial(String(f.id), f.displayName, true); onClose(); }} className="p-1 rounded-lg bg-[#f1fa9c] border border-[#1f281a]/40 hover:opacity-85" title="Video Call">
                    <Video className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex border-b border-[#1f281a]/20 bg-[#f4f1ea] text-xs font-semibold">
          {[
            { id: 'all', label: 'All' },
            { id: 'video', label: 'Video' },
            { id: 'voice', label: 'Voice' },
            { id: 'missed', label: 'Missed' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`flex-1 py-2.5 transition ${filter === t.id ? 'bg-[#f1fa9c] text-[#181b15] border-b-2 border-[#1f281a]' : 'text-[#6c7065] hover:text-[#181b15]'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-4 max-h-[55vh] overflow-y-auto space-y-2">
          {filtered.length === 0 ? (
            <p className="text-center text-xs text-[#6c7065] py-10">No calls in this category yet.</p>
          ) : (
            filtered.map((c) => {
              const isOutgoing = String(c.caller?._id) === String(currentUserId);
              const peer = isOutgoing ? c.callee : c.caller;
              const isMissed = c.status === 'missed' || c.status === 'rejected';
              return (
                <div key={c._id} className="flex items-center justify-between p-3 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 hover:border-[#1f281a]/50 transition">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[#1f281a]/25 flex items-center justify-center shrink-0">
                      {isMissed ? (
                        <PhoneMissed className="w-4 h-4 text-rose-600" />
                      ) : isOutgoing ? (
                        <PhoneOutgoing className="w-4 h-4 text-[#f25c3b]" />
                      ) : (
                        <PhoneIncoming className="w-4 h-4 text-emerald-600" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{peer?.displayName || 'User'}</div>
                      <div className="text-[11px] text-[#6c7065] truncate">
                        {isMissed ? 'Missed' : isOutgoing ? 'Outgoing' : 'Incoming'} · {c.isVideo ? 'Video Call' : 'Voice Call'} · {new Date(c.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  {peer && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => { onRedial(String(peer._id), peer.displayName, false); onClose(); }}
                        className="p-2 rounded-lg bg-white border border-[#1f281a]/40 hover:bg-[#f1fa9c] transition"
                        title="Voice Call"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => { onRedial(String(peer._id), peer.displayName, true); onClose(); }}
                        className="p-2 rounded-lg bg-[#f1fa9c] border border-[#1f281a] hover:opacity-85 transition"
                        title="Video Call"
                      >
                        <Video className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
