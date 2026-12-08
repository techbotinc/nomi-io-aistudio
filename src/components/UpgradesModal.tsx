import { Shield, Wind, X, Zap, ArrowUpCircle } from 'lucide-react';
import { UPGRADE_CONFIGS, getUpgradeCost } from '../state/progression';
import { PlayerProgression, UpgradeId } from '../types/game';

interface UpgradesModalProps {
  progression: PlayerProgression;
  onBuy: (id: UpgradeId) => void;
  onClose: () => void;
}

const UPGRADE_ICONS: Record<UpgradeId, typeof Zap> = {
  dashCooldown: Wind,
  doubleJump: ArrowUpCircle,
  coreMagnet: Zap,
  shieldRevive: Shield,
};

export function UpgradesModal({ progression, onBuy, onClose }: UpgradesModalProps) {
  return (
    <div className="absolute inset-0 z-30 bg-black/75 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-h-[90%] bg-[#130c24] border border-white/15 rounded-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Upgrades</h2>
            <p className="text-xs text-slate-400">Permanent cybernetic boosts</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold text-cyan-300">
              <Zap className="w-4 h-4 text-cyan-400" />
              {progression.cores.toLocaleString()}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close upgrades"
              className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3.5 overflow-y-auto custom-scroll flex flex-col gap-3">
          {UPGRADE_CONFIGS.map((cfg) => {
            const level = progression.upgrades[cfg.id];
            const cost = getUpgradeCost(cfg.id, level);
            const isMax = cost === null;
            const affordable = cost !== null && progression.cores >= cost;
            const Icon = UPGRADE_ICONS[cfg.id];

            return (
              <div
                key={cfg.id}
                className="bg-[#1b1232] border border-white/10 rounded-xl p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-cyan-300" />
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm text-white">
                        {cfg.name}{' '}
                        <span className="font-mono-num text-xs text-orange-400 ml-1">
                          Lv {level}/{cfg.maxLevel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-snug mt-0.5">{cfg.description}</p>
                    </div>
                  </div>
                </div>

                {/* Level Pips */}
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: cfg.maxLevel }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 flex-1 rounded-full ${
                        idx < level ? 'bg-cyan-400' : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-xs font-mono-num text-cyan-200">{cfg.effectLabel(level)}</span>

                  <button
                    type="button"
                    disabled={isMax || !affordable}
                    onClick={() => onBuy(cfg.id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold font-mono-num flex items-center gap-1.5 transition ${
                      isMax
                        ? 'bg-white/10 text-slate-400 cursor-default'
                        : affordable
                          ? 'bg-orange-500 hover:bg-orange-400 text-slate-950 active:scale-95 cursor-pointer'
                          : 'bg-white/5 text-slate-500 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    {isMax ? (
                      'MAXED'
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5" />
                        {cost} Cores
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
