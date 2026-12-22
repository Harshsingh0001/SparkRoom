import React, { useEffect, useRef, useState } from 'react';
import { X, ImagePlus, Send, Sparkles, Laugh } from 'lucide-react';

const MEME_TEMPLATES = [
  { name: 'Drake / Choice', url: 'https://i.imgflip.com/30b1gx.jpg' },
  { name: 'Distracted Boyfriend', url: 'https://i.imgflip.com/1ur9b0.jpg' },
  { name: 'Two Buttons', url: 'https://i.imgflip.com/1g8my4.jpg' },
  { name: 'Change My Mind', url: 'https://i.imgflip.com/24y43o.jpg' },
];

export default function MemeCreatorModal({ onSendMeme, onSendSticker, onClose }) {
  const [bgUrl, setBgUrl] = useState(MEME_TEMPLATES[0].url);
  const [topText, setTopText] = useState('');
  const [bottomText, setBottomText] = useState('');
  const [sending, setSending] = useState(false);
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !bgUrl) return;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      canvas.width = 520;
      canvas.height = Math.round((img.height / img.width) * 520) || 400;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      ctx.font = 'bold 36px Impact, Arial Black, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 5;
      ctx.textAlign = 'center';

      if (topText.trim()) {
        ctx.strokeText(topText.toUpperCase(), canvas.width / 2, 48, canvas.width - 24);
        ctx.fillText(topText.toUpperCase(), canvas.width / 2, 48, canvas.width - 24);
      }
      if (bottomText.trim()) {
        ctx.strokeText(bottomText.toUpperCase(), canvas.width / 2, canvas.height - 20, canvas.width - 24);
        ctx.fillText(bottomText.toUpperCase(), canvas.width / 2, canvas.height - 20, canvas.width - 24);
      }
    };
    img.src = bgUrl;
  }, [bgUrl, topText, bottomText]);

  const handlePickLocal = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setBgUrl(String(reader.result));
    reader.readAsDataURL(f);
  };

  const exportFile = async (name) => {
    const canvas = canvasRef.current;
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    return new File([blob], name, { type: 'image/png' });
  };

  const handleSend = async (asSticker = false) => {
    try {
      setSending(true);
      const file = await exportFile(`meme_${Date.now()}.png`);
      if (asSticker) {
        await onSendSticker(file);
      } else {
        await onSendMeme(file);
      }
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1f281a]/20">
          <h3 className="text-base font-bold flex items-center gap-2">
            <Laugh className="w-4 h-4 text-[#f25c3b]" /> Meme Studio
          </h3>
          <button onClick={onClose} className="text-[#6c7065] hover:text-[#181b15]"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 max-h-[80vh] overflow-y-auto space-y-3.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {MEME_TEMPLATES.map((t) => (
              <button
                key={t.name}
                type="button"
                onClick={() => setBgUrl(t.url)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                  bgUrl === t.url ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/20'
                }`}
              >
                {t.name}
              </button>
            ))}
            <label className="px-2.5 py-1 rounded-lg bg-white border border-[#1f281a] hover:bg-[#f1fa9c] text-[11px] font-bold flex items-center gap-1 cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5 text-[#f25c3b]" /> Your Image
              <input type="file" accept="image/*" className="hidden" onChange={handlePickLocal} />
            </label>
          </div>

          <div className="rounded-2xl bg-[#1f281a] p-2 flex items-center justify-center overflow-hidden">
            <canvas ref={canvasRef} className="max-h-72 rounded-xl object-contain" />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={topText}
              onChange={(e) => setTopText(e.target.value)}
              placeholder="Top meme text..."
              className="px-3 py-2 bg-[#f4f1ea] border border-[#1f281a]/30 rounded-xl text-xs font-semibold focus:outline-none"
            />
            <input
              type="text"
              value={bottomText}
              onChange={(e) => setBottomText(e.target.value)}
              placeholder="Bottom meme text..."
              className="px-3 py-2 bg-[#f4f1ea] border border-[#1f281a]/30 rounded-xl text-xs font-semibold focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={sending}
              onClick={() => handleSend(false)}
              className="py-2.5 bg-[#1f281a] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> {sending ? 'Sending...' : 'Send Meme'}
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => handleSend(true)}
              className="py-2.5 bg-[#f25c3b] hover:bg-[#df4c2c] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> {sending ? 'Saving...' : 'Send as Sticker'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
