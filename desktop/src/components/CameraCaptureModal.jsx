import React, { useEffect, useRef, useState } from 'react';
import { X, Camera, Sparkles, Send, RotateCcw, ImagePlus, Scissors } from 'lucide-react';
import { SelfieSegmentation } from '@mediapipe/selfie_segmentation';

const FILTERS = [
  { id: 'none', label: 'Normal', css: 'none' },
  { id: 'warm', label: 'Warm', css: 'sepia(0.35) saturate(1.3)' },
  { id: 'cool', label: 'Cool', css: 'hue-rotate(15deg) saturate(1.2)' },
  { id: 'bw', label: 'B&W', css: 'grayscale(1) contrast(1.15)' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(1.6) contrast(1.1)' },
];

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export default function CameraCaptureModal({ onSendPhoto, onSendSticker, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [filterCss, setFilterCss] = useState('none');
  const [removeStickerBg, setRemoveStickerBg] = useState(true);
  const [capturedUrl, setCapturedUrl] = useState(null);
  const [camError, setCamError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('Camera not available. Pick an image below to make a sticker or send.');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => setCamError('Camera permission denied or no webcam found. Pick an image below instead.'));

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const snapPhoto = () => {
    const v = videoRef.current;
    if (!v || v.readyState < 2 || !v.videoWidth) {
      setCamError('Camera feed is not ready yet. Pick an image file below or wait a second.');
      return;
    }
    setCamError('');
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.filter = filterCss;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    setCapturedUrl(canvas.toDataURL('image/png'));
  };

  const handlePickImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCamError('');
      setCapturedUrl(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const dataUrlToFile = async (dataUrl, name) => {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], name, { type: 'image/png' });
  };

  const handleSendAsPhoto = async () => {
    if (!capturedUrl) return;
    try {
      setSending(true);
      const file = await dataUrlToFile(capturedUrl, `camera_${Date.now()}.png`);
      await onSendPhoto(file);
      onClose();
    } catch (err) {
      setCamError(err?.message || 'Failed to send photo.');
    } finally {
      setSending(false);
    }
  };

  const handleSendAsSticker = async () => {
    if (!capturedUrl) return;
    try {
      setSending(true);
      const img = new Image();
      img.src = capturedUrl;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      const minDim = Math.min(img.width, img.height);
      const sx = (img.width - minDim) / 2;
      const sy = (img.height - minDim) / 2;

      if (removeStickerBg) {
        try {
          const seg = new SelfieSegmentation({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`,
          });
          seg.setOptions({ modelSelection: 1 });

          const temp = document.createElement('canvas');
          temp.width = size;
          temp.height = size;
          const tctx = temp.getContext('2d');
          tctx.filter = filterCss;
          tctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

          const mask = await new Promise((resolve) => {
            seg.onResults((res) => resolve(res.segmentationMask));
            seg.send({ image: temp });
          });

          if (mask) {
            ctx.drawImage(mask, 0, 0, size, size);
            ctx.globalCompositeOperation = 'source-in';
            ctx.drawImage(temp, 0, 0, size, size);
            ctx.globalCompositeOperation = 'source-over';
          } else {
            drawRoundedRect(ctx, 16, 16, size - 32, size - 32, 96);
            ctx.clip();
            ctx.drawImage(temp, 0, 0, size, size);
          }
          seg.close().catch(() => {});
        } catch {
          drawRoundedRect(ctx, 16, 16, size - 32, size - 32, 96);
          ctx.clip();
          ctx.filter = filterCss;
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        }
      } else {
        drawRoundedRect(ctx, 16, 16, size - 32, size - 32, 96);
        ctx.clip();
        ctx.filter = filterCss;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
      }

      const file = await dataUrlToFile(canvas.toDataURL('image/png'), `sticker_${Date.now()}.png`);
      await onSendSticker(file);
      onClose();
    } catch (err) {
      setCamError(err?.message || 'Failed to create sticker.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1f281a]/20">
          <h3 className="text-base font-bold flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#f25c3b]" /> Camera &amp; Sticker Studio
          </h3>
          <button onClick={onClose} className="text-[#6c7065] hover:text-[#181b15]"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-3.5">
          {camError && (
            <div className="p-2.5 rounded-xl bg-[#f1fa9c] border border-[#1f281a]/40 text-xs font-medium text-[#181b15]">
              {camError}
            </div>
          )}

          <div className="relative h-96 rounded-2xl bg-[#1f281a] border border-[#1f281a]/30 overflow-hidden flex items-center justify-center">
            {capturedUrl ? (
              <img src={capturedUrl} alt="Captured" style={{ filter: filterCss }} className="w-full h-full object-contain" />
            ) : (
              <video ref={videoRef} autoPlay muted playsInline style={{ filter: filterCss }} className="w-full h-full object-cover" />
            )}
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterCss(f.css)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                    filterCss === f.css ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/25'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f4f1ea] border border-[#1f281a]/30 text-xs font-semibold cursor-pointer">
              <Scissors className="w-3.5 h-3.5 text-[#f25c3b]" />
              <span>Cutout Sticker BG</span>
              <input type="checkbox" checked={removeStickerBg} onChange={(e) => setRemoveStickerBg(e.target.checked)} className="accent-[#f25c3b]" />
            </label>
          </div>

          {!capturedUrl ? (
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={snapPhoto}
                className="flex-1 py-2.5 bg-[#f25c3b] hover:bg-[#df4c2c] text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition"
              >
                <Camera className="w-4 h-4" /> Capture Photo
              </button>
              <label className="px-4 py-2.5 bg-[#f4f1ea] border-[1.5px] border-[#1f281a] hover:bg-[#f1fa9c] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition">
                <ImagePlus className="w-4 h-4 text-[#f25c3b]" /> Pick Image
                <input type="file" accept="image/*" className="hidden" onChange={handlePickImage} />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setCapturedUrl(null)}
                className="py-2.5 bg-[#f4f1ea] border border-[#1f281a]/30 hover:bg-[#f1fa9c] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retake
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleSendAsPhoto}
                className="py-2.5 bg-[#1f281a] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> {sending ? 'Sending...' : 'Send Photo'}
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleSendAsSticker}
                className="py-2.5 bg-[#f25c3b] hover:bg-[#df4c2c] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> {sending ? 'Cutting BG...' : 'Send as Sticker'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
