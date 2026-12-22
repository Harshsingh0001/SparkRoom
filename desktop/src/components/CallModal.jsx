import React, { useEffect, useRef, useState } from 'react';
import { PhoneOff, Mic, MicOff, Video, VideoOff, MonitorUp, Phone, Minimize2 } from 'lucide-react';
import { SelfieSegmentation } from '@mediapipe/selfie_segmentation';

export default function CallModal({ callState, socket, onMinimize, onClose }) {
  // callState: { mode: 'outgoing' | 'incoming' | 'connected', peerId, peerName, isVideo, offer }
  const [status, setStatus] = useState(callState.mode === 'incoming' ? 'Incoming call...' : 'Calling...');
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(!callState.isVideo);
  const [screenSharing, setScreenSharing] = useState(false);
  const [camFilter, setCamFilter] = useState('none');
  const [bgPreset, setBgPreset] = useState('none');

  const VIDEO_FILTERS = [
    { id: 'none', label: 'Normal', css: 'none' },
    { id: 'warm', label: 'Warm', css: 'sepia(0.35) saturate(1.3)' },
    { id: 'cool', label: 'Cool', css: 'hue-rotate(15deg) saturate(1.15) brightness(1.05)' },
    { id: 'bw', label: 'B&W', css: 'grayscale(1) contrast(1.15)' },
    { id: 'vivid', label: 'Vivid', css: 'saturate(1.6) contrast(1.1)' },
    { id: 'soft', label: 'Soft', css: 'brightness(1.08) contrast(0.95) blur(0.4px)' },
  ];
  const BG_PRESETS = [
    { id: 'none', label: 'BG: Off', bg: 'bg-[#1f281a]' },
    { id: 'blur', label: 'BG: Blur', bg: 'bg-[#1f281a]' },
    { id: 'olive', label: 'BG: Olive', bg: 'bg-[#1f281a]', color: '#2b3a22' },
    { id: 'coral', label: 'BG: Sunset', bg: 'bg-[#1f281a]', color: '#4a2b24' },
  ];
  const activeFilterCss = VIDEO_FILTERS.find((f) => f.id === camFilter)?.css || 'none';
  const activeBgClass = BG_PRESETS.find((b) => b.id === bgPreset)?.bg || 'bg-[#1f281a]';

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const segCanvasRef = useRef(null);
  const bgPresetRef = useRef('none');
  bgPresetRef.current = bgPreset;

  useEffect(() => {
    if (!callState.isVideo || bgPreset === 'none') {
      const rawTrack = localStreamRef.current?.getVideoTracks()?.[0];
      const sender = pcRef.current?.getSenders()?.find((s) => s.track?.kind === 'video');
      if (sender && rawTrack && !screenSharing) sender.replaceTrack(rawTrack).catch(() => {});
      return;
    }

    let cancelled = false;
    let rafId = null;
    const seg = new SelfieSegmentation({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`,
    });
    seg.setOptions({ modelSelection: 1 });

    seg.onResults((results) => {
      if (cancelled || !segCanvasRef.current || !results.segmentationMask) return;
      const canvas = segCanvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = results.image.width || 640;
      canvas.height = results.image.height || 480;

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Draw subject mask & crisp subject
      ctx.drawImage(results.segmentationMask, 0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-in';
      ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

      // 2. Draw blurred room or solid studio color behind subject
      ctx.globalCompositeOperation = 'destination-over';
      const preset = bgPresetRef.current;
      if (preset === 'blur') {
        ctx.filter = 'blur(14px)';
        ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
        ctx.filter = 'none';
      } else {
        const bgColor = preset === 'olive' ? '#2b3a22' : '#4a2b24';
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.restore();
    });

    const loop = async () => {
      if (cancelled) return;
      const v = localVideoRef.current;
      if (v && v.readyState >= 2 && !screenSharing) {
        try { await seg.send({ image: v }); } catch {}
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    if (segCanvasRef.current) {
      const processedTrack = segCanvasRef.current.captureStream(24).getVideoTracks()[0];
      const sender = pcRef.current?.getSenders()?.find((s) => s.track?.kind === 'video');
      if (sender && processedTrack && !screenSharing) sender.replaceTrack(processedTrack).catch(() => {});
    }

    if (callState.mode === 'incoming' && callState.autoAccept) {
      acceptIncoming();
    }

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      seg.close().catch(() => {});
    };
  }, [bgPreset, callState.isVideo, screenSharing]);

  const cleanup = () => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    pcRef.current?.close();
    pcRef.current = null;
  };

  const createPeerConnection = () => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    pc.onicecandidate = (e) => {
      if (e.candidate && socket) {
        socket.emit('call:ice', { toUserId: callState.peerId, candidate: e.candidate });
      }
    };

    pc.ontrack = (e) => {
      if (remoteVideoRef.current && e.streams[0]) {
        remoteVideoRef.current.srcObject = e.streams[0];
      }
    };

    pcRef.current = pc;
    return pc;
  };

  const startLocalMedia = async (video) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video });
    localStreamRef.current = stream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }
    return stream;
  };

  useEffect(() => {
    if (!socket) return;

    const handleAnswered = async ({ answer }) => {
      if (pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        setStatus('Connected');
      }
    };

    const handleIce = async ({ candidate }) => {
      if (pcRef.current && candidate) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {}
      }
    };

    const handleRejected = () => {
      setStatus('Call declined');
      setTimeout(() => {
        cleanup();
        onClose();
      }, 1000);
    };

    const handleEnded = () => {
      cleanup();
      onClose();
    };

    socket.on('call:answered', handleAnswered);
    socket.on('call:ice', handleIce);
    socket.on('call:rejected', handleRejected);
    socket.on('call:ended', handleEnded);

    // If outgoing, initiate offer right away
    if (callState.mode === 'outgoing') {
      (async () => {
        try {
          const stream = await startLocalMedia(callState.isVideo);
          const pc = createPeerConnection();
          stream.getTracks().forEach((track) => pc.addTrack(track, stream));
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('call:offer', {
            toUserId: callState.peerId,
            offer,
            isVideo: callState.isVideo,
          });
        } catch {
          setStatus('Microphone/Camera unavailable');
        }
      })();
    }

    if (callState.mode === 'incoming' && callState.autoAccept) {
      acceptIncoming();
    }

    return () => {
      socket.off('call:answered', handleAnswered);
      socket.off('call:ice', handleIce);
      socket.off('call:rejected', handleRejected);
      socket.off('call:ended', handleEnded);
      cleanup();
    };
  }, []);

  const acceptIncoming = async () => {
    try {
      const stream = await startLocalMedia(callState.isVideo);
      const pc = createPeerConnection();
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      await pc.setRemoteDescription(new RTCSessionDescription(callState.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('call:answer', { toUserId: callState.peerId, answer });
      setStatus('Connected');
    } catch {
      setStatus('Failed to access media');
    }
  };

  const rejectIncoming = () => {
    socket?.emit('call:reject', { toUserId: callState.peerId });
    cleanup();
    onClose();
  };

  const endCall = () => {
    socket?.emit('call:end', { toUserId: callState.peerId });
    cleanup();
    onClose();
  };

  const toggleMute = () => {
    localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = muted));
    setMuted(!muted);
  };

  const toggleCamera = () => {
    localStreamRef.current?.getVideoTracks().forEach((t) => (t.enabled = camOff));
    setCamOff(!camOff);
  };

  const toggleScreenShare = async () => {
    if (!pcRef.current) return;
    if (!screenSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];
        const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) await sender.replaceTrack(screenTrack);
        screenTrack.onended = () => setScreenSharing(false);
        setScreenSharing(true);
      } catch {}
    } else {
      const camTrack = localStreamRef.current?.getVideoTracks()[0];
      const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && camTrack) await sender.replaceTrack(camTrack);
      setScreenSharing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-3xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="p-5 border-b border-[#1f281a]/20 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">{callState.peerName}</h3>
            <p className="text-xs text-emerald-700 font-medium">{status}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs px-2.5 py-1 rounded-full bg-[#f1fa9c] border border-[#1f281a] font-semibold">
              {callState.isVideo ? 'Video Call' : 'Voice Call'}
            </span>
            {onMinimize && (
              <button onClick={onMinimize} className="p-1.5 rounded-lg bg-[#f4f1ea] border border-[#1f281a]/30 hover:bg-[#f1fa9c]" title="Minimize to Dynamic Island">
                <Minimize2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className={`relative h-80 ${activeBgClass} flex items-center justify-center`}>
          <video ref={remoteVideoRef} autoPlay playsInline style={{ filter: activeFilterCss }} className="w-full h-full object-cover" />
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            style={{ filter: activeFilterCss }}
            className={`w-36 h-24 rounded-xl object-cover border-2 border-[#f1fa9c] absolute bottom-4 right-4 bg-black ${bgPreset !== 'none' && !screenSharing ? 'hidden' : ''}`}
          />
          {bgPreset !== 'none' && !screenSharing && (
            <canvas
              ref={segCanvasRef}
              style={{ filter: activeFilterCss }}
              className="w-36 h-24 rounded-xl object-cover border-2 border-[#f1fa9c] absolute bottom-4 right-4 bg-black"
            />
          )}
          {callState.isVideo && (
            <div className="absolute bottom-3 left-3 flex flex-col gap-1">
              <div className="flex items-center gap-1 bg-[#fdfcf9]/90 border border-[#1f281a] rounded-full px-2 py-1">
                {VIDEO_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCamFilter(f.id)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition ${
                      camFilter === f.id ? 'bg-[#f25c3b] text-white' : 'text-[#181b15] hover:bg-[#f1fa9c]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 bg-[#fdfcf9]/90 border border-[#1f281a] rounded-full px-2 py-1 self-start">
                {BG_PRESETS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBgPreset(b.id)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition ${
                      bgPreset === b.id ? 'bg-[#1f281a] text-[#f1fa9c]' : 'text-[#181b15] hover:bg-[#f1fa9c]'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-5 flex items-center justify-center gap-4 bg-[#f4f1ea] border-t border-[#1f281a]/20">
          {callState.mode === 'incoming' && status === 'Incoming call...' ? (
            <>
              <button
                onClick={acceptIncoming}
                className="px-5 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-2 text-sm font-semibold"
              >
                <Phone className="w-4 h-4" /> Accept
              </button>
              <button
                onClick={rejectIncoming}
                className="px-5 py-3 rounded-full bg-[#f25c3b] hover:bg-[#df4c2c] text-white flex items-center gap-2 text-sm font-semibold"
              >
                <PhoneOff className="w-4 h-4" /> Decline
              </button>
            </>
          ) : (
            <>
              <button
                onClick={toggleMute}
                className={`p-3.5 rounded-full border border-[#1f281a]/30 ${muted ? 'bg-[#f25c3b] text-white' : 'bg-white text-[#181b15] hover:bg-[#f1fa9c]'}`}
                title="Mute / Unmute"
              >
                {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              {callState.isVideo && (
                <>
                  <button
                    onClick={toggleCamera}
                    className={`p-3.5 rounded-full border border-[#1f281a]/30 ${camOff ? 'bg-[#f25c3b] text-white' : 'bg-white text-[#181b15] hover:bg-[#f1fa9c]'}`}
                    title="Toggle Camera"
                  >
                    {camOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                  </button>
                  <button
                    onClick={toggleScreenShare}
                    className={`p-3.5 rounded-full border border-[#1f281a]/30 ${screenSharing ? 'bg-[#f1fa9c] text-[#181b15]' : 'bg-white text-[#181b15] hover:bg-[#f1fa9c]'}`}
                    title="Share Screen"
                  >
                    <MonitorUp className="w-5 h-5" />
                  </button>
                </>
              )}
              <button
                onClick={endCall}
                className="p-3.5 rounded-full bg-[#f25c3b] hover:bg-[#df4c2c] text-white"
                title="End Call"
              >
                <PhoneOff className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
