import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Music, Dices, Link2, UserPlus, Trophy, ArrowRight, Film, HelpCircle, PenTool, Hash, Eraser } from 'lucide-react';
import { chatAPI } from '../services/api';

const TRUTHS = [
  'What is the funniest thing that ever happened to you in school or work?',
  'Who in this group would survive longest on a deserted island?',
  'What is a secret talent nobody here knows about?',
  'What was your most embarrassing text message ever?',
  'If you could swap lives with someone in this chat for a day, who and why?',
  'What is the weirdest food combination you secretly love?',
  'Have you ever pretended to be busy just to skip a call or meeting?',
  'What was your funniest childhood nickname?',
  'Who in this chat makes you laugh the hardest?',
  'What is one app on your phone you spend way too much time on?',
  'Have you ever accidentally sent a screenshot to the person it was about?',
  'What is the boldest excuse you ever gave for being late?',
  'If your life was a movie, what would the title be?',
  'What song do you sing loudly when nobody is listening?',
  'What is one thing on your bucket list you still want to do this year?',
];

const DARES = [
  'Send a voice note singing your favorite chorus!',
  'Change your mood status to "🕺 Dancing Queen" for 10 minutes!',
  'Send a funny selfie or sticker right now!',
  'Type your next 3 messages using only emojis!',
  'Compliment everyone in this chat in one sentence!',
  'Take a camera photo with a funny filter and send it as a sticker!',
  'Record a 5-second dramatic movie trailer voice note!',
  'Send the 5th photo in your recent gallery or explain what it is!',
  'Write a 2-line rap about the person above you in the player list!',
  'Talk in ALL CAPS for the next 3 messages!',
  'Share your funniest meme or create one in Meme Creator right now!',
  'Do 10 jumping jacks and send a voice note catching your breath!',
  'Rate everyone’s vibe in this chat with 1 emoji each!',
  'Rename your mood status to something ridiculous for 15 minutes!',
  'Send a tongue-twister voice note without messing up!',
];

const CHARADES = [
  { clue: '🦁👑🌅', answer: 'The Lion King' },
  { clue: '🕷️🧑🕸️', answer: 'Spider-Man' },
  { clue: '🚢❄️💔', answer: 'Titanic' },
  { clue: '🧙‍♂️⚡🦉', answer: 'Harry Potter' },
  { clue: '🦇🌃🃏', answer: 'The Dark Knight' },
  { clue: '🤖🌍🚀', answer: 'WALL-E' },
];

const TRIVIA = [
  { q: 'Which planet is known as the Red Planet?', a: 'Mars' },
  { q: 'What does HTTP stand for?', a: 'HyperText Transfer Protocol' },
  { q: 'Which animal is the largest mammal on Earth?', a: 'Blue Whale' },
  { q: 'In what year did the first iPhone launch?', a: '2007' },
  { q: 'Which gas do plants absorb from the atmosphere?', a: 'Carbon Dioxide' },
];

const PICTIONARY_WORDS = ['Laptop', 'Rocket', 'Coffee', 'Server', 'Database', 'Bug', 'Cloud', 'Keyboard'];

