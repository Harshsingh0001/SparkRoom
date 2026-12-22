import React, { useState } from 'react';
import {
  MessageSquare, Bell, Phone, Bookmark, UserPlus, Settings,
  Sparkles, Copy, Check, ArrowRight, Star, CheckSquare, Gamepad2, Dices, Music, Link2, Users, Megaphone, Film, HelpCircle, PenTool, Hash,
} from 'lucide-react';
import { userAPI, BACKEND_URL } from '../services/api';

const MOODS = ['🎧 Vibing', '💻 Coding', '🎮 Gaming', '☕ On a Break', '🚀 Busy'];

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeDashboard({
  user, chats, friends, incomingRequests, activities,
  onOpenChat, onFilterChats, onOpenFriends, onOpenCalls, onOpenTasks, onOpenGame, onOpenSettings, onUserUpdated,
}) {
  const [copied, setCopied] = useState(false);
  const [updatingMood, setUpdatingMood] = useState(false);

  const totalUnread = chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
  const onlineFriends = friends.filter((f) => f.isOnline).length;
  const unreadChats = chats.filter((c) => c.unreadCount > 0);
  const favSet = new Set(user.favoriteChats || []);
  const favoriteChats = chats.filter((c) => favSet.has(c._id));
  const myGroupsAndChannels = chats.filter((c) => c.isGroup || c.isChannel);
  const myNotesChat = chats.find((c) => c.isSelfNotes);

  const avatarSrc = user.avatarUrl
    ? (user.avatarUrl.startsWith('http') ? user.avatarUrl : `${BACKEND_URL}${user.avatarUrl}`)
    : null;

  const copyCode = () => {
    navigator.clipboard.writeText(user.friendCode || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const setMood = async (mood) => {
    try {
      setUpdatingMood(true);
      const res = await userAPI.updatePrivacy({ moodStatus: mood });
      onUserUpdated(res.data.user);
    } finally {
      setUpdatingMood(false);
    }
  };

  const getChatTitle = (chat) => {
    if (chat.isSelfNotes) return 'My Notes';
    if (chat.isGroup) return chat.name || 'Group Chat';
    const other = chat.participants?.find((p) => String(p._id) !== String(user.id));
    return other?.displayName || 'Chat';
  };

  return (
    <div className="flex-1 rounded-2xl bg-[#fdfcf9] border-[1.5px] border-[#1f281a] p-5 overflow-y-auto space-y-5 text-[#181b15]">
      {/* Rich Hero Card */}
      <div className="p-5 rounded-2xl bg-[#1f281a] text-[#fdfcf9] border-[1.5px] border-[#1f281a] flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-4 min-w-0">
          {avatarSrc ? (
            <img src={avatarSrc} alt={user.displayName} className="w-16 h-16 rounded-2xl object-cover border-2 border-[#f1fa9c] shrink-0" />
          ) : (
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-bold text-2xl border-2 border-[#f1fa9c] shrink-0" style={{ backgroundColor: user.avatarColor || '#f25c3b' }}>
              {user.displayName?.[0]?.toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#f1fa9c] uppercase tracking-wider mb-0.5">
              <Sparkles className="w-3.5 h-3.5" /> {getGreeting()}
            </div>
            <h2 className="text-xl font-bold truncate">{user.displayName}</h2>
            <p className="text-xs text-[#fdfcf9]/80 mt-0.5 line-clamp-1">
              {user.bio || 'Hey there! I am using SparkRoom Desktop.'}
            </p>
            <p className="text-[11px] text-[#f1fa9c]/80 mt-1">
              @{user.username} · {user.moodStatus || 'Set your status →'}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2.5">
          <button
            onClick={copyCode}
            className="px-3.5 py-1.5 rounded-xl bg-[#fdfcf9] text-[#181b15] hover:bg-[#f1fa9c] text-xs font-bold flex items-center gap-1.5 transition"
          >
            Friend Code: <span className="text-[#f25c3b]">{user.friendCode}</span>
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <div className="flex flex-wrap gap-1.5">
            {MOODS.map((m) => (
              <button
                key={m}
                disabled={updatingMood}
                onClick={() => setMood(m)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                  user.moodStatus === m
                    ? 'bg-[#f1fa9c] border-[#f1fa9c] text-[#181b15] font-bold'
                    : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-4 gap-3">
        <button
          onClick={() => onFilterChats?.('unread')}
          className="p-3.5 rounded-2xl bg-[#f1fa9c] border-[1.5px] border-[#1f281a] hover:opacity-90 flex items-center gap-3 text-left transition"
          title="Click to view only unread chats"
        >
          <div className="w-10 h-10 rounded-xl bg-[#1f281a] text-[#f1fa9c] flex items-center justify-center shrink-0"><MessageSquare className="w-5 h-5" /></div>
          <div>
            <div className="text-[11px] font-semibold text-[#6c7065]">Unread</div>
            <div className="text-xl font-bold leading-tight">{totalUnread}</div>
          </div>
        </button>
        <button
          onClick={() => onFilterChats?.('favorites')}
          className="p-3.5 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/25 hover:bg-[#f1fa9c] hover:border-[#1f281a] flex items-center gap-3 text-left transition"
          title="Click to view favorite chats"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0"><Star className="w-5 h-5" /></div>
          <div>
            <div className="text-[11px] font-semibold text-[#6c7065]">Favorites</div>
            <div className="text-xl font-bold leading-tight">{favoriteChats.length}</div>
          </div>
        </button>
        <div className="p-3.5 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0"><Users className="w-5 h-5" /></div>
          <div>
            <div className="text-[11px] font-semibold text-[#6c7065]">Online Friends</div>
            <div className="text-xl font-bold leading-tight">{onlineFriends} / {friends.length}</div>
          </div>
        </div>
        <button
          onClick={() => onOpenFriends('requests')}
          className="p-3.5 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/25 hover:bg-[#f1fa9c] hover:border-[#1f281a] flex items-center gap-3 text-left transition"
        >
          <div className="w-10 h-10 rounded-xl bg-[#f25c3b] text-white flex items-center justify-center shrink-0"><UserPlus className="w-5 h-5" /></div>
          <div>
            <div className="text-[11px] font-semibold text-[#6c7065]">Requests</div>
            <div className="text-xl font-bold leading-tight">{incomingRequests.length}</div>
          </div>
        </button>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-12 gap-4">
        {/* Left 7 cols: Priority Chats + Games Hub */}
        <div className="col-span-7 space-y-4">
          {favoriteChats.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/25 space-y-2.5">
              <h3 className="text-xs font-bold flex items-center gap-1.5 uppercase tracking-wider">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" /> Favorite Chats
              </h3>
              <div className="flex flex-wrap gap-2">
                {favoriteChats.map((c) => (
                  <button
                    key={c._id}
                    onClick={() => onOpenChat(c._id)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-[#1f281a]/30 hover:bg-[#f1fa9c] text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                    {getChatTitle(c)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/25 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#f25c3b]" /> Priority &amp; Unread Chats
              </h3>
              {myNotesChat && (
                <button
                  onClick={() => onOpenChat(myNotesChat._id)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#1f281a] hover:bg-[#f1fa9c] text-xs font-semibold flex items-center gap-1"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#f25c3b]" /> My Notes
                </button>
              )}
            </div>

            {unreadChats.length === 0 ? (
              <div className="p-5 rounded-xl bg-white border border-[#1f281a]/15 text-center text-xs text-[#6c7065]">
                All caught up! No unread messages right now.
              </div>
            ) : (
              <div className="space-y-2">
                {unreadChats.slice(0, 4).map((c) => (
                  <button
                    key={c._id}
                    onClick={() => onOpenChat(c._id)}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white border border-[#1f281a]/25 hover:bg-[#f1fa9c] text-left transition"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{getChatTitle(c)}</div>
                      <div className="text-[11px] text-[#6c7065] truncate">{c.lastMessage?.text || 'New activity'}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#f25c3b] text-white text-[10px] font-bold shrink-0">
                      {c.unreadCount}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/25 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Gamepad2 className="w-4 h-4 text-[#f25c3b]" /> Party Games (2 – 15+ Players)
              </h3>
              <span className="text-[10px] font-semibold text-[#6c7065]">Play in Groups or Channels</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'tictactoe', title: 'Tic-Tac-Toe', sub: '2 Players', icon: Gamepad2 },
                { id: 'truth_dare', title: 'Truth & Dare', sub: '2–15+ Players', icon: Dices },
                { id: 'antakshree', title: 'Antakshree', sub: 'Singing · 2–15+P', icon: Music },
                { id: 'word_chain', title: 'Word Chain', sub: 'Team · 2–15+P', icon: Link2 },
                { id: 'emoji_charades', title: 'Emoji Charades', sub: 'Movies · 2–15+P', icon: Film },
                { id: 'trivia', title: 'Rapid Trivia', sub: 'Team Quiz · 2–15+P', icon: HelpCircle },
                { id: 'pictionary', title: 'Pictionary', sub: 'Live Canvas · 2–15+P', icon: PenTool },
                { id: 'bingo', title: 'Channel Bingo', sub: '10–15+ Players', icon: Hash },
              ].map((g) => {
                const Icon = g.icon;
                return (
                  <button
                    key={g.id}
                    onClick={() => onOpenGame?.(g.id)}
                    className="p-3 rounded-xl bg-white border border-[#1f281a]/25 hover:bg-[#f1fa9c] hover:border-[#1f281a] flex items-center gap-3 text-left transition"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#f4f1ea] border border-[#1f281a]/20 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#f25c3b]" />
                    </div>
                    <div>
                      <div className="text-xs font-bold">{g.title}</div>
                      <div className="text-[10px] text-[#6c7065]">{g.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 5 cols: Team Actions & Activity */}
        <div className="col-span-5 p-4 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/25 space-y-3 flex flex-col">
          <h3 className="text-sm font-bold flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-[#f25c3b]" /> Team Actions &amp; Activity
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => onOpenFriends('group')} className="p-3 rounded-xl bg-white border border-[#1f281a]/25 hover:bg-[#f1fa9c] text-xs font-semibold flex items-center gap-2 transition">
              <UserPlus className="w-4 h-4 text-[#f25c3b]" /> Channels &amp; Groups
            </button>
            <button onClick={onOpenTasks} className="p-3 rounded-xl bg-white border border-[#1f281a]/25 hover:bg-[#f1fa9c] text-xs font-semibold flex items-center gap-2 transition">
              <CheckSquare className="w-4 h-4 text-[#1f281a]" /> Team Tasks
            </button>
            <button onClick={onOpenCalls} className="p-3 rounded-xl bg-white border border-[#1f281a]/25 hover:bg-[#f1fa9c] text-xs font-semibold flex items-center gap-2 transition">
              <Phone className="w-4 h-4 text-[#1f281a]" /> Call History
            </button>
            <button onClick={onOpenSettings} className="p-3 rounded-xl bg-white border border-[#1f281a]/25 hover:bg-[#f1fa9c] text-xs font-semibold flex items-center gap-2 transition">
              <Settings className="w-4 h-4 text-emerald-700" /> Settings
            </button>
          </div>

          {/* My Channels & Groups */}
          <div className="pt-1 space-y-1.5">
            <div className="text-xs font-bold flex items-center justify-between">
              <span>My Channels &amp; Groups ({myGroupsAndChannels.length})</span>
              <button onClick={() => onOpenFriends('group')} className="text-[11px] text-[#f25c3b] hover:underline">+ New</button>
            </div>
            {myGroupsAndChannels.length === 0 ? (
              <div className="p-3 rounded-xl bg-white border border-[#1f281a]/15 text-center text-[11px] text-[#6c7065]">
                No groups or channels yet.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {myGroupsAndChannels.map((c) => {
                  const isAdmin = c.admins?.some((id) => String(id) === String(user.id));
                  return (
                    <button
                      key={c._id}
                      onClick={() => onOpenChat(c._id)}
                      className="w-full p-2.5 rounded-xl bg-white border border-[#1f281a]/20 hover:bg-[#f1fa9c] flex items-center justify-between text-xs transition"
                    >
                      <span className="flex items-center gap-2 font-semibold truncate">
                        {c.isChannel ? <Megaphone className="w-3.5 h-3.5 text-[#f25c3b] shrink-0" /> : <Users className="w-3.5 h-3.5 text-[#1f281a] shrink-0" />}
                        <span className="truncate">{c.name || 'Group'}</span>
                      </span>
                      <span className="text-[10px] text-[#6c7065] shrink-0">
                        {c.isChannel ? 'Channel' : 'Group'} · {c.participants?.length || 0}{isAdmin ? ' · Admin' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto pt-1">
            <div className="text-xs font-bold">Recent Notifications ({activities.length})</div>
            {activities.length === 0 ? (
              <div className="p-6 rounded-xl bg-white border border-[#1f281a]/15 text-center text-xs text-[#6c7065]">
                No recent notifications yet.
              </div>
            ) : (
              activities.slice(0, 6).map((act, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-white border border-[#1f281a]/15 flex items-center justify-between text-xs">
                  <span className="truncate">{act.text || act.title || 'New update'}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#6c7065] shrink-0" />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
