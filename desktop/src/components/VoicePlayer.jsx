import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';

const BARS = [35, 65, 90, 50, 80, 45, 95, 60, 75, 40, 85, 55, 70, 45, 90, 60, 50, 80, 40, 65];
const SPEEDS = [1, 1.5, 2];

export default function VoicePlayer({ src }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = SPEEDS[speedIdx];
  }, [speedIdx]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play().catch(() => {});
      setPlaying(true);
    }
  };

  const pct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  return (
    <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/90 border border-[#1f281a]/20 text-[#181b15] min-w-[225px]">
      <audio
        ref={audioRef}
        src={src}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime || 0)}
        onEnded={() => { setPlaying(false); setProgress(0); }}
      />
      <button
        type="button"
        onClick={toggle}
        className="w-8 h-8 rounded-full bg-[#f25c3b] text-white flex items-center justify-center shrink-0 hover:opacity-90"
      >
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
      </button>

      <div
        className="flex-1 flex items-center gap-0.5 h-6 cursor-pointer"
        onClick={(e) => {
          const el = audioRef.current;
          if (!el || !duration) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          el.currentTime = ratio * duration;
          setProgress(el.currentTime);
        }}
      >
        {BARS.map((h, i) => {
          const active = ((i + 1) / BARS.length) * 100 <= pct;
          return (
            <span
              key={i}
              style={{ height: `${h}%` }}
              className={`flex-1 rounded-full transition-colors ${active ? 'bg-[#f25c3b]' : 'bg-[#1f281a]/25'}`}
            />
          );
        })}
      </div>

      <span className="text-[10px] font-mono text-[#6c7065] shrink-0">{fmt(playing ? progress : duration)}</span>

      <button
        type="button"
        onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
        className="px-1.5 py-0.5 rounded-md bg-[#f1fa9c] border border-[#1f281a]/30 text-[10px] font-extrabold shrink-0 hover:opacity-85"
        title="Playback Speed"
      >
        {SPEEDS[speedIdx]}x
      </button>
    </div>
  );
}
