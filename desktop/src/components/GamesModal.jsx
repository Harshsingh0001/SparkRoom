import React, { useState } from 'react';
import { X, Gamepad2, Dices, Music, Link2, Users, Plus, Film, HelpCircle, PenTool, Hash } from 'lucide-react';
import { chatAPI } from '../services/api';

const GAMES = [
  { id: 'tictactoe', name: 'Tic-Tac-Toe', desc: 'Classic 2-player X vs O', icon: Gamepad2, size: '2 Players' },
  { id: 'truth_dare', name: 'Truth & Dare', desc: 'Spin & challenge 2–15+ players', icon: Dices, size: '2–15+ Players' },
  { id: 'antakshree', name: 'Antakshree Singing', desc: 'Musical letter chain for groups', icon: Music, size: '2–15+ Players' },
  { id: 'word_chain', name: 'Word Chain', desc: 'Fast multiplayer word battle', icon: Link2, size: '2–15+ Players' },
  { id: 'emoji_charades', name: 'Emoji Charades', desc: 'Guess movies from emoji clues', icon: Film, size: '2–15+ Players' },
  { id: 'trivia', name: 'Rapid Trivia Quiz', desc: 'Fast team Q&A with scoreboard', icon: HelpCircle, size: '2–15+ Players' },
  { id: 'pictionary', name: 'Pictionary Board', desc: 'Live shared drawing canvas', icon: PenTool, size: '2–15+ Players' },
  { id: 'bingo', name: 'Channel Bingo', desc: 'Live number draw for big groups', icon: Hash, size: '10–15+ Players' },
];

export default function GamesModal({
  user, chats = [], friends = [], initialGame = 'truth_dare',
  onLaunched, onRefreshData, onClose,
}) {
  const [gameKind, setGameKind] = useState(initialGame || 'truth_dare');
  const [playerScale, setPlayerScale] = useState('4-5'); // '2' | '4-5' | '10-15+'
  const [mode, setMode] = useState('existing'); // 'existing' | 'new_team'
  const [selectedChatId, setSelectedChatId] = useState(chats[0]?._id || '');
  const [teamName, setTeamName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [launching, setLaunching] = useState(false);

  const toggleMember = (id) => {
    setSelectedMembers((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const getChatLabel = (c) => {
    if (c.isSelfNotes) return 'My Notes';
    if (c.isChannel) return `📢 ${c.name} (Channel)`;
    if (c.isGroup) return `👥 ${c.name} (${c.participants?.length || 0} members)`;
    const other = c.participants?.find((p) => String(p._id) !== String(user.id));
    return `💬 ${other?.displayName || 'Direct Chat'}`;
  };

  const handleLaunch = async () => {
    try {
      setLaunching(true);
      let targetChatId = selectedChatId;
      let targetChat = chats.find((c) => c._id === targetChatId);

      if (mode === 'new_team') {
        const res = await chatAPI.createGroup(teamName.trim() || 'Game Squad', selectedMembers, false, `${gameKind} squad (${playerScale} players)`);
        targetChat = res.data?.chat;
        targetChatId = targetChat?._id;
        await onRefreshData?.();
      }

      if (!targetChatId) return;

      if (gameKind === 'tictactoe') {
        await chatAPI.sendMessage(targetChatId, '', null, [], {
          game: { kind: 'tictactoe', board: Array(9).fill(''), turn: 'X', winner: null, playerX: user.id },
        });
      } else {
        const participants = (targetChat?.participants || []).map((p) => ({
          id: String(p._id || p),
          name: p.displayName || 'Player',
        }));
        const players = participants.length > 0 ? participants : [{ id: user.id, name: user.displayName }];
        await chatAPI.sendMessage(targetChatId, '', null, [], {
          partyGame: {
            kind: gameKind,
            scale: playerScale,
            players,
            currentTurnIdx: 0,
            letter: 'S',
            round: 1,
            scores: {},
          },
        });
      }

      onLaunched(targetChatId);
      onClose();
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1f281a]/20">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Gamepad2 className="w-4 h-4 text-[#f25c3b]" /> Launch Multiplayer Game
          </h2>
          <button onClick={onClose} className="text-[#6c7065] hover:text-[#181b15]"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-4">
          {/* Pick Game */}
          <div className="grid grid-cols-2 gap-2.5">
            {GAMES.map((g) => {
              const Icon = g.icon;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGameKind(g.id)}
                  className={`p-3 rounded-xl border text-left transition ${
                    gameKind === g.id ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/25 hover:bg-[#f1fa9c]/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <Icon className="w-4 h-4 text-[#f25c3b]" />
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#1f281a]/25">{g.size}</span>
                  </div>
                  <div className="text-xs font-bold">{g.name}</div>
                  <div className="text-[11px] text-[#6c7065]">{g.desc}</div>
                </button>
              );
            })}
          </div>

          {/* Player Scale */}
          <div>
            <div className="text-xs font-bold mb-1.5">Player Mode</div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: '2', label: '2 Players' },
                { id: '4-5', label: '4–5 Players' },
                { id: '10-15+', label: '10–15+ (Group/Channel)' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setPlayerScale(s.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition ${
                    playerScale === s.id ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-white border-[#1f281a]/25'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Choose Existing Group/Channel/Chat OR Create Team */}
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('existing')}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                  mode === 'existing' ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/25'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Existing Chat / Group / Channel
              </button>
              <button
                type="button"
                onClick={() => setMode('new_team')}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                  mode === 'new_team' ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-[#f4f1ea] border-[#1f281a]/25'
                }`}
              >
                <Plus className="w-3.5 h-3.5" /> Create New Game Team
              </button>
            </div>

            {mode === 'existing' ? (
              <select
                value={selectedChatId}
                onChange={(e) => setSelectedChatId(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#f4f1ea] border border-[#1f281a]/30 rounded-xl text-xs font-medium focus:outline-none"
              >
                {chats.map((c) => (
                  <option key={c._id} value={c._id}>{getChatLabel(c)}</option>
                ))}
              </select>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#f4f1ea] border border-[#1f281a]/25 space-y-2.5">
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Team / Group Name (e.g., Friday Antakshree Squad)"
                  className="w-full px-3 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none"
                />
                <div className="text-[11px] font-semibold text-[#6c7065]">Select Players ({selectedMembers.length} selected):</div>
                <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
                  {friends.map((f) => (
                    <label key={f.id} className="flex items-center gap-2 p-2 rounded-lg bg-white border border-[#1f281a]/20 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(f.id)}
                        onChange={() => toggleMember(f.id)}
                        className="accent-[#f25c3b]"
                      />
                      <span className="truncate">{f.displayName}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleLaunch}
            disabled={launching}
            className="w-full py-2.5 bg-[#f25c3b] hover:bg-[#df4c2c] text-white font-semibold rounded-xl text-sm transition"
          >
            {launching ? 'Launching...' : 'Start Game in Chat'}
          </button>
        </div>
      </div>
    </div>
  );
}
