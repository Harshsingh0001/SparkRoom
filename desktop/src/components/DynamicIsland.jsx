import React, { useEffect, useRef, useState } from 'react';
import {
  Play, Pause, X, Download, CheckCircle2, Phone, PhoneOff, Mic, Square,
  Timer, ChevronUp, Volume2, Upload, MessageSquare, Maximize2, RotateCcw,
  Trash2, Pin, Star, Lock, CheckSquare, Sparkles, BarChart2, Calendar,
  Music, SkipForward, ArrowDownCircle,
} from 'lucide-react';

export default function DynamicIsland({
  user,
  recording,
  onStopRecording,
  callState,
  onAcceptCall,
  onDeclineCall,
  onExpandCall,
  groupCallState,
  onAcceptGroupCall,
  onDeclineGroupCall,
  toast,
  activeChat,
  islandMedia,
  onCloseMedia,
  islandTransfer,
  onClearTransfer,
  islandAlert,
  onOpenAlertChat,
  onClearAlert,
  islandEvent,
  nearestTask,
  latestPoll,
  events = [],
  musicState,
  onSyncMusic,
  onLeaveMusic,
  updateInfo,
  onInstallUpdate,
}) {
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [recSeconds, setRecSeconds] = useState(0);
  const [nowTs, setNowTs] = useState(() => Date.now());

  // Pomodoro / Break Timer
  const [pomoMode, setPomoMode] = useState('focus'); // 'focus' | 'break'
  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);

  const audioRef = useRef(null);
  const musicAudioRef = useRef(null);
  const rootRef = useRef(null);

  useEffect(() => {
    const el = musicAudioRef.current;
    if (!el) return;
    if (!musicState?.track?.url) {
      el.pause();
      return;
    }
    if (el.src !== musicState.track.url) {
      el.src = musicState.track.url;
    }
    if (musicState.isPlaying) el.play().catch(() => {});
    else el.pause();
  }, [musicState?.track?.url, musicState?.isPlaying]);

  // Live 1s tick for scheduled meeting countdowns
  useEffect(() => {
    const iv = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  const nearEvent = (events || [])
    .map((ev) => ({ ...ev, diffMs: new Date(ev.startAt).getTime() - nowTs }))
    .filter((ev) => ev.diffMs > 0 && ev.diffMs <= 30 * 60 * 1000)
    .sort((a, b) => a.diffMs - b.diffMs)[0] || null;

  useEffect(() => {
    const onDown = (e) => {
      if (expanded && rootRef.current && !rootRef.current.contains(e.target)) {
        setExpanded(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [expanded]);

  useEffect(() => {
    if (!recording) { setRecSeconds(0); return; }
    const iv = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [recording]);

  useEffect(() => {
    if (!pomoRunning) return;
    const iv = setInterval(() => {
      setPomoSec((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [pomoRunning]);

  useEffect(() => {
    if (!islandMedia?.url || islandMedia.kind === 'video' || !audioRef.current) return;
    audioRef.current.src = islandMedia.url;
    audioRef.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [islandMedia]);

  useEffect(() => {
    if (islandTransfer?.status === 'done') {
      const t = setTimeout(() => onClearTransfer?.(), 4000);
      return () => clearTimeout(t);
    }
  }, [islandTransfer, onClearTransfer]);

  useEffect(() => {
    if (islandAlert) {
      const t = setTimeout(() => onClearAlert?.(), 6000);
      return () => clearTimeout(t);
    }
  }, [islandAlert, onClearAlert]);

  const togglePlay = (e) => {
    e.stopPropagation();
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play().then(() => setPlaying(true)).catch(() => {});
    }
  };

  const fmtTime = (sec) => {
    const s = Math.floor(sec || 0);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  const hasIncoming1on1 = callState?.mode === 'incoming' && !callState?.autoAccept;
  const hasIncomingGroup = groupCallState?.pendingInvite;
  const stateKey = hasIncoming1on1 ? 'inc1' : hasIncomingGroup ? 'incg' : recording ? 'rec' : islandEvent ? `ev-${islandEvent.id}` : islandTransfer ? `tr-${islandTransfer.status}` : islandMedia ? 'media' : (callState || groupCallState) ? 'call' : islandAlert ? 'alert' : nearEvent ? `near-${nearEvent._id}` : pomoRunning ? 'pomo' : 'idle';

  return (
    <div ref={rootRef} className="relative z-40 flex justify-center">
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          if (!audioRef.current) return;
          setProgress(audioRef.current.currentTime || 0);
          setDuration(audioRef.current.duration || 0);
        }}
        onEnded={() => setPlaying(false)}
      />

      {/* COMPACT PILL */}
      <div
        key={stateKey}
        onClick={() => setExpanded((v) => !v)}
        role="button"
        tabIndex={0}
        className={`island-spring animate-island-morph flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#1f281a] text-[#fdfcf9] border border-[#f1fa9c]/25 shadow-[0_8px_24px_rgba(31,40,26,0.28)] text-xs font-medium cursor-pointer select-none ${
          expanded ? 'scale-95 ring-2 ring-[#f1fa9c]/50' : 'hover:scale-[1.04] hover:shadow-[0_10px_28px_rgba(31,40,26,0.38)] active:scale-95'
        }`}
        title="Dynamic Island · Click to Expand"
      >
        {hasIncoming1on1 ? (
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-bold text-[#f1fa9c] truncate max-w-[130px]">{callState.peerName}</span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onAcceptCall?.(); }}
              className="px-2 py-0.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white text-[10px] font-bold flex items-center gap-1"
            >
              <Phone className="w-2.5 h-2.5" /> Accept
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDeclineCall?.(); }}
              className="px-2 py-0.5 rounded-full bg-[#f25c3b] hover:bg-[#df4c2c] text-white text-[10px] font-bold flex items-center gap-1"
            >
              <PhoneOff className="w-2.5 h-2.5" />
            </button>
          </div>
        ) : hasIncomingGroup ? (
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-bold text-[#f1fa9c] truncate max-w-[130px]">{groupCallState.chatName}</span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onAcceptGroupCall?.(); }}
              className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold"
            >
              Join
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDeclineGroupCall?.(); }}
              className="px-2 py-0.5 rounded-full bg-[#f25c3b] text-white text-[10px] font-bold"
            >
              ✕
            </button>
          </div>
        ) : recording ? (
          <>
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
            <span className="font-semibold text-[#f1fa9c]">Recording {fmtTime(recSeconds)}</span>
          </>
        ) : islandTransfer ? (
          <>
            {islandTransfer.status === 'done' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : islandTransfer.kind === 'upload' ? (
              <Upload className="w-3.5 h-3.5 text-[#f1fa9c] animate-bounce" />
            ) : (
              <Download className="w-3.5 h-3.5 text-[#f1fa9c] animate-bounce" />
            )}
            <span className="truncate max-w-[190px]">
              {islandTransfer.status === 'done'
                ? `${islandTransfer.kind === 'upload' ? 'Uploaded' : 'Downloaded'} · ${islandTransfer.name}`
                : `${islandTransfer.kind === 'upload' ? `Uploading ${islandTransfer.pct || 0}%` : 'Downloading'} · ${islandTransfer.name}`}
            </span>
          </>
        ) : updateInfo?.status === 'ready' ? (
          <div className="flex items-center gap-2">
            <ArrowDownCircle className="w-3.5 h-3.5 text-[#f1fa9c] animate-bounce" />
            <span className="font-bold text-[#f1fa9c]">Update v{updateInfo.version} Ready</span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onInstallUpdate?.(); }}
              className="px-2 py-0.5 rounded-full bg-[#f25c3b] text-white text-[10px] font-bold"
            >
              Restart
            </button>
          </div>
        ) : musicState?.track ? (
          <>
            <div className="flex items-end gap-0.5 h-3.5">
              <span className={`w-0.5 h-3.5 bg-[#f1fa9c] rounded-full ${musicState.isPlaying ? 'eq-bar-1' : 'scale-y-50'}`} />
              <span className={`w-0.5 h-3.5 bg-[#f25c3b] rounded-full ${musicState.isPlaying ? 'eq-bar-2' : 'scale-y-40'}`} />
              <span className={`w-0.5 h-3.5 bg-[#f1fa9c] rounded-full ${musicState.isPlaying ? 'eq-bar-3' : 'scale-y-75'}`} />
            </div>
            <span className="truncate max-w-[175px] font-semibold text-[#f1fa9c]">
              {musicState.track.title}
            </span>
          </>
        ) : islandMedia ? (
          <>
            <div className="flex items-end gap-0.5 h-3.5">
              <span className={`w-0.5 h-3.5 bg-[#f1fa9c] rounded-full ${playing || islandMedia.kind === 'video' ? 'eq-bar-1' : 'scale-y-50'}`} />
              <span className={`w-0.5 h-3.5 bg-[#f25c3b] rounded-full ${playing || islandMedia.kind === 'video' ? 'eq-bar-2' : 'scale-y-40'}`} />
              <span className={`w-0.5 h-3.5 bg-[#f1fa9c] rounded-full ${playing || islandMedia.kind === 'video' ? 'eq-bar-3' : 'scale-y-75'}`} />
            </div>
            <span className="truncate max-w-[170px] font-semibold">
              {islandMedia.kind === 'video' ? `PiP · ${islandMedia.title}` : islandMedia.sender || 'Playing'}
            </span>
          </>
        ) : callState || groupCallState ? (
          <>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold truncate max-w-[180px]">
              In Call · {callState?.peerName || groupCallState?.chatName}
            </span>
          </>
        ) : islandAlert ? (
          <div className="flex items-center gap-2">
            <MessageSquare className="w-3.5 h-3.5 text-[#f1fa9c]" />
            <span className="truncate max-w-[160px] text-[#f1fa9c]">{islandAlert.sender}: {islandAlert.text}</span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onOpenAlertChat?.(islandAlert.chatId); }}
              className="px-2 py-0.5 rounded-full bg-[#f25c3b] text-white text-[10px] font-bold"
            >
              Open
            </button>
          </div>
        ) : nearEvent ? (
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#f25c3b]" />
            <span className="truncate max-w-[130px] font-semibold">{nearEvent.title}</span>
            <span className="px-2 py-0.5 rounded-full bg-[#f1fa9c] text-[#181b15] font-mono text-[10px] font-bold">
              {fmtTime(nearEvent.diffMs / 1000)}
            </span>
          </div>
        ) : pomoRunning ? (
          <>
            <Timer className="w-3.5 h-3.5 text-[#f1fa9c]" />
            <span className="font-bold text-[#f1fa9c]">{pomoMode === 'focus' ? 'Focus' : 'Break'} {fmtTime(pomoSec)}</span>
          </>
        ) : nearestTask ? (
          <>
            <CheckSquare className="w-3.5 h-3.5 text-[#f1fa9c]" />
            <span className="truncate max-w-[190px]">
              Task · {nearestTask.title}
            </span>
          </>
        ) : islandEvent ? (
          <div className="flex items-center gap-2">
            {islandEvent.type === 'delete' && <Trash2 className="w-3.5 h-3.5 text-rose-400" />}
            {islandEvent.type === 'pin' && <Pin className="w-3.5 h-3.5 text-[#f25c3b]" />}
            {islandEvent.type === 'favorite' && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
            {islandEvent.type === 'lock' && <Lock className="w-3.5 h-3.5 text-[#f1fa9c]" />}
            {islandEvent.type === 'task' && <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />}
            {(!['delete', 'pin', 'favorite', 'lock', 'task'].includes(islandEvent.type)) && <Sparkles className="w-3.5 h-3.5 text-[#f1fa9c]" />}
            <span className="truncate max-w-[210px] font-semibold text-[#f1fa9c]">{islandEvent.label}</span>
          </div>
        ) : toast ? (
          <>
            <span className="w-2 h-2 rounded-full bg-[#f25c3b]" />
            <span className="truncate max-w-[200px] text-[#f1fa9c]">{toast}</span>
          </>
        ) : activeChat?.disappearingSeconds === -1 ? (
          <>
            <Timer className="w-3.5 h-3.5 text-[#f25c3b]" />
            <span>Instant Vanish Active</span>
          </>
        ) : (
          <>
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="truncate max-w-[180px]">{user.moodStatus || `Online · @${user.username}`}</span>
          </>
        )}
          {nearEvent && (
            <div className="px-2 py-0.5 rounded-full bg-[#f25c3b]/20 border border-[#f25c3b]/50 text-[#f1fa9c] font-mono text-[10px] font-bold ml-1 shrink-0">
              📅 {fmtTime(nearEvent.diffMs / 1000)}
            </div>
          )}
      </div>

      {/* EXPANDED DYNAMIC ISLAND CARD (always mounted for smooth spring expand & shrink) */}
      <audio ref={musicAudioRef} className="hidden" />
      <div
        className={`absolute top-11 left-1/2 -translate-x-1/2 w-[340px] rounded-3xl bg-[#1f281a]/95 backdrop-blur-xl text-[#fdfcf9] border-2 border-[#f1fa9c]/35 shadow-[0_20px_50px_rgba(31,40,26,0.45)] p-4 space-y-3 z-50 origin-top transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          expanded
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-90 -translate-y-2 pointer-events-none'
        }`}
      >
          <div className="flex items-center justify-between text-[11px] text-[#f1fa9c]/80 font-bold uppercase tracking-wider">
            <span>Dynamic Island</span>
            <button type="button" onClick={() => setExpanded(false)} className="p-1 rounded-full hover:bg-white/10">
              <ChevronUp className="w-4 h-4" />
            </button>
          </div>

          {nearEvent && (
            <div className="p-3 rounded-2xl bg-[#f25c3b]/20 border border-[#f25c3b]/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Calendar className="w-4 h-4 text-[#f1fa9c] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{nearEvent.title}</div>
                  <div className="text-[10px] text-[#f1fa9c]">Upcoming Meeting</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-[#f1fa9c] text-[#181b15] font-mono text-xs font-extrabold shrink-0">
                {fmtTime(nearEvent.diffMs / 1000)}
              </span>
            </div>
          )}

          {recording && (
            <div className="p-3 rounded-2xl bg-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Mic className="w-4 h-4 text-rose-400 animate-pulse" />
                <div>
                  <div className="text-xs font-bold">Recording Voice Note</div>
                  <div className="text-[11px] text-[#f1fa9c]">{fmtTime(recSeconds)}</div>
                </div>
              </div>
              <button type="button" onClick={() => { onStopRecording?.(); setExpanded(false); }} className="px-2.5 py-1 rounded-xl bg-rose-600 text-white text-xs font-semibold flex items-center gap-1">
                <Square className="w-3 h-3" /> Stop
              </button>
            </div>
          )}

          {updateInfo && (
            <div className="p-3 rounded-2xl bg-[#f1fa9c]/15 border border-[#f1fa9c]/30 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#f1fa9c]">
                  {updateInfo.status === 'ready'
                    ? `SparkRoom v${updateInfo.version} Ready`
                    : updateInfo.status === 'downloading'
                      ? `Downloading Update (${updateInfo.percent || 0}%)`
                      : `Update v${updateInfo.version} Available`}
                </div>
                <div className="text-[10px] text-white/70">GitHub Releases Auto-Updater</div>
              </div>
              {updateInfo.status === 'ready' && (
                <button type="button" onClick={onInstallUpdate} className="px-2.5 py-1 rounded-lg bg-[#f25c3b] text-white text-[10px] font-bold shrink-0">
                  Restart &amp; Update
                </button>
              )}
            </div>
          )}

          {musicState?.track && (
            <div className="p-3 rounded-2xl bg-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#f25c3b] text-white flex items-center justify-center shrink-0">
                  <Music className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{musicState.track.title}</div>
                  <div className="text-[10px] text-white/60 truncate">{musicState.track.artist} · Synced Room</div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onSyncMusic?.({ ...musicState, isPlaying: !musicState.isPlaying })}
                  className="p-1.5 rounded-full bg-[#f1fa9c] text-[#181b15]"
                >
                  {musicState.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const q = musicState.queue || [];
                    if (!q.length) return;
                    const idx = q.findIndex((t) => t.id === musicState.track.id);
                    onSyncMusic?.({ ...musicState, track: q[(idx + 1) % q.length], isPlaying: true });
                  }}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={onLeaveMusic} className="p-1.5 rounded-full hover:bg-white/10">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {islandMedia?.kind === 'video' && (
            <div className="rounded-2xl bg-black overflow-hidden border border-white/15 space-y-1.5">
              <video controls autoPlay src={islandMedia.url} className="w-full max-h-44 object-contain" />
              <div className="px-3 py-1.5 flex items-center justify-between text-[11px] bg-white/5">
                <span className="truncate font-semibold">{islandMedia.title || 'Video PiP'}</span>
                <button type="button" onClick={onCloseMedia} className="text-rose-400 hover:underline">Close</button>
              </div>
            </div>
          )}

          {islandMedia && islandMedia.kind !== 'video' && (
            <div className="p-3 rounded-2xl bg-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Volume2 className="w-4 h-4 text-[#f1fa9c] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{islandMedia.title || 'Voice Note'}</div>
                    <div className="text-[10px] text-white/70 truncate">From {islandMedia.sender}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={togglePlay} className="p-1.5 rounded-full bg-[#f1fa9c] text-[#181b15]">
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <button type="button" onClick={() => { audioRef.current?.pause(); setPlaying(false); onCloseMedia?.(); }} className="p-1.5 rounded-full bg-white/10 hover:bg-white/20">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={progress}
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    if (audioRef.current) audioRef.current.currentTime = t;
                    setProgress(t);
                  }}
                  className="w-full accent-[#f1fa9c] h-1"
                />
                <div className="flex justify-between text-[10px] text-white/60">
                  <span>{fmtTime(progress)}</span>
                  <span>{fmtTime(duration)}</span>
                </div>
              </div>
            </div>
          )}

          {islandTransfer && (
            <div className="p-3 rounded-2xl bg-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {islandTransfer.status === 'done' ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <Upload className="w-4 h-4 text-[#f1fa9c] shrink-0" />}
                  <div className="text-xs font-bold truncate">{islandTransfer.name}</div>
                </div>
                <button type="button" onClick={onClearTransfer} className="p-1 rounded-full hover:bg-white/10"><X className="w-3.5 h-3.5" /></button>
              </div>
              {islandTransfer.kind === 'upload' && islandTransfer.status !== 'done' && (
                <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div className="h-full bg-[#f1fa9c] transition-all" style={{ width: `${islandTransfer.pct || 0}%` }} />
                </div>
              )}
            </div>
          )}

          {(callState || groupCallState) && (
            <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Phone className="w-4 h-4 text-emerald-400 animate-pulse shrink-0" />
                <span className="text-xs font-bold truncate">{callState?.peerName || groupCallState?.chatName}</span>
              </div>
              {onExpandCall && (
                <button type="button" onClick={() => { setExpanded(false); onExpandCall(); }} className="px-2 py-1 rounded-lg bg-[#f1fa9c] text-[#181b15] text-[10px] font-bold flex items-center gap-1">
                  <Maximize2 className="w-3 h-3" /> Open
                </button>
              )}
            </div>
          )}

          {/* Live Task Countdown */}
          {nearestTask && (
            <div className="p-2.5 rounded-2xl bg-white/10 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <CheckSquare className="w-4 h-4 text-[#f1fa9c] shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold truncate">{nearestTask.title}</div>
                  <div className="text-[10px] text-[#f1fa9c]">
                    {new Date(nearestTask.dueDate).getTime() < Date.now()
                      ? 'Overdue!'
                      : `Due ${new Date(nearestTask.dueDate).toLocaleString()}`}
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#f25c3b] text-white text-[10px] font-bold uppercase shrink-0">{nearestTask.priority}</span>
            </div>
          )}

          {/* Live Channel Poll Results Bar */}
          {latestPoll?.question && (() => {
            const total = latestPoll.options?.reduce((s, o) => s + (o.votes?.length || 0), 0) || 0;
            const topOpt = [...(latestPoll.options || [])].sort((a, b) => (b.votes?.length || 0) - (a.votes?.length || 0))[0];
            const topPct = total && topOpt ? Math.round(((topOpt.votes?.length || 0) / total) * 100) : 0;
            return (
              <div className="p-2.5 rounded-2xl bg-white/10 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5 truncate"><BarChart2 className="w-3.5 h-3.5 text-[#f1fa9c]" /> {latestPoll.question}</span>
                  <span className="text-[10px] text-white/70 shrink-0">{total} votes</span>
                </div>
                {topOpt && (
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[10px] text-[#f1fa9c]">
                      <span className="truncate">{topOpt.text}</span>
                      <span>{topPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <div className="h-full bg-[#f1fa9c]" style={{ width: `${topPct}%` }} />
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Pomodoro / Focus Timer */}
          <div className="p-3 rounded-2xl bg-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold flex items-center gap-1.5"><Timer className="w-3.5 h-3.5 text-[#f1fa9c]" /> Focus / Break Timer</span>
              <span className="font-mono font-bold text-[#f1fa9c]">{fmtTime(pomoSec)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => { setPomoMode('focus'); setPomoSec(25 * 60); setPomoRunning(false); }}
                className={`flex-1 py-1 rounded-lg text-[10px] font-bold ${pomoMode === 'focus' ? 'bg-[#f1fa9c] text-[#181b15]' : 'bg-white/10'}`}
              >
                25m Focus
              </button>
              <button
                type="button"
                onClick={() => { setPomoMode('break'); setPomoSec(5 * 60); setPomoRunning(false); }}
                className={`flex-1 py-1 rounded-lg text-[10px] font-bold ${pomoMode === 'break' ? 'bg-[#f1fa9c] text-[#181b15]' : 'bg-white/10'}`}
              >
                5m Break
              </button>
              <button
                type="button"
                onClick={() => setPomoRunning((r) => !r)}
                className="px-2.5 py-1 rounded-lg bg-[#f25c3b] text-white text-[10px] font-bold"
              >
                {pomoRunning ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => { setPomoRunning(false); setPomoSec(pomoMode === 'focus' ? 25 * 60 : 5 * 60); }}
                className="p-1 rounded-lg bg-white/10 hover:bg-white/20"
                title="Reset"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[11px] text-white/70">
            <span className="truncate">@{user.username}</span>
            <span className="text-[#f1fa9c] font-medium">{user.moodStatus || 'Online'}</span>
          </div>
      </div>
    </div>
  );
}
