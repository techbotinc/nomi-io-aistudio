import { Check, Target, X, Zap } from 'lucide-react';
import { MISSION_CONFIGS, getMissionProgress } from '../state/progression';
import { PlayerProgression } from '../types/game';

interface MissionsModalProps {
  progression: PlayerProgression;
  onClaim: (missionId: string) => void;
  onClose: () => void;
}

export function MissionsModal({ progression, onClaim, onClose }: MissionsModalProps) {
  return (
    <div className="absolute inset-0 z-30 bg-[#080312]/72 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-h-[90%] bg-[#100822]/92 border border-white/18 rounded-3xl shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/12">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Missions</h2>
            <p className="text-xs text-slate-300/75">Run objectives &amp; core bounties</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold text-cyan-300">
              <Zap className="w-4 h-4 text-cyan-400" />
              {progression.cores.toLocaleString()}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close missions"
              className="w-9 h-9 rounded-xl bg-white/8 border border-white/12 hover:bg-white/15 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3.5 overflow-y-auto custom-scroll flex flex-col gap-3">
          {MISSION_CONFIGS.map((m) => {
            const current = Math.min(m.target, getMissionProgress(progression, m));
            const pct = Math.round((current / m.target) * 100);
            const claimed = progression.claimedMissions.includes(m.id);
            const ready = current >= m.target && !claimed;

            return (
              <div
                key={m.id}
                className="bg-[#180d30]/78 border border-white/12 rounded-2xl p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <Target className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs text-slate-300/75">
                        {m.cadence} Objective ·{' '}
                        <span className="font-mono-num text-cyan-300">
                          {current}/{m.target}
                        </span>
                      </div>
                      <div className="font-display font-bold text-sm text-white">{m.title}</div>
                    </div>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${claimed ? 'bg-teal-400' : 'bg-amber-400'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-xs font-mono-num text-amber-300">+{m.reward} Cores</span>

                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onClaim(m.id)}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold font-mono-num flex items-center gap-1.5 transition ${
                      claimed
                        ? 'bg-teal-500/20 text-teal-300 border border-teal-400/40 cursor-default'
                        : ready
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 text-slate-950 cursor-pointer'
                          : 'bg-white/5 text-slate-500 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    {claimed ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        CLAIMED
                      </>
                    ) : ready ? (
                      'CLAIM'
                    ) : (
                      'IN PROGRESS'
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
