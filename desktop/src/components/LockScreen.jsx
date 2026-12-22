import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import PulseLogo from './PulseLogo';

export default function LockScreen({ savedPin, onUnlock }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pin === savedPin) {
      setErr('');
      onUnlock();
    } else {
      setErr('Incorrect PIN passcode.');
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a] flex items-center justify-center p-6">
      <div className="w-full max-w-xs bg-[#fdfcf9] border-2 border-[#1f281a] rounded-3xl p-7 text-center shadow-2xl text-[#181b15]">
        <PulseLogo className="w-12 h-12 mx-auto mb-3 rounded-xl" />
        <div className="flex items-center justify-center gap-1.5 text-sm font-bold">
          <Lock className="w-4 h-4 text-[#f25c3b]" /> SparkRoom Locked
        </div>
        <p className="text-xs text-[#6c7065] mt-1 mb-5">Enter your PIN passcode to unlock</p>

        {err && <p className="text-xs text-rose-600 mb-3">{err}</p>}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            maxLength={6}
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            placeholder="••••"
            className="w-full text-center tracking-[0.5em] text-lg py-2.5 bg-[#f4f1ea] border-[1.5px] border-[#1f281a]/40 rounded-xl text-[#181b15] focus:outline-none focus:border-[#1f281a]"
          />
          <button type="submit" className="w-full py-2.5 bg-[#f25c3b] hover:bg-[#df4c2c] text-white rounded-xl text-sm font-semibold transition">
            Unlock
          </button>
        </form>
      </div>
    </div>
  );
}