export default function PartyGameCard({ chatId, messageId, partyGame, currentUserId }) {
  const [wordInput, setWordInput] = useState('');
  const [customChoice, setCustomChoice] = useState('Truth');
  const [customPrompt, setCustomPrompt] = useState('');
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [penColor, setPenColor] = useState('#1f281a');
  const [bingoCard] = useState(() => {
    const nums = new Set();
    while (nums.size < 9) nums.add(Math.floor(Math.random() * 75) + 1);
    return [...nums];
  });
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (partyGame?.kind !== 'pictionary' || !canvasRef.current || !partyGame.drawingDataUrl) return;
    const img = new Image();
    img.onload = () => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        ctx.drawImage(img, 0, 0);
      }
    };
    img.src = partyGame.drawingDataUrl;
  }, [partyGame?.drawingDataUrl, partyGame?.kind]);
  if (!partyGame?.kind) return null;

  const players = partyGame.players || [];
  const currentPlayer = players[partyGame.currentTurnIdx || 0];
  const isJoined = players.some((p) => p.id === String(currentUserId));
  const scores = partyGame.scores || {};

  const act = (action, payload = {}) => chatAPI.partyGameAction(chatId, messageId, action, payload).catch(() => {});

  const submitWordOrSong = (e) => {
    e.preventDefault();
    const clean = wordInput.trim();
    if (!clean) return;
    const lastChar = clean.replace(/[^a-zA-Z]/g, '').slice(-1).toUpperCase() || 'A';
    act('next_turn', { word: clean, letter: lastChar });
    act('score', { playerId: currentPlayer?.id || String(currentUserId) });
    setWordInput('');
  };

  return (
    <div className="p-3.5 rounded-2xl bg-[#fdfcf9] border-[1.5px] border-[#1f281a] space-y-3 min-w-[260px] max-w-[340px] text-[#181b15]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold flex items-center gap-1.5">
          {partyGame.kind === 'truth_dare' && <><Dices className="w-4 h-4 text-[#f25c3b]" /> Truth &amp; Dare</>}
          {partyGame.kind === 'antakshree' && <><Music className="w-4 h-4 text-[#f25c3b]" /> Antakshree Singing</>}
          {partyGame.kind === 'word_chain' && <><Link2 className="w-4 h-4 text-[#f25c3b]" /> Word Chain</>}
          {partyGame.kind === 'emoji_charades' && <><Film className="w-4 h-4 text-[#f25c3b]" /> Emoji Charades</>}
          {partyGame.kind === 'trivia' && <><HelpCircle className="w-4 h-4 text-[#f25c3b]" /> Rapid Trivia</>}
          {partyGame.kind === 'pictionary' && <><PenTool className="w-4 h-4 text-[#f25c3b]" /> Pictionary Board</>}
          {partyGame.kind === 'bingo' && <><Hash className="w-4 h-4 text-[#f25c3b]" /> Channel Bingo</>}
        </span>
        <span className="px-2 py-0.5 rounded-full bg-[#f1fa9c] border border-[#1f281a] text-[10px] font-bold">
          {players.length} Players · R{partyGame.round || 1}
        </span>
      </div>

      {/* Players Strip */}
      <div className="flex flex-wrap gap-1">
        {players.map((p, idx) => (
          <span
            key={p.id}
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
              idx === (partyGame.currentTurnIdx || 0)
                ? 'bg-[#f25c3b] text-white border-[#1f281a]'
                : 'bg-[#f4f1ea] text-[#181b15] border-[#1f281a]/25'
            }`}
          >
            {p.name} {scores[p.id] ? `(${scores[p.id]})` : ''}
          </span>
        ))}
        {!isJoined && (
          <button
            onClick={() => act('join')}
            className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#f1fa9c] border border-[#1f281a] flex items-center gap-0.5 hover:opacity-80"
          >
            <UserPlus className="w-2.5 h-2.5" /> Join
          </button>
        )}
      </div>

      {/* Truth & Dare Body with Rolling Wheel */}
      {partyGame.kind === 'truth_dare' && (() => {
        const wheelList = players.length > 0 ? players : [{ id: '0', name: 'Player' }];
        const sliceDeg = 360 / wheelList.length;
        const palette = ['#f1fa9c', '#f25c3b', '#1f281a', '#fde68a', '#fb7185', '#a7f3d0'];
        const gradStops = wheelList
          .map((_, idx) => `${palette[idx % palette.length]} ${idx * sliceDeg}deg ${(idx + 1) * sliceDeg}deg`)
          .join(', ');

        const handleSpinWheel = () => {
          if (spinning) return;
          setSpinning(true);
          const targetIdx = Math.floor(Math.random() * wheelList.length);
          const targetCenter = targetIdx * sliceDeg + sliceDeg / 2;
          const extraTurns = 360 * 5;
          const nextAngle = wheelAngle - (wheelAngle % 360) + extraTurns + (360 - targetCenter);
          setWheelAngle(nextAngle);
          setTimeout(() => {
            const pickTruth = Math.random() < 0.5;
            const choice = pickTruth ? 'Truth' : 'Dare';
            const pool = pickTruth ? TRUTHS : DARES;
            const prompt = pool[Math.floor(Math.random() * pool.length)];
            act('spin', { targetIdx, choice, prompt });
            setSpinning(false);
          }, 2100);
        };

        return (
        <div className="space-y-2.5">
          {/* Rolling Wheel */}
          <div className="flex flex-col items-center py-1">
            <div className="text-[#f25c3b] text-xs font-black leading-none mb-0.5">▼</div>
            <div
              className="relative w-28 h-28 rounded-full border-[3px] border-[#1f281a] shadow-md flex items-center justify-center overflow-hidden"
              style={{
                background: `conic-gradient(${gradStops})`,
                transform: `rotate(${wheelAngle}deg)`,
                transition: spinning ? 'transform 2.1s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none',
              }}
            >
              {wheelList.map((p, idx) => {
                const rot = idx * sliceDeg + sliceDeg / 2;
                return (
                  <span
                    key={p.id}
                    style={{ transform: `rotate(${rot}deg) translateY(-34px)` }}
                    className="absolute text-[8.5px] font-extrabold text-[#181b15] bg-white/85 px-1 rounded max-w-[44px] truncate"
                  >
                    {p.name.split(' ')[0]}
                  </span>
                );
              })}
              <button
                type="button"
                onClick={handleSpinWheel}
                disabled={spinning}
                className="relative z-10 w-9 h-9 rounded-full bg-[#1f281a] text-[#f1fa9c] text-[9px] font-black border-2 border-white shadow flex items-center justify-center hover:scale-105"
              >
                {spinning ? '...' : 'SPIN'}
              </button>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 text-xs">
            <div className="text-[10px] text-[#6c7065] uppercase font-bold">Current Turn</div>
            <div className="font-bold text-sm mt-0.5">{currentPlayer?.name || 'Spin to start!'}</div>
            {partyGame.prompt && (
              <div className="mt-2 p-2 rounded-lg bg-white border border-[#1f281a]/20">
                <span className="text-[10px] font-bold uppercase text-[#f25c3b]">{partyGame.choice}: </span>
                <span>{partyGame.prompt}</span>
              </div>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <button onClick={handleSpinWheel} disabled={spinning} className="py-1.5 rounded-lg bg-[#1f281a] text-white text-[11px] font-semibold flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3" /> {spinning ? 'Spinning' : 'Spin'}
            </button>
            <button onClick={() => act('pick_prompt', { choice: 'Truth', prompt: TRUTHS[Math.floor(Math.random() * TRUTHS.length)] })} className="py-1.5 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-[11px] font-semibold">
              Truth
            </button>
            <button onClick={() => act('pick_prompt', { choice: 'Dare', prompt: DARES[Math.floor(Math.random() * DARES.length)] })} className="py-1.5 rounded-lg bg-[#f25c3b] text-white text-[11px] font-semibold">
              Dare
            </button>
            <button onClick={() => act('score', { playerId: currentPlayer?.id || String(currentUserId) })} className="py-1.5 rounded-lg bg-white border border-[#1f281a]/30 text-[11px] font-semibold flex items-center justify-center gap-1">
              <Trophy className="w-3 h-3 text-[#f25c3b]" /> +1
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!customPrompt.trim()) return;
              act('pick_prompt', { choice: customChoice, prompt: customPrompt.trim() });
              setCustomPrompt('');
            }}
            className="flex items-center gap-1.5 pt-1"
          >
            <select
              value={customChoice}
              onChange={(e) => setCustomChoice(e.target.value)}
              className="px-2 py-1.5 rounded-lg bg-[#f4f1ea] border border-[#1f281a]/30 text-[11px] font-bold focus:outline-none"
            >
              <option value="Truth">Truth</option>
              <option value="Dare">Dare</option>
            </select>
            <input
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder={`Write custom ${customChoice.toLowerCase()}...`}
              className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#f4f1ea] border border-[#1f281a]/30 rounded-lg text-xs focus:outline-none"
            />
            <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-[#1f281a] text-[#f1fa9c] text-[11px] font-bold shrink-0">
              Send
            </button>
          </form>
        </div>
        );
      })()}

      {/* Pictionary Live Whiteboard */}
      {partyGame.kind === 'pictionary' && (() => {
        const word = PICTIONARY_WORDS[(partyGame.round || 1) % PICTIONARY_WORDS.length];
        const getPos = (e) => {
          const rect = canvasRef.current.getBoundingClientRect();
          return { x: ((e.clientX - rect.left) / rect.width) * 280, y: ((e.clientY - rect.top) / rect.height) * 160 };
        };
        const syncCanvas = () => {
          if (canvasRef.current) act('draw', { drawingDataUrl: canvasRef.current.toDataURL('image/png') });
        };
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#6c7065]">
                Word: {revealed ? <span className="text-[#f25c3b]">{word}</span> : '••••••'}
              </span>
              <div className="flex items-center gap-1">
                {['#1f281a', '#f25c3b', '#2563eb', '#16a34a'].map((c) => (
                  <button key={c} type="button" onClick={() => setPenColor(c)} className={`w-4 h-4 rounded-full border ${penColor === c ? 'ring-2 ring-[#f1fa9c]' : ''}`} style={{ backgroundColor: c }} />
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const ctx = canvasRef.current?.getContext('2d');
                    ctx?.clearRect(0, 0, 280, 160);
                    syncCanvas();
                  }}
                  className="p-1 rounded bg-[#f4f1ea] border border-[#1f281a]/25"
                  title="Clear Board"
                >
                  <Eraser className="w-3 h-3" />
                </button>
              </div>
            </div>
            <canvas
              ref={canvasRef}
              width={280}
              height={160}
              onMouseDown={(e) => {
                drawingRef.current = true;
                const ctx = canvasRef.current.getContext('2d');
                const p = getPos(e);
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
              }}
              onMouseMove={(e) => {
                if (!drawingRef.current) return;
                const ctx = canvasRef.current.getContext('2d');
                const p = getPos(e);
                ctx.strokeStyle = penColor;
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
              }}
              onMouseUp={() => { if (drawingRef.current) { drawingRef.current = false; syncCanvas(); } }}
              onMouseLeave={() => { if (drawingRef.current) { drawingRef.current = false; syncCanvas(); } }}
              className="w-full h-40 rounded-xl bg-white border-[1.5px] border-[#1f281a]/40 cursor-crosshair"
            />
            <div className="flex gap-1.5">
              <button onClick={() => setRevealed((v) => !v)} className="flex-1 py-1 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-[11px] font-semibold">
                {revealed ? 'Hide Word' : 'Show Secret Word'}
              </button>
              <button onClick={() => { setRevealed(false); act('next_turn', {}); }} className="flex-1 py-1 rounded-lg bg-[#1f281a] text-white text-[11px] font-semibold">
                Next Round
              </button>
            </div>
          </div>
        );
      })()}

      {/* Channel Bingo (10-15+ Players) */}
      {partyGame.kind === 'bingo' && (() => {
        const called = partyGame.calledNumbers || [];
        return (
          <div className="space-y-2">
            <div className="p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase text-[#6c7065]">Last Number</div>
                <div className="text-xl font-black text-[#f25c3b]">{partyGame.lastNumber || '—'}</div>
              </div>
              <button onClick={() => act('draw_number')} className="px-3 py-1.5 rounded-xl bg-[#1f281a] text-white text-xs font-semibold">
                Draw Number
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {bingoCard.map((n) => {
                const hit = called.includes(n);
                return (
                  <div key={n} className={`py-2 rounded-lg text-center text-xs font-bold border ${hit ? 'bg-[#f1fa9c] border-[#1f281a] text-[#181b15]' : 'bg-white border-[#1f281a]/20 text-[#6c7065]'}`}>
                    {n}
                  </div>
                );
              })}
            </div>
            <div className="text-[10px] text-[#6c7065] truncate">Called ({called.length}): {called.slice(-8).join(', ')}</div>
          </div>
        );
      })()}

      {/* Emoji Charades & Rapid Trivia */}
      {(partyGame.kind === 'emoji_charades' || partyGame.kind === 'trivia') && (() => {
        const list = partyGame.kind === 'emoji_charades' ? CHARADES : TRIVIA;
        const item = list[(partyGame.round || 1) % list.length];
        return (
          <div className="space-y-2">
            <div className="p-3 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 text-center space-y-1.5">
              <div className="text-[10px] font-bold uppercase text-[#6c7065]">
                {partyGame.kind === 'emoji_charades' ? 'Guess the Movie!' : 'Rapid Trivia Question'}
              </div>
              <div className={partyGame.kind === 'emoji_charades' ? 'text-2xl' : 'text-xs font-bold'}>
                {partyGame.kind === 'emoji_charades' ? item.clue : item.q}
              </div>
              {revealed && (
                <div className="text-xs font-bold text-[#f25c3b] bg-white px-2.5 py-1 rounded-lg border border-[#1f281a]/20 inline-block">
                  Answer: {partyGame.kind === 'emoji_charades' ? item.answer : item.a}
                </div>
              )}
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => setRevealed((v) => !v)} className="flex-1 py-1.5 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-[11px] font-semibold">
                {revealed ? 'Hide Answer' : 'Reveal Answer'}
              </button>
              <button onClick={() => { setRevealed(false); act('next_turn', {}); }} className="flex-1 py-1.5 rounded-lg bg-[#1f281a] text-white text-[11px] font-semibold">
                Next Round
              </button>
              <button onClick={() => act('score', { playerId: String(currentUserId) })} className="px-2.5 py-1.5 rounded-lg bg-[#f25c3b] text-white text-[11px] font-semibold flex items-center gap-1">
                <Trophy className="w-3 h-3" /> +1
              </button>
            </div>
          </div>
        );
      })()}

      {/* Antakshree & Word Chain Body */}
      {(partyGame.kind === 'antakshree' || partyGame.kind === 'word_chain') && (
        <div className="space-y-2">
          <div className="p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-[#6c7065] uppercase font-bold">
                {partyGame.kind === 'antakshree' ? 'Sing Starting With' : 'Word Starting With'}
              </div>
              <div className="text-xs font-bold mt-0.5">
                Turn: {currentPlayer?.name || 'Anyone'}
              </div>
              {partyGame.lastWord && (
                <div className="text-[11px] text-[#6c7065] mt-0.5">Last: &ldquo;{partyGame.lastWord}&rdquo;</div>
              )}
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#f1fa9c] border-[1.5px] border-[#1f281a] flex items-center justify-center text-xl font-black text-[#1f281a]">
              {partyGame.letter || 'A'}
            </div>
          </div>

          <form onSubmit={submitWordOrSong} className="flex gap-1.5">
            <input
              type="text"
              value={wordInput}
              onChange={(e) => setWordInput(e.target.value)}
              placeholder={partyGame.kind === 'antakshree' ? 'Type song title...' : 'Type a word...'}
              className="flex-1 px-2.5 py-1.5 bg-[#f4f1ea] border border-[#1f281a]/30 rounded-lg text-xs focus:outline-none"
            />
            <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-[#f25c3b] text-white text-xs font-semibold flex items-center gap-1">
              Go <ArrowRight className="w-3 h-3" />
            </button>
          </form>

          <div className="flex gap-1.5">
            <button onClick={() => act('next_turn', { letter: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)] })} className="flex-1 py-1 rounded-lg bg-white border border-[#1f281a]/30 text-[11px] font-semibold hover:bg-[#f1fa9c]">
              Skip / New Letter
            </button>
            <button onClick={() => act('score', { playerId: currentPlayer?.id || String(currentUserId) })} className="px-2.5 py-1 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-[11px] font-semibold flex items-center gap-1">
              <Trophy className="w-3 h-3 text-[#f25c3b]" /> +1
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
