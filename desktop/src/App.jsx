import React, { useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import {
  Send, Search, UserPlus, Settings, LogOut, Users, Reply, X, CheckCheck, Check,
  Paperclip, Mic, Square, Smile, Pin, Pencil, Trash2, PanelRight, Palette, FileText,
  Download, Phone, Video, Forward, Archive, BellOff, Lock, Ban, Shield, Copy,
  Megaphone, LogOut as LeaveIcon, BarChart2, Clock, MessageCircle, Headphones, Timer,
  FileDown, Command, Gamepad2, Bookmark, Image as ImageIcon, PhoneCall, Bell, Languages, MoreVertical, Plus,
  Home, BookOpen, Calendar, MessageSquare, User as UserIcon, Star, CheckSquare, Camera, Sparkles, Laugh, Music, ArrowDownCircle,
} from 'lucide-react';
import { authAPI, userAPI, chatAPI, storyAPI, callAPI, eventAPI, taskAPI, BACKEND_URL } from './services/api';
import { THEMES, FONTS } from './theme/themes';
import { encryptText, decryptText } from './utils/crypto';
import { playNotificationSound } from './utils/sounds';
import PulseLogo from './components/PulseLogo';
import AuthScreen from './components/AuthScreen';
import LockScreen from './components/LockScreen';
import EmojiGifPicker, { saveStickerToPack } from './components/EmojiGifPicker';
import DynamicIsland from './components/DynamicIsland';
import StoriesBar from './components/StoriesBar';
import TicTacToeCard from './components/TicTacToeCard';
import PartyGameCard from './components/PartyGameCard';
import ConfettiOverlay from './components/ConfettiOverlay';
import VoicePlayer from './components/VoicePlayer';
import StandupCard from './components/StandupCard';

const FindFriendsModal = React.lazy(() => import('./components/FindFriendsModal'));
const SettingsModal = React.lazy(() => import('./components/SettingsModal'));
const CallModal = React.lazy(() => import('./components/CallModal'));
const QuickSwitcherModal = React.lazy(() => import('./components/QuickSwitcherModal'));
const HomeDashboard = React.lazy(() => import('./components/HomeDashboard'));
const TasksModal = React.lazy(() => import('./components/TasksModal'));
const PollModal = React.lazy(() => import('./components/PollModal'));
const ThreadDrawer = React.lazy(() => import('./components/ThreadDrawer'));
const GroupCallModal = React.lazy(() => import('./components/GroupCallModal'));
const MeetingNotesModal = React.lazy(() => import('./components/MeetingNotesModal'));
const EventsModal = React.lazy(() => import('./components/EventsModal'));
const MemeCreatorModal = React.lazy(() => import('./components/MemeCreatorModal'));
const GamesModal = React.lazy(() => import('./components/GamesModal'));
const CameraCaptureModal = React.lazy(() => import('./components/CameraCaptureModal'));
const LocalGalleryModal = React.lazy(() => import('./components/LocalGalleryModal'));
const CallsModal = React.lazy(() => import('./components/CallsModal'));
const ActivityModal = React.lazy(() => import('./components/ActivityModal'));
const MusicRoomModal = React.lazy(() => import('./components/MusicRoomModal'));

const QUICK_EMOJIS = ['👍', '❤️', '😂', '🔥', '😮', '🎉'];

function resolveMediaUrl(url) {
  if (!url) return '';
  return url.startsWith('http://') || url.startsWith('https://') ? url : `${BACKEND_URL}${url}`;
}

function renderFormattedText(text) {
  if (!text) return null;
  if (text.includes('```')) {
    const blocks = text.split(/```([\s\S]*?)```/g);
    return blocks.map((blk, i) =>
      i % 2 === 1 ? (
        <div key={i} className="my-1.5 rounded-xl bg-black/45 border border-white/15 p-2.5 font-mono text-xs overflow-x-auto relative group/code">
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(blk.trim())}
            className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px]"
          >
            Copy
          </button>
          <pre className="whitespace-pre-wrap">{blk.trim()}</pre>
        </div>
      ) : (
        <span key={i}>{renderInlineTokens(blk)}</span>
      )
    );
  }
  return renderInlineTokens(text);
}

