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
    <div className="absolute inset-0 z-30 bg-[#080312]/72 flex items-center justify-center p-4">
      <div className="w-full bg-[#100822]/90 border border-orange-500/40 rounded-3xl p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_rgba(0,0,0,0.65)] flex flex-col gap-4">
        <div className="text-center">
          <div className="font-display text-xs font-bold italic tracking-widest text-orange-400 mb-0.5">
            NOMI.IO
          </div>
          {summary.isNewBestScore && (
            <div className="text-xs font-display font-bold tracking-widest text-amber-300 mb-1">
              NEW BEST SCORE
            </div>
          )}
          <h2 className="font-display text-3xl font-bold text-white tracking-wide">RUN ENDED</h2>
          <p className="text-xs text-slate-300/80 mt-0.5">
            Banked Cores:{' '}
            <span className="font-mono-num text-cyan-300 font-bold">{bankedCores.toLocaleString()}</span>
          </p>
        </div>

        {/* Real Run Stats */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-[#180d30]/78 border border-white/12 rounded-2xl p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="text-[11px] text-slate-300/75">Final Score</div>
            <div className="font-mono-num text-xl font-bold text-white">
              {summary.score.toLocaleString()}
            </div>
          </div>
          <div className="bg-[#180d30]/78 border border-white/12 rounded-2xl p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="text-[11px] text-slate-300/75">Distance</div>
            <div className="font-mono-num text-xl font-bold text-orange-300">{summary.distance}m</div>
          </div>
          <div className="bg-[#180d30]/78 border border-white/12 rounded-2xl p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="text-[11px] text-slate-300/75">Cores Earned</div>
            <div className="font-mono-num text-xl font-bold text-cyan-300 flex items-center gap-1">
              <Zap className="w-4 h-4 text-cyan-400" />+{summary.coresEarned}
            </div>
          </div>
          <div className="bg-[#180d30]/78 border border-white/12 rounded-2xl p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="text-[11px] text-slate-300/75 flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-400" /> Best Score
            </div>
            <div className="font-mono-num text-xl font-bold text-amber-300">
              {bestScore.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-slate-300/80 font-mono-num">
          Kills: {summary.kills} · Max Combo: x{summary.maxCombo} · Titans: {summary.bossesDefeated}
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="w-full h-13 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 border border-orange-300/60 text-slate-950 font-display text-lg font-bold flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_24px_rgba(249,115,22,0.4)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            INSTANT RESTART
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenUpgrades}
              className="min-h-[44px] rounded-2xl bg-[#180d30]/82 border border-cyan-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] hover:border-cyan-300 text-white text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4 text-cyan-400" />
              Upgrades
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="min-h-[44px] rounded-2xl bg-[#180d30]/82 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] hover:border-white/35 text-white text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer"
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
