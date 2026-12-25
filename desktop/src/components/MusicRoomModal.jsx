import React, { useState } from 'react';
import { X, Music, Play, Pause, SkipForward, Plus, Radio, Volume2, ListMusic } from 'lucide-react';

export const BUILTIN_TRACKS = [
  { id: 'lofi-1', title: 'Midnight Lo-Fi Beats', artist: 'SparkRoom Focus', url: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3', tag: 'Lo-Fi' },
  { id: 'lofi-2', title: 'Warm Coffee Chill', artist: 'SparkRoom Focus', url: 'https://cdn.pixabay.com/download/audio/2022/10/25/audio_946bc79049.mp3?filename=empty-mind-118973.mp3', tag: 'Chill' },
  { id: 'lofi-3', title: 'Deep Coding Ambient', artist: 'SparkRoom Focus', url: 'https://cdn.pixabay.com/download/audio/2023/03/06/audio_8588f8a4b2.mp3?filename=ambient-piano-amp-strings-10711.mp3', tag: 'Focus' },
  { id: 'lofi-4', title: 'Late Night Synthwave', artist: 'SparkRoom Vibes', url: 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_8cb749d484.mp3?filename=night-city-109128.mp3', tag: 'Vibe' },
];

export default function MusicRoomModal({
  chatName,
  musicState,
  onSyncMusic,
  onLeaveMusic,
  onClose,
}) {
  const [customTitle, setCustomTitle] = useState('');
  const [customUrl, setCustomUrl] = useState('');

  const currentTrack = musicState?.track || BUILTIN_TRACKS[0];
  const queue = musicState?.queue || BUILTIN_TRACKS;
  const isPlaying = Boolean(musicState?.isPlaying);

  const handlePlayTrack = (track) => {
    onSyncMusic({
      track,
      queue,
      isPlaying: true,
      positionSec: 0,
    });
  };

  const handleTogglePlay = () => {
    onSyncMusic({
      track: currentTrack,
      queue,
      isPlaying: !isPlaying,
      positionSec: 0,
    });
  };

  const handleNext = () => {
    const idx = queue.findIndex((t) => t.id === currentTrack?.id);
    const nextTrack = queue[(idx + 1) % queue.length] || BUILTIN_TRACKS[0];
    onSyncMusic({
      track: nextTrack,
      queue,
      isPlaying: true,
      positionSec: 0,
    });
  };

  const handleAddCustom = (e) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    const item = {
      id: `custom-${Date.now()}`,
      title: customTitle.trim() || 'Custom Stream',
      artist: 'Channel Queue',
      url: customUrl.trim(),
      tag: 'Custom',
    };
    const nextQueue = [item, ...queue];
    setCustomTitle('');
    setCustomUrl('');
    onSyncMusic({
      track: item,
      queue: nextQueue,
      isPlaying: true,
      positionSec: 0,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-3xl bg-[#fdfcf9] border border-[#1f281a]/20 shadow-2xl overflow-hidden text-[#181b15]" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 bg-[#1f281a] text-[#fdfcf9] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#f1fa9c] text-[#181b15] flex items-center justify-center">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Synced Music &amp; Lo-Fi Room</h3>
              <p className="text-[11px] text-[#c7cbbe]">{chatName || 'Channel'} · Controlled in Dynamic Island</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Now Playing Card */}
          <div className="p-4 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/15 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${isPlaying ? 'bg-[#f25c3b] text-white' : 'bg-[#1f281a] text-[#f1fa9c]'}`}>
                <Music className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{currentTrack?.title}</div>
                <div className="text-[11px] text-[#6c7065] truncate">
                  {currentTrack?.artist} {musicState?.updatedBy ? `· Synced by ${musicState.updatedBy}` : ''}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleTogglePlay}
                className="px-3.5 py-2 rounded-xl bg-[#1f281a] text-[#f1fa9c] text-xs font-bold flex items-center gap-1.5 hover:opacity-90"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                onClick={handleNext}
                className="p-2 rounded-xl bg-white border border-[#1f281a]/20 hover:bg-[#f1fa9c]"
                title="Next Track"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Add Custom Track */}
          <form onSubmit={handleAddCustom} className="flex gap-2">
            <input
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Track name..."
              className="w-32 px-3 py-2 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/15 text-xs outline-none focus:border-[#1f281a]"
            />
            <input
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="Paste MP3 / audio stream URL..."
              className="flex-1 px-3 py-2 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/15 text-xs outline-none focus:border-[#1f281a]"
            />
            <button type="submit" className="px-3 py-2 rounded-xl bg-[#f25c3b] text-white text-xs font-bold flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Queue
            </button>
          </form>

          {/* Playlist */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#6c7065] flex items-center gap-1.5">
              <ListMusic className="w-3.5 h-3.5" /> Channel Playlist ({queue.length})
            </div>
            {queue.map((t) => {
              const active = currentTrack?.id === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => handlePlayTrack(t)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between transition ${
                    active ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea]/70 border-[#1f281a]/10 hover:bg-[#f4f1ea]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{t.title}</div>
                    <div className="text-[10.5px] text-[#6c7065]">{t.artist}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-[#1f281a]/15">{t.tag}</span>
                    {active && isPlaying ? <Volume2 className="w-4 h-4 text-[#f25c3b]" /> : <Play className="w-3.5 h-3.5 text-[#181b15]" />}
                  </div>
                </button>
              );
            })}
          </div>

          {musicState?.track && (
            <button
              onClick={onLeaveMusic}
              className="w-full py-2 rounded-xl border border-[#f25c3b]/40 text-[#f25c3b] text-xs font-semibold hover:bg-[#f25c3b]/10"
            >
              Disconnect From Music Room
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
