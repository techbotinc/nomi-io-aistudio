import { Home, RotateCcw, ShieldAlert, Trophy, Zap } from 'lucide-react';
import { RunSummary } from '../types/game';

interface GameOverModalProps {
  summary: RunSummary;
  bestScore: number;
  bankedCores: number;
  onRestart: () => void;
  onMainMenu: () => void;
  onOpenUpgrades: () => void;
}

export function GameOverModal({
  summary,
  bestScore,
  bankedCores,
  onRestart,
  onMainMenu,
  onOpenUpgrades,
}: GameOverModalProps) {
  return (
    <div className="absolute inset-0 z-30 bg-black/78 flex items-center justify-center p-4">
      <div className="w-full bg-[#130c24] border border-orange-500/35 rounded-2xl p-5 flex flex-col gap-4">
        <div className="text-center">
          {summary.isNewBestScore && (
            <div className="text-xs font-display font-bold tracking-widest text-amber-400 mb-1">
              NEW BEST SCORE
            </div>
          )}
          <h2 className="font-display text-3xl font-bold text-white tracking-wide">RUN ENDED</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Total Banked Cores:{' '}
            <span className="font-mono-num text-cyan-300 font-bold">{bankedCores.toLocaleString()}</span>
          </p>
        </div>

        {/* Real Run Stats */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-[#1b1232] border border-white/10 rounded-xl p-3">
            <div className="text-[11px] text-slate-400">Final Score</div>
            <div className="font-mono-num text-xl font-bold text-white">
              {summary.score.toLocaleString()}
            </div>
          </div>
          <div className="bg-[#1b1232] border border-white/10 rounded-xl p-3">
            <div className="text-[11px] text-slate-400">Distance</div>
            <div className="font-mono-num text-xl font-bold text-orange-300">{summary.distance}m</div>
          </div>
          <div className="bg-[#1b1232] border border-white/10 rounded-xl p-3">
            <div className="text-[11px] text-slate-400">Cores Earned</div>
            <div className="font-mono-num text-xl font-bold text-cyan-300 flex items-center gap-1">
              <Zap className="w-4 h-4 text-cyan-400" />+{summary.coresEarned}
            </div>
          </div>
          <div className="bg-[#1b1232] border border-white/10 rounded-xl p-3">
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-400" /> Best Score
            </div>
            <div className="font-mono-num text-xl font-bold text-amber-300">
              {bestScore.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400 font-mono-num">
          Kills: {summary.kills} · Max Combo: x{summary.maxCombo} · Titans Defeated: {summary.bossesDefeated}
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="w-full h-13 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-display text-lg font-bold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            INSTANT RESTART
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenUpgrades}
              className="min-h-[44px] rounded-xl bg-[#1b1232] border border-cyan-400/35 hover:border-cyan-400 text-white text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4 text-cyan-400" />
              Upgrades
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="min-h-[44px] rounded-xl bg-[#1b1232] border border-white/15 hover:border-white/35 text-white text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer"
            >
              <Home className="w-4 h-4 text-slate-300" />
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
