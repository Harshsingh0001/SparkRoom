import React, { useState, useEffect } from 'react';
import {
  X, Copy, Check, Shield, Mail, Phone, Eye, Palette, Laptop, Ban, ShieldCheck,
  Lock, Bell, Users, Plus, Camera, Type, ImagePlus, Trash2,
} from 'lucide-react';
import { authAPI, userAPI, chatAPI, BACKEND_URL } from '../services/api';
import { THEMES, FONTS } from '../theme/themes';
import { playNotificationSound } from '../utils/sounds';

export default function SettingsModal({
  user, themeId, onChangeTheme, savedPin, onSavePin, soundId, onChangeSound,
  wallpaperId, onChangeWallpaper, customWallpaper, onChangeCustomWallpaper,
  fontId, onChangeFont, dndEnabled, onToggleDnd,
  accounts, onSwitchAccount, onAddAccount, onClose, onUserUpdated,
  initialTab = 'profile',
}) {
  const [tab, setTab] = useState(initialTab || 'profile');
  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [bio, setBio] = useState(user.bio || '');
  const [moodStatus, setMoodStatus] = useState(user.moodStatus || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingWallpaper, setUploadingWallpaper] = useState(false);
  const [findByEmail, setFindByEmail] = useState(user.privacy?.findByEmail ?? true);
  const [findByPhone, setFindByPhone] = useState(user.privacy?.findByPhone ?? true);
  const [showLastSeen, setShowLastSeen] = useState(user.privacy?.showLastSeen ?? true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState('');
  const [newPin, setNewPin] = useState(savedPin || '');
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [blocked, setBlocked] = useState([]);

  useEffect(() => {
    if (tab === 'security') {
      authAPI.getSessions().then((res) => {
        setSessions(res.data.sessions || []);
        setCurrentSessionId(res.data.currentSessionId);
      });
    }
    if (tab === 'blocked') {
      userAPI.getBlocked().then((res) => setBlocked(res.data.blocked || []));
    }
  }, [tab]);

  const copyText = (val, key) => {
    navigator.clipboard.writeText(val);
    setCopied(key);
    setTimeout(() => setCopied(''), 1500);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const res = await chatAPI.uploadFile(file);
      setAvatarUrl(res.data.attachment.url);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleWallpaperUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingWallpaper(true);
      const res = await chatAPI.uploadFile(file);
      onChangeCustomWallpaper(res.data.attachment.url);
    } finally {
      setUploadingWallpaper(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await userAPI.updatePrivacy({ displayName, bio, moodStatus, avatarUrl, findByEmail, findByPhone, showLastSeen });
      onUserUpdated(res.data.user);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1f281a]/20">
          <h2 className="text-base font-bold">Settings, Security &amp; Accounts</h2>
          <button onClick={onClose} className="text-[#6c7065] hover:text-[#181b15]"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex border-b border-[#1f281a]/20 bg-[#f4f1ea] text-xs font-semibold">
          {[
            { id: 'profile', label: 'Profile' },
            { id: 'prefs', label: 'Theme & Font' },
            { id: 'security', label: 'Security & PIN' },
            { id: 'blocked', label: 'Blocked' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2.5 transition ${tab === t.id ? 'bg-[#f1fa9c] text-[#181b15] border-b-2 border-[#1f281a]' : 'text-[#6c7065] hover:text-[#181b15]'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-4">
          {tab === 'profile' && (
            <>
              <div className="p-3.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-[#f25c3b]" /> Accounts</span>
                  <button type="button" onClick={onAddAccount} className="text-[#f25c3b] flex items-center gap-1 hover:underline">
                    <Plus className="w-3.5 h-3.5" /> Add Account
                  </button>
                </div>
                <div className="space-y-1.5">
                  {accounts.map((acc) => (
                    <button
                      key={acc.user.id}
                      type="button"
                      onClick={() => onSwitchAccount(acc)}
                      className={`w-full flex items-center justify-between p-2 rounded-lg text-xs border ${
                        acc.user.id === user.id ? 'bg-[#f1fa9c] border-[#1f281a] font-semibold' : 'bg-white border-[#1f281a]/20 hover:bg-black/5'
                      }`}
                    >
                      <span>{acc.user.displayName} (@{acc.user.username})</span>
                      {acc.user.id === user.id && <span className="text-emerald-700 font-bold">Active</span>}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSave} className="space-y-3.5">
                <div className="flex items-center gap-4 p-3 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20">
                  {avatarUrl ? (
                    <img src={avatarUrl.startsWith('http') ? avatarUrl : `${BACKEND_URL}${avatarUrl}`} alt="Avatar" className="w-12 h-12 rounded-full object-cover border border-[#1f281a]" />
                  ) : (
                    <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg border border-[#1f281a]" style={{ backgroundColor: user.avatarColor || '#f25c3b' }}>
                      {user.displayName?.[0]?.toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="text-xs font-bold">Profile Photo</div>
                    <div className="text-[11px] text-[#6c7065]">Visible to your friends &amp; groups</div>
                  </div>
                  <label className="px-3 py-1.5 rounded-lg bg-white border border-[#1f281a] hover:bg-[#f1fa9c] text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition">
                    <Camera className="w-3.5 h-3.5" />
                    {uploadingAvatar ? '...' : 'Change'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                  </label>
                </div>

                <div className="p-3 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#6c7065]">Username</span>
                    <button type="button" onClick={() => copyText(`@${user.username}`, 'u')} className="font-semibold flex items-center gap-1">
                      @{user.username} {copied === 'u' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6c7065]">Friend Code</span>
                    <button type="button" onClick={() => copyText(user.friendCode, 'c')} className="text-[#f25c3b] font-semibold flex items-center gap-1">
                      {user.friendCode} {copied === 'c' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Display Name</label>
                  <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full px-3.5 py-2 bg-white border border-[#1f281a]/40 rounded-xl text-sm focus:outline-none focus:border-[#1f281a]" />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Mood / Activity Status</label>
                  <input type="text" value={moodStatus} onChange={(e) => setMoodStatus(e.target.value)} placeholder="e.g., 💻 Deep Work" className="w-full px-3.5 py-2 bg-white border border-[#1f281a]/40 rounded-xl text-sm mb-2 focus:outline-none focus:border-[#1f281a]" />
                  <div className="flex flex-wrap gap-1.5">
                    {['🎧 Vibing', '💻 Coding', '🎮 Gaming', '☕ On a Break', '🚀 Busy'].map((m) => (
                      <button key={m} type="button" onClick={() => setMoodStatus(m)} className="px-2.5 py-1 rounded-lg bg-[#f4f1ea] border border-[#1f281a]/30 text-[11px] font-medium hover:bg-[#f1fa9c]">
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Bio</label>
                  <input type="text" value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3.5 py-2 bg-white border border-[#1f281a]/40 rounded-xl text-sm focus:outline-none focus:border-[#1f281a]" />
                </div>

                <div className="space-y-2 pt-1">
                  <div className="text-xs font-bold flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-[#f25c3b]" /> Discovery Privacy</div>
                  <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/15 text-xs cursor-pointer">
                    <span className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-[#6c7065]" /> Find me by Email</span>
                    <input type="checkbox" checked={findByEmail} onChange={(e) => setFindByEmail(e.target.checked)} className="accent-[#f25c3b]" />
                  </label>
                  <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/15 text-xs cursor-pointer">
                    <span className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-[#6c7065]" /> Find me by Phone</span>
                    <input type="checkbox" checked={findByPhone} onChange={(e) => setFindByPhone(e.target.checked)} className="accent-[#f25c3b]" />
                  </label>
                  <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/15 text-xs cursor-pointer">
                    <span className="flex items-center gap-2"><Eye className="w-3.5 h-3.5 text-[#6c7065]" /> Show Last Seen</span>
                    <input type="checkbox" checked={showLastSeen} onChange={(e) => setShowLastSeen(e.target.checked)} className="accent-[#f25c3b]" />
                  </label>
                </div>

                <button type="submit" disabled={saving} className="w-full py-2.5 bg-[#f25c3b] hover:bg-[#df4c2c] text-white font-semibold rounded-xl text-sm transition">
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </form>
            </>
          )}

          {tab === 'prefs' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold mb-2">
                  <Palette className="w-3.5 h-3.5 text-[#f25c3b]" /> Theme
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Object.values(THEMES).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onChangeTheme(t.id)}
                      className={`p-2.5 rounded-xl text-xs font-semibold border transition ${
                        themeId === t.id ? 'border-[#1f281a] bg-[#f1fa9c] text-[#181b15]' : 'border-[#1f281a]/25 bg-white text-[#6c7065]'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold mb-2">
                  <Type className="w-3.5 h-3.5 text-[#f25c3b]" /> Font Family
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Object.values(FONTS).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onChangeFont(f.id)}
                      style={{ fontFamily: f.family }}
                      className={`p-2.5 rounded-xl text-xs font-medium border text-left transition ${
                        fontId === f.id ? 'border-[#1f281a] bg-[#f1fa9c] text-[#181b15]' : 'border-[#1f281a]/25 bg-white text-[#6c7065]'
                      }`}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold mb-2">
                  <Bell className="w-3.5 h-3.5 text-[#f25c3b]" /> Notification Sound
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {['chime', 'pop', 'crystal', 'none'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => { onChangeSound(s); playNotificationSound(s); }}
                      className={`p-2 rounded-xl text-xs capitalize border font-medium ${
                        soundId === s ? 'border-[#1f281a] bg-[#f1fa9c]' : 'border-[#1f281a]/25 bg-white text-[#6c7065]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold mb-2">Chat Wallpaper</div>
                <div className="grid grid-cols-4 gap-2 mb-2.5">
                  {['clean', 'dots', 'grid', 'aurora'].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onChangeWallpaper(w)}
                      className={`p-2 rounded-xl text-xs capitalize border font-medium ${
                        wallpaperId === w ? 'border-[#1f281a] bg-[#f1fa9c] text-[#181b15]' : 'border-[#1f281a]/25 bg-white text-[#6c7065]'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <label className={`flex-1 flex items-center justify-center gap-2 p-2.5 rounded-xl border-[1.5px] text-xs font-semibold cursor-pointer transition ${
                    wallpaperId === 'custom' && customWallpaper
                      ? 'border-[#1f281a] bg-[#f1fa9c] text-[#181b15]'
                      : 'border-dashed border-[#1f281a]/50 bg-[#f4f1ea] hover:bg-[#f1fa9c] text-[#181b15]'
                  }`}>
                    <ImagePlus className="w-4 h-4 text-[#f25c3b]" />
                    {uploadingWallpaper ? 'Uploading Wallpaper...' : customWallpaper ? 'Change Custom Wallpaper' : 'Upload Custom Wallpaper'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleWallpaperUpload} />
                  </label>
                  {customWallpaper && (
                    <button
                      type="button"
                      onClick={() => onChangeCustomWallpaper('')}
                      className="p-2.5 rounded-xl border border-[#1f281a]/30 bg-white hover:bg-rose-50 text-rose-600 transition"
                      title="Remove Custom Wallpaper"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/15 text-xs cursor-pointer font-medium">
                <span>Do Not Disturb (Silence all sounds &amp; popups)</span>
                <input type="checkbox" checked={dndEnabled} onChange={onToggleDnd} className="accent-[#f25c3b]" />
              </label>
            </div>
          )}

          {tab === 'security' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 space-y-2.5">
                <div className="text-sm font-bold flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-[#f25c3b]" /> Desktop App PIN Passcode (Ctrl+L)
                </div>
                <div className="flex gap-2">
                  <input type="password" maxLength={6} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} placeholder="4-6 digit PIN" className="flex-1 px-3 py-1.5 bg-white border border-[#1f281a]/30 rounded-lg text-xs" />
                  <button type="button" onClick={() => onSavePin(newPin)} className="px-3 py-1.5 bg-[#1f281a] text-white rounded-lg text-xs font-semibold">
                    {newPin ? 'Set PIN' : 'Clear PIN'}
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#f25c3b]" /> Two-Factor Authentication
                  </div>
                  <div className="text-xs text-[#6c7065]">Require a 6-digit code on sign-in</div>
                </div>
                <button
                  onClick={async () => onUserUpdated((await authAPI.toggle2FA()).data.user)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#1f281a] ${user.twoFactorEnabled ? 'bg-[#f1fa9c]' : 'bg-white'}`}
                >
                  {user.twoFactorEnabled ? 'Enabled' : 'Enable'}
                </button>
              </div>

              <div>
                <h4 className="text-xs font-bold mb-2 flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5 text-[#f25c3b]" /> Active Sessions
                </h4>
                <div className="space-y-2">
                  {sessions.map((s) => (
                    <div key={s._id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/15 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold truncate">
                          {s.deviceName} {s._id === currentSessionId && <span className="text-emerald-700">(Current)</span>}
                        </div>
                        <div className="text-[11px] text-[#6c7065]">{new Date(s.lastActiveAt).toLocaleString()}</div>
                      </div>
                      {s._id !== currentSessionId && (
                        <button onClick={async () => { await authAPI.revokeSession(s._id); setSessions((p) => p.filter((x) => x._id !== s._id)); }} className="px-2.5 py-1 rounded-lg bg-[#f25c3b] text-white font-semibold">
                          Sign out
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'blocked' && (
            <div className="space-y-2">
              {blocked.length === 0 ? (
                <p className="text-center text-xs text-[#6c7065] py-8">No blocked users.</p>
              ) : (
                blocked.map((u) => (
                  <div key={u.id} className="flex items-center justify-between p-3 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 text-xs">
                    <span className="flex items-center gap-2 font-medium"><Ban className="w-4 h-4 text-[#f25c3b]" /> {u.displayName} (@{u.username})</span>
                    <button onClick={async () => { await userAPI.unblockUser(u.id); setBlocked((p) => p.filter((x) => x.id !== u.id)); }} className="px-3 py-1 rounded-lg bg-white border border-[#1f281a]">
                      Unblock
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
