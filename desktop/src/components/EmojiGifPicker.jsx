import React, { useState, useEffect } from 'react';
import { Search, Smile, Film, Sparkles, Trash2, Upload, Link2, Plus, Star, Clock } from 'lucide-react';
import { BACKEND_URL, chatAPI } from '../services/api';

const EMOJI_CATEGORIES = {
  Smileys: [
    '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰',
    '😘', '😗', '😋', '😛', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒', '😞', '😔',
    '😟', '😕', '🙁', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳',
    '🥵', '🥶', '😱', '😨', '😰', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😴', '🤤',
  ],
  Gestures: [
    '👍', '👎', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👏',
    '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '👋', '🤚', '🖐️', '✋', '🖖', '👀',
    '🧠', '🫀', '🫶', '🫰',
  ],
  Hearts: [
    '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❤️‍🔥', '❣️', '💕', '💞', '💓', '💗',
    '💖', '💘', '💝', '🔥', '✨', '⭐', '🌟', '💫', '⚡', '💥', '💯', '💢', '💬', '💭', '🗯️', '🕊️',
  ],
  Work: [
    '💻', '🖥️', '🖨️', '📱', '⌨️', '🖱️', '💾', '💿', '📎', '🖇️', '📌', '📍', '✂️', '📁', '📂', '📅',
    '📆', '📈', '📉', '📊', '📋', '📝', '🔒', '🔓', '🔑', '🗝️', '⚙️', '🛠️', '🚀', '🛰️', '💡', '🔋',
  ],
  Party: [
    '🎉', '🎊', '🎈', '🎂', '🍰', '🧁', '🥂', '🍾', '🍻', '☕', '🍵', '🧋', '🍕', '🍔', '🍟', '🌮',
    '🍣', '🍩', '🍪', '🍫', '🍿', '🎵', '🎶', '🎤', '🎧', '🎸', '🥁', '🎮', '🕹️', '🎲', '🏆', '🥇',
  ],
  Nature: [
    '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🦄',
    '🐝', '🦋', '🐢', '🐬', '🐳', '🌸', '🌹', '🌻', '🌷', '🌿', '🍀', '🍁', '🌴', '🌈', '☀️', '🌙',
  ],
};

