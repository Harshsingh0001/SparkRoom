import React from 'react';
import { Gamepad2 } from 'lucide-react';
import { chatAPI } from '../services/api';

export default function TicTacToeCard({ chatId, messageId, game }) {
  if (!game?.board) return null;

  const statusText = game.winner
    ? game.winner === 'draw'
      ? "It's a Draw!"
      : `Winner: ${game.winner}!`
    : `Turn: ${game.turn}`;

  return (
    <div className="p-3 rounded-xl bg-[#fdfcf9] border-[1.5px] border-[#1f281a]/40 space-y-2.5 min-w-[190px] text-[#181b15]">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="flex items-center gap-1.5 text-[#1f281a]">
          <Gamepad2 className="w-3.5 h-3.5 text-[#f25c3b]" /> Tic-Tac-Toe
        </span>
        <span className={game.winner ? 'text-[#f25c3b]' : 'text-[#6c7065]'}>{statusText}</span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {game.board.map((cell, idx) => (
          <button
            key={idx}
            type="button"
            disabled={Boolean(cell || game.winner)}
            onClick={() => chatAPI.playMove(chatId, messageId, idx).catch(() => {})}
            className="w-12 h-12 rounded-lg bg-[#f4f1ea] hover:bg-[#f1fa9c] border border-[#1f281a]/20 flex items-center justify-center text-lg font-extrabold transition disabled:cursor-default"
          >
            <span className={cell === 'X' ? 'text-[#1f281a]' : 'text-[#f25c3b]'}>{cell}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
