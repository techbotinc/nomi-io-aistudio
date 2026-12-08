import { Check, Crosshair, X, Zap } from 'lucide-react';
import { WEAPON_CONFIGS } from '../state/progression';
import { PlayerProgression } from '../types/game';

interface ArmoryModalProps {
  progression: PlayerProgression;
  onSelectWeapon: (weaponId: string) => void;
  onClose: () => void;
}

export function ArmoryModal({ progression, onSelectWeapon, onClose }: ArmoryModalProps) {
  return (
    <div className="absolute inset-0 z-30 bg-[#080312]/72 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-h-[90%] bg-[#100822]/92 border border-white/18 rounded-3xl shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/12">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Armory</h2>
            <p className="text-xs text-slate-300/75">Unlock &amp; equip rooftop firearms</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold text-cyan-300">
              <Zap className="w-4 h-4 text-cyan-400" />
              {progression.cores.toLocaleString()}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close armory"
              className="w-9 h-9 rounded-xl bg-white/8 border border-white/12 hover:bg-white/15 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3.5 overflow-y-auto custom-scroll flex flex-col gap-3">
          {WEAPON_CONFIGS.map((w) => {
            const unlocked = progression.unlockedWeapons.includes(w.id);
            const equipped = progression.equippedWeapon === w.id;
            const affordable = progression.cores >= w.cost;

            return (
              <div
                key={w.id}
                className={`bg-[#180d30]/78 border rounded-2xl p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] flex flex-col gap-2 ${
                  equipped ? 'border-orange-400/70' : 'border-white/12'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center border border-white/15"
                      style={{ backgroundColor: `${w.tracerHex}22` }}
                    >
                      <Crosshair className="w-5 h-5" style={{ color: w.tracerHex }} />
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm text-white">{w.name}</div>
                      <p className="text-xs text-slate-300/75">{w.description}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="text-[11px] font-mono-num text-slate-200/85 flex items-center gap-2">
                    <span>DMG {w.damage * w.spreadCount}</span>
                    <span className="text-slate-500">·</span>
                    <span>{w.fireRate.toFixed(1)}/s</span>
                    <span className="text-slate-500">·</span>
                    <span>{w.magSize} MAG</span>
                  </div>

                  <button
                    type="button"
                    disabled={equipped || (!unlocked && !affordable)}
                    onClick={() => onSelectWeapon(w.id)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold font-mono-num flex items-center gap-1.5 transition ${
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
                        {w.cost}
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