function renderInlineTokens(text) {
  const parts = text.split(/(https?:\/\/[^\s]+|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|@[a-zA-Z0-9_]+)/g);
  return parts.map((part, idx) => {
    if (/^https?:\/\//.test(part)) {
      return <a key={idx} href={part} target="_blank" rel="noreferrer" className="underline text-[#f25c3b]">{part}</a>;
    }
    if (/^@[a-zA-Z0-9_]+$/.test(part)) {
      return <span key={idx} className="px-1.5 py-0.5 rounded-md bg-[#f1fa9c] text-[#181b15] font-semibold text-[12px] border border-[#1f281a]/15">{part}</span>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={idx} className="px-1.5 py-0.5 rounded bg-black/30 font-mono text-xs">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={idx}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*')) return <em key={idx}>{part.slice(1, -1)}</em>;
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('telechat_token'));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('telechat_user') || 'null'); } catch { return null; }
  });
  const [booting, setBooting] = useState(() => Boolean(localStorage.getItem('telechat_token') && !localStorage.getItem('telechat_user')));
  const [accounts, setAccounts] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pulselink_accounts') || '[]'); } catch { return []; }
  });
  const [addingAccount, setAddingAccount] = useState(false);

  const [themeId, setThemeId] = useState(() => localStorage.getItem('pulselink_theme_v3') || 'fusion');
  const [wallpaperId, setWallpaperId] = useState(() => localStorage.getItem('pulselink_wallpaper') || 'clean');
  const [customWallpaper, setCustomWallpaper] = useState(() => localStorage.getItem('pulselink_custom_wallpaper') || '');
  const [fontId, setFontId] = useState(() => localStorage.getItem('pulselink_font') || 'inter');
  const [soundId, setSoundId] = useState(() => localStorage.getItem('pulselink_sound') || 'chime');
  const [dndEnabled, setDndEnabled] = useState(() => localStorage.getItem('pulselink_dnd') === 'true');
  const [savedPin, setSavedPin] = useState(() => localStorage.getItem('pulselink_pin') || '');
  const [isLocked, setIsLocked] = useState(false);
  const theme = THEMES[themeId] || THEMES.fusion;
  const font = FONTS[fontId] || FONTS.inter;

  const [chats, setChats] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sparkroom_chats_cache') || '[]'); } catch { return []; }
  });
  const [stories, setStories] = useState([]);
  const [activities, setActivities] = useState([]);
  const [translatedMap, setTranslatedMap] = useState({});
  const [showConfetti, setShowConfetti] = useState(false);
  const [showLocalGallery, setShowLocalGallery] = useState(false);
  const [showCallsModal, setShowCallsModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [activeNav, setActiveNav] = useState('messages');
  const [showTasksModal, setShowTasksModal] = useState(false);
  const [gameModalKind, setGameModalKind] = useState(null);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState(null);
  const [chatTabFilter, setChatTabFilter] = useState('all'); // 'all' | 'unread' | 'favorites'
  const [showLockedChats, setShowLockedChats] = useState(false);
  const [unlockPinPrompt, setUnlockPinPrompt] = useState(false);
  const [unlockPinInput, setUnlockPinInput] = useState('');
  const [islandMedia, setIslandMedia] = useState(null);
  const [islandTransfer, setIslandTransfer] = useState(null);
  const [islandAlert, setIslandAlert] = useState(null);
  const [islandEvent, setIslandEvent] = useState(null);
  const [callMinimized, setCallMinimized] = useState(false);
  const [events, setEvents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [showMeetingNotes, setShowMeetingNotes] = useState(false);
  const [showEventsModal, setShowEventsModal] = useState(false);
  const [showMemeModal, setShowMemeModal] = useState(false);
  const [transcriptMap, setTranscriptMap] = useState({});
  const remindedEventsRef = useRef(new Set());

  const triggerIslandEvent = (type, label) => {
    setIslandEvent({ type, label, id: Date.now() });
    setTimeout(() => setIslandEvent(null), 3000);
  };

  const downloadMediaFile = async (url, name = 'download') => {
    setIslandTransfer({ kind: 'download', name, status: 'downloading' });
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = name;
      a.click();
      URL.revokeObjectURL(objUrl);
      setIslandTransfer({ kind: 'download', name, status: 'done' });
    } catch {
      window.open(url, '_blank');
      setIslandTransfer({ kind: 'download', name, status: 'done' });
    }
  };

  const uploadWithProgress = async (file) => {
    setIslandTransfer({ kind: 'upload', name: file.name, pct: 0, status: 'uploading' });
    try {
      const res = await chatAPI.uploadFile(file, (pct) => {
        setIslandTransfer({ kind: 'upload', name: file.name, pct, status: 'uploading' });
      });
      setIslandTransfer({ kind: 'upload', name: file.name, pct: 100, status: 'done' });
      return res;
    } catch (err) {
      setIslandTransfer(null);
      throw err;
    }
  };
  const [customDisappearSec, setCustomDisappearSec] = useState('');
  const prevChatRef = useRef(null);
  const [openMsgMenuId, setOpenMsgMenuId] = useState(null);
  const [reactPickerMsgId, setReactPickerMsgId] = useState(null);
  const [showComposerMenu, setShowComposerMenu] = useState(false);
  const [showChannelMore, setShowChannelMore] = useState(false);
  const [friends, setFriends] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [decryptedMap, setDecryptedMap] = useState({});
  const [chatFilter, setChatFilter] = useState('');
  const [globalSearchResults, setGlobalSearchResults] = useState([]);
  const [toast, setToast] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [aiNotice, setAiNotice] = useState('');

  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const composerInputRef = useRef(null);

  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');
  const [showInfoPanel, setShowInfoPanel] = useState(true);
  const [threadParent, setThreadParent] = useState(null);
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [showComposerEmoji, setShowComposerEmoji] = useState(false);
  const [showSchedulePicker, setShowSchedulePicker] = useState(false);
  const [scheduleTime, setScheduleTime] = useState('');
  const [scheduledList, setScheduledList] = useState([]);
  const [showMusicRoom, setShowMusicRoom] = useState(false);
  const [musicState, setMusicState] = useState(null);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [typingMap, setTypingMap] = useState({});
  const [inHuddle, setInHuddle] = useState(false);

  const [forwardMsg, setForwardMsg] = useState(null);
  const [forwardTargets, setForwardTargets] = useState([]);
  const [callState, setCallState] = useState(null);
  const [groupCallState, setGroupCallState] = useState(null);
  const [showQuickSwitcher, setShowQuickSwitcher] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const [friendsModalTab, setFriendsModalTab] = useState(null);
  const [settingsModalTab, setSettingsModalTab] = useState(null);

  const socketRef = useRef(null);
  const messagesCacheRef = useRef((() => {
    try {
      const raw = JSON.parse(localStorage.getItem('sparkroom_msg_cache') || '{}');
      return new Map(Object.entries(raw));
    } catch { return new Map(); }
  })());
  const saveCacheToDisk = useCallback(() => {
    try {
      const obj = {};
      Array.from(messagesCacheRef.current.entries()).slice(-15).forEach(([k, v]) => {
        obj[k] = (v || []).slice(-40);
      });
      localStorage.setItem('sparkroom_msg_cache', JSON.stringify(obj));
    } catch {}
  }, []);
  const selectChatInstant = useCallback((cid) => {
    setActiveChatId(cid);
    const cached = messagesCacheRef.current.get(cid);
    setMessages(cached ? [...cached] : []);
  }, []);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);

  const activeChat = chats.find((c) => c._id === activeChatId) || null;

  const cycleTheme = useCallback(() => {
    const order = ['fusion', 'studio', 'aurora', 'sunset'];
    const next = order[(order.indexOf(themeId) + 1) % order.length];
    setThemeId(next);
    localStorage.setItem('pulselink_theme_v3', next);
  }, [themeId]);

  // Global shortcuts: Ctrl+K (Quick Switcher), Ctrl+L (PIN Lock)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowQuickSwitcher((v) => !v);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l' && savedPin) {
        e.preventDefault();
        setIsLocked(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [savedPin]);

  const showToast = (msg, type = 'info') => {
    triggerIslandEvent(type, msg);
  };

  // Sync unread badge to Electron taskbar & tray
  useEffect(() => {
    const totalUnread = chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
    window.electronAPI?.setUnreadBadge?.(totalUnread);
  }, [chats]);

  // Global message search across all chats
  useEffect(() => {
    const q = chatFilter.trim();
    if (q.length < 2) {
      setGlobalSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      chatAPI.searchMessages(q).then((res) => setGlobalSearchResults(res.data?.results || [])).catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [chatFilter]);

  const getChatMeta = useCallback((chat) => {
    if (!chat) return { title: '', subtitle: '', color: '#6366F1', avatarUrl: null, isOnline: false, other: null };
    if (chat.isSelfNotes) {
      return {
        title: 'My Notes',
        subtitle: 'Personal space · Message yourself',
        color: '#0EA5E9',
        avatarUrl: null,
        isOnline: false,
        other: null,
      };
    }
    if (chat.isGroup) {
      return {
        title: chat.name,
        subtitle: chat.isChannel ? `Channel · ${chat.participants.length} subscribers` : `${chat.participants.length} members`,
        color: chat.isChannel ? '#EC4899' : '#06B6D4',
        avatarUrl: null,
        isOnline: false,
        other: null,
      };
    }
    const other = chat.participants.find((p) => String(p._id) !== String(user?.id));
    let subtitle = other ? `@${other.username}` : '';
    if (other?.isOnline) subtitle = 'online';
    else if (other?.lastSeen) {
      subtitle = `last seen ${new Date(other.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    return {
      title: other?.displayName || 'Unknown User',
      subtitle,
      color: other?.avatarColor || '#6366F1',
      avatarUrl: other?.avatarUrl || null,
      isOnline: Boolean(other?.isOnline),
      other,
    };
  }, [user]);

  const loadWorkspaceData = useCallback(async () => {
    if (!token) return;
    const [chatsRes, friendsRes, reqRes, storiesRes] = await Promise.all([
      chatAPI.getChats(),
      userAPI.getFriends(),
      userAPI.getRequests(),
      storyAPI.getStories().catch(() => ({ data: { stories: [] } })),
    ]);
    let list = chatsRes.data.chats || [];
    if (!list.some((c) => c.isSelfNotes)) {
      try {
        const noteRes = await chatAPI.openMyNotes();
        if (noteRes.data?.chat) list = [noteRes.data.chat, ...list];
      } catch {}
    }
    setChats(list);
    try { localStorage.setItem('sparkroom_chats_cache', JSON.stringify(list)); } catch {}
    setFriends(friendsRes.data.friends || []);
    setIncomingRequests(reqRes.data.incoming || []);
    setStories(storiesRes.data?.stories || []);

    // Background prefetch top 5 chats so first-time chat switching is instant (0ms)
    list.slice(0, 5).forEach((c) => {
      if (!messagesCacheRef.current.has(c._id)) {
        chatAPI.getMessages(c._id).then((r) => {
          messagesCacheRef.current.set(c._id, (r.data?.messages || []).filter((m) => !m.isDeleted));
        }).catch(() => {});
      }
    });
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    let retryTimer = null;
    async function init(attempt = 0) {
      if (!token) { setBooting(false); return; }
      try {
        const [res] = await Promise.all([authAPI.me(), loadWorkspaceData()]);
        if (cancelled) return;
        setUser(res.data.user);
        localStorage.setItem('telechat_user', JSON.stringify(res.data.user));
        setBooting(false);
      } catch (err) {
        if (cancelled) return;
        if (err.response?.status === 401) {
          localStorage.removeItem('telechat_token');
          localStorage.removeItem('telechat_user');
          setToken(null);
          setUser(null);
          setBooting(false);
        } else if (attempt < 4) {
          // Server may be waking up from sleep (e.g. Render cold start); retry automatically
          retryTimer = setTimeout(() => init(attempt + 1), 4000);
        } else {
          setBooting(false);
        }
      }
    }
    init();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [token, loadWorkspaceData]);

  // Decrypt E2EE messages client-side
  useEffect(() => {
    messages.forEach(async (m) => {
      if (m.isEncrypted && m.iv && m.text && !decryptedMap[m._id]) {
        const plain = await decryptText(m.chatId, m.text, m.iv);
        setDecryptedMap((prev) => ({ ...prev, [m._id]: plain }));
      }
    });
  }, [messages, decryptedMap]);

  // Disappearing messages UI timer (ticks every 5s to hide expired messages immediately in UI)
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setMessages((prev) =>
        prev.map((m) => (m.expiresAt && new Date(m.expiresAt).getTime() <= now && !m.isDeleted ? { ...m, isDeleted: true, deletedReason: 'disappeared', text: '', attachments: [] } : m))
      );
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const liveRef = useRef({ activeChatId, user, dndEnabled, soundId, loadWorkspaceData });
  liveRef.current = { activeChatId, user, dndEnabled, soundId, loadWorkspaceData };

  useEffect(() => {
    if (!token) return;
    const socket = io(BACKEND_URL, { auth: { token }, transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('message:new', ({ chatId, message }) => {
      const { activeChatId: curChatId, user: curUser, dndEnabled: dnd, soundId: snd } = liveRef.current;
      const myId = curUser?.id;
      setChats((prev) => prev.map((c) => (c._id === chatId ? { ...c, lastMessage: message, unreadCount: (c.unreadCount || 0) + (chatId !== curChatId && String(message.sender?._id) !== String(myId) ? 1 : 0) } : c)));
      // Keep background chat cache up-to-date in real time
      if (chatId !== curChatId && messagesCacheRef.current.has(chatId)) {
        const cached = messagesCacheRef.current.get(chatId) || [];
        if (!cached.some((m) => m._id === message._id)) {
          messagesCacheRef.current.set(chatId, [...cached, message]);
        }
      }
      setMessages((prev) => {
        if (chatId !== curChatId) return prev;
        if (prev.some((m) => m._id === message._id)) return prev;
        // Replace matching optimistic bubble if this is our own message arriving via socket first
        if (String(message.sender?._id) === String(myId)) {
          const optIdx = prev.findIndex((m) => m._optimistic && (m.text === message.text || m.isEncrypted === message.isEncrypted));
          if (optIdx !== -1) {
            const copy = [...prev];
            copy[optIdx] = message;
            return copy;
          }
        }
        return [...prev, message];
      });

      if (!dnd && !curUser?.mutedChats?.includes(chatId) && String(message.sender?._id) !== String(myId)) {
        playNotificationSound(snd);
        if (document.hidden || chatId !== curChatId) {
          window.electronAPI?.notify?.(message.sender?.displayName || 'New Message', message.isEncrypted ? 'Encrypted message' : message.text || 'Attachment');
        }
      }
      if (String(message.sender?._id) !== String(myId)) {
        setActivities((prev) => [{ title: `Message from ${message.sender?.displayName}`, body: message.text || 'Attachment', chatId, at: Date.now() }, ...prev].slice(0, 30));
        if (chatId !== curChatId) {
          setIslandAlert({ sender: message.sender?.displayName || 'Someone', text: message.isEncrypted ? 'Encrypted message' : message.text || 'Sent media', chatId });
        }
      }
      if (message.text?.includes('🎉')) setShowConfetti(true);
    });

    socket.on('game:updated', ({ chatId, messageId, game }) => {
      if (chatId === liveRef.current.activeChatId) {
        setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, game } : m)));
        if (game.winner && game.winner !== 'draw') setShowConfetti(true);
      }
    });
    socket.on('partyGame:updated', ({ chatId, messageId, partyGame }) => {
      if (chatId === liveRef.current.activeChatId) {
        setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, partyGame } : m)));
      }
    });
    socket.on('standup:updated', ({ chatId, messageId, standup }) => {
      if (chatId === liveRef.current.activeChatId) {
        setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, standup } : m)));
      }
    });
    socket.on('task:reminder', ({ title, isOverdue, chatId, message }) => {
      if (!liveRef.current.dndEnabled) playNotificationSound(liveRef.current.soundId);
      setIslandAlert({ sender: isOverdue ? 'Overdue Task' : 'Task Deadline', text: message || title, chatId: chatId || liveRef.current.activeChatId });
      window.electronAPI?.notify?.(isOverdue ? 'Overdue Task' : 'Task Due Soon', title);
    });

    socket.on('story:new', () => liveRef.current.loadWorkspaceData());

    socket.on('message:updated', ({ chatId, message }) => chatId === liveRef.current.activeChatId && setMessages((prev) => prev.map((m) => (m._id === message._id ? message : m))));
    socket.on('message:deleted', ({ chatId, messageId, deletedReason = 'manual' }) => chatId === liveRef.current.activeChatId && setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, isDeleted: true, deletedReason, text: '', attachments: [] } : m))));
    socket.on('message:reacted', ({ chatId, messageId, reactions }) => chatId === liveRef.current.activeChatId && setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, reactions } : m))));
    socket.on('message:saved', ({ chatId, messageId, savedBy }) => chatId === liveRef.current.activeChatId && setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, savedBy } : m))));
    socket.on('poll:updated', ({ chatId, messageId, poll }) => chatId === liveRef.current.activeChatId && setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, poll } : m))));
    socket.on('thread:new', ({ chatId, parentMessageId }) => chatId === liveRef.current.activeChatId && setMessages((prev) => prev.map((m) => (m._id === parentMessageId ? { ...m, threadCount: (m.threadCount || 0) + 1 } : m))));
    socket.on('chat:pinned', ({ chatId, pinnedMessage }) => setChats((prev) => prev.map((c) => (c._id === chatId ? { ...c, pinnedMessage } : c))));
    socket.on('chat:disappearing', ({ chatId, disappearingSeconds }) => setChats((prev) => prev.map((c) => (c._id === chatId ? { ...c, disappearingSeconds } : c))));
    socket.on('chat:deleted', ({ chatId }) => { setChats((prev) => prev.filter((c) => c._id !== chatId)); if (liveRef.current.activeChatId === chatId) setActiveChatId(null); });
    socket.on('huddle:updated', ({ chatId, huddleParticipants }) => setChats((prev) => prev.map((c) => (c._id === chatId ? { ...c, huddleParticipants } : c))));
    socket.on('typing:update', ({ chatId, username, isTyping }) => setTypingMap((prev) => ({ ...prev, [chatId]: isTyping ? `${username} is typing...` : null })));
    socket.on('call:incoming', ({ fromUserId, fromName, offer, isVideo }) => { setCallMinimized(false); setCallState({ mode: 'incoming', peerId: fromUserId, peerName: fromName, offer, isVideo, autoAccept: false }); });
    socket.on('group-call:incoming', ({ chatId, chatName, fromName, isVideo }) => {
      setGroupCallState((prev) => prev || { chatId, chatName, isVideo, invitedBy: fromName, pendingInvite: true });
    });
    socket.on('friend:request', () => liveRef.current.loadWorkspaceData());
    socket.on('friend:accepted', () => liveRef.current.loadWorkspaceData());
    socket.on('chat:created', () => liveRef.current.loadWorkspaceData());
    socket.on('task:updated', () => taskAPI.getTasks().then((r) => setTasks(r.data?.tasks || [])).catch(() => {}));
    socket.on('mention:ping', ({ chatId, chatName, fromName, text }) => {
      if (!liveRef.current.dndEnabled) playNotificationSound(liveRef.current.soundId);
      setIslandAlert({ sender: `@Mention · ${fromName} (${chatName})`, text: text || 'Mentioned you', chatId });
      window.electronAPI?.notify?.(`${fromName} mentioned you`, text || chatName);
    });
    socket.on('channel:music-state', (state) => {
      setMusicState(state);
    });
    socket.on('user:presence', ({ userId, isOnline, lastSeen }) => {
      setFriends((prev) => prev.map((f) => (String(f.id || f._id) === String(userId) ? { ...f, isOnline, lastSeen } : f)));
      setChats((prev) =>
        prev.map((c) => ({
          ...c,
          participants: (c.participants || []).map((p) => (String(p._id) === String(userId) ? { ...p, isOnline, lastSeen } : p)),
        }))
      );
    });
    socket.on('messages:read', ({ chatId, readerId }) => {
      if (chatId === liveRef.current.activeChatId) {
        setMessages((prev) =>
          prev.map((m) => (m.readBy?.includes(readerId) ? m : { ...m, readBy: [...(m.readBy || []), readerId] }))
        );
      }
    });

    return () => { socket.disconnect(); socketRef.current = null; };
  }, [token]);

  useEffect(() => {
    if (activeChatId) {
      messagesCacheRef.current.set(activeChatId, messages);
      saveCacheToDisk();
    }
  }, [activeChatId, messages, saveCacheToDisk]);

  useEffect(() => {
    const prevId = prevChatRef.current;
    if (prevId && prevId !== activeChatId) {
      const prevChat = chats.find((c) => c._id === prevId);
      if (prevChat?.disappearingSeconds === -1) {
        chatAPI.flushSeenDisappearing(prevId).catch(() => {});
      }
    }
    prevChatRef.current = activeChatId;
    if (!activeChatId) return;
    let cancelled = false;
    setThreadParent(null);
    setAiNotice('');
    setDraft(localStorage.getItem(`pulselink_draft_${activeChatId}`) || '');
    setChats((prev) => prev.map((c) => (c._id === activeChatId ? { ...c, unreadCount: 0 } : c)));

    // Instant 0ms switch using cached messages (prevents old chat flash/glitch)
    const cached = messagesCacheRef.current.get(activeChatId);
    setMessages(cached ? [...cached] : []);

    chatAPI.getMessages(activeChatId).then((res) => {
      const fresh = (res.data.messages || []).filter((m) => !m.isDeleted);
      const prevCached = messagesCacheRef.current.get(activeChatId);
      const same = prevCached &&
        prevCached.length === fresh.length &&
        (fresh.length === 0 || (
          prevCached[prevCached.length - 1]?._id === fresh[fresh.length - 1]?._id &&
          prevCached[prevCached.length - 1]?.editedAt === fresh[fresh.length - 1]?.editedAt
        ));
      messagesCacheRef.current.set(activeChatId, fresh);
      saveCacheToDisk();
      if (!cancelled && !same) setMessages(fresh);
    }).catch(() => {});

    const cur = chats.find((c) => c._id === activeChatId);
    if (cur?.isChannel) socketRef.current?.emit('channel:music-join', { chatId: activeChatId });
    if (prevId && prevId !== activeChatId) socketRef.current?.emit('channel:music-leave', { chatId: prevId });
    return () => { cancelled = true; };
  }, [activeChatId]);

  useEffect(() => {
    const unsub = window.electronAPI?.onUpdateStatus?.((info) => setUpdateInfo(info));
    return () => { if (typeof unsub === 'function') unsub(); };
  }, []);

  useEffect(() => {
    if (!token || !user) return;
    eventAPI.getEvents().then((r) => setEvents(r.data?.events || [])).catch(() => {});
    taskAPI.getTasks().then((r) => setTasks(r.data?.tasks || [])).catch(() => {});
  }, [token, user]);

  useEffect(() => {
    if (events.length === 0) return;
    const check = () => {
      const now = Date.now();
      events.forEach((ev) => {
        const diff = new Date(ev.startAt).getTime() - now;
        if (diff > 0 && diff <= 5 * 60 * 1000 && !remindedEventsRef.current.has(ev._id)) {
          remindedEventsRef.current.add(ev._id);
          triggerIslandEvent('task', `Meeting in ${Math.max(1, Math.ceil(diff / 60000))}m · ${ev.title}`);
        }
      });
    };
    check();
    const iv = setInterval(check, 30000);
    return () => clearInterval(iv);
  }, [events]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [activeChatId, messages.length]);

  useEffect(() => {
    const closePopovers = (e) => {
      if (e.target?.closest?.('[data-popover-root="true"]')) return;
      setShowHeaderMenu(false);
      setOpenMsgMenuId(null);
      setReactPickerMsgId(null);
      setShowComposerMenu(false);
      setShowComposerEmoji(false);
      setShowSchedulePicker(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowHeaderMenu(false);
        setOpenMsgMenuId(null);
        setReactPickerMsgId(null);
        setShowComposerMenu(false);
        setShowComposerEmoji(false);
        setShowSchedulePicker(false);
      }
    };
    document.addEventListener('mousedown', closePopovers);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', closePopovers);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleAuthenticated = (newToken, newUser) => {
    localStorage.setItem('telechat_token', newToken);
    localStorage.setItem('telechat_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setAddingAccount(false);
    setAccounts((prev) => {
      const next = [...prev.filter((a) => a.user.id !== newUser.id), { token: newToken, user: newUser }];
      localStorage.setItem('pulselink_accounts', JSON.stringify(next));
      return next;
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('telechat_token');
    localStorage.removeItem('telechat_user');
    setToken(null);
    setUser(null);
    setChats([]);
    setActiveChatId(null);
    setMessages([]);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeChat) return;

    const rawText = draft.trim();
    // Slash Commands
    if (rawText === '/summarize') {
      const recent = messages.filter((m) => !m.isDeleted && m.text).slice(-10).map((m) => `${m.sender?.displayName}: ${decryptedMap[m._id] || m.text}`);
      setAiNotice(recent.length ? `Summary of last ${recent.length} messages:\n${recent.join(' | ').slice(0, 260)}...` : 'No recent messages to summarize.');
      setDraft('');
      return;
    }
    if (rawText === '/confetti') {
      setShowConfetti(true);
      setDraft('🎉');
      return;
    }
    if (rawText === '/dice') {
      const roll = Math.floor(Math.random() * 6) + 1;
      await chatAPI.sendMessage(activeChat._id, `🎲 Rolled a **${roll}**!`);
      setDraft('');
      return;
    }
    if (rawText.startsWith('/shrug')) {
      setDraft('¯\\_(ツ)_/¯');
      return;
    }

    if (editingMsg) {
      if (!rawText) return;
      await chatAPI.editMessage(activeChat._id, editingMsg._id, rawText);
      setEditingMsg(null);
      setDraft('');
      return;
    }

    if (!rawText && pendingAttachments.length === 0) return;

    let payloadText = rawText;
    let isEncrypted = false;
    let iv = null;
    if (activeChat.e2eeEnabled && rawText) {
      const enc = await encryptText(activeChat._id, rawText);
      payloadText = enc.ciphertext;
      iv = enc.iv;
      isEncrypted = true;
    }

    const atts = [...pendingAttachments];
    const replyRef = replyTo;
    const targetChatId = activeChat._id;
    setDraft('');
    localStorage.removeItem(`pulselink_draft_${targetChatId}`);
    setReplyTo(null);
    setPendingAttachments([]);
    setShowComposerEmoji(false);

    // Instant 0ms Optimistic UI bubble
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const optimisticMsg = {
      _id: tempId,
      chatId: targetChatId,
      sender: { _id: user.id, displayName: user.displayName, username: user.username, avatarColor: user.avatarColor },
      text: rawText,
      isEncrypted,
      attachments: atts,
      replyTo: replyRef ? { _id: replyRef._id, text: replyRef.text, sender: replyRef.sender } : null,
      createdAt: new Date().toISOString(),
      deliveredTo: [user.id],
      readBy: [user.id],
      _optimistic: true,
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    setChats((prev) => prev.map((c) => (c._id === targetChatId ? { ...c, lastMessage: optimisticMsg } : c)));

    try {
      const res = await chatAPI.sendMessage(targetChatId, payloadText, replyRef?._id || null, atts, { isEncrypted, iv });
      const savedMsg = res?.data?.message;
      if (savedMsg) {
        setMessages((prev) => {
          const alreadyHasReal = prev.some((m) => m._id === savedMsg._id);
          if (alreadyHasReal) return prev.filter((m) => m._id !== tempId);
          return prev.map((m) => (m._id === tempId ? savedMsg : m));
        });
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== tempId));
      showToast(err.response?.data?.message || 'Failed to send message');
    }
  };

  const handleQuickReact = (msgId, emoji) => {
    if (!activeChat) return;
    setMessages((prev) =>
      prev.map((m) => {
        if (m._id !== msgId) return m;
        const list = [...(m.reactions || [])];
        const idx = list.findIndex((r) => r.emoji === emoji);
        if (idx === -1) {
          list.push({ emoji, users: [user.id] });
        } else {
          const users = [...(list[idx].users || [])];
          const uIdx = users.findIndex((u) => String(u) === String(user.id));
          if (uIdx === -1) users.push(user.id);
          else users.splice(uIdx, 1);
          if (users.length === 0) list.splice(idx, 1);
          else list[idx] = { ...list[idx], users };
        }
        return { ...m, reactions: list };
      })
    );
    chatAPI.reactMessage(activeChat._id, msgId, emoji).catch(() => {});
  };

  const handleQuickDelete = (msgId) => {
    if (!activeChat) return;
    setMessages((prev) => prev.map((m) => (m._id === msgId ? { ...m, isDeleted: true, deletedReason: 'manual', text: '', attachments: [] } : m)));
    triggerIslandEvent('delete', 'Message Deleted');
    chatAPI.deleteMessage(activeChat._id, msgId).catch(() => {});
  };

  const handleExportChat = async () => {
    if (!activeChat) return;
    const res = await chatAPI.exportChat(activeChat._id);
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `sparkroom_chat_${activeChat._id}.json`;
    a.click();
  };

  const handleOpenMyNotes = async () => {
    const res = await chatAPI.openMyNotes();
    const noteChat = res.data.chat;
    setChats((prev) => (prev.some((c) => c._id === noteChat._id) ? prev : [noteChat, ...prev]));
    setShowArchived(false);
    setActiveChatId(noteChat._id);
  };

  const handleTranslateMessage = async (msg) => {
    const src = decryptedMap[msg._id] || msg.text;
    if (!src) return;
    try {
      const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(src)}&langpair=autodetect|en`);
      const data = await res.json();
      const translated = data?.responseData?.translatedText || src;
      setTranslatedMap((prev) => ({ ...prev, [msg._id]: translated }));
    } catch {
      showToast('Translation unavailable offline.');
    }
  };

  const wallpaperStyle =
    wallpaperId === 'custom' && customWallpaper
      ? { backgroundImage: `url(${resolveMediaUrl(customWallpaper)})`, backgroundSize: 'cover', backgroundPosition: 'center' }
      : wallpaperId === 'dots'
        ? { backgroundImage: 'radial-gradient(rgba(31,40,26,0.12) 1px, transparent 1px)', backgroundSize: '20px 20px' }
        : wallpaperId === 'grid'
          ? { backgroundImage: 'linear-gradient(rgba(31,40,26,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(31,40,26,0.06) 1px, transparent 1px)', backgroundSize: '28px 28px' }
          : wallpaperId === 'aurora'
            ? { backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(241,250,156,0.35), transparent 45%), radial-gradient(circle at 80% 80%, rgba(242,92,59,0.14), transparent 45%)' }
            : {};

  if (isLocked && savedPin) return <LockScreen savedPin={savedPin} onUnlock={() => setIsLocked(false)} />;
  if (booting) return <div className={`min-h-screen ${theme.appBg} flex items-center justify-center ${theme.textSecondary} text-sm`}>Connecting...</div>;
  if (!token || !user || addingAccount) return <AuthScreen onAuthenticated={handleAuthenticated} />;

  const pinnedSet = new Set(user.pinnedChats || []);
  const favoriteSet = new Set(user.favoriteChats || []);
  const lockedSet = new Set(user.lockedChats || []);
  const mutedSet = new Set(user.mutedChats || []);
  const archivedSet = new Set(user.archivedChats || []);
  const nearestTask = tasks
    .filter((t) => t.status !== 'done' && t.dueDate)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0] || null;
  const latestPoll = [...messages].reverse().find((m) => !m.isDeleted && m.poll?.question)?.poll || null;
  const totalUnreadCount = chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
  const filteredChats = chats
    .filter((c) => {
      if (lockedSet.has(c._id) && !showLockedChats) return false;
      const archiveMatch = showArchived ? archivedSet.has(c._id) : !archivedSet.has(c._id);
      const searchMatch = getChatMeta(c).title.toLowerCase().includes(chatFilter.toLowerCase());
      const tabMatch = chatTabFilter === 'unread' ? (c.unreadCount || 0) > 0 : chatTabFilter === 'favorites' ? favoriteSet.has(c._id) : true;
      return archiveMatch && searchMatch && tabMatch;
    })
    .sort((a, b) => Number(pinnedSet.has(b._id)) - Number(pinnedSet.has(a._id)));

  const activeMessages = messages.filter((m) => !(m.isDeleted && m.deletedReason === 'disappeared'));
  const visibleMessages = inChatQuery.trim()
    ? activeMessages.filter((m) => (decryptedMap[m._id] || m.text)?.toLowerCase().includes(inChatQuery.toLowerCase()))
    : activeMessages;

  const activeMeta = getChatMeta(activeChat);
  const isGroupAdmin = activeChat?.admins?.some((id) => String(id) === String(user.id));
  const canPost = !activeChat?.isChannel || isGroupAdmin;
  const lastMsg = messages[messages.length - 1];
  const showSmartReplies = activeChat && lastMsg && !lastMsg.isDeleted && String(lastMsg.sender?._id) !== String(user.id) && canPost;
  const pinnedList = filteredChats.filter((c) => pinnedSet.has(c._id));
  const regularList = filteredChats.filter((c) => !pinnedSet.has(c._id));
  const sharedMedia = messages.filter((m) => !m.isDeleted && m.attachments?.length > 0).flatMap((m) => m.attachments);

  return (
    <React.Suspense fallback={null}>
    <div
      style={{ fontFamily: font.family }}
      onDragOver={(e) => { e.preventDefault(); if (activeChat) setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={async (e) => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer?.files?.[0]; if (f && activeChat) { setUploading(true); const r = await chatAPI.uploadFile(f); setPendingAttachments((p) => [...p, r.data.attachment]); setUploading(false); } }}
      className={`h-screen w-screen flex ${theme.appBg} ${theme.textPrimary} overflow-hidden relative`}
    >
      <ConfettiOverlay active={showConfetti} onDone={() => setShowConfetti(false)} />
      {isDragging && <div className="fixed inset-0 z-50 bg-[#1f281a]/40 border-4 border-dashed border-[#f25c3b] flex items-center justify-center pointer-events-none text-white font-bold">Drop file to attach</div>}

      {/* LEFT RAIL */}
      <nav className={`w-16 shrink-0 ${theme.sidebarBg} text-slate-300 flex flex-col items-center py-4 justify-between`}>
        <div className="flex flex-col items-center gap-3.5">
          <PulseLogo className="w-10 h-10 rounded-xl shadow-md" />
          <button onClick={() => setActiveNav('home')} className={`p-2.5 rounded-xl transition ${activeNav === 'home' ? 'bg-[#f1fa9c] text-[#181b15]' : 'text-slate-300 hover:text-white hover:bg-white/10'}`} title="Home Overview"><Home className="w-5 h-5" strokeWidth={1.7} /></button>
          <button onClick={() => { setActiveNav('messages'); setShowArchived(false); }} className={`p-2.5 rounded-xl transition ${activeNav === 'messages' && !showArchived ? 'bg-[#f1fa9c] text-[#181b15]' : 'text-slate-300 hover:text-white hover:bg-white/10'}`} title="Messages"><MessageSquare className="w-5 h-5" strokeWidth={1.8} /></button>
          <button onClick={() => setShowCallsModal(true)} className="p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition" title="Recent Calls"><PhoneCall className="w-5 h-5" strokeWidth={1.7} /></button>
          <button onClick={() => setShowEventsModal(true)} className="p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition" title="Team Calendar & Events"><Calendar className="w-5 h-5" strokeWidth={1.7} /></button>
          <button onClick={() => setFriendsModalTab(incomingRequests.length > 0 ? 'requests' : 'search')} className="relative p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition" title="Friends & Groups">
            <Users className="w-5 h-5" strokeWidth={1.7} />
            {incomingRequests.length > 0 && <span className="absolute -top-1 -right-1 px-1.5 text-[10px] rounded-full bg-[#f25c3b] text-white">{incomingRequests.length}</span>}
          </button>
          <button onClick={() => setShowTasksModal(true)} className="p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition" title="Team Tasks"><CheckSquare className="w-5 h-5" strokeWidth={1.7} /></button>
          {savedPin && <button onClick={() => setIsLocked(true)} className="p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition" title="Lock App (Ctrl+L)"><Lock className="w-5 h-5" strokeWidth={1.7} /></button>}
          <button onClick={() => setSettingsModalTab('profile')} className="p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition" title="Settings"><Settings className="w-5 h-5" strokeWidth={1.7} /></button>
        </div>

        <div className="flex flex-col items-center gap-3">
          {updateInfo && (
            <button
              onClick={() => {
                if (updateInfo.status === 'ready') window.electronAPI?.installUpdate?.();
                else showToast(updateInfo.status === 'downloading' ? `Downloading update (${updateInfo.percent || 0}%)...` : `Update v${updateInfo.version} downloading...`);
              }}
              className={`relative p-2.5 rounded-xl transition ${
                updateInfo.status === 'ready'
                  ? 'bg-[#f1fa9c] text-[#181b15] animate-pulse shadow-lg'
                  : 'bg-white/10 text-[#f1fa9c]'
              }`}
              title={updateInfo.status === 'ready' ? `Restart & Update to v${updateInfo.version}` : `Downloading Update (${updateInfo.percent || 0}%)`}
            >
              <ArrowDownCircle className="w-5 h-5" strokeWidth={1.9} />
              <span className="absolute -top-1.5 -right-1.5 px-1 rounded-full bg-[#f25c3b] text-white text-[9px] font-bold">
                {updateInfo.status === 'ready' ? 'New' : `${updateInfo.percent || 0}%`}
              </span>
            </button>
          )}
          <button onClick={handleLogout} className="p-2.5 rounded-xl text-slate-300 hover:text-[#f25c3b] hover:bg-white/10 transition" title="Sign Out"><LogOut className="w-4 h-4" strokeWidth={1.7} /></button>
        </div>
      </nav>

      {/* RIGHT WORKSPACE: TOP BAR + 3 FLOATING CARDS */}
      <div className="flex-1 flex flex-col p-2 gap-1.5 min-w-0">
        {/* TOP GLOBAL BAR */}
        <header className={`h-14 shrink-0 rounded-2xl ${theme.topBarBg || theme.panelBg} ${theme.cardBorder || `border ${theme.border}`} px-5 flex items-center justify-between`}>
          <div className="flex items-center gap-2.5">
            <h1 className="text-base font-bold tracking-tight">{activeNav === 'home' ? 'Home' : showArchived ? 'Archived Messages' : 'Messages'}</h1>
            {totalUnreadCount > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#f25c3b] text-white`}>
                {totalUnreadCount}
              </span>
            )}
          </div>

          {/* DYNAMIC ISLAND */}
          <DynamicIsland
            user={user}
            recording={recording}
            onStopRecording={() => { mediaRecorderRef.current?.stop(); setRecording(false); }}
            callState={callState}
            onAcceptCall={() => { setCallMinimized(false); setCallState((p) => (p ? { ...p, autoAccept: true } : null)); }}
            onDeclineCall={() => { if (callState?.peerId) socketRef.current?.emit('call:reject', { toUserId: callState.peerId }); setCallState(null); }}
            onExpandCall={() => setCallMinimized(false)}
            groupCallState={groupCallState}
            onAcceptGroupCall={() => setGroupCallState((p) => (p ? { ...p, pendingInvite: false } : null))}
            onDeclineGroupCall={() => setGroupCallState(null)}
            toast={toast}
            activeChat={activeChat}
            islandMedia={islandMedia}
            onCloseMedia={() => setIslandMedia(null)}
            islandTransfer={islandTransfer}
            onClearTransfer={() => setIslandTransfer(null)}
            islandAlert={islandAlert}
            onOpenAlertChat={(cid) => { setActiveChatId(cid); setActiveNav('messages'); setIslandAlert(null); }}
            onClearAlert={() => setIslandAlert(null)}
            islandEvent={islandEvent}
            nearestTask={nearestTask}
            latestPoll={latestPoll}
            events={events}
            musicState={musicState}
            onSyncMusic={(payload) => {
              if (musicState?.chatId || activeChat?._id) {
                socketRef.current?.emit('channel:music-sync', { chatId: musicState?.chatId || activeChat._id, ...payload });
              }
            }}
            onLeaveMusic={() => {
              if (musicState?.chatId) socketRef.current?.emit('channel:music-leave', { chatId: musicState.chatId });
              setMusicState(null);
            }}
            updateInfo={updateInfo}
            onInstallUpdate={() => window.electronAPI?.installUpdate?.()}
          />

          <div className="flex items-center gap-2.5">
            <div className="relative w-64">
              <Search className={`w-4 h-4 ${theme.textPrimary} opacity-70 absolute left-3 top-2.5`} />
              <input
                type="text"
                value={chatFilter}
                onChange={(e) => setChatFilter(e.target.value)}
                placeholder="Search"
                className={`w-full pl-9 pr-3 py-1.5 bg-[#fdfcf9] border-[1.5px] border-[#1f281a]/75 rounded-xl text-xs ${theme.textPrimary} placeholder:text-[#6c7065] focus:outline-none focus:border-[#1f281a]`}
              />
            </div>
            <button onClick={() => setShowQuickSwitcher(true)} className={`p-2 rounded-xl border border-[#1f281a]/30 ${theme.inputBg} ${theme.textPrimary} hover:bg-[#f1fa9c] transition`} title="Quick Jump (Ctrl+K)">
              <FileText className="w-4 h-4" />
            </button>
            <button onClick={() => setShowActivityModal(true)} className={`relative p-2 rounded-xl border border-[#1f281a]/30 ${theme.inputBg} ${theme.textPrimary} hover:bg-[#f1fa9c] transition`} title="Notifications">
              <Bell className="w-4 h-4" />
              {activities.length > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#f25c3b]" />}
            </button>
            {user.avatarUrl ? (
              <img onClick={() => setSettingsModalTab('profile')} src={resolveMediaUrl(user.avatarUrl)} alt="Me" className="w-8 h-8 rounded-full object-cover cursor-pointer border-[1.5px] border-[#1f281a]" title="Profile & Settings" />
            ) : (
              <div onClick={() => setSettingsModalTab('profile')} className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs cursor-pointer border-[1.5px] border-[#1f281a]" style={{ backgroundColor: user.avatarColor }} title="Profile & Settings">{user.displayName?.[0]?.toUpperCase()}</div>
            )}
          </div>
        </header>

        {/* 3-CARD ROW OR HOME DASHBOARD */}
        {activeNav === 'home' ? (
          <HomeDashboard
            user={user}
            chats={chats}
            friends={friends}
            incomingRequests={incomingRequests}
            activities={activities}
            onOpenChat={(id) => { setActiveChatId(id); setActiveNav('messages'); }}
            onFilterChats={(mode) => { setChatTabFilter(mode); setShowArchived(false); setActiveNav('messages'); }}
            onOpenFriends={(tabName = 'search') => setFriendsModalTab(tabName)}
            onOpenCalls={() => setShowCallsModal(true)}
            onOpenTasks={() => setShowTasksModal(true)}
            onOpenGame={(kind) => setGameModalKind(kind)}
            onOpenSettings={(tabName = 'profile') => setSettingsModalTab(tabName)}
            onUserUpdated={setUser}
          />
        ) : (
        <div className="flex-1 flex gap-1.5 min-h-0">
      {/* SIDEBAR */}
      <aside className={`w-72 shrink-0 rounded-2xl ${theme.panelBg} ${theme.cardBorder || `border ${theme.border}`} flex flex-col overflow-hidden`}>
        <div className="px-4 pt-3.5 pb-2.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-base font-bold leading-tight">Chat</div>
              <p className={`text-[11px] ${theme.textSecondary} truncate`}>
                @{user.username} {user.moodStatus ? `· ${user.moodStatus}` : `· ${user.friendCode}`}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {lockedSet.size > 0 && (
                <button
                  onClick={() => {
                    if (showLockedChats) { setShowLockedChats(false); return; }
                    if (savedPin) { setUnlockPinPrompt(true); } else { setShowLockedChats(true); }
                  }}
                  className={`p-1.5 rounded-lg transition ${showLockedChats ? 'bg-[#f1fa9c] text-[#181b15]' : `${theme.textPrimary} hover:bg-[#f1fa9c]`}`}
                  title={showLockedChats ? 'Hide Locked Chats' : `Show Locked Chats (${lockedSet.size})`}
                >
                  <Lock className="w-4 h-4" />
                </button>
              )}
              <button onClick={() => setShowArchived(!showArchived)} className={`p-1.5 rounded-lg ${showArchived ? 'bg-[#f1fa9c]' : ''} ${theme.textPrimary} hover:bg-[#f1fa9c] transition`} title={showArchived ? 'Show Active Chats' : 'Archived Chats'}><Archive className="w-4 h-4" /></button>
              <button onClick={() => setFriendsModalTab('search')} className={`p-1.5 rounded-lg ${theme.textPrimary} hover:bg-[#f1fa9c] transition`} title="New Chat / Friend"><UserPlus className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="relative">
            <Search className={`w-3.5 h-3.5 ${theme.textPrimary} opacity-70 absolute left-3 top-2.5`} />
            <input
              type="text"
              value={chatFilter}
              onChange={(e) => setChatFilter(e.target.value)}
              placeholder="Search messages"
              className={`w-full pl-8 pr-3 py-1.5 bg-[#fdfcf9] border-[1.5px] border-[#1f281a]/75 rounded-xl text-xs ${theme.textPrimary} placeholder:text-[#6c7065] focus:outline-none focus:border-[#1f281a]`}
            />
          </div>
          <div className="flex gap-1">
            {[
              { id: 'all', label: 'All' },
              { id: 'unread', label: `Unread${totalUnreadCount > 0 ? ` (${totalUnreadCount})` : ''}` },
              { id: 'favorites', label: 'Favorites' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setChatTabFilter(f.id)}
                className={`flex-1 py-1 rounded-lg text-[11px] font-semibold border transition ${
                  chatTabFilter === f.id ? 'bg-[#f1fa9c] border-[#1f281a] text-[#181b15]' : 'bg-[#f4f1ea] border-[#1f281a]/15 text-[#6c7065] hover:text-[#181b15]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <StoriesBar user={user} stories={stories} onRefreshStories={loadWorkspaceData} />
        <div className="flex-1 overflow-y-auto px-2.5 space-y-1 pb-3">
          {pinnedList.length > 0 && (
            <div className={`px-2 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider ${theme.textSecondary}`}>
              Pinned Chats
            </div>
          )}
          {pinnedList.map((chat) => {
            const meta = getChatMeta(chat);
            return (
              <button key={chat._id} onClick={() => selectChatInstant(chat._id)} className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition border ${chat._id === activeChatId ? theme.activeChat : 'border-[#1f281a]/25 bg-white hover:bg-black/5'}`}>
                <div className="relative shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm overflow-hidden" style={{ backgroundColor: meta.color }}>
                  {chat.isSelfNotes ? <Bookmark className="w-4 h-4" /> : meta.avatarUrl ? <img src={resolveMediaUrl(meta.avatarUrl)} alt={meta.title} className="w-full h-full object-cover" /> : chat.isChannel ? <Megaphone className="w-4 h-4" /> : chat.isGroup ? <Users className="w-4 h-4" /> : meta.title[0]?.toUpperCase()}
                  {meta.isOnline && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-sm font-semibold">
                    <span className="truncate flex items-center gap-1"><Pin className="w-3 h-3 text-[#f25c3b]" />{favoriteSet.has(chat._id) && <Star className="w-3 h-3 text-amber-500 fill-amber-400" />}{meta.title}</span>
                    {chat.unreadCount > 0 && <span className="px-1.5 text-[10px] rounded-full bg-[#f25c3b] text-white">{chat.unreadCount}</span>}
                  </div>
                  <div className={`text-xs truncate ${theme.textSecondary}`}>{typingMap[chat._id] || (chat.lastMessage?.isDeleted ? 'Deleted' : chat.lastMessage?.text || 'Start chatting')}</div>
                </div>
              </button>
            );
          })}

          <div className={`px-2 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider ${theme.textSecondary}`}>
            All Messages
          </div>
          {regularList.map((chat) => {
            const meta = getChatMeta(chat);
            return (
              <button key={chat._id} onClick={() => selectChatInstant(chat._id)} className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition border ${chat._id === activeChatId ? theme.activeChat : 'border-[#1f281a]/25 bg-white hover:bg-black/5'}`}>
                <div className="relative shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm overflow-hidden" style={{ backgroundColor: meta.color }}>
                  {chat.isSelfNotes ? <Bookmark className="w-4 h-4" /> : meta.avatarUrl ? <img src={resolveMediaUrl(meta.avatarUrl)} alt={meta.title} className="w-full h-full object-cover" /> : chat.isChannel ? <Megaphone className="w-4 h-4" /> : chat.isGroup ? <Users className="w-4 h-4" /> : meta.title[0]?.toUpperCase()}
                  {meta.isOnline && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-sm font-semibold">
                    <span className="truncate flex items-center gap-1">{favoriteSet.has(chat._id) && <Star className="w-3 h-3 text-amber-500 fill-amber-400" />}{mutedSet.has(chat._id) && <BellOff className="w-3 h-3 text-slate-400" />}{meta.title}</span>
                    {chat.unreadCount > 0 && <span className="px-1.5 text-[10px] rounded-full bg-[#f25c3b] text-white">{chat.unreadCount}</span>}
                  </div>
                  <div className={`text-xs truncate ${theme.textSecondary}`}>{typingMap[chat._id] || (chat.lastMessage?.isDeleted ? 'Deleted' : chat.lastMessage?.text || 'Start chatting')}</div>
                </div>
              </button>
            );
          })}

          {globalSearchResults.length > 0 && (
            <div className="pt-3 mt-2 border-t border-white/10 space-y-1">
              <div className={`px-2 text-[10px] font-semibold uppercase tracking-wider ${theme.textSecondary}`}>
                Matching Messages
              </div>
              {globalSearchResults.map((r) => (
                <button
                  key={r.messageId}
                  onClick={() => setActiveChatId(r.chatId)}
                  className="w-full p-2 rounded-xl text-left hover:bg-white/5 text-xs"
                >
                  <div className="font-semibold text-[#f25c3b] truncate">{r.senderName} · {r.chatName}</div>
                  <div className={`${theme.textSecondary} truncate`}>{r.text}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* MAIN CHAT */}
      <main className={`flex-1 flex flex-col min-w-0 rounded-2xl ${theme.panelBg} ${theme.cardBorder || `border ${theme.border}`} overflow-hidden`}>
        {!activeChat ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#fdfcf9]">
            <PulseLogo className="w-16 h-16 mb-4 rounded-2xl shadow-md" />
            <h2 className="text-2xl font-bold tracking-tight">Welcome to SparkRoom</h2>
            <p className={`text-sm ${theme.textSecondary} mt-1.5 max-w-md`}>
              Your private desktop hub for real-time messaging, voice &amp; video calls, channels, and polls.
            </p>
            <div className="grid grid-cols-3 gap-3 mt-6 max-w-lg w-full">
              <button onClick={() => setFriendsModalTab('search')} className="p-4 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/30 hover:bg-[#f1fa9c] hover:border-[#1f281a] text-left transition">
                <UserPlus className="w-5 h-5 text-[#f25c3b] mb-2" />
                <div className="text-xs font-bold">Find Friends</div>
                <div className={`text-[11px] ${theme.textSecondary} mt-0.5`}>@username, code, email or phone</div>
              </button>
              <button onClick={() => setShowQuickSwitcher(true)} className="p-4 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/30 hover:bg-[#f1fa9c] hover:border-[#1f281a] text-left transition">
                <Command className="w-5 h-5 text-[#1f281a] mb-2" />
                <div className="text-xs font-bold">Quick Jump</div>
                <div className={`text-[11px] ${theme.textSecondary} mt-0.5`}>Press Ctrl+K anytime</div>
              </button>
              <button onClick={() => setSettingsModalTab('prefs')} className="p-4 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/30 hover:bg-[#f1fa9c] hover:border-[#1f281a] text-left transition">
                <Palette className="w-5 h-5 text-emerald-700 mb-2" />
                <div className="text-xs font-bold">Customize</div>
                <div className={`text-[11px] ${theme.textSecondary} mt-0.5`}>Avatar, themes &amp; PIN lock</div>
              </button>
            </div>
          </div>
        ) : (
          <>
            <header className={`h-14 px-5 ${theme.panelBg} border-b ${theme.border} flex items-center justify-between shrink-0`}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: activeMeta.color }}>{activeMeta.title[0]?.toUpperCase()}</div>
                <div>
                  <div className="text-sm font-semibold flex items-center gap-1.5">
                    {activeMeta.title}
                    {activeChat.e2eeEnabled && <Lock className="w-3.5 h-3.5 text-emerald-400" title="True AES-GCM E2EE Active" />}
                    {activeChat.disappearingSeconds > 0 && <Timer className="w-3.5 h-3.5 text-amber-400" title={`Disappearing: ${activeChat.disappearingSeconds}s`} />}
                  </div>
                  <div className={`text-xs ${theme.accentText}`}>{typingMap[activeChat._id] || activeMeta.subtitle}</div>
                </div>
              </div>

              <div data-popover-root="true" className="relative flex items-center gap-1.5">
                {!activeChat.isSelfNotes && (activeMeta.other || activeChat.isGroup) && (
                  <>
                    <button
                      onClick={() => {
                        if (activeChat.isGroup) {
                          setGroupCallState({ chatId: activeChat._id, chatName: activeMeta.title, isVideo: false });
                          return;
                        }
                        const peer = activeMeta.other;
                        if (!peer) return showToast('Add another member to start a call');
                        callAPI.logCall(String(peer._id), false, 'completed').catch(() => {});
                        setCallState({ mode: 'outgoing', peerId: String(peer._id), peerName: activeMeta.title, isVideo: false });
                      }}
                      className={`p-2 rounded-xl ${theme.textPrimary} hover:bg-[#f1fa9c] transition`}
                      title="Voice Call"
                    >
                      <Phone className="w-[18px] h-[18px]" />
                    </button>
                    <button
                      onClick={() => {
                        if (activeChat.isGroup) {
                          setGroupCallState({ chatId: activeChat._id, chatName: activeMeta.title, isVideo: true });
                          return;
                        }
                        const peer = activeMeta.other;
                        if (!peer) return showToast('Add another member to start a video call');
                        callAPI.logCall(String(peer._id), true, 'completed').catch(() => {});
                        setCallState({ mode: 'outgoing', peerId: String(peer._id), peerName: activeMeta.title, isVideo: true });
                      }}
                      className={`p-2 rounded-xl ${theme.textPrimary} hover:bg-[#f1fa9c] transition`}
                      title="Video Call"
                    >
                      <Video className="w-[18px] h-[18px]" />
                    </button>
                  </>
                )}
                {activeChat.isGroup && (
                  <button
                    onClick={() => {
                      socketRef.current?.emit(inHuddle ? 'huddle:leave' : 'huddle:join', { chatId: activeChat._id });
                      setInHuddle(!inHuddle);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 ${inHuddle ? 'bg-[#f1fa9c] text-[#181b15] border border-[#1f281a]' : `${theme.textPrimary} hover:bg-[#f1fa9c]`}`}
                    title="Voice Huddle"
                  >
                    <Headphones className="w-4 h-4" /> {activeChat.huddleParticipants?.length || 0}
                  </button>
                )}
                {showInChatSearch && <input type="text" value={inChatQuery} onChange={(e) => setInChatQuery(e.target.value)} placeholder="Search..." className={`px-3 py-1.5 ${theme.inputBg} border border-[#1f281a]/50 rounded-xl text-xs ${theme.textPrimary} w-32 focus:outline-none`} />}
                <button onClick={() => setShowInChatSearch(!showInChatSearch)} className={`p-2 rounded-xl ${theme.textPrimary} hover:bg-[#f1fa9c] transition`} title="Search Messages"><Search className="w-[18px] h-[18px]" /></button>
                <button onClick={() => setShowHeaderMenu((v) => !v)} className={`p-2 rounded-xl ${showHeaderMenu ? theme.accentSoft : theme.textPrimary} hover:bg-[#f1fa9c] transition`} title="More Options"><MoreVertical className="w-[18px] h-[18px]" /></button>

                {showHeaderMenu && (
                  <div className={`absolute right-0 top-12 w-52 rounded-2xl ${theme.panelBg} ${theme.textPrimary} border-[1.5px] border-[#1f281a] shadow-2xl p-1.5 z-30 text-xs space-y-0.5`}>
                    <button onClick={() => { userAPI.toggleChatPreference(activeChat._id, 'pin').then((r) => { setUser((p) => ({ ...p, ...r.data })); triggerIslandEvent('pin', pinnedSet.has(activeChat._id) ? 'Chat Unpinned' : 'Chat Pinned'); }); setShowHeaderMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f1fa9c] text-left font-medium">
                      <Pin className="w-4 h-4 text-[#f25c3b]" /> {pinnedSet.has(activeChat._id) ? 'Unpin Chat' : 'Pin Chat'}
                    </button>
                    <button onClick={() => { userAPI.toggleChatPreference(activeChat._id, 'favorite').then((r) => { setUser((p) => ({ ...p, ...r.data })); triggerIslandEvent('favorite', favoriteSet.has(activeChat._id) ? 'Removed Favorite' : 'Added to Favorites'); }); setShowHeaderMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f1fa9c] text-left font-medium">
                      <Star className="w-4 h-4 text-amber-500" /> {favoriteSet.has(activeChat._id) ? 'Remove Favorite' : 'Favorite Chat'}
                    </button>
                    <button onClick={() => { setShowTasksModal(true); setShowHeaderMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f1fa9c] text-left font-medium">
                      <CheckSquare className="w-4 h-4 text-[#1f281a]" /> Assign Task
                    </button>
                    <button onClick={() => { userAPI.toggleChatPreference(activeChat._id, 'mute').then((r) => setUser((p) => ({ ...p, ...r.data }))); setShowHeaderMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f1fa9c] text-left font-medium">
                      <BellOff className="w-4 h-4 text-amber-600" /> {mutedSet.has(activeChat._id) ? 'Unmute Notifications' : 'Mute Notifications'}
                    </button>
                    <button onClick={() => { userAPI.toggleChatPreference(activeChat._id, 'archive').then((r) => setUser((p) => ({ ...p, ...r.data }))); setShowHeaderMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f1fa9c] text-left font-medium">
                      <Archive className="w-4 h-4 text-[#1f281a]" /> {archivedSet.has(activeChat._id) ? 'Unarchive Chat' : 'Archive Chat'}
                    </button>
                    <button onClick={() => { setShowInfoPanel(!showInfoPanel); setShowHeaderMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f1fa9c] text-left font-medium">
                      <PanelRight className="w-4 h-4 text-emerald-700" /> {showInfoPanel ? 'Hide Info & Export' : 'Show Info & Export'}
                    </button>
                  </div>
                )}
              </div>
            </header>

            {activeChat.isChannel && (
              <div className="px-4 py-2 bg-[#f4f1ea] border-b border-[#1f281a]/20 flex items-center justify-between gap-2 overflow-x-auto shrink-0">
                <div className="flex items-center gap-1.5 shrink-0">
                  <Megaphone className="w-3.5 h-3.5 text-[#f25c3b]" />
                  {isGroupAdmin ? (
                    <select
                      value={activeChat.channelCategory || 'general'}
                      onChange={async (e) => {
                        const cat = e.target.value;
                        await chatAPI.setChannelCategory(activeChat._id, cat);
                        setChats((p) => p.map((c) => (c._id === activeChat._id ? { ...c, channelCategory: cat } : c)));
                        triggerIslandEvent('info', 'Channel Category Updated');
                      }}
                      className="px-2 py-1 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-[11px] font-bold focus:outline-none"
                    >
                      <option value="serious_work">💼 Serious Work</option>
                      <option value="tasks">✅ Tasks &amp; Sprints</option>
                      <option value="fun_games">🎮 Fun &amp; Games</option>
                      <option value="music">🎵 Music &amp; Chill</option>
                      <option value="announcements">📢 Announcements</option>
                      <option value="learning">📚 Learning</option>
                      <option value="general">💬 General</option>
                    </select>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-[11px] font-bold">
                      {({ serious_work: '💼 Serious Work', tasks: '✅ Tasks', fun_games: '🎮 Fun & Games', music: '🎵 Music', announcements: '📢 Announcements', learning: '📚 Learning', general: '💬 General' })[activeChat.channelCategory || 'general']}
                    </span>
                  )}
                </div>

                <div className="relative flex items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => setShowTasksModal(true)} className="px-2.5 py-1 rounded-lg bg-white border border-[#1f281a]/30 hover:bg-[#f1fa9c] text-[11px] font-semibold flex items-center gap-1"><CheckSquare className="w-3 h-3 text-[#1f281a]" /> Tasks</button>
                  <button type="button" onClick={() => setShowEventsModal(true)} className="px-2.5 py-1 rounded-lg bg-white border border-[#1f281a]/30 hover:bg-[#f1fa9c] text-[11px] font-semibold flex items-center gap-1"><Calendar className="w-3 h-3 text-emerald-700" /> Events</button>
                  <button type="button" onClick={() => setShowMusicRoom(true)} className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition ${musicState?.isPlaying && musicState?.chatId === activeChat._id ? 'bg-[#f1fa9c] border-[#1f281a] text-[#181b15]' : 'bg-white border-[#1f281a]/30 hover:bg-[#f1fa9c]'}`}>
                    <Music className="w-3 h-3 text-[#f25c3b]" /> {musicState?.isPlaying && musicState?.chatId === activeChat._id ? 'Live Music' : 'Music Room'}
                  </button>
                  <button type="button" onClick={() => setGameModalKind('truth_dare')} className="px-2.5 py-1 rounded-lg bg-white border border-[#1f281a]/30 hover:bg-[#f1fa9c] text-[11px] font-semibold flex items-center gap-1"><Gamepad2 className="w-3 h-3 text-[#f25c3b]" /> Games</button>
                  <button type="button" onClick={() => setShowChannelMore((v) => !v)} className="px-2 py-1 rounded-lg bg-white border border-[#1f281a]/30 hover:bg-[#f1fa9c] text-[11px] font-semibold flex items-center gap-1" title="More Channel Tools">
                    <MoreVertical className="w-3 h-3" /> More
                  </button>
                  {showChannelMore && (
                    <div data-popover-root="true" className="absolute right-0 top-9 w-52 rounded-2xl bg-[#fdfcf9] border-[1.5px] border-[#1f281a] shadow-2xl p-1.5 z-30 text-xs space-y-0.5">
                      <button type="button" onClick={async () => { setShowChannelMore(false); await chatAPI.startStandup(activeChat._id); }} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[#f1fa9c] text-left font-medium"><CheckSquare className="w-3.5 h-3.5 text-emerald-700" /> Start Daily Standup</button>
                      <button type="button" onClick={() => { setShowMeetingNotes(true); setShowChannelMore(false); }} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[#f1fa9c] text-left font-medium"><FileText className="w-3.5 h-3.5 text-[#f25c3b]" /> Meeting Notes</button>
                      <button type="button" onClick={() => { setShowPollModal(true); setShowChannelMore(false); }} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[#f1fa9c] text-left font-medium"><BarChart2 className="w-3.5 h-3.5 text-[#f25c3b]" /> Create Poll / Quiz</button>
                      <button type="button" onClick={() => { setShowMemeModal(true); setShowChannelMore(false); }} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[#f1fa9c] text-left font-medium"><Laugh className="w-3.5 h-3.5 text-[#f25c3b]" /> Create Meme</button>
                      <label className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[#f1fa9c] text-left font-medium cursor-pointer">
                        <Music className="w-3.5 h-3.5 text-emerald-700" /> Upload &amp; Play Audio
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setShowChannelMore(false);
                            const r = await uploadWithProgress(f);
                            const url = resolveMediaUrl(r.data.attachment.url);
                            setIslandMedia({ kind: 'audio', title: f.name, sender: activeMeta.title, url });
                            if (canPost) await chatAPI.sendMessage(activeChat._id, `🎵 Now Playing: ${f.name}`, null, [r.data.attachment]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>
            )}

            {aiNotice && (
              <div className="px-5 py-2.5 bg-[#f1fa9c] border-b border-[#1f281a]/20 text-xs text-[#181b15] flex items-start justify-between gap-3">
                <span className="whitespace-pre-wrap">{aiNotice}</span>
                <button onClick={() => setAiNotice('')}><X className="w-4 h-4" /></button>
              </div>
            )}

            <div style={wallpaperStyle} className="flex-1 overflow-y-auto p-5 space-y-3">
              {visibleMessages.map((msg) => {
                const isMine = String(msg.sender?._id) === String(user.id);
                const isSavedInChat = (msg.savedBy || []).length > 0;
                const displayText = msg.isEncrypted ? (decryptedMap[msg._id] || 'Decrypting...') : msg.text;
                const totalVotes = msg.poll?.options?.reduce((s, o) => s + o.votes.length, 0) || 0;

                return (
                  <div key={msg._id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                    <div
                      onClick={(e) => {
                        if (msg.isDeleted) return;
                        if (e.target.closest('button, a, input, video, audio, img')) return;
                        if (window.getSelection()?.toString()) return;
                        chatAPI.toggleSaveMessage(activeChat._id, msg._id).then((res) => {
                          setMessages((prev) => prev.map((m) => (m._id === msg._id ? { ...m, savedBy: res.data.savedBy } : m)));
                          triggerIslandEvent('favorite', res.data.saved ? 'Saved in Chat' : 'Unsaved from Chat');
                        }).catch(() => {});
                      }}
                      title={msg.isDeleted ? undefined : 'Click message to Save / Unsave in Chat'}
                      className={`msg-pop group relative max-w-[72%] rounded-2xl px-3.5 py-2.5 text-sm cursor-pointer transition ${isMine ? theme.myBubble : theme.otherBubble} ${isSavedInChat ? 'border-l-4 border-l-[#f25c3b] ring-1 ring-[#f25c3b]/30' : ''} ${(openMsgMenuId === msg._id || reactPickerMsgId === msg._id) ? 'z-40' : ''}`}
                    >
                      {activeChat.isGroup && !isMine && <div className={`text-[11px] font-semibold ${theme.accentText} mb-0.5`}>{msg.sender?.displayName}</div>}

                      {msg.isDeleted ? (
                        <div className="italic opacity-60 text-xs">Message deleted</div>
                      ) : (
                        <>
                          {msg.replyTo && (
                            <div className="mb-1.5 px-2.5 py-1.5 rounded-xl bg-white/80 border-l-[3px] border-[#f25c3b] text-xs">
                              <div className="font-bold text-[#f25c3b] text-[10px]">
                                {msg.replyTo.sender?.displayName || 'Message'}
                              </div>
                              <div className="truncate text-[#6c7065] text-[11px]">
                                {msg.replyTo.isDeleted ? 'Deleted message' : msg.replyTo.text || 'Attachment'}
                              </div>
                            </div>
                          )}
                          {msg.stickerUrl && (
                            <img
                              src={resolveMediaUrl(msg.stickerUrl)}
                              alt="Sticker"
                              onClick={() => setLightboxUrl(resolveMediaUrl(msg.stickerUrl))}
                              className="w-32 h-32 rounded-xl object-cover mb-1 cursor-pointer hover:scale-105 transition"
                            />
                          )}
                          {msg.attachments?.map((att, idx) => (
                            <div key={idx} className="mb-2">
                              {att.kind === 'image' ? (
                                <div className="relative group/img inline-block">
                                  <img src={resolveMediaUrl(att.url)} alt={att.name} onClick={() => setLightboxUrl(resolveMediaUrl(att.url))} className="max-h-60 rounded-xl cursor-pointer" />
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); downloadMediaFile(resolveMediaUrl(att.url), att.name || `image_${idx}.png`); }}
                                    className="opacity-0 group-hover/img:opacity-100 absolute bottom-2 right-2 p-1.5 rounded-lg bg-[#1f281a]/85 text-[#f1fa9c] shadow-lg transition"
                                    title="Download Image"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )
                                : att.kind === 'video' ? (
                                  <div className="space-y-1">
                                    <video controls src={resolveMediaUrl(att.url)} className="max-h-60 rounded-xl" />
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => downloadMediaFile(resolveMediaUrl(att.url), att.name || `video_${idx}.mp4`)}
                                        className="px-2 py-0.5 rounded-lg bg-white border border-[#1f281a]/30 hover:bg-[#f1fa9c] text-[10px] font-semibold flex items-center gap-1"
                                      >
                                        <Download className="w-3 h-3" /> Download
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setIslandMedia({ kind: 'video', title: att.name || 'Video', sender: msg.sender?.displayName || 'User', url: resolveMediaUrl(att.url) })}
                                        className="px-2 py-0.5 rounded-lg bg-[#1f281a] text-[#f1fa9c] text-[10px] font-semibold"
                                      >
                                        Play in Island
                                      </button>
                                    </div>
                                  </div>
                                )
                                : att.kind === 'audio' ? (
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-1.5">
                                      <VoicePlayer src={resolveMediaUrl(att.url)} />
                                      <button
                                        type="button"
                                        onClick={() => downloadMediaFile(resolveMediaUrl(att.url), att.name || `voice_${idx}.webm`)}
                                        className="p-1.5 rounded-lg bg-white border border-[#1f281a]/30 hover:bg-[#f1fa9c]"
                                        title="Download Audio"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
                                          if (!SpeechRec) {
                                            setTranscriptMap((p) => ({ ...p, [msg._id]: 'Live Speech-to-Text is available via microphone dictation; press Mic Dictate in composer.' }));
                                            return;
                                          }
                                          const rec = new SpeechRec();
                                          rec.lang = 'en-US';
                                          rec.onresult = (ev) => {
                                            const txt = ev.results?.[0]?.[0]?.transcript || '';
                                            setTranscriptMap((p) => ({ ...p, [msg._id]: txt }));
                                          };
                                          rec.onerror = () => setTranscriptMap((p) => ({ ...p, [msg._id]: 'Play audio near mic or use Dictate in composer.' }));
                                          setTranscriptMap((p) => ({ ...p, [msg._id]: 'Listening for speech...' }));
                                          rec.start();
                                        }}
                                        className="px-2 py-1 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-[10px] font-bold"
                                        title="Voice-to-Text Transcription"
                                      >
                                        Transcribe
                                      </button>
                                    </div>
                                    {transcriptMap[msg._id] && (
                                      <div className="p-2 rounded-lg bg-white/80 border border-[#1f281a]/15 text-[11px] text-[#181b15]">
                                        📝 {transcriptMap[msg._id]}
                                      </div>
                                    )}
                                  </div>
                                )
                                : (
                                  <button
                                    type="button"
                                    onClick={() => downloadMediaFile(resolveMediaUrl(att.url), att.name)}
                                    className="flex items-center gap-2 p-2 rounded-xl bg-black/10 hover:bg-black/15 text-xs transition"
                                  >
                                    <FileText className="w-4 h-4" />{att.name}<Download className="w-3.5 h-3.5" />
                                  </button>
                                )}
                            </div>
                          ))}

                          {msg.poll?.question && (
                            <div className="space-y-2 min-w-[220px]">
                              <div className="font-semibold text-sm">{msg.poll.question}</div>
                              {msg.poll.options.map((opt, idx) => {
                                const pct = totalVotes ? Math.round((opt.votes.length / totalVotes) * 100) : 0;
                                return (
                                  <button key={idx} onClick={() => chatAPI.votePoll(activeChat._id, msg._id, idx)} className="w-full text-left p-2 rounded-lg bg-black/20 hover:bg-black/30 text-xs relative overflow-hidden">
                                    <div className="flex justify-between relative z-10">
                                      <span>{opt.text}</span>
                                      <span>{pct}%</span>
                                    </div>
                                    <div className="h-1 bg-white/30 rounded mt-1" style={{ width: `${pct}%` }} />
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {msg.game?.board && (
                            <TicTacToeCard chatId={activeChat._id} messageId={msg._id} game={msg.game} />
                          )}
                          {msg.partyGame?.kind && (
                            <PartyGameCard chatId={activeChat._id} messageId={msg._id} partyGame={msg.partyGame} currentUserId={user.id} />
                          )}
                          {msg.standup?.title && (
                            <StandupCard chatId={activeChat._id} messageId={msg._id} standup={msg.standup} currentUserId={user.id} />
                          )}

                          {displayText && <div className="whitespace-pre-wrap break-words">{renderFormattedText(displayText)}</div>}
                          {translatedMap[msg._id] && (
                            <div className="mt-1.5 pt-1.5 border-t border-[#1f281a]/15 text-xs text-[#6c7065] italic">
                              🌐 {translatedMap[msg._id]}
                            </div>
                          )}

                          {msg.linkPreview?.title && (
                            <a href={msg.linkPreview.url} target="_blank" rel="noreferrer" className="block mt-2 p-2.5 rounded-xl bg-white border border-[#1f281a]/20 text-xs">
                              <div className="font-semibold text-[#f25c3b] truncate">{msg.linkPreview.title}</div>
                              {msg.linkPreview.description && <div className="opacity-75 truncate mt-0.5">{msg.linkPreview.description}</div>}
                            </a>
                          )}
                        </>
                      )}

                      <div className="flex items-center justify-end gap-1.5 mt-1 text-[10px] opacity-70">
                        {isSavedInChat && (
                          <span className="inline-flex items-center gap-0.5 text-[#f25c3b] font-bold mr-1">
                            <Bookmark className="w-2.5 h-2.5 fill-[#f25c3b]" /> Saved
                          </span>
                        )}
                        {msg.isEncrypted && <Lock className="w-2.5 h-2.5" />}
                        {msg.threadCount > 0 && (
                          <button onClick={() => setThreadParent(msg)} className="text-[#f25c3b] font-semibold hover:underline mr-1">
                            {msg.threadCount} replies
                          </button>
                        )}
                        {(activeChat.isGroup || activeChat.isChannel) && isMine && !msg.isDeleted && (
                          <span className="text-[10px] text-[#6c7065] mr-1" title="Read Receipts & Delivery Analytics">
                            Seen by {msg.readBy?.length || 1}/{activeChat.participants?.length || 1}
                          </span>
                        )}
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {isMine && !msg.isDeleted && <CheckCheck className="w-3.5 h-3.5" />}
                      </div>

                      {!msg.isDeleted && (
                        <div data-popover-root="true" className={`opacity-0 group-hover:opacity-100 absolute -top-5 ${isMine ? 'right-2' : 'left-2'} flex items-center gap-0.5 px-2 py-1 rounded-full ${theme.panelBg} ${theme.textPrimary} border-[1.5px] border-[#1f281a] shadow-lg z-20 transition-opacity`}>
                          {QUICK_EMOJIS.slice(0, 3).map((em) => (
                            <button key={em} onClick={() => handleQuickReact(msg._id, em)} className="w-6 h-6 rounded-full flex items-center justify-center text-sm hover:bg-[#f1fa9c] hover:scale-110 transition">{em}</button>
                          ))}
                          <button
                            onClick={() => setReactPickerMsgId(reactPickerMsgId === msg._id ? null : msg._id)}
                            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#f1fa9c] transition"
                            title="More Emojis"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-px h-3.5 bg-[#1f281a]/20 mx-0.5" />
                          <button onClick={() => { setReplyTo(msg); composerInputRef.current?.focus(); }} className={`p-1 rounded-full ${theme.textPrimary} hover:bg-[#f1fa9c] transition`} title="Reply"><Reply className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setOpenMsgMenuId(openMsgMenuId === msg._id ? null : msg._id)} className={`p-1 rounded-full ${theme.textPrimary} hover:bg-[#f1fa9c] transition`} title="More"><MoreVertical className="w-3.5 h-3.5" /></button>

                          {reactPickerMsgId === msg._id && (
                            <div className={`absolute top-9 ${isMine ? 'right-0' : 'left-0'} w-60 rounded-2xl ${theme.panelBg} ${theme.textPrimary} border-[1.5px] border-[#1f281a] shadow-2xl p-2 z-30`}>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-[#6c7065] px-1 mb-1.5">React with any emoji</div>
                              <div className="grid grid-cols-7 gap-1 max-h-40 overflow-y-auto">
                                {['👍','❤️','😂','😮','😢','🔥','🎉','👏','🙏','💯','🤩','😎','🥳','🤔','😅','🤯','😭','😡','👀','✨','🚀','💪','🤝','🫶','💐','☕','🎵','⚡'].map((em) => (
                                  <button
                                    key={em}
                                    onClick={() => { handleQuickReact(msg._id, em); setReactPickerMsgId(null); }}
                                    className="text-lg p-1 rounded-lg hover:bg-[#f1fa9c] transition"
                                  >
                                    {em}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {openMsgMenuId === msg._id && (
                            <div className={`absolute top-9 ${isMine ? 'right-0' : 'left-0'} w-44 rounded-xl ${theme.panelBg} ${theme.textPrimary} border-[1.5px] border-[#1f281a] shadow-2xl p-1.5 text-xs space-y-0.5 z-30`}>
                              <button onClick={() => { handleTranslateMessage(msg); setOpenMsgMenuId(null); }} className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-[#f1fa9c] font-medium text-left"><Languages className="w-3.5 h-3.5 text-[#f25c3b]" /> Translate</button>
                              <button onClick={() => { setThreadParent(msg); setOpenMsgMenuId(null); }} className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-[#f1fa9c] font-medium text-left"><MessageCircle className="w-3.5 h-3.5 text-[#1f281a]" /> Thread</button>
                              <button onClick={() => { setForwardMsg(msg); setOpenMsgMenuId(null); }} className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-[#f1fa9c] font-medium text-left"><Forward className="w-3.5 h-3.5 text-emerald-700" /> Forward</button>
                              {isMine && <button onClick={() => { setEditingMsg(msg); setDraft(displayText || ''); setOpenMsgMenuId(null); }} className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-[#f1fa9c] font-medium text-left"><Pencil className="w-3.5 h-3.5 text-amber-600" /> Edit</button>}
                              {isMine && <button onClick={() => { handleQuickDelete(msg._id); setOpenMsgMenuId(null); }} className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-rose-100 text-rose-600 font-medium text-left"><Trash2 className="w-3.5 h-3.5" /> Delete</button>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {msg.reactions?.length > 0 && !msg.isDeleted && (
                      <div className="flex flex-wrap gap-1.5 mt-1.5 px-1">
                        {msg.reactions.map((r) => {
                          const iReacted = r.users?.some((u) => String(u) === String(user.id));
                          return (
                            <button
                              key={r.emoji}
                              onClick={() => handleQuickReact(msg._id, r.emoji)}
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border-[1.5px] transition hover:scale-105 shadow-sm ${
                                iReacted
                                  ? 'bg-[#f1fa9c] border-[#1f281a] text-[#181b15]'
                                  : 'bg-[#fdfcf9] border-[#1f281a]/40 text-[#181b15] hover:border-[#1f281a]'
                              }`}
                            >
                              <span className="text-sm leading-none">{r.emoji}</span>
                              <span>{r.users.length}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {showSmartReplies && (
              <div className="px-5 py-1.5 flex gap-2">
                {['Sounds good!', 'On it 👍', 'Let me check'].map((chip) => (
                  <button key={chip} onClick={() => setDraft(chip)} className={`px-3 py-1 rounded-full text-xs ${theme.inputBg} border border-[#1f281a]/25 hover:bg-[#f1fa9c]`}>{chip}</button>
                ))}
              </div>
            )}

            {replyTo && (
              <div className="px-5 py-2 bg-[#f4f1ea] border-t border-[#1f281a]/20 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0 border-l-[3px] border-[#f25c3b] pl-2.5">
                  <Reply className="w-3.5 h-3.5 text-[#f25c3b] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-[11px] text-[#f25c3b]">Replying to {replyTo.sender?.displayName || 'Message'}</div>
                    <div className="truncate text-[11px] text-[#6c7065]">{replyTo.text || 'Attachment'}</div>
                  </div>
                </div>
                <button type="button" onClick={() => setReplyTo(null)} className="p-1 rounded-lg hover:bg-black/5 text-[#6c7065]"><X className="w-4 h-4" /></button>
              </div>
            )}

            {recordedAudio && (
              <div className="px-5 py-2.5 bg-[#f4f1ea] border-t border-[#1f281a]/20 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <span className="text-xs font-bold text-[#f25c3b] shrink-0">Voice Preview</span>
                  <audio controls src={recordedAudio.url} className="h-8 flex-1 max-w-xs" />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => { URL.revokeObjectURL(recordedAudio.url); setRecordedAudio(null); }}
                    className="px-3 py-1.5 rounded-xl bg-white border border-[#1f281a]/30 hover:bg-rose-50 text-rose-600 text-xs font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Discard
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setUploading(true);
                      try {
                        const r = await chatAPI.uploadFile(recordedAudio.file);
                        await chatAPI.sendMessage(activeChat._id, '', null, [r.data.attachment]);
                        URL.revokeObjectURL(recordedAudio.url);
                        setRecordedAudio(null);
                      } finally {
                        setUploading(false);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#f25c3b] hover:bg-[#df4c2c] text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" /> Send Voice
                  </button>
                </div>
              </div>
            )}

            {canPost && (
              <form onSubmit={handleSend} data-popover-root="true" className={`relative p-3.5 ${theme.panelBg} border-t ${theme.border} flex items-center gap-2`}>
                {showComposerEmoji && (
                  <div className="absolute bottom-16 left-4 z-20">
                    <EmojiGifPicker
                      onPickEmoji={(em) => setDraft((d) => d + em)}
                      onPickGif={async (url) => {
                        await chatAPI.sendMessage(activeChat._id, '', null, [], { stickerUrl: url });
                        setShowComposerEmoji(false);
                      }}
                    />
                  </div>
                )}

                {showSchedulePicker && (
                  <div className={`absolute bottom-16 right-12 w-72 p-3.5 rounded-2xl ${theme.panelBg} border-[1.5px] border-[#1f281a] shadow-2xl space-y-2.5 z-30 text-xs`}>
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#f25c3b]" /> Send Later</span>
                      <button type="button" onClick={() => setShowSchedulePicker(false)}><X className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="flex gap-1.5 flex-wrap">
                      {[
                        { label: '+15m', mins: 15 },
                        { label: '+1h', mins: 60 },
                        { label: '+3h', mins: 180 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            const dt = new Date(Date.now() + p.mins * 60000);
                            const local = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                            setScheduleTime(local);
                          }}
                          className="px-2 py-1 rounded-lg bg-[#f4f1ea] hover:bg-[#f1fa9c] border border-[#1f281a]/15 font-semibold"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input type="datetime-local" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} className={`flex-1 px-2 py-1.5 rounded-lg text-xs border border-[#1f281a]/20 ${theme.inputBg}`} />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!draft.trim()) return showToast('Type a message first');
                          if (!scheduleTime) return showToast('Pick date & time');
                          await chatAPI.scheduleMessage(activeChat._id, draft.trim(), scheduleTime);
                          setDraft('');
                          const r = await chatAPI.getScheduled(activeChat._id);
                          setScheduledList(r.data?.scheduled || []);
                          triggerIslandEvent('task', 'Message Scheduled');
                        }}
                        className="px-3 py-1.5 bg-[#f25c3b] text-white rounded-lg text-xs font-semibold"
                      >
                        Schedule
                      </button>
                    </div>
                    {scheduledList.length > 0 && (
                      <div className="pt-2 border-t border-[#1f281a]/10 space-y-1 max-h-28 overflow-y-auto">
                        <div className="text-[10px] font-bold uppercase text-[#6c7065]">Pending ({scheduledList.length})</div>
                        {scheduledList.map((s) => (
                          <div key={s._id} className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-[#f4f1ea]">
                            <div className="min-w-0">
                              <div className="truncate font-medium">{s.text}</div>
                              <div className="text-[10px] text-[#6c7065]">{new Date(s.sendAt).toLocaleString()}</div>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await chatAPI.deleteScheduled(activeChat._id, s._id);
                                setScheduledList((prev) => prev.filter((x) => x._id !== s._id));
                              }}
                              className="text-rose-600 hover:bg-rose-100 p-1 rounded"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {(() => {
                  const mMatch = draft.match(/(?:^|\s)@([a-zA-Z0-9_]*)$/);
                  if (!mMatch || activeChat.isSelfNotes) return null;
                  const mq = mMatch[1].toLowerCase();
                  const candidates = [
                    ...(activeChat.isGroup || activeChat.isChannel ? [{ _id: 'all', username: 'all', displayName: 'Everyone in chat' }] : []),
                    ...(activeChat.participants || []).filter((p) => String(p._id) !== String(user.id)),
                  ].filter((p) => !mq || p.username?.toLowerCase().includes(mq) || p.displayName?.toLowerCase().includes(mq));
                  if (candidates.length === 0) return null;
                  return (
                    <div className={`absolute bottom-16 left-20 w-64 rounded-2xl ${theme.panelBg} border-[1.5px] border-[#1f281a] shadow-2xl p-1.5 z-30 max-h-48 overflow-y-auto space-y-0.5`}>
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6c7065]">Mention Member</div>
                      {candidates.slice(0, 6).map((c) => (
                        <button
                          key={c._id}
                          type="button"
                          onClick={() => {
                            setDraft((prev) => prev.replace(/@([a-zA-Z0-9_]*)$/, `@${c.username} `));
                            composerInputRef.current?.focus();
                          }}
                          className="w-full px-2.5 py-1.5 rounded-xl hover:bg-[#f1fa9c] text-left flex items-center justify-between text-xs"
                        >
                          <span className="font-semibold truncate">{c.displayName}</span>
                          <span className="text-[11px] text-[#6c7065]">@{c.username}</span>
                        </button>
                      ))}
                    </div>
                  );
                })()}

                <input ref={fileInputRef} type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setUploading(true); try { const r = await uploadWithProgress(f); setPendingAttachments((p) => [...p, r.data.attachment]); } finally { setUploading(false); } } e.target.value = ''; }} />

                <div className="relative flex items-center gap-1">
                  <button type="button" onClick={() => setShowComposerMenu((v) => !v)} className="w-7 h-7 rounded-full bg-[#1f281a] text-white flex items-center justify-center hover:opacity-85 transition" title="More Tools">
                    <Plus className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => fileInputRef.current?.click()} className={`p-1.5 rounded-lg ${theme.textSecondary} hover:bg-black/5`} title="Attach File"><Paperclip className="w-[18px] h-[18px]" /></button>
                  <button type="button" onClick={() => setShowCameraModal(true)} className={`p-1.5 rounded-lg ${theme.textSecondary} hover:bg-black/5`} title="Camera Click / Sticker"><Camera className="w-[18px] h-[18px]" /></button>
                  {showComposerMenu && (
                    <div className={`absolute bottom-14 left-0 w-52 rounded-2xl ${theme.panelBg} border-[1.5px] border-[#1f281a] shadow-2xl p-1.5 z-30 text-xs space-y-0.5`}>
                      <button type="button" onClick={() => { setShowLocalGallery(true); setShowComposerMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 text-left"><ImageIcon className="w-4 h-4 text-[#f25c3b]" /> Local Folder Photos</button>
                      <button type="button" onClick={() => { setShowPollModal(true); setShowComposerMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 text-left"><BarChart2 className="w-4 h-4 text-[#f25c3b]" /> Create Poll / Quiz</button>
                      <button type="button" onClick={() => { chatAPI.sendMessage(activeChat._id, '', null, [], { game: { kind: 'tictactoe', board: Array(9).fill(''), turn: 'X', playerX: user.id } }); setShowComposerMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 text-left"><Gamepad2 className="w-4 h-4 text-emerald-600" /> Play Tic-Tac-Toe</button>
                      <button
                        type="button"
                        onClick={async () => {
                          setShowComposerMenu(false);
                          setShowSchedulePicker((v) => !v);
                          const r = await chatAPI.getScheduled(activeChat._id).catch(() => ({ data: { scheduled: [] } }));
                          setScheduledList(r.data?.scheduled || []);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 text-left"
                      >
                        <Clock className="w-4 h-4 text-[#f25c3b]" /> Schedule Message
                      </button>
                      <button type="button" onClick={async () => { setShowComposerMenu(false); await chatAPI.startStandup(activeChat._id); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 text-left"><CheckSquare className="w-4 h-4 text-emerald-700" /> Daily Standup Check-In</button>
                      <button type="button" onClick={() => { setShowMeetingNotes(true); setShowComposerMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 text-left"><FileText className="w-4 h-4 text-[#1f281a]" /> Meeting Notes → Tasks</button>
                      <button type="button" onClick={() => { setShowEventsModal(true); setShowComposerMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 text-left"><Calendar className="w-4 h-4 text-emerald-700" /> Schedule Team Event</button>
                      <button type="button" onClick={() => { setShowMemeModal(true); setShowComposerMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 text-left"><Laugh className="w-4 h-4 text-[#f25c3b]" /> Create Meme</button>
                    </div>
                  )}
                </div>

                <div className={`flex-1 flex items-center gap-2 px-3.5 py-2 bg-white border-[1.5px] border-[#1f281a]/75 rounded-xl`}>
                  <input
                    ref={composerInputRef}
                    type="text"
                    value={draft}
                    onPaste={async (e) => { for (const item of e.clipboardData?.items || []) { if (item.kind === 'file') { const f = item.getAsFile(); if (f) { const r = await chatAPI.uploadFile(f); setPendingAttachments((p) => [...p, r.data.attachment]); } } } }}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={uploading ? 'Uploading...' : 'Write your message...'}
                    className="flex-1 bg-transparent text-sm focus:outline-none"
                  />
                  <button type="button" onClick={() => setShowComposerEmoji(!showComposerEmoji)} className={`${theme.textSecondary} hover:opacity-80`} title="Emojis & GIFs"><Smile className="w-[18px] h-[18px]" /></button>
                </div>
                <button type="button" onClick={async () => { if (recording) { mediaRecorderRef.current?.stop(); setRecording(false); } else { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); const rec = new MediaRecorder(s); audioChunksRef.current = []; rec.ondataavailable = (ev) => ev.data.size && audioChunksRef.current.push(ev.data); rec.onstop = () => { s.getTracks().forEach((t) => t.stop()); const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' }); const f = new File([blob], `voice_${Date.now()}.webm`, { type: 'audio/webm' }); setRecordedAudio({ file: f, url: URL.createObjectURL(blob) }); }; mediaRecorderRef.current = rec; rec.start(); setRecording(true); } }} className={`p-2.5 rounded-xl transition ${recording ? 'bg-rose-600 text-white animate-pulse' : `${theme.textSecondary} hover:bg-black/5`}`} title={recording ? 'Stop Recording' : 'Record Voice Note'}>{recording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}</button>
                <button
                  type="button"
                  onClick={async () => {
                    const next = !showSchedulePicker;
                    setShowSchedulePicker(next);
                    if (next) {
                      const r = await chatAPI.getScheduled(activeChat._id).catch(() => ({ data: { scheduled: [] } }));
                      setScheduledList(r.data?.scheduled || []);
                    }
                  }}
                  className={`p-2.5 rounded-xl transition ${showSchedulePicker ? 'bg-[#f1fa9c] text-[#181b15]' : `${theme.textSecondary} hover:bg-black/5`}`}
                  title="Schedule Message (Send Later)"
                >
                  <Clock className="w-5 h-5" />
                </button>
                <button type="submit" className={`p-2.5 ${theme.accentBg} text-white rounded-xl transition`}><Send className="w-5 h-5" /></button>
              </form>
            )}
          </>
        )}
      </main>

      {activeChat && threadParent && <ThreadDrawer chatId={activeChat._id} parentMessage={threadParent} socket={socketRef.current} onClose={() => setThreadParent(null)} />}

      {activeChat && showInfoPanel && !threadParent && (
        <aside className={`w-72 shrink-0 rounded-2xl ${theme.panelBg} ${theme.cardBorder || `border ${theme.border}`} p-4 space-y-5 overflow-y-auto`}>
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider opacity-60">
            <span>Profile</span>
          </div>
          <div className="text-center">
            {activeMeta.avatarUrl ? (
              <img src={resolveMediaUrl(activeMeta.avatarUrl)} alt={activeMeta.title} className="w-16 h-16 mx-auto rounded-full object-cover mb-2.5 ring-2 ring-[#f25c3b] ring-offset-2" />
            ) : (
              <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center text-white font-bold text-xl mb-2.5 ring-2 ring-[#f25c3b] ring-offset-2" style={{ backgroundColor: activeMeta.color }}>{activeMeta.title[0]?.toUpperCase()}</div>
            )}
            <h3 className="text-sm font-bold">{activeMeta.title}</h3>
            <p className={`text-xs ${theme.textSecondary} mt-0.5`}>{activeMeta.subtitle}</p>

            {/* 3 Bordered Square Action Buttons like Reference */}
            <div className="flex items-center justify-center gap-2.5 mt-4">
              <button onClick={() => setSettingsModalTab('profile')} className="p-2.5 rounded-xl bg-white border border-[#1f281a]/70 hover:bg-[#f1fa9c] transition" title="Profile"><UserIcon className="w-4 h-4" /></button>
              <button onClick={() => userAPI.toggleChatPreference(activeChat._id, 'mute').then((r) => setUser((p) => ({ ...p, ...r.data })))} className={`p-2.5 rounded-xl border border-[#1f281a]/70 hover:bg-[#f1fa9c] transition ${mutedSet.has(activeChat._id) ? 'bg-[#f1fa9c]' : 'bg-white'}`} title="Mute / Notifications"><Bell className="w-4 h-4" /></button>
              <button onClick={() => setShowInChatSearch(true)} className="p-2.5 rounded-xl bg-white border border-[#1f281a]/70 hover:bg-[#f1fa9c] transition" title="Search in Chat"><Search className="w-4 h-4" /></button>
            </div>

            {/* Instant Quick Controls */}
            <div className="grid grid-cols-2 gap-1.5 mt-3">
              <button
                onClick={() => userAPI.toggleChatPreference(activeChat._id, 'pin').then((r) => setUser((p) => ({ ...p, ...r.data })))}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition ${pinnedSet.has(activeChat._id) ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/25 hover:bg-[#f1fa9c]'}`}
              >
                <Pin className="w-3 h-3 text-[#f25c3b]" /> {pinnedSet.has(activeChat._id) ? 'Pinned' : 'Pin Chat'}
              </button>
              <button
                onClick={() => userAPI.toggleChatPreference(activeChat._id, 'favorite').then((r) => setUser((p) => ({ ...p, ...r.data })))}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition ${favoriteSet.has(activeChat._id) ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/25 hover:bg-[#f1fa9c]'}`}
              >
                <Star className="w-3 h-3 text-amber-500" /> {favoriteSet.has(activeChat._id) ? 'Favorited' : 'Favorite'}
              </button>
              <button
                onClick={() => setShowTasksModal(true)}
                className="px-2.5 py-1.5 rounded-xl border bg-[#f4f1ea] border-[#1f281a]/25 hover:bg-[#f1fa9c] text-[11px] font-semibold flex items-center justify-center gap-1 transition"
              >
                <CheckSquare className="w-3 h-3 text-[#1f281a]" /> Assign Task
              </button>
              <button
                onClick={() => userAPI.toggleChatPreference(activeChat._id, 'archive').then((r) => setUser((p) => ({ ...p, ...r.data })))}
                className="px-2.5 py-1.5 rounded-xl border bg-[#f4f1ea] border-[#1f281a]/25 hover:bg-[#f1fa9c] text-[11px] font-semibold flex items-center justify-center gap-1 transition"
              >
                <Archive className="w-3 h-3 text-[#1f281a]" /> {archivedSet.has(activeChat._id) ? 'Unarchive' : 'Archive'}
              </button>
              <button
                onClick={() => userAPI.toggleChatPreference(activeChat._id, 'lock').then((r) => { setUser((p) => ({ ...p, ...r.data })); triggerIslandEvent('lock', lockedSet.has(activeChat._id) ? 'Chat Unlocked' : 'Chat Locked & Hidden'); })}
                className={`col-span-2 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition ${lockedSet.has(activeChat._id) ? 'bg-[#1f281a] text-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/25 hover:bg-[#f1fa9c]'}`}
              >
                <Lock className="w-3 h-3" /> {lockedSet.has(activeChat._id) ? 'Unlock Chat' : 'Lock & Hide Chat'}
              </button>
            </div>
          </div>

          <div className={`p-3 rounded-xl ${theme.inputBg} border border-[#1f281a]/20 space-y-2 text-xs overflow-hidden`}>
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="flex items-center gap-1.5 font-semibold shrink-0"><Timer className="w-3.5 h-3.5 text-[#f25c3b]" /> Disappearing</span>
              <select
                value={activeChat.disappearingSeconds === -1 ? -1 : [0, 10, 60, 86400].includes(activeChat.disappearingSeconds) ? activeChat.disappearingSeconds : 'custom'}
                onChange={async (e) => {
                  const val = e.target.value;
                  if (val === 'custom') return;
                  const sec = Number(val);
                  await chatAPI.setDisappearing(activeChat._id, sec);
                  setChats((p) => p.map((c) => (c._id === activeChat._id ? { ...c, disappearingSeconds: sec } : c)));
                }}
                className="max-w-[110px] truncate bg-white border border-[#1f281a]/30 rounded-lg px-2 py-1 text-xs focus:outline-none"
              >
                <option value={0}>Off</option>
                <option value={-1}>Instant</option>
                <option value={10}>10 sec</option>
                <option value={60}>1 min</option>
                <option value={86400}>24 hrs</option>
                <option value="custom">Custom ({activeChat.disappearingSeconds > 0 ? `${activeChat.disappearingSeconds}s` : '...'})</option>
              </select>
            </div>

            <label className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-[#1f281a]/20 cursor-pointer">
              <span className="text-[11px] font-medium leading-tight">Instant vanish after seen &amp; exit</span>
              <input
                type="checkbox"
                checked={activeChat.disappearingSeconds === -1}
                onChange={async (e) => {
                  const sec = e.target.checked ? -1 : 0;
                  await chatAPI.setDisappearing(activeChat._id, sec);
                  setChats((p) => p.map((c) => (c._id === activeChat._id ? { ...c, disappearingSeconds: sec } : c)));
                }}
                className="accent-[#f25c3b] shrink-0"
              />
            </label>

            <div className="flex gap-1.5 min-w-0">
              <input
                type="number"
                min="5"
                placeholder="Custom sec (e.g. 45)"
                value={customDisappearSec}
                onChange={(e) => setCustomDisappearSec(e.target.value)}
                className="min-w-0 flex-1 px-2.5 py-1 bg-white border border-[#1f281a]/25 rounded-lg text-[11px] focus:outline-none"
              />
              <button
                type="button"
                onClick={async () => {
                  const sec = Math.max(5, Number(customDisappearSec) || 0);
                  if (!sec) return;
                  await chatAPI.setDisappearing(activeChat._id, sec);
                  setChats((p) => p.map((c) => (c._id === activeChat._id ? { ...c, disappearingSeconds: sec } : c)));
                  setCustomDisappearSec('');
                  showToast(`Disappearing set to ${sec}s`);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#1f281a] text-white text-[11px] font-semibold shrink-0"
              >
                Set
              </button>
            </div>
          </div>

          {/* GitHub / Deploy Webhooks (Channels & Groups) */}
          {(activeChat.isChannel || activeChat.isGroup) && isGroupAdmin && (
            <div className="p-3 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/25 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">GitHub / Deploy Webhook</span>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await chatAPI.generateWebhook(activeChat._id);
                    const url = `${BACKEND_URL}/api/webhooks/${r.data.webhookToken}`;
                    await navigator.clipboard.writeText(url);
                    showToast('Webhook URL copied!');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#1f281a] text-[#f1fa9c] text-[10px] font-bold hover:opacity-90"
                >
                  Copy URL
                </button>
              </div>
              <p className="text-[10.5px] text-[#6c7065]">
                Paste into GitHub or Render webhooks to post PRs, pushes &amp; deploy alerts here.
              </p>
            </div>
          )}

          {/* Media Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold">Media</span>
              <button onClick={() => setShowLocalGallery(true)} className="px-2 py-0.5 rounded-lg border border-[#1f281a]/50 text-[10px] font-semibold hover:bg-[#f1fa9c]">See All</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {sharedMedia.filter((a) => a.kind === 'image').slice(0, 6).map((att, idx) => (
                <img key={idx} src={resolveMediaUrl(att.url)} alt={att.name} onClick={() => setLightboxUrl(resolveMediaUrl(att.url))} className="w-full h-24 object-cover rounded-xl cursor-pointer hover:opacity-90 transition border border-[#1f281a]/15" />
              ))}
            </div>
          </div>

          {/* Files & Links */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold">Files &amp; Links</span>
              <button onClick={handleExportChat} className="px-2 py-0.5 rounded-lg border border-[#1f281a]/50 text-[10px] font-semibold hover:bg-[#f1fa9c]">Export</button>
            </div>
            <div className="space-y-1.5">
              {sharedMedia.filter((a) => a.kind !== 'image').slice(0, 5).map((att, idx) => (
                <a key={idx} href={resolveMediaUrl(att.url)} target="_blank" rel="noreferrer" className={`flex items-center gap-2 p-2 rounded-xl ${theme.inputBg} text-xs truncate hover:opacity-80`}>
                  <FileText className={`w-3.5 h-3.5 shrink-0 ${theme.accentText}`} />
                  <span className="truncate">{att.name}</span>
                </a>
              ))}
            </div>
          </div>
        </aside>
      )}
        </div>
        )}
      </div>

      {unlockPinPrompt && (
        <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl p-5 text-[#181b15] space-y-3 shadow-2xl">
            <h3 className="text-sm font-bold flex items-center gap-1.5"><Lock className="w-4 h-4 text-[#f25c3b]" /> Enter PIN to View Locked Chats</h3>
            <input
              type="password"
              maxLength={6}
              autoFocus
              value={unlockPinInput}
              onChange={(e) => setUnlockPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="PIN"
              className="w-full px-3 py-2 bg-[#f4f1ea] border border-[#1f281a]/40 rounded-xl text-center tracking-[0.4em] text-sm focus:outline-none"
            />
            <div className="flex gap-2">
              <button onClick={() => { setUnlockPinPrompt(false); setUnlockPinInput(''); }} className="flex-1 py-2 rounded-xl bg-[#f4f1ea] text-xs font-semibold">Cancel</button>
              <button
                onClick={() => {
                  if (unlockPinInput === savedPin) {
                    setShowLockedChats(true);
                    setUnlockPinPrompt(false);
                    setUnlockPinInput('');
                  } else {
                    showToast('Incorrect PIN');
                    setUnlockPinInput('');
                  }
                }}
                className="flex-1 py-2 rounded-xl bg-[#f25c3b] text-white text-xs font-semibold"
              >
                Unlock
              </button>
            </div>
          </div>
        </div>
      )}
      {showQuickSwitcher && <QuickSwitcherModal chats={chats} getChatMeta={getChatMeta} onSelectChat={setActiveChatId} onAction={(id) => { if (id === 'friends') setFriendsModalTab('search'); if (id === 'theme') cycleTheme(); if (id === 'settings') setSettingsModalTab('profile'); if (id === 'lock' && savedPin) setIsLocked(true); }} onClose={() => setShowQuickSwitcher(false)} />}
      {showPollModal && activeChat && <PollModal onCreatePoll={(poll) => chatAPI.sendMessage(activeChat._id, '', null, [], { poll })} onClose={() => setShowPollModal(false)} />}
      {forwardMsg && (
        <div className="fixed inset-0 z-50 bg-[#1f281a]/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl p-5 text-[#181b15] space-y-4">
            <div className="flex justify-between"><h3 className="text-sm font-bold">Forward</h3><button onClick={() => setForwardMsg(null)}><X className="w-4 h-4" /></button></div>
            <div className="space-y-1.5 max-h-52 overflow-y-auto">{chats.map((c) => <label key={c._id} className="flex items-center gap-2 p-2 rounded-xl bg-[#f4f1ea] text-xs"><input type="checkbox" checked={forwardTargets.includes(c._id)} onChange={() => setForwardTargets((p) => (p.includes(c._id) ? p.filter((x) => x !== c._id) : [...p, c._id]))} className="accent-[#f25c3b]" /><span>{getChatMeta(c).title}</span></label>)}</div>
            <button onClick={async () => { await chatAPI.forwardMessage(activeChat._id, forwardMsg._id, forwardTargets); setForwardMsg(null); setForwardTargets([]); }} className="w-full py-2 bg-[#f25c3b] text-white rounded-xl text-xs font-semibold">Forward</button>
          </div>
        </div>
      )}
      {lightboxUrl && (
        <div onClick={() => setLightboxUrl(null)} className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center gap-3 p-6">
          <img src={lightboxUrl} alt="Preview" onClick={(e) => e.stopPropagation()} className="max-h-[82vh] max-w-[90vw] rounded-2xl" />
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                downloadMediaFile(lightboxUrl, `sparkroom_${Date.now()}.png`);
              }}
              className="px-4 py-2 rounded-xl bg-white text-[#181b15] text-xs font-bold flex items-center gap-1.5 shadow-lg"
            >
              <Download className="w-4 h-4" /> Download
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                saveStickerToPack(lightboxUrl);
                showToast('Saved to My Stickers!');
              }}
              className="px-4 py-2 rounded-xl bg-[#f1fa9c] text-[#181b15] text-xs font-bold flex items-center gap-1.5 shadow-lg"
            >
              <Sparkles className="w-4 h-4 text-[#f25c3b]" /> Save to My Stickers
            </button>
            {activeChat && (
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  saveStickerToPack(lightboxUrl);
                  await chatAPI.sendMessage(activeChat._id, '', null, [], { stickerUrl: lightboxUrl });
                  setLightboxUrl(null);
                  showToast('Sent as Sticker & Saved!');
                }}
                className="px-4 py-2 rounded-xl bg-[#f25c3b] hover:bg-[#df4c2c] text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg"
              >
                <Sparkles className="w-4 h-4" /> Send Image as Sticker
              </button>
            )}
          </div>
        </div>
      )}
      {showCameraModal && activeChat && (
        <CameraCaptureModal
          onSendPhoto={async (file) => {
            const r = await uploadWithProgress(file);
            await chatAPI.sendMessage(activeChat._id, '', null, [r.data.attachment]);
          }}
          onSendSticker={async (file) => {
            const r = await uploadWithProgress(file);
            saveStickerToPack(r.data.attachment.url);
            await chatAPI.sendMessage(activeChat._id, '', null, [], { stickerUrl: r.data.attachment.url });
            showToast('Sticker sent & saved to My Stickers!');
          }}
          onClose={() => setShowCameraModal(false)}
        />
      )}
      {callState && (callState.mode !== 'incoming' || callState.autoAccept) && (
        <div className={callMinimized ? 'hidden' : ''}>
          <CallModal callState={callState} socket={socketRef.current} onMinimize={() => setCallMinimized(true)} onClose={() => { setCallState(null); setCallMinimized(false); }} />
        </div>
      )}
      {groupCallState && !groupCallState.pendingInvite && (
        <GroupCallModal chatId={groupCallState.chatId} chatName={groupCallState.chatName} isVideo={groupCallState.isVideo} socket={socketRef.current} currentUser={user} onClose={() => setGroupCallState(null)} />
      )}
      {showLocalGallery && <LocalGalleryModal onSelectFile={async (f) => { setUploading(true); try { const r = await uploadWithProgress(f); setPendingAttachments((p) => [...p, r.data.attachment]); } finally { setUploading(false); } }} onClose={() => setShowLocalGallery(false)} />}
      {showCallsModal && <CallsModal currentUserId={user.id} friends={friends} onRedial={(peerId, peerName, isVideo) => setCallState({ mode: 'outgoing', peerId, peerName, isVideo })} onClose={() => setShowCallsModal(false)} />}
      {showActivityModal && <ActivityModal activities={activities} onSelectChat={setActiveChatId} onClose={() => setShowActivityModal(false)} />}
      {friendsModalTab && <FindFriendsModal initialTab={friendsModalTab} onClose={() => setFriendsModalTab(null)} incomingRequests={incomingRequests} friends={friends} onRefreshData={loadWorkspaceData} onOpenChat={setActiveChatId} />}
      {showTasksModal && <TasksModal user={user} friends={friends} chats={chats} defaultAssigneeId={activeMeta?.other?._id || ''} defaultChatId={activeChat?._id || null} onClose={() => setShowTasksModal(false)} />}
      {showMeetingNotes && <MeetingNotesModal user={user} friends={friends} activeChat={activeChat} onSaved={(cnt) => triggerIslandEvent('task', cnt ? `Saved Notes + ${cnt} Tasks` : 'Meeting Notes Posted')} onClose={() => setShowMeetingNotes(false)} />}
      {showEventsModal && <EventsModal chats={chats} defaultChatId={activeChat?._id || null} onEventsChanged={setEvents} onClose={() => setShowEventsModal(false)} />}
      {showMemeModal && activeChat && (
        <MemeCreatorModal
          onSendMeme={async (file) => {
            const r = await uploadWithProgress(file);
            await chatAPI.sendMessage(activeChat._id, '', null, [r.data.attachment]);
          }}
          onSendSticker={async (file) => {
            const r = await uploadWithProgress(file);
            saveStickerToPack(r.data.attachment.url);
            await chatAPI.sendMessage(activeChat._id, '', null, [], { stickerUrl: r.data.attachment.url });
            triggerIslandEvent('favorite', 'Meme Sticker Saved!');
          }}
          onClose={() => setShowMemeModal(false)}
        />
      )}
      {gameModalKind && <GamesModal user={user} chats={chats} friends={friends} initialGame={gameModalKind} onRefreshData={loadWorkspaceData} onLaunched={(cid) => { setActiveChatId(cid); setActiveNav('messages'); }} onClose={() => setGameModalKind(null)} />}
      {showMusicRoom && activeChat && (
        <MusicRoomModal
          chatName={activeMeta.title}
          musicState={musicState?.chatId === activeChat._id ? musicState : null}
          onSyncMusic={(payload) => socketRef.current?.emit('channel:music-sync', { chatId: activeChat._id, ...payload })}
          onLeaveMusic={() => {
            socketRef.current?.emit('channel:music-leave', { chatId: activeChat._id });
            setMusicState(null);
            setShowMusicRoom(false);
          }}
          onClose={() => setShowMusicRoom(false)}
        />
      )}
      {settingsModalTab && <SettingsModal initialTab={settingsModalTab} user={user} themeId={themeId} onChangeTheme={(id) => { setThemeId(id); localStorage.setItem('pulselink_theme_v3', id); }} wallpaperId={wallpaperId} onChangeWallpaper={(w) => { setWallpaperId(w); localStorage.setItem('pulselink_wallpaper', w); }} customWallpaper={customWallpaper} onChangeCustomWallpaper={(url) => { setCustomWallpaper(url); localStorage.setItem('pulselink_custom_wallpaper', url || ''); if (url) { setWallpaperId('custom'); localStorage.setItem('pulselink_wallpaper', 'custom'); } else { setWallpaperId('clean'); localStorage.setItem('pulselink_wallpaper', 'clean'); } }} fontId={fontId} onChangeFont={(f) => { setFontId(f); localStorage.setItem('pulselink_font', f); }} savedPin={savedPin} onSavePin={(p) => { setSavedPin(p); localStorage.setItem('pulselink_pin', p); }} soundId={soundId} onChangeSound={(s) => { setSoundId(s); localStorage.setItem('pulselink_sound', s); }} dndEnabled={dndEnabled} onToggleDnd={() => { const n = !dndEnabled; setDndEnabled(n); localStorage.setItem('pulselink_dnd', String(n)); }} accounts={accounts} onSwitchAccount={(acc) => { localStorage.setItem('telechat_token', acc.token); setToken(acc.token); setUser(acc.user); setSettingsModalTab(null); }} onAddAccount={() => { setSettingsModalTab(null); setAddingAccount(true); }} onClose={() => setSettingsModalTab(null)} onUserUpdated={setUser} />}
    </div>
    </React.Suspense>
  );
}
