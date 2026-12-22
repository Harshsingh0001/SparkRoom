import React, { useState } from 'react';
import { X, BarChart2, Plus } from 'lucide-react';

export default function PollModal({ onCreatePoll, onClose }) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [isQuiz, setIsQuiz] = useState(false);
  const [correctIndex, setCorrectIndex] = useState(0);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanOpts = options.map((o) => o.trim()).filter(Boolean);
    if (!question.trim() || cleanOpts.length < 2) return;
    onCreatePoll({
      question: question.trim(),
      isQuiz,
      correctOptionIndex: isQuiz ? correctIndex : null,
      options: cleanOpts.map((text) => ({ text, votes: [] })),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl p-5 text-[#181b15] space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold flex items-center gap-2"><BarChart2 className="w-4 h-4 text-[#f25c3b]" /> Create Poll / Quiz</h3>
          <button onClick={onClose}><X className="w-4 h-4 text-[#6c7065]" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="text" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask a question..." className="w-full px-3.5 py-2 bg-white border border-[#1f281a]/40 rounded-xl text-sm" />
          <div className="space-y-2">
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                {isQuiz && <input type="radio" name="correct" checked={correctIndex === idx} onChange={() => setCorrectIndex(idx)} className="accent-[#f25c3b]" />}
                <input type="text" value={opt} onChange={(e) => setOptions((p) => p.map((v, i) => (i === idx ? e.target.value : v)))} placeholder={`Option ${idx + 1}`} className="flex-1 px-3 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs" />
              </div>
            ))}
            {options.length < 6 && <button type="button" onClick={() => setOptions((p) => [...p, ''])} className="text-xs font-semibold text-[#f25c3b] flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Add Option</button>}
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" checked={isQuiz} onChange={(e) => setIsQuiz(e.target.checked)} className="accent-[#f25c3b]" /> Quiz mode</label>
          <button type="submit" className="w-full py-2.5 bg-[#f25c3b] text-white rounded-xl text-sm font-semibold">Send Poll</button>
        </form>
      </div>
    </div>
  );
}
