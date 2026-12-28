import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Music, Dices, Link2, UserPlus, Trophy, ArrowRight, Film, HelpCircle, PenTool, Hash, Eraser, Maximize2, X } from 'lucide-react';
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
  'Change your mood status to "ðŸ•º Dancing Queen" for 10 minutes!',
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
  'Rate everyoneâ€™s vibe in this chat with 1 emoji each!',
  'Rename your mood status to something ridiculous for 15 minutes!',
  'Send a tongue-twister voice note without messing up!',
];

const CHARADES = [
  { clue: 'ðŸ¦ðŸ‘‘ðŸŒ…', answer: 'The Lion King' },
  { clue: 'ðŸ•·ï¸ðŸ§‘ðŸ•¸ï¸', answer: 'Spider-Man' },
  { clue: 'ðŸš¢â„ï¸ðŸ’”', answer: 'Titanic' },
  { clue: 'ðŸ§™â€â™‚ï¸âš¡ðŸ¦‰', answer: 'Harry Potter' },
  { clue: 'ðŸ¦‡ðŸŒƒðŸƒ', answer: 'The Dark Knight' },
  { clue: 'ðŸ¤–ðŸŒðŸš€', answer: 'WALL-E' },
  { clue: 'â„ï¸ðŸ‘¸â›„', answer: 'Frozen' },
  { clue: 'ðŸ¦–ðŸŒ´ðŸš™', answer: 'Jurassic Park' },
  { clue: 'ðŸ ðŸ”ðŸŒŠ', answer: 'Finding Nemo' },
  { clue: 'ðŸ´â€â˜ ï¸âš“ðŸ¦œ', answer: 'Pirates of the Caribbean' },
  { clue: 'ðŸš€ðŸ‘¨ðŸ½â€ðŸš€ðŸª', answer: 'Interstellar' },
  { clue: 'ðŸ‘»ðŸš«ðŸ”«', answer: 'Ghostbusters' },
];

const TRIVIA = [
  { q: 'Which planet is known as the Red Planet?', a: 'Mars' },
  { q: 'What does HTTP stand for?', a: 'HyperText Transfer Protocol' },
  { q: 'Which animal is the largest mammal on Earth?', a: 'Blue Whale' },
  { q: 'In what year did the first iPhone launch?', a: '2007' },
  { q: 'Which gas do plants absorb from the atmosphere?', a: 'Carbon Dioxide' },
  { q: 'What is the capital of Japan?', a: 'Tokyo' },
  { q: 'Which programming language shares its name with a snake?', a: 'Python' },
  { q: 'How many continents are there on Earth?', a: '7' },
  { q: 'Which element has the chemical symbol Au?', a: 'Gold' },
  { q: 'What is the fastest land animal?', a: 'Cheetah' },
  { q: 'Which company created React?', a: 'Meta' },
  { q: 'What is the boiling point of water in Celsius?', a: '100' },
];

const PICTIONARY_WORDS = ['Laptop', 'Rocket', 'Coffee', 'Server', 'Database', 'Bug', 'Cloud', 'Keyboard', 'Pizza', 'Guitar', 'Castle', 'Bicycle'];

