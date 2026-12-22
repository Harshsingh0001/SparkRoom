import React, { useState } from 'react';
import { Plus, X, Eye, Image as ImageIcon } from 'lucide-react';
import { storyAPI, chatAPI, BACKEND_URL } from '../services/api';

const GRADIENTS = [
  'from-cyan-500 to-blue-600',
  'from-rose-500 to-amber-500',
  'from-emerald-500 to-teal-600',
  'from-fuchsia-600 to-purple-700',
];

export default function StoriesBar({ user, stories, onRefreshStories }) {
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [text, setText] = useState('');
  const [bgGradient, setBgGradient] = useState(GRADIENTS[0]);
  const [mediaUrl, setMediaUrl] = useState(null);

  const handleUpload = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const res = await chatAPI.uploadFile(f);
    setMediaUrl(res.data.attachment.url);
  };

  const handlePost = async (e) => {
    e.preventDefault();
    if (!text.trim() && !mediaUrl) return;
    await storyAPI.createStory({ text, mediaUrl, bgGradient });
    setText('');
    setMediaUrl(null);
    setCreating(false);
    onRefreshStories();
  };

  const openStory = (st) => {
    setViewing(st);
    storyAPI.viewStory(st._id).catch(() => {});
  };

  return (
    <>
      <div className="px-4 pt-2.5 pb-3 border-b border-slate-200/20">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold flex items-center gap-1.5 text-emerald-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Online &amp; Stories
          </span>
        </div>
        <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5">
        <button
          onClick={() => setCreating(true)}
          className="flex flex-col items-center gap-1 shrink-0 group"
          title="Post 24h Status Story"
        >
          <div className="w-11 h-11 rounded-full border-2 border-dashed border-[#5b5ce6]/60 flex items-center justify-center text-[#5b5ce6] group-hover:bg-[#5b5ce6]/10 transition">
            <Plus className="w-5 h-5" />
          </div>
          <span className="text-[10px] opacity-70">My Story</span>
        </button>

        {stories.map((st) => {
          const owner = st.userId;
          const imgSrc = owner?.avatarUrl
            ? owner.avatarUrl.startsWith('http')
              ? owner.avatarUrl
              : `${BACKEND_URL}${owner.avatarUrl}`
            : null;
          return (
            <button
              key={st._id}
              onClick={() => openStory(st)}
              className="flex flex-col items-center gap-1 shrink-0"
            >
              <div className="p-0.5 rounded-full bg-gradient-to-tr from-[#5b5ce6] via-cyan-400 to-emerald-400">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-xs overflow-hidden border-2 border-white"
                  style={{ backgroundColor: owner?.avatarColor || '#5b5ce6' }}
                >
                  {imgSrc ? <img src={imgSrc} alt="" className="w-full h-full object-cover" /> : owner?.displayName?.[0]?.toUpperCase()}
                </div>
              </div>
              <span className="text-[10px] opacity-80 max-w-[48px] truncate">
                {String(owner?._id) === String(user.id) ? 'You' : owner?.displayName}
              </span>
            </button>
          );
        })}
        </div>
      </div>

      {creating && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0c1424] border border-cyan-400/20 rounded-2xl p-5 text-white space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold">Post 24h Story</h3>
              <button onClick={() => setCreating(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className={`h-44 rounded-2xl bg-gradient-to-br ${bgGradient} p-4 flex items-center justify-center text-center relative overflow-hidden`}>
              {mediaUrl && (
                <img
                  src={mediaUrl.startsWith('http') ? mediaUrl : `${BACKEND_URL}${mediaUrl}`}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover opacity-80"
                />
              )}
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Share a quick vibe or update..."
                className="relative z-10 w-full bg-transparent text-center text-white placeholder-white/70 font-semibold text-base resize-none focus:outline-none drop-shadow"
                rows={3}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {GRADIENTS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setBgGradient(g)}
                    className={`w-6 h-6 rounded-full bg-gradient-to-br ${g} ${bgGradient === g ? 'ring-2 ring-white' : ''}`}
                  />
                ))}
              </div>
              <label className="px-2.5 py-1.5 rounded-lg bg-white/10 text-xs cursor-pointer flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5" /> Photo
                <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
              </label>
            </div>
            <button onClick={handlePost} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-sm font-semibold">
              Share Story (24h)
            </button>
          </div>
        </div>
      )}

      {viewing && (
        <div onClick={() => setViewing(null)} className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm h-[480px] rounded-3xl bg-gradient-to-br ${viewing.bgGradient} p-6 flex flex-col justify-between text-white relative overflow-hidden shadow-2xl`}
          >
            {viewing.mediaUrl && (
              <img
                src={viewing.mediaUrl.startsWith('http') ? viewing.mediaUrl : `${BACKEND_URL}${viewing.mediaUrl}`}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div className="relative z-10 flex items-center justify-between bg-black/30 backdrop-blur-md px-3 py-2 rounded-xl">
              <div className="text-xs font-semibold">{viewing.userId?.displayName} (@{viewing.userId?.username})</div>
              <button onClick={() => setViewing(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="relative z-10 text-center text-xl font-bold drop-shadow-lg px-2">
              {viewing.text}
            </div>
            <div className="relative z-10 flex items-center gap-1.5 text-xs bg-black/30 backdrop-blur-md px-3 py-1.5 rounded-full self-start">
              <Eye className="w-3.5 h-3.5" /> {viewing.viewers?.length || 0} views
            </div>
          </div>
        </div>
      )}
    </>
  );
}
