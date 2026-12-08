import { Check, X, Zap } from 'lucide-react';
import { SKIN_CONFIGS } from '../state/progression';
import { PlayerProgression } from '../types/game';

interface SkinsModalProps {
  progression: PlayerProgression;
  onSelectSkin: (skinId: string) => void;
  onClose: () => void;
}

export function SkinsModal({ progression, onSelectSkin, onClose }: SkinsModalProps) {
  return (
    <div className="absolute inset-0 z-30 bg-[#080312]/72 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-h-[90%] bg-[#100822]/92 border border-white/18 rounded-3xl shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/12">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Runner Skins</h2>
            <p className="text-xs text-slate-300/75">Customize hoodie, pack &amp; emblem</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold text-cyan-300">
              <Zap className="w-4 h-4 text-cyan-400" />
              {progression.cores.toLocaleString()}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close skins"
              className="w-9 h-9 rounded-xl bg-white/8 border border-white/12 hover:bg-white/15 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3.5 overflow-y-auto custom-scroll flex flex-col gap-3">
          {SKIN_CONFIGS.map((s) => {
            const unlocked = progression.unlockedSkins.includes(s.id);
            const equipped = progression.equippedSkin === s.id;
            const affordable = progression.cores >= s.cost;

            return (
              <div
                key={s.id}
                className={`bg-[#180d30]/78 border rounded-2xl p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] flex items-center justify-between gap-3 ${
                  equipped ? 'border-teal-400/70' : 'border-white/12'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl border border-white/15 bg-black/50 flex flex-col items-center justify-center gap-1 shrink-0 p-1.5">
                    <div className="flex items-center gap-1">
                      <span className="w-3.5 h-3.5 rounded-sm" style={{ backgroundColor: s.hoodieHex }} />
                      <span className="w-3.5 h-3.5 rounded-sm" style={{ backgroundColor: s.backpackHex }} />
                    </div>
                    <span className="w-7 h-1.5 rounded-full" style={{ backgroundColor: s.emblemHex }} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-white truncate">{s.name}</div>
                    <p className="text-xs text-slate-300/75 leading-snug">{s.description}</p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={equipped || (!unlocked && !affordable)}
                  onClick={() => onSelectSkin(s.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold font-mono-num flex items-center gap-1.5 shrink-0 transition ${
                    equipped
                      ? 'bg-teal-500/20 text-teal-300 border border-teal-400/40 cursor-default'
                      : unlocked
                        ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer'
                        : affordable
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 text-slate-950 cursor-pointer'
                          : 'bg-white/5 text-slate-500 border border-white/10 cursor-not-allowed'
                  }`}
                >
                  {equipped ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      EQUIPPED
                    </>
                  ) : unlocked ? (
                    'EQUIP'
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      {s.cost}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
