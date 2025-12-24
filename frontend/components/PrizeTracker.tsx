import React, { useState, useEffect } from 'react';
import { Trophy, Plus, Gift, X } from 'lucide-react';
import { Button } from './Button';
import { useToast } from '../context/ToastContext';

interface Prize {
  id: string;
  winnerName: string;
  prize: string;
  gamePin: string;
  date: number;
}

export const PrizeTracker: React.FC = () => {
  const { showToast } = useToast();
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPrize, setNewPrize] = useState({ winnerName: '', prize: '' });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('singo_prizes');
      if (saved) {
        try {
          setPrizes(JSON.parse(saved));
        } catch {
          // Ignore parse errors
        }
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && prizes.length > 0) {
      localStorage.setItem('singo_prizes', JSON.stringify(prizes));
    }
  }, [prizes]);

  const handleAddPrize = () => {
    if (!newPrize.winnerName.trim() || !newPrize.prize.trim()) {
      showToast('Please fill in both winner name and prize.', 'warning');
      return;
    }

    const prize: Prize = {
      id: Math.random().toString(36).substr(2, 9),
      winnerName: newPrize.winnerName.trim(),
      prize: newPrize.prize.trim(),
      gamePin: 'CURRENT', // Could be enhanced to track actual game PIN
      date: Date.now(),
    };

    setPrizes((prev) => [prize, ...prev]);
    setNewPrize({ winnerName: '', prize: '' });
    setShowAddForm(false);
    showToast('Prize recorded!', 'success');
  };

  const handleDeletePrize = (id: string) => {
    setPrizes((prev) => prev.filter((p) => p.id !== id));
    showToast('Prize removed.', 'info');
  };

  const totalPrizesValue = prizes.length; // Could be enhanced with actual prize values

  return (
    <div className="bg-zinc-900 rounded-2xl p-6 border border-zinc-800">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Trophy className="w-6 h-6 text-yellow-500" />
          <h3 className="text-xl font-black text-white">Prize Tracker</h3>
        </div>
        <Button
          size="sm"
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Prize
        </Button>
      </div>

      {showAddForm && (
        <div className="bg-zinc-950 rounded-xl p-4 mb-4 border border-zinc-800">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            <input
              type="text"
              placeholder="Winner Name"
              value={newPrize.winnerName}
              onChange={(e) => setNewPrize({ ...newPrize, winnerName: e.target.value })}
              className="bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2 text-white placeholder-zinc-500 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
            />
            <input
              type="text"
              placeholder="Prize (e.g., $20 Gift Card)"
              value={newPrize.prize}
              onChange={(e) => setNewPrize({ ...newPrize, prize: e.target.value })}
              className="bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2 text-white placeholder-zinc-500 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleAddPrize} className="flex-1">
              Save Prize
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowAddForm(false);
                setNewPrize({ winnerName: '', prize: '' });
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      <div className="mb-4 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-yellow-500" />
            <p className="text-zinc-400 text-sm font-bold">Total Prizes Awarded</p>
          </div>
          <p className="text-2xl font-black text-yellow-500">{totalPrizesValue}</p>
        </div>
      </div>

      <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
        {prizes.length === 0 ? (
          <div className="text-center py-8 text-zinc-600">
            <Trophy className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No prizes recorded yet</p>
            <p className="text-xs mt-1">Add prizes as you award them to winners</p>
          </div>
        ) : (
          prizes.map((prize) => (
            <div
              key={prize.id}
              className="bg-zinc-950 rounded-xl p-4 border border-zinc-800 flex items-center justify-between group hover:bg-zinc-900 transition-all"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Trophy className="w-4 h-4 text-yellow-500 shrink-0" />
                  <p className="font-black text-white truncate">{prize.winnerName}</p>
                </div>
                <p className="text-sm text-zinc-400 truncate">{prize.prize}</p>
                <p className="text-xs text-zinc-600 mt-1">
                  {new Date(prize.date).toLocaleDateString()} • Game: {prize.gamePin}
                </p>
              </div>
              <button
                onClick={() => handleDeletePrize(prize.id)}
                className="ml-3 p-2 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                title="Remove prize"
              >
                <X className="w-4 h-4 text-red-500" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