export default function PartyGameCard({ chatId, messageId, partyGame, currentUserId }) {
  const [wordInput, setWordInput] = useState('');
  const [guessInput, setGuessInput] = useState('');
  const [errorTip, setErrorTip] = useState('');
  const [customChoice, setCustomChoice] = useState('Truth');
  const [customPrompt, setCustomPrompt] = useState('');
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [turnSec, setTurnSec] = useState(25);
  const [penColor, setPenColor] = useState('#1f281a');
  const [penSize, setPenSize] = useState(3);
  const [picSec, setPicSec] = useState(60);
  const [picExpanded, setPicExpanded] = useState(false);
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

  useEffect(() => {
    setTurnSec(25);
    setPicSec(60);
    setErrorTip('');
  }, [partyGame?.round, partyGame?.currentTurnIdx]);

  useEffect(() => {
    if (!['word_chain', 'truth_dare', 'pictionary'].includes(partyGame?.kind)) return;
    const iv = setInterval(() => {
      setTurnSec((s) => (s > 0 ? s - 1 : 0));
      setPicSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(iv);
  }, [partyGame?.kind]);

  const submitWordOrSong = (e) => {
    e.preventDefault();
    const clean = wordInput.trim();
    if (!clean) return;
    const required = (partyGame.letter || 'A').toUpperCase();
    const firstChar = clean.replace(/[^a-zA-Z]/g, '').slice(0, 1).toUpperCase();
    if (firstChar && firstChar !== required) {
      setErrorTip(`Must start with "${required}"!`);
      return;
    }
    if ((partyGame.usedWords || []).includes(clean.toLowerCase())) {
      setErrorTip('Already used! Try another.');
      return;
    }
    setErrorTip('');
    const lastChar = clean.replace(/[^a-zA-Z]/g, '').slice(-1).toUpperCase() || 'A';
    act('next_turn', { word: clean, letter: lastChar });
    act('score', { playerId: currentPlayer?.id || String(currentUserId), delta: 1 });
    setWordInput('');
  };

  return (
    <div
      className={`rounded-2xl bg-[#fdfcf9] border-[1.5px] border-[#1f281a] space-y-3 text-[#181b15] transition-all ${
        picExpanded
          ? 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-2xl p-5 shadow-2xl ring-4 ring-black/20'
          : 'p-3.5 min-w-[260px] max-w-[340px]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold flex items-center gap-1.5">
          {partyGame.kind === 'truth_dare' && <><Dices className="w-4 h-4 text-[#f25c3b]" /> Truth &amp; Dare</>}
          {partyGame.kind === 'word_chain' && <><Link2 className="w-4 h-4 text-[#f25c3b]" /> Word Chain</>}
          {partyGame.kind === 'emoji_charades' && <><Film className="w-4 h-4 text-[#f25c3b]" /> Emoji Charades</>}
          {partyGame.kind === 'trivia' && <><HelpCircle className="w-4 h-4 text-[#f25c3b]" /> Rapid Trivia</>}
          {partyGame.kind === 'pictionary' && <><PenTool className="w-4 h-4 text-[#f25c3b]" /> Pictionary Board</>}
          {partyGame.kind === 'bingo' && <><Hash className="w-4 h-4 text-[#f25c3b]" /> Channel Bingo</>}
        </span>
        <span className="px-2 py-0.5 rounded-full bg-[#f1fa9c] border border-[#1f281a] text-[10px] font-bold">
          {players.length} Players Â· R{partyGame.round || 1}
        </span>
      </div>

      {partyGame.lastWinner && (
        <div className="px-2.5 py-1.5 rounded-xl bg-emerald-100 border border-emerald-500 text-emerald-900 text-[11px] font-bold text-center">
          {partyGame.lastWinner}
        </div>
      )}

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

      {/* Truth & Dare Body with Rolling Truth/Dare Wheel */}
      {partyGame.kind === 'truth_dare' && (() => {
        const wheelSlices = ['Truth', 'Dare', 'Truth', 'Dare', 'Truth', 'Dare'];
        const sliceDeg = 360 / wheelSlices.length;
        const gradStops = wheelSlices
          .map((s, idx) => `${s === 'Truth' ? '#f1fa9c' : '#f25c3b'} ${idx * sliceDeg}deg ${(idx + 1) * sliceDeg}deg`)
          .join(', ');

        const handleSpinWheel = () => {
          if (spinning) return;
          setSpinning(true);
          const sliceIdx = Math.floor(Math.random() * wheelSlices.length);
          const targetCenter = sliceIdx * sliceDeg + sliceDeg / 2;
          const extraTurns = 360 * 5;
          const nextAngle = wheelAngle - (wheelAngle % 360) + extraTurns + (360 - targetCenter);
          setWheelAngle(nextAngle);
          setTimeout(() => {
            const choice = wheelSlices[sliceIdx];
            const pool = choice === 'Truth' ? TRUTHS : DARES;
            const prompt = pool[Math.floor(Math.random() * pool.length)];
            act('spin', { targetIdx: partyGame.currentTurnIdx || 0, choice, prompt });
            setSpinning(false);
          }, 2100);
        };

        return (
        <div className="space-y-2.5">
          {/* Rolling Truth or Dare Wheel */}
          <div className="flex flex-col items-center py-1">
            <div className="text-[#1f281a] text-xs font-black leading-none mb-0.5">â–¼</div>
            <div
              className="relative w-32 h-32 rounded-full border-[3px] border-[#1f281a] shadow-md flex items-center justify-center overflow-hidden"
              style={{
                background: `conic-gradient(${gradStops})`,
                transform: `rotate(${wheelAngle}deg)`,
                transition: spinning ? 'transform 2.1s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none',
              }}
            >
              {wheelSlices.map((label, idx) => {
                const rot = idx * sliceDeg + sliceDeg / 2;
                return (
                  <span
                    key={idx}
                    style={{ transform: `rotate(${rot}deg) translateY(-40px)` }}
                    className={`absolute text-[8.5px] font-black uppercase tracking-wider px-1 rounded ${
                      label === 'Truth' ? 'text-[#181b15]' : 'text-white'
                    }`}
                  >
                    {label}
                  </span>
                );
              })}
              <button
                type="button"
                onClick={handleSpinWheel}
                disabled={spinning}
                className="relative z-10 w-10 h-10 rounded-full bg-[#1f281a] text-[#f1fa9c] text-[9px] font-black border-2 border-white shadow flex items-center justify-center hover:scale-105"
              >
                {spinning ? '...' : 'SPIN'}
              </button>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] text-[#6c7065] uppercase font-bold">Current Turn Â· <span className={turnSec <= 5 ? 'text-rose-600' : 'text-[#f25c3b]'}>{turnSec}s</span></div>
                <div className="font-bold text-sm mt-0.5">{currentPlayer?.name || 'Anyone'}</div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => act('score', { playerId: currentPlayer?.id || String(currentUserId), delta: -1 })}
                  className="px-2 py-1 rounded-lg bg-rose-100 border border-rose-300 text-rose-700 text-[10px] font-bold"
                  title="Chicken Out (-1)"
                >
                  Skip -1
                </button>
                <button
                  type="button"
                  onClick={() => act('spin', { targetIdx: players.length > 0 ? Math.floor(Math.random() * players.length) : 0 })}
                  className="px-2 py-1 rounded-lg bg-white border border-[#1f281a]/25 hover:bg-[#f1fa9c] text-[10px] font-bold"
                >
                  Next Person
                </button>
              </div>
            </div>
            {partyGame.prompt && (
              <div className="mt-2 p-2 rounded-lg bg-white border border-[#1f281a]/20">
                <span className="text-[10px] font-bold uppercase text-[#f25c3b]">{partyGame.choice}: </span>
                <span>{partyGame.prompt}</span>
              </div>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <button onClick={handleSpinWheel} disabled={spinning} className="py-1.5 rounded-lg bg-[#1f281a] text-white text-[11px] font-semibold flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3" /> {spinning ? 'Spinning' : 'Spin T/D'}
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

      {/* Pictionary / Skribbl-style Live Whiteboard */}
      {partyGame.kind === 'pictionary' && (() => {
        const word = PICTIONARY_WORDS[(partyGame.round || 1) % PICTIONARY_WORDS.length];
        const isDrawer = !currentPlayer || currentPlayer.id === String(currentUserId);
        // Skribbl-style missing letter hint: reveals 1st letter at <=45s and last letter at <=20s
        const maskedWord = word
          .split('')
          .map((ch, idx) => {
            if (ch === ' ') return '  ';
            if (idx === 0 && picSec <= 45) return ch.toUpperCase();
            if (idx === word.length - 1 && picSec <= 20) return ch.toUpperCase();
            if (idx === Math.floor(word.length / 2) && picSec <= 10) return ch.toUpperCase();
            return '_';
          })
          .join(' ');

        const getPos = (e) => {
          const rect = canvasRef.current.getBoundingClientRect();
          return { x: ((e.clientX - rect.left) / rect.width) * 280, y: ((e.clientY - rect.top) / rect.height) * 160 };
        };
        const syncCanvas = () => {
          if (canvasRef.current) act('draw', { drawingDataUrl: canvasRef.current.toDataURL('image/png') });
        };
        const submitPicGuess = (e) => {
          e.preventDefault();
          const raw = guessInput.trim();
          const g = raw.toLowerCase();
          if (!g) return;
          setGuessInput('');
          if (g === word.toLowerCase()) {
            setErrorTip('');
            const pts = picSec >= 40 ? 3 : picSec >= 20 ? 2 : 1;
            act('guess_win', { points: pts, drawerId: currentPlayer?.id, banner: `ðŸŽ¨ Guessed "${word}" (+${pts} pts)!` });
          } else {
            act('guess_log', { word: raw });
          }
        };
        return (
          <div className="space-y-2">
            {/* Skribbl Top Word Hint Bar */}
            <div className="px-3 py-2 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/25 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[9.5px] font-bold uppercase text-[#6c7065]">
                  {isDrawer ? 'Your Secret Word' : `Guess the Word (${word.length} letters)`}
                </div>
                <div className="font-mono font-black text-sm tracking-widest text-[#181b15]">
                  {isDrawer ? word.toUpperCase() : maskedWord}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className={`px-2 py-1 rounded-lg font-mono text-xs font-black border ${picSec <= 10 ? 'bg-rose-100 border-rose-400 text-rose-700' : 'bg-[#f1fa9c] border-[#1f281a] text-[#181b15]'}`}>
                  {picSec}s
                </div>
                <button
                  type="button"
                  onClick={() => setPicExpanded((v) => !v)}
                  className="p-1.5 rounded-lg bg-white border border-[#1f281a]/25 hover:bg-[#f1fa9c]"
                  title={picExpanded ? 'Shrink Board' : 'Larger Drawing Board'}
                >
                  {picExpanded ? <X className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {isDrawer && (
              <div className="flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1">
                  {['#1f281a', '#f25c3b', '#2563eb', '#16a34a', '#eab308', '#9333ea'].map((c) => (
                    <button key={c} type="button" onClick={() => setPenColor(c)} className={`w-4 h-4 rounded-full border ${penColor === c ? 'ring-2 ring-[#f1fa9c]' : ''}`} style={{ backgroundColor: c }} />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {[{ s: 2, l: 'S' }, { s: 4, l: 'M' }, { s: 7, l: 'L' }].map((b) => (
                    <button key={b.l} type="button" onClick={() => setPenSize(b.s)} className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${penSize === b.s ? 'bg-[#1f281a] text-[#f1fa9c]' : 'bg-white border-[#1f281a]/25'}`}>{b.l}</button>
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
            )}

            <canvas
              ref={canvasRef}
              width={280}
              height={160}
              onMouseDown={(e) => {
                if (!isDrawer) return;
                drawingRef.current = true;
                const ctx = canvasRef.current.getContext('2d');
                const p = getPos(e);
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
              }}
              onMouseMove={(e) => {
                if (!isDrawer || !drawingRef.current) return;
                const ctx = canvasRef.current.getContext('2d');
                const p = getPos(e);
                ctx.strokeStyle = penColor;
                ctx.lineWidth = penSize;
                ctx.lineCap = 'round';
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
              }}
              onMouseUp={() => { if (isDrawer && drawingRef.current) { drawingRef.current = false; syncCanvas(); } }}
              onMouseLeave={() => { if (isDrawer && drawingRef.current) { drawingRef.current = false; syncCanvas(); } }}
              className={`w-full ${picExpanded ? 'h-80' : 'h-40'} rounded-xl bg-white border-[1.5px] border-[#1f281a]/40 ${isDrawer ? 'cursor-crosshair' : 'cursor-default'}`}
            />

            {(partyGame.guesses || []).length > 0 && (
              <div className="px-2.5 py-1.5 rounded-xl bg-[#f4f1ea] text-[10.5px] space-y-0.5 max-h-16 overflow-y-auto">
                {partyGame.guesses.map((g, idx) => (
                  <div key={idx} className="truncate"><strong>{g.name}:</strong> {g.text}</div>
                ))}
              </div>
            )}

            {!isDrawer && (
              <form onSubmit={submitPicGuess} className="flex gap-1.5">
                <input value={guessInput} onChange={(e) => setGuessInput(e.target.value)} placeholder="Type your guess..." className="flex-1 px-2.5 py-1.5 bg-[#f4f1ea] border border-[#1f281a]/30 rounded-lg text-xs focus:outline-none" />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#f25c3b] text-white text-xs font-bold">Guess</button>
              </form>
            )}
            <div className="flex gap-1.5">
              <button onClick={() => { setRevealed(false); act('next_turn', {}); }} className="flex-1 py-1 rounded-lg bg-[#1f281a] text-white text-[11px] font-semibold">
                Skip / Next Drawer
              </button>
            </div>
          </div>
        );
      })()}

      {/* Channel Bingo (10-15+ Players) */}
      {partyGame.kind === 'bingo' && (() => {
        const called = partyGame.calledNumbers || [];
        const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
        const hasBingo = lines.some((ln) => ln.every((i) => called.includes(bingoCard[i])));
        return (
          <div className="space-y-2">
            <div className="p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase text-[#6c7065]">Last Number</div>
                <div className="text-xl font-black text-[#f25c3b]">{partyGame.lastNumber || 'â€”'}</div>
              </div>
              <div className="flex items-center gap-1.5">
                {hasBingo && (
                  <button onClick={() => act('guess_win', { points: 5, banner: 'ðŸŽ‰ BINGO! Winner (+5 pts)!' })} className="px-3 py-1.5 rounded-xl bg-[#f25c3b] text-white text-xs font-black animate-bounce">
                    BINGO! (+5)
                  </button>
                )}
                <button onClick={() => act('draw_number')} className="px-3 py-1.5 rounded-xl bg-[#1f281a] text-white text-xs font-semibold">
                  Draw Number
                </button>
              </div>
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
        const correct = (partyGame.kind === 'emoji_charades' ? item.answer : item.a).toLowerCase();
        const submitGuess = (e) => {
          e.preventDefault();
          const g = guessInput.trim().toLowerCase();
          if (!g) return;
          if (g === correct || (g.length >= 4 && correct.includes(g))) {
            setErrorTip('');
            setGuessInput('');
            setRevealed(false);
            act('guess_win', { points: 1, banner: `ðŸ† Correct! "${partyGame.kind === 'emoji_charades' ? item.answer : item.a}" (+1)` });
          } else {
            setErrorTip('Wrong guess â€” try again!');
          }
        };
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
            <form onSubmit={submitGuess} className="flex gap-1.5">
              <input value={guessInput} onChange={(e) => setGuessInput(e.target.value)} placeholder="Type your answer..." className="flex-1 px-2.5 py-1.5 bg-[#f4f1ea] border border-[#1f281a]/30 rounded-lg text-xs focus:outline-none" />
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#f25c3b] text-white text-xs font-bold">Submit</button>
            </form>
            {errorTip && <div className="text-[10.5px] font-semibold text-rose-600">{errorTip}</div>}
            <div className="flex gap-1.5">
              <button onClick={() => setRevealed((v) => !v)} className="flex-1 py-1.5 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-[11px] font-semibold">
                {revealed ? 'Hide Answer' : 'Give Up / Reveal'}
              </button>
              <button onClick={() => { setRevealed(false); setErrorTip(''); act('next_turn', {}); }} className="flex-1 py-1.5 rounded-lg bg-[#1f281a] text-white text-[11px] font-semibold">
                Skip Round
              </button>
            </div>
          </div>
        );
      })()}

      {/* Word Chain Body */}
      {partyGame.kind === 'word_chain' && (
        <div className="space-y-2">
          <div className="p-2.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/20 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-[#6c7065] uppercase font-bold">
                Word Starting With Â· <span className={turnSec <= 5 ? 'text-rose-600' : 'text-[#f25c3b]'}>{turnSec}s</span>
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
              placeholder="Type a word..."
              className="flex-1 px-2.5 py-1.5 bg-[#f4f1ea] border border-[#1f281a]/30 rounded-lg text-xs focus:outline-none"
            />
            <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-[#f25c3b] text-white text-xs font-semibold flex items-center gap-1">
              Go <ArrowRight className="w-3 h-3" />
            </button>
          </form>
          {errorTip && <div className="text-[10.5px] font-semibold text-rose-600">{errorTip}</div>}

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
