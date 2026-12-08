import {
  Crosshair,
  Play,
  ShieldAlert,
  Shirt,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { MISSION_CONFIGS, getMissionProgress } from '../state/progression';
import { ModalView, PlayerProgression } from '../types/game';

interface MainMenuProps {
  progression: PlayerProgression;
  onPlay: () => void;
  onOpenModal: (modal: ModalView) => void;
  onToggleMute: () => void;
}

export function MainMenu({ progression, onPlay, onOpenModal, onToggleMute }: MainMenuProps) {
  const claimableCount = MISSION_CONFIGS.filter(
    (m) => !progression.claimedMissions.includes(m.id) && getMissionProgress(progression, m) >= m.target
  ).length;

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-5 pointer-events-none">
      {/* Top Bar: Best Score, Banked Cores, Mute */}
      <div className="flex items-start justify-between gap-2 pointer-events-auto">
        <div className="bg-[#120b24]/90 border border-white/15 rounded-xl px-3 py-2 flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-[10px] text-slate-400 leading-none">Best Score</div>
              <div className="font-mono-num text-sm font-bold text-white leading-tight">
                {progression.bestScore.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="h-6 w-px bg-white/15" />
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <div className="text-[10px] text-slate-400 leading-none">Banked Cores</div>
              <div className="font-mono-num text-sm font-bold text-cyan-300 leading-tight">
                {progression.cores.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={progression.muted ? 'Unmute audio' : 'Mute audio'}
          className="min-w-[44px] min-h-[44px] bg-[#120b24]/90 border border-white/15 rounded-xl flex items-center justify-center text-slate-200 hover:text-white hover:border-orange-400/50 active:scale-95 transition"
        >
          {progression.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Title Section */}
      <div className="flex flex-col items-center text-center mt-2">
        <h1 className="font-display text-5xl sm:text-6xl font-bold italic tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-300 via-orange-500 to-rose-600 drop-shadow-[0_4px_18px_rgba(249,115,22,0.55)]">
          NOMI.IO
        </h1>
        <p className="mt-1 text-xs sm:text-sm font-medium text-orange-100/90 tracking-wide">
          Skyline Parkour Shooter · Best Run{' '}
          <span className="font-mono-num text-cyan-300 font-bold">{progression.bestDistance}m</span>
        </p>
      </div>

      {/* Bottom Action Zone (Thumb-Ergonomic) */}
      <div className="flex flex-col gap-2.5 pointer-events-auto pb-1">
        <button
          type="button"
          onClick={onPlay}
          className="w-full h-14 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-slate-950 font-display text-xl font-bold tracking-wide flex items-center justify-center gap-2.5 shadow-[0_8px_28px_rgba(249,115,22,0.45)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
        >
          <Play className="w-6 h-6 fill-slate-950" />
          PLAY RUN
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onOpenModal('upgrades')}
            className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#140d28]/92 border border-cyan-400/35 hover:border-cyan-400 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Upgrades</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('armory')}
            className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#140d28]/92 border border-white/15 hover:border-orange-400/60 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
          >
            <Crosshair className="w-4 h-4 text-orange-400 shrink-0" />
            <span>Armory</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('skins')}
            className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#140d28]/92 border border-white/15 hover:border-teal-400/60 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
          >
            <Shirt className="w-4 h-4 text-teal-400 shrink-0" />
            <span>Skins</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('missions')}
            className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#140d28]/92 border border-white/15 hover:border-amber-400/60 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
          >
            <Target className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Missions</span>
            {claimableCount > 0 && (
              <span className="font-mono-num text-xs font-bold text-amber-300">({claimableCount})</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
