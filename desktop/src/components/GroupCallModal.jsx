import React, { useEffect, useRef, useState } from 'react';
import { PhoneOff, Mic, MicOff, Video, VideoOff, Users } from 'lucide-react';

function RemoteTile({ peer }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && peer.stream) ref.current.srcObject = peer.stream;
  }, [peer.stream]);

  return (
    <div className="relative rounded-2xl bg-[#1f281a] border border-[#f1fa9c]/30 overflow-hidden aspect-video flex items-center justify-center">
      <video ref={ref} autoPlay playsInline className="w-full h-full object-cover" />
      <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full bg-black/70 text-white text-[11px] font-semibold">
        {peer.name}
      </span>
    </div>
  );
}

export default function GroupCallModal({ chatId, chatName, isVideo, socket, currentUser, onClose }) {
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(!isVideo);
  const [peers, setPeers] = useState([]); // [{ id, name, stream }]
  const localVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const pcsRef = useRef({});

  const createPeer = (peerId, peerName, initiator) => {
    if (pcsRef.current[peerId]) return pcsRef.current[peerId];
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    pcsRef.current[peerId] = pc;

    localStreamRef.current?.getTracks().forEach((t) => pc.addTrack(t, localStreamRef.current));

    pc.onicecandidate = (e) => {
      if (e.candidate) socket?.emit('group-call:ice', { chatId, toUserId: peerId, candidate: e.candidate });
    };

    pc.ontrack = (e) => {
      const stream = e.streams[0];
      setPeers((prev) => {
        const exists = prev.find((p) => p.id === peerId);
        if (exists) return prev.map((p) => (p.id === peerId ? { ...p, stream } : p));
        return [...prev, { id: peerId, name: peerName || 'Teammate', stream }];
      });
    };

    if (initiator) {
      pc.createOffer().then(async (offer) => {
        await pc.setLocalDescription(offer);
        socket?.emit('group-call:offer', { chatId, toUserId: peerId, offer });
      });
    }

    return pc;
  };

  useEffect(() => {
    let active = true;

    async function init() {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: Boolean(isVideo) });
      if (!active) { stream.getTracks().forEach((t) => t.stop()); return; }
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      socket?.emit('group-call:join', { chatId, isVideo });
    }
    init().catch(() => {});

    const onPeerJoined = ({ peerId, peerName }) => createPeer(peerId, peerName, true);
    const onOffer = async ({ chatId: cid, fromUserId, fromName, offer }) => {
      if (cid !== chatId) return;
      const pc = createPeer(fromUserId, fromName, false);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket?.emit('group-call:answer', { chatId, toUserId: fromUserId, answer });
    };
    const onAnswer = async ({ chatId: cid, fromUserId, answer }) => {
      if (cid !== chatId) return;
      const pc = pcsRef.current[fromUserId];
      if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
    };
    const onIce = async ({ chatId: cid, fromUserId, candidate }) => {
      if (cid !== chatId) return;
      const pc = pcsRef.current[fromUserId];
      if (pc && candidate) await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    };
    const onPeerLeft = ({ peerId }) => {
      pcsRef.current[peerId]?.close();
      delete pcsRef.current[peerId];
      setPeers((prev) => prev.filter((p) => p.id !== peerId));
    };

    socket?.on('group-call:peer-joined', onPeerJoined);
    socket?.on('group-call:offer', onOffer);
    socket?.on('group-call:answer', onAnswer);
    socket?.on('group-call:ice', onIce);
    socket?.on('group-call:peer-left', onPeerLeft);

    return () => {
      active = false;
      socket?.emit('group-call:leave', { chatId });
      socket?.off('group-call:peer-joined', onPeerJoined);
      socket?.off('group-call:offer', onOffer);
      socket?.off('group-call:answer', onAnswer);
      socket?.off('group-call:ice', onIce);
      socket?.off('group-call:peer-left', onPeerLeft);
      Object.values(pcsRef.current).forEach((pc) => pc.close());
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [chatId, isVideo, socket]);

  const toggleMute = () => {
    const t = localStreamRef.current?.getAudioTracks()?.[0];
    if (t) { t.enabled = !t.enabled; setMuted(!t.enabled); }
  };

  const toggleCam = () => {
    const t = localStreamRef.current?.getVideoTracks()?.[0];
    if (t) { t.enabled = !t.enabled; setCamOff(!t.enabled); }
  };

  const totalCount = peers.length + 1;
  const gridCols = totalCount <= 2 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-3xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="px-5 py-4 border-b border-[#1f281a]/20 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Users className="w-4 h-4 text-[#f25c3b]" /> {chatName} · Mesh Group Call
            </h3>
            <p className="text-xs text-emerald-700 font-medium">{totalCount} participant{totalCount > 1 ? 's' : ''} connected</p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-[#f1fa9c] border border-[#1f281a] font-semibold">
            {isVideo ? 'Group Video' : 'Group Voice'}
          </span>
        </div>

        <div className={`p-4 bg-[#1f281a] grid ${gridCols} gap-3 max-h-[65vh] overflow-y-auto`}>
          <div className="relative rounded-2xl bg-black border-2 border-[#f1fa9c] overflow-hidden aspect-video">
            <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
            <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full bg-black/70 text-[#f1fa9c] text-[11px] font-semibold">
              {currentUser.displayName} (You)
            </span>
          </div>
          {peers.map((p) => (
            <RemoteTile key={p.id} peer={p} />
          ))}
        </div>

        <div className="p-4 flex items-center justify-center gap-4 bg-[#f4f1ea] border-t border-[#1f281a]/20">
          <button onClick={toggleMute} className={`p-3.5 rounded-full border border-[#1f281a]/30 ${muted ? 'bg-[#f25c3b] text-white' : 'bg-white hover:bg-[#f1fa9c]'}`}>
            {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          {isVideo && (
            <button onClick={toggleCam} className={`p-3.5 rounded-full border border-[#1f281a]/30 ${camOff ? 'bg-[#f25c3b] text-white' : 'bg-white hover:bg-[#f1fa9c]'}`}>
              {camOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
            </button>
          )}
          <button onClick={onClose} className="px-5 py-3 rounded-full bg-[#f25c3b] hover:bg-[#df4c2c] text-white flex items-center gap-2 text-sm font-semibold">
            <PhoneOff className="w-4 h-4" /> Leave Call
          </button>
        </div>
      </div>
    </div>
  );
}