const BUILTIN_GIFS = [
  { title: 'Party Celebration', tags: 'party celebrate yay happy', url: 'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif' },
  { title: 'Thumbs Up Approved', tags: 'thumbs up ok yes agree', url: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif' },
  { title: 'Clapping Applause', tags: 'clap applause bravo nice', url: 'https://media.giphy.com/media/26u4lOMA8JKSnL9Uk/giphy.gif' },
  { title: 'Mind Blown Wow', tags: 'wow mind blown shocked', url: 'https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif' },
  { title: 'Laughing LOL', tags: 'lol laugh funny haha', url: 'https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif' },
  { title: 'Coding Fast', tags: 'code coding work laptop', url: 'https://media.giphy.com/media/13HgwGsXF0aiGY/giphy.gif' },
  { title: 'Cute Cat Wave', tags: 'cat hi hello wave cute', url: 'https://media.giphy.com/media/C9x8gX02SnMIoAClXa/giphy.gif' },
  { title: 'Thank You', tags: 'thanks thank you love heart', url: 'https://media.giphy.com/media/osjgQPWRx3cac/giphy.gif' },
  { title: 'High Five', tags: 'high five team win yes', url: 'https://media.giphy.com/media/3oEjHV0z8S7WM4MwnK/giphy.gif' },
  { title: 'Excited Dance', tags: 'dance happy excited vibe', url: 'https://media.giphy.com/media/l0MYGb1LuZ3n7dRnO/giphy.gif' },
  { title: 'Coffee Time', tags: 'coffee tea morning break', url: 'https://media.giphy.com/media/3oriO04qxVReM5rJEA/giphy.gif' },
  { title: 'Fire Lit', tags: 'fire lit awesome cool', url: 'https://media.giphy.com/media/nrXif9YExO9EI/giphy.gif' },
  { title: 'Rocket Launch', tags: 'rocket launch ship go', url: 'https://media.giphy.com/media/mi6DsSSNKDbUY/giphy.gif' },
  { title: 'Thinking Hmm', tags: 'think hmm idea question', url: 'https://media.giphy.com/media/a5viI92PAF89q/giphy.gif' },
  { title: 'Good Morning', tags: 'morning hello sun hi', url: 'https://media.giphy.com/media/3oriO6qJiXajN0TyDu/giphy.gif' },
  { title: 'Mic Drop', tags: 'mic drop boom done', url: 'https://media.giphy.com/media/3o7qDSOvfaCO9b3MlO/giphy.gif' },
];

export function getSavedStickers() {
  try {
    return JSON.parse(localStorage.getItem('pulselink_saved_stickers') || '[]');
  } catch {
    return [];
  }
}

export function saveStickerToPack(url) {
  if (!url) return;
  const list = getSavedStickers();
  if (!list.includes(url)) {
    localStorage.setItem('pulselink_saved_stickers', JSON.stringify([url, ...list].slice(0, 60)));
  }
}

export default function EmojiGifPicker({ onPickEmoji, onPickGif }) {
  const [tab, setTab] = useState('emoji'); // 'emoji' | 'stickers' | 'gif' | 'favs'
  const [category, setCategory] = useState('Smileys');
  const [gifQuery, setGifQuery] = useState('');
  const [gifs, setGifs] = useState(BUILTIN_GIFS);
  const [gifOffset, setGifOffset] = useState(0);
  const [gifSource, setGifSource] = useState('gifs'); // 'gifs' | 'stickers'
  const [loadingGifs, setLoadingGifs] = useState(false);
  const [savedStickers, setSavedStickers] = useState(() => getSavedStickers());
  const [stickerUrlInput, setStickerUrlInput] = useState('');
  const [customTextEmoji, setCustomTextEmoji] = useState('');
  const [savedTextEmojis, setSavedTextEmojis] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pulselink_custom_text_emojis') || '[]'); } catch { return []; }
  });
  const [recents, setRecents] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pulselink_recent_items') || '[]'); } catch { return []; }
  });
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pulselink_fav_items') || '[]'); } catch { return []; }
  });
  const apiKey = import.meta.env.VITE_GIPHY_API_KEY;

  const recordRecent = (kind, value) => {
    const next = [{ kind, value }, ...recents.filter((r) => !(r.kind === kind && r.value === value))].slice(0, 18);
    setRecents(next);
    localStorage.setItem('pulselink_recent_items', JSON.stringify(next));
  };

  const clearRecents = () => {
    setRecents([]);
    localStorage.removeItem('pulselink_recent_items');
  };

  const isFavorited = (kind, value) => favorites.some((f) => f.kind === kind && f.value === value);

  const toggleFavorite = (kind, value, e) => {
    e?.stopPropagation();
    const next = isFavorited(kind, value)
      ? favorites.filter((f) => !(f.kind === kind && f.value === value))
      : [{ kind, value }, ...favorites].slice(0, 50);
    setFavorites(next);
    localStorage.setItem('pulselink_fav_items', JSON.stringify(next));
  };

  const pickEmoji = (em) => {
    recordRecent('emoji', em);
    onPickEmoji(em);
  };

  const pickMedia = (url) => {
    recordRecent('media', url);
    onPickGif(url);
  };

  useEffect(() => {
    if (tab === 'stickers') setSavedStickers(getSavedStickers());
  }, [tab]);

  useEffect(() => {
    setGifOffset(0);
  }, [gifQuery, gifSource]);

  useEffect(() => {
    if (tab !== 'gif') return;

    if (!apiKey) {
      const q = gifQuery.trim().toLowerCase();
      setGifs(
        q
          ? BUILTIN_GIFS.filter((g) => g.title.toLowerCase().includes(q) || g.tags.includes(q))
          : BUILTIN_GIFS
      );
      return;
    }

    const resource = gifSource === 'stickers' ? 'stickers' : 'gifs';
    const endpoint = gifQuery.trim()
      ? `https://api.giphy.com/v1/${resource}/search?api_key=${apiKey}&q=${encodeURIComponent(gifQuery)}&limit=30&offset=${gifOffset}&rating=pg-13`
      : `https://api.giphy.com/v1/${resource}/trending?api_key=${apiKey}&limit=30&offset=${gifOffset}&rating=pg-13`;

    const timer = setTimeout(() => {
      setLoadingGifs(true);
      fetch(endpoint)
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.data)) {
            const mapped = d.data
              .map((item) => ({
                title: item.title || 'GIF',
                url: item.images?.fixed_height?.url || item.images?.original?.url,
              }))
              .filter((x) => x.url);
            setGifs((prev) => (gifOffset === 0 ? mapped : [...prev, ...mapped]));
          }
        })
        .catch(() => setGifs(BUILTIN_GIFS))
        .finally(() => setLoadingGifs(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [tab, gifQuery, gifOffset, gifSource, apiKey]);

  const removeSticker = (url, e) => {
    e.stopPropagation();
    const next = savedStickers.filter((s) => s !== url);
    setSavedStickers(next);
    localStorage.setItem('pulselink_saved_stickers', JSON.stringify(next));
  };

  const resolveUrl = (u) => (u?.startsWith('http') ? u : `${BACKEND_URL}${u}`);

  const handleImportStickerFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      try {
        const res = await chatAPI.uploadFile(f);
        saveStickerToPack(res.data.attachment.url);
      } catch {}
    }
    setSavedStickers(getSavedStickers());
    e.target.value = '';
  };

  const handleAddStickerUrl = (e) => {
    e.preventDefault();
    if (!stickerUrlInput.trim()) return;
    saveStickerToPack(stickerUrlInput.trim());
    setSavedStickers(getSavedStickers());
    setStickerUrlInput('');
  };

  const handleAddTextEmoji = (e) => {
    e.preventDefault();
    const val = customTextEmoji.trim();
    if (!val) return;
    const next = [val, ...savedTextEmojis.filter((x) => x !== val)].slice(0, 32);
    setSavedTextEmojis(next);
    localStorage.setItem('pulselink_custom_text_emojis', JSON.stringify(next));
    setCustomTextEmoji('');
  };

  return (
    <div className="w-80 bg-[#fdfcf9] border-[1.5px] border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
      <div className="flex border-b border-[#1f281a]/20 bg-[#f4f1ea] text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setTab('emoji')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1 ${
            tab === 'emoji' ? 'bg-[#f1fa9c] text-[#181b15] border-b-2 border-[#1f281a]' : 'text-[#6c7065] hover:text-[#181b15]'
          }`}
        >
          <Smile className="w-3.5 h-3.5" /> Emojis
        </button>
        <button
          type="button"
          onClick={() => setTab('stickers')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1 ${
            tab === 'stickers' ? 'bg-[#f1fa9c] text-[#181b15] border-b-2 border-[#1f281a]' : 'text-[#6c7065] hover:text-[#181b15]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" /> My Stickers
        </button>
        <button
          type="button"
          onClick={() => setTab('gif')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1 ${
            tab === 'gif' ? 'bg-[#f1fa9c] text-[#181b15] border-b-2 border-[#1f281a]' : 'text-[#6c7065] hover:text-[#181b15]'
          }`}
        >
          <Film className="w-3.5 h-3.5" /> GIFs
        </button>
        <button
          type="button"
          onClick={() => setTab('favs')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1 ${
            tab === 'favs' ? 'bg-[#f1fa9c] text-[#181b15] border-b-2 border-[#1f281a]' : 'text-[#6c7065] hover:text-[#181b15]'
          }`}
        >
          <Star className="w-3.5 h-3.5" /> Favs
        </button>
      </div>

      {recents.length > 0 && (
        <div className="px-3 pt-2 pb-1.5 border-b border-[#1f281a]/10 bg-[#f4f1ea]/60">
          <div className="flex items-center justify-between text-[10px] font-bold text-[#6c7065] mb-1">
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Recent</span>
            <button type="button" onClick={clearRecents} className="text-rose-600 hover:underline">Clear Recent</button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {recents.map((r, i) =>
              r.kind === 'emoji' ? (
                <button key={i} type="button" onClick={() => pickEmoji(r.value)} className="text-lg px-1 rounded hover:bg-[#f1fa9c] shrink-0">{r.value}</button>
              ) : (
                <img key={i} src={resolveUrl(r.value)} alt="Recent" onClick={() => pickMedia(r.value)} className="w-7 h-7 rounded object-cover cursor-pointer border border-[#1f281a]/20 shrink-0" />
              )
            )}
          </div>
        </div>
      )}

      {tab === 'emoji' ? (
        <div className="p-3 space-y-2.5">
          <div className="flex gap-1 overflow-x-auto pb-1">
            {Object.keys(EMOJI_CATEGORIES).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0 border ${
                  category === cat ? 'bg-[#f1fa9c] border-[#1f281a] text-[#181b15]' : 'bg-[#f4f1ea] border-[#1f281a]/15 text-[#6c7065]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-8 gap-1 max-h-44 overflow-y-auto">
            {EMOJI_CATEGORIES[category].map((em) => (
              <div key={em} className="relative group">
                <button
                  type="button"
                  onClick={() => pickEmoji(em)}
                  className="w-full text-xl p-1 rounded-lg hover:bg-[#f1fa9c] transition"
                >
                  {em}
                </button>
                <button
                  type="button"
                  onClick={(e) => toggleFavorite('emoji', em, e)}
                  className={`opacity-0 group-hover:opacity-100 absolute -top-1 -right-1 p-0.5 rounded-full bg-white shadow text-[9px] ${isFavorited('emoji', em) ? 'opacity-100 text-amber-500' : 'text-[#6c7065]'}`}
                  title="Favorite Emoji"
                >
                  ★
                </button>
              </div>
            ))}
          </div>
          {savedTextEmojis.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1 border-t border-[#1f281a]/15">
              {savedTextEmojis.map((em, i) => (
                <button key={i} type="button" onClick={() => onPickEmoji(em)} className="px-2 py-0.5 rounded-md bg-[#f4f1ea] hover:bg-[#f1fa9c] text-xs">{em}</button>
              ))}
            </div>
          )}
          <form onSubmit={handleAddTextEmoji} className="flex gap-1 pt-1">
            <input
              type="text"
              value={customTextEmoji}
              onChange={(e) => setCustomTextEmoji(e.target.value)}
              placeholder="Add custom emoji / kaomoji..."
              className="flex-1 px-2 py-1 bg-[#f4f1ea] border border-[#1f281a]/25 rounded-lg text-[11px] focus:outline-none"
            />
            <button type="submit" className="px-2 py-1 rounded-lg bg-[#1f281a] text-white text-[10px] font-semibold flex items-center gap-0.5">
              <Plus className="w-3 h-3" /> Add
            </button>
          </form>
        </div>
      ) : tab === 'stickers' ? (
        <div className="p-3 space-y-2.5">
          <div className="flex gap-1.5">
            <label className="flex-1 py-1.5 px-2 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer hover:opacity-90">
              <Upload className="w-3.5 h-3.5 text-[#f25c3b]" /> Import Sticker File
              <input type="file" accept="image/*" multiple className="hidden" onChange={handleImportStickerFiles} />
            </label>
          </div>
          <form onSubmit={handleAddStickerUrl} className="flex gap-1">
            <div className="relative flex-1">
              <Link2 className="w-3 h-3 text-[#6c7065] absolute left-2 top-2" />
              <input
                type="url"
                value={stickerUrlInput}
                onChange={(e) => setStickerUrlInput(e.target.value)}
                placeholder="Paste sticker or GIF URL..."
                className="w-full pl-6 pr-2 py-1 bg-[#f4f1ea] border border-[#1f281a]/25 rounded-lg text-[11px] focus:outline-none"
              />
            </div>
            <button type="submit" className="px-2.5 py-1 rounded-lg bg-[#1f281a] text-white text-[10px] font-semibold">Add</button>
          </form>
          {savedStickers.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#6c7065]">
              No saved stickers yet. Import a file, paste a URL, or create one in Camera Studio!
            </div>
          ) : tab === 'favs' ? (
        <div className="p-3 space-y-2">
          {favorites.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6c7065]">
              No favorites yet. Click ★ on any emoji, sticker, or GIF to save it here!
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto">
              {favorites.map((f, idx) =>
                f.kind === 'emoji' ? (
                  <button key={idx} type="button" onClick={() => pickEmoji(f.value)} className="text-2xl p-1.5 rounded-xl bg-[#f4f1ea] hover:bg-[#f1fa9c] border border-[#1f281a]/15">{f.value}</button>
                ) : (
                  <div key={idx} className="relative group rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 p-1">
                    <img src={resolveUrl(f.value)} alt="Fav" onClick={() => pickMedia(f.value)} className="w-20 h-20 object-cover rounded-lg cursor-pointer" />
                    <button type="button" onClick={(e) => toggleFavorite('media', f.value, e)} className="absolute top-1 right-1 p-1 rounded-full bg-white text-amber-500 shadow">
                      <Star className="w-3 h-3 fill-current" />
                    </button>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      ) : (
            <div className="grid grid-cols-3 gap-2 max-h-44 overflow-y-auto">
              {savedStickers.map((url, idx) => (
                <div key={idx} className="relative group rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 p-1">
                  <img
                    src={resolveUrl(url)}
                    alt="Saved Sticker"
                    onClick={() => pickMedia(url)}
                    className="w-full h-20 object-contain rounded-lg cursor-pointer hover:scale-105 transition"
                  />
                  <button
                    type="button"
                    onClick={(e) => toggleFavorite('media', url, e)}
                    className={`opacity-0 group-hover:opacity-100 absolute top-1 left-1 p-1 rounded-full bg-white/90 shadow transition ${isFavorited('media', url) ? 'opacity-100 text-amber-500' : 'text-[#6c7065]'}`}
                    title="Favorite Sticker"
                  >
                    <Star className="w-3 h-3 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => removeSticker(url, e)}
                    className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 p-1 rounded-full bg-white/90 text-rose-600 shadow transition"
                    title="Remove Sticker"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'favs' ? (
        <div className="p-3 space-y-2">
          {favorites.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6c7065]">
              No favorites yet. Click ★ on any emoji, sticker, or GIF to save it here!
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto">
              {favorites.map((f, idx) =>
                f.kind === 'emoji' ? (
                  <button key={idx} type="button" onClick={() => pickEmoji(f.value)} className="text-2xl p-1.5 rounded-xl bg-[#f4f1ea] hover:bg-[#f1fa9c] border border-[#1f281a]/15">{f.value}</button>
                ) : (
                  <div key={idx} className="relative group rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 p-1">
                    <img src={resolveUrl(f.value)} alt="Fav" onClick={() => pickMedia(f.value)} className="w-20 h-20 object-cover rounded-lg cursor-pointer" />
                    <button type="button" onClick={(e) => toggleFavorite('media', f.value, e)} className="absolute top-1 right-1 p-1 rounded-full bg-white text-amber-500 shadow">
                      <Star className="w-3 h-3 fill-current" />
                    </button>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="p-3 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6c7065] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={gifQuery}
              onChange={(e) => setGifQuery(e.target.value)}
              placeholder="Search Giphy (motu, party, lol, hi)..."
              className="w-full pl-8 pr-3 py-1.5 bg-[#f4f1ea] border border-[#1f281a]/30 rounded-lg text-xs text-[#181b15] focus:outline-none focus:border-[#1f281a]"
            />
          </div>
          <div className="flex items-center justify-between text-[10px]">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setGifSource('gifs')}
                className={`px-2 py-0.5 rounded-md border font-semibold ${gifSource === 'gifs' ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/20'}`}
              >
                GIFs
              </button>
              <button
                type="button"
                onClick={() => setGifSource('stickers')}
                className={`px-2 py-0.5 rounded-md border font-semibold ${gifSource === 'stickers' ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/20'}`}
              >
                Giphy Stickers
              </button>
            </div>
            <span className="text-[#6c7065] font-medium">{apiKey ? 'Giphy Live' : 'Restart Vite for Giphy'}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto">
            {gifs.map((g, idx) => (
              <div key={idx} className="relative group">
                <img
                  src={g.url}
                  alt={g.title}
                  onClick={() => pickMedia(g.url)}
                  className="w-full h-24 object-cover rounded-xl cursor-pointer hover:opacity-80 transition border border-[#1f281a]/15"
                />
                <button
                  type="button"
                  onClick={(e) => toggleFavorite('media', g.url, e)}
                  className={`opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 p-1 rounded-full bg-white/90 shadow ${isFavorited('media', g.url) ? 'opacity-100 text-amber-500' : 'text-[#6c7065]'}`}
                  title="Favorite GIF"
                >
                  <Star className="w-3 h-3 fill-current" />
                </button>
              </div>
            ))}
          </div>
          {apiKey && gifs.length >= 30 && (
            <button
              type="button"
              disabled={loadingGifs}
              onClick={() => setGifOffset((o) => o + 30)}
              className="w-full py-1.5 rounded-lg bg-[#f4f1ea] border border-[#1f281a]/30 hover:bg-[#f1fa9c] text-[11px] font-semibold"
            >
              {loadingGifs ? 'Loading...' : 'Load More GIFs'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
