import React, { useState } from 'react';
import { X, Search, UserPlus, Check, XCircle, Users, Hash, AtSign, Mail, Phone, Link2, Megaphone } from 'lucide-react';
import { userAPI, chatAPI } from '../services/api';

const METHODS = [
  { id: 'all', label: 'All', icon: Search },
  { id: 'username', label: '@Username', icon: AtSign },
  { id: 'friendCode', label: 'Friend Code', icon: Hash },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'phone', label: 'Phone', icon: Phone },
];

export default function FindFriendsModal({ onClose, incomingRequests, friends, onRefreshData, onOpenChat, initialTab = 'search' }) {
  const [tab, setTab] = useState(initialTab || 'search');
  const [method, setMethod] = useState('all');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [isChannel, setIsChannel] = useState(false);
  const [channelCategory, setChannelCategory] = useState('general');
  const [selectedIds, setSelectedIds] = useState([]);
  const [inviteCode, setInviteCode] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    try {
      setSearching(true);
      setStatusMsg('');
      const res = await userAPI.search(query.trim(), method);
      setResults(res.data.users || []);
      if ((res.data.users || []).length === 0) setStatusMsg('No users found.');
    } catch { setStatusMsg('Search failed.'); } finally { setSearching(false); }
  };

  const handleSendRequest = async (userId) => {
    try {
      await userAPI.sendRequest(userId, method === 'all' ? 'username' : method);
      setResults((p) => p.map((u) => (u.id === userId ? { ...u, relationship: 'request_sent' } : u)));
      onRefreshData();
    } catch (err) { setStatusMsg(err.response?.data?.message || 'Could not send request.'); }
  };

  const handleRespond = async (requestId, action) => {
    try {
      const res = await userAPI.respondRequest(requestId, action);
      await onRefreshData();
      if (action === 'accept' && res.data?.chatId) { onOpenChat(res.data.chatId); onClose(); }
    } catch { setStatusMsg('Action failed.'); }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) { setStatusMsg('Enter a name.'); return; }
    if (!isChannel && selectedIds.length === 0) { setStatusMsg('Select at least 1 friend.'); return; }
    try {
      const res = await chatAPI.createGroup(groupName.trim(), selectedIds, isChannel, groupDesc.trim(), channelCategory);
      await onRefreshData().catch(() => {});
      if (res.data?.chat?._id) onOpenChat(res.data.chat._id);
      onClose();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || err.message || 'Failed to create.');
    }
  };

  const handleJoinInvite = async (e) => {
    e.preventDefault();
    const cleaned = inviteCode.trim().replace(/^(pulselink|sparkroom):\/\/join\//i, '');
    if (!cleaned) return;
    try {
      const res = await chatAPI.joinByInvite(cleaned);
      await onRefreshData();
      onOpenChat(res.data.chat._id);
      onClose();
    } catch (err) { setStatusMsg(err.response?.data?.message || 'Invalid invite code.'); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1f281a]/20">
          <h2 className="text-base font-bold">People, Groups &amp; Channels</h2>
          <button onClick={onClose} className="text-[#6c7065] hover:text-[#181b15]"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex border-b border-[#1f281a]/20 bg-[#f4f1ea] text-xs font-semibold">
          {[
            { id: 'search', label: 'Find People' },
            { id: 'requests', label: `Requests${incomingRequests.length ? ` (${incomingRequests.length})` : ''}` },
            { id: 'group', label: 'Group / Channel' },
            { id: 'join', label: 'Join Link' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-3 ${tab === t.id ? 'bg-[#f1fa9c] text-[#181b15] border-b-2 border-[#1f281a]' : 'text-[#6c7065]'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5 max-h-[460px] overflow-y-auto">
          {statusMsg && <div className="mb-3 p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 text-xs">{statusMsg}</div>}

          {tab === 'search' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {METHODS.map((m) => {
                  const Icon = m.icon;
                  return (
                    <button key={m.id} type="button" onClick={() => setMethod(m.id)} className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1 border font-medium ${method === m.id ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-white border-[#1f281a]/25 text-[#6c7065]'}`}>
                      <Icon className="w-3.5 h-3.5" /> {m.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleSearch} className="flex gap-2">
                <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search @username, HARSH#1234, email, or phone..." className="flex-1 px-3.5 py-2 bg-white border border-[#1f281a]/50 rounded-xl text-sm focus:outline-none focus:border-[#1f281a]" />
                <button type="submit" disabled={searching} className="px-4 py-2 bg-[#f25c3b] hover:bg-[#df4c2c] text-white text-sm font-semibold rounded-xl">
                  {searching ? '...' : 'Search'}
                </button>
              </form>

              <div className="space-y-2">
                {results.map((u) => (
                  <div key={u.id} className="flex items-center justify-between p-3 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: u.avatarColor || '#f25c3b' }}>{u.displayName?.[0]?.toUpperCase() || 'U'}</div>
                      <div>
                        <div className="text-sm font-bold">{u.displayName}</div>
                        <div className="text-xs text-[#6c7065]">@{u.username} · <span className="text-[#f25c3b] font-semibold">{u.friendCode}</span></div>
                      </div>
                    </div>

                    {u.relationship === 'friend' && (
                      <button onClick={async () => { const res = await chatAPI.openDirectChat(u.id); await onRefreshData(); onOpenChat(res.data.chat._id); onClose(); }} className="px-3 py-1.5 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-xs font-semibold">Message</button>
                    )}
                    {u.relationship === 'request_sent' && <span className="text-xs text-[#6c7065] px-2.5 py-1 bg-white rounded-lg border border-[#1f281a]/20">Requested</span>}
                    {u.relationship === 'request_received' && <button onClick={() => handleRespond(u.requestId, 'accept')} className="px-3 py-1.5 rounded-lg bg-[#f25c3b] text-white text-xs font-semibold">Accept</button>}
                    {u.relationship === 'none' && <button onClick={() => handleSendRequest(u.id)} className="px-3 py-1.5 rounded-lg bg-[#1f281a] text-white text-xs font-semibold flex items-center gap-1"><UserPlus className="w-3.5 h-3.5" /> Add</button>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'requests' && (
            <div className="space-y-2.5">
              {incomingRequests.length === 0 ? <p className="text-center text-sm text-[#6c7065] py-8">No pending friend requests.</p> : incomingRequests.map((req) => (
                <div key={req.id} className="flex items-center justify-between p-3 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: req.user.avatarColor || '#f25c3b' }}>{req.user.displayName?.[0]?.toUpperCase()}</div>
                    <div>
                      <div className="text-sm font-bold">{req.user.displayName}</div>
                      <div className="text-xs text-[#6c7065]">@{req.user.username} · via {req.method}</div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleRespond(req.id, 'accept')} className="p-2 rounded-lg bg-[#f1fa9c] border border-[#1f281a]"><Check className="w-4 h-4" /></button>
                    <button onClick={() => handleRespond(req.id, 'reject')} className="p-2 rounded-lg bg-white border border-[#1f281a]/30 text-[#f25c3b]"><XCircle className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'group' && (
            <form onSubmit={handleCreateGroup} className="space-y-3.5">
              <div className="flex gap-2">
                <button type="button" onClick={() => setIsChannel(false)} className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border ${!isChannel ? 'border-[#1f281a] bg-[#f1fa9c]' : 'border-[#1f281a]/25 bg-white text-[#6c7065]'}`}><Users className="w-3.5 h-3.5" /> Group Chat</button>
                <button type="button" onClick={() => setIsChannel(true)} className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border ${isChannel ? 'border-[#1f281a] bg-[#f1fa9c]' : 'border-[#1f281a]/25 bg-white text-[#6c7065]'}`}><Megaphone className="w-3.5 h-3.5" /> Channel</button>
              </div>
              <input type="text" value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder={isChannel ? 'Channel Name' : 'Group Name'} className="w-full px-3.5 py-2 bg-white border border-[#1f281a]/40 rounded-xl text-sm" />
              <input type="text" value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} placeholder="Description (optional)" className="w-full px-3.5 py-2 bg-white border border-[#1f281a]/40 rounded-xl text-sm" />
              {isChannel && (
                <div>
                  <div className="text-[11px] font-bold mb-1.5 text-[#6c7065]">Channel Purpose / Category</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'serious_work', label: '💼 Serious Work' },
                      { id: 'tasks', label: '✅ Tasks & Sprints' },
                      { id: 'fun_games', label: '🎮 Fun & Games' },
                      { id: 'music', label: '🎵 Music & Chill' },
                      { id: 'announcements', label: '📢 Announcements' },
                      { id: 'learning', label: '📚 Learning & Docs' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setChannelCategory(cat.id)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border text-left transition ${
                          channelCategory === cat.id ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/20'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {friends.map((f) => (
                  <label key={f.id} className="flex items-center gap-3 p-2 rounded-xl bg-[#f4f1ea] cursor-pointer text-xs">
                    <input type="checkbox" checked={selectedIds.includes(f.id)} onChange={() => setSelectedIds((p) => (p.includes(f.id) ? p.filter((x) => x !== f.id) : [...p, f.id]))} className="accent-[#f25c3b]" />
                    <span className="font-semibold">{f.displayName}</span>
                    <span className="text-[#6c7065]">@{f.username}</span>
                  </label>
                ))}
              </div>
              <button type="submit" className="w-full py-2.5 bg-[#f25c3b] text-white font-semibold rounded-xl text-sm">Create {isChannel ? 'Channel' : 'Group'}</button>
            </form>
          )}

          {tab === 'join' && (
            <form onSubmit={handleJoinInvite} className="space-y-4">
              <input type="text" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} placeholder="Invite code or sparkroom://join/..." className="w-full px-3.5 py-2.5 bg-white border border-[#1f281a]/40 rounded-xl text-sm" />
              <button type="submit" className="w-full py-2.5 bg-[#f25c3b] text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-1.5"><Link2 className="w-4 h-4" /> Join</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
