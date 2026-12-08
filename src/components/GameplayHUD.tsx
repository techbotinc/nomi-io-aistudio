import React, { useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crosshair,
  Flame,
  Heart,
  Navigation,
  Pause,
  Shield,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { GameHUDState } from '../types/game';

interface GameplayHUDProps {
  hud: GameHUDState;
  bankedCores: number;
  muted: boolean;
  onLane: (delta: -1 | 1) => void;
  onJump: () => void;
  onSlide: () => void;
  onDash: () => void;
  onFiringChange: (firing: boolean) => void;
  onPause: () => void;
  onToggleMute: () => void;
}

export function GameplayHUD({
  hud,
  bankedCores,
  muted,
  onLane,
  onJump,
  onSlide,
  onDash,
  onFiringChange,
  onPause,
  onToggleMute,
}: GameplayHUDProps) {
  const swipeStartRef = useRef<{ x: number; y: number; handled: boolean } | null>(null);

  const handleSurfacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY, handled: false };
  };

  const handleSurfacePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    if (!start || start.handled) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const threshold = 28;
    if (Math.abs(dx) > threshold || Math.abs(dy) > threshold) {
      start.handled = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        onLane(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        onJump();
      } else {
        onSlide();
      }
    }
  };

  const handleSurfacePointerUp = () => {
    swipeStartRef.current = null;
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const ammoPct = hud.isReloading
    ? Math.max(0, Math.min(100, hud.reloadProgress * 100))
    : hud.maxAmmo > 0
      ? Math.max(0, Math.min(100, (hud.ammo / hud.maxAmmo) * 100))
      : 0;
  const bossPct = hud.boss.maxHp > 0 ? Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100)) : 0;
  const dashReady = hud.dashCooldownRatio <= 0.01;
  const dashRingCircumference = 2 * Math.PI * 24;
  const dashRingOffset = dashRingCircumference * hud.dashCooldownRatio;

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between pointer-events-none select-none">
      {/* Swipe Layer across center playfield */}
      <div
        className="absolute inset-0 pointer-events-auto touch-none"
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handleSurfacePointerMove}
        onPointerUp={handleSurfacePointerUp}
        onPointerCancel={handleSurfacePointerUp}
      />

      {/* TOP GLASS HUD */}
      <div className="relative z-10 p-2.5 sm:p-3 flex flex-col gap-1.5 pointer-events-none">
        {/* Main Sleek Top Bar */}
        <div className="flex items-center justify-between gap-1.5">
          {/* Score / Distance / Cores / Combo Glass Bar */}
          <div className="flex-1 min-w-0 bg-[#0d061c]/76 border border-white/15 rounded-2xl px-2.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_6px_18px_rgba(0,0,0,0.35)] flex items-center justify-between gap-2">
            {/* Score */}
            <div className="flex items-center gap-1.5 min-w-0">
              <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-mono-num text-xs sm:text-sm font-bold text-white truncate">
                {hud.score.toLocaleString()}
              </span>
            </div>

            <div className="w-px h-3.5 bg-white/15 shrink-0" />

            {/* Distance */}
            <div className="flex items-center gap-1 shrink-0">
              <Navigation className="w-3 h-3 text-orange-400 shrink-0" />
              <span className="font-mono-num text-xs font-bold text-orange-200">{hud.distance}m</span>
            </div>

            <div className="w-px h-3.5 bg-white/15 shrink-0" />

            {/* Cores */}
            <div className="flex items-center gap-1 shrink-0" title={`Banked: ${bankedCores + hud.runCores}`}>
              <Zap className="w-3 h-3 text-cyan-400 shrink-0" />
              <span className="font-mono-num text-xs font-bold text-cyan-300">+{hud.runCores}</span>
            </div>

            {/* Combo Indicator */}
            {hud.combo > 1 && (
              <>
                <div className="w-px h-3.5 bg-white/15 shrink-0" />
                <div className="flex items-center gap-0.5 shrink-0 text-amber-300">
                  <Flame className="w-3.5 h-3.5 text-orange-400 fill-orange-400/40" />
                  <span className="font-mono-num text-xs font-extrabold">x{hud.combo}</span>
                </div>
              </>
            )}
          </div>

          {/* Small Corner Utility Buttons: Mute & Pause */}
          <div className="flex items-center gap-1 pointer-events-auto shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="w-8 h-8 rounded-xl bg-[#0d061c]/76 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] flex items-center justify-center text-slate-200 hover:border-white/30 active:scale-90 transition cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause"
              className="w-8 h-8 rounded-xl bg-[#0d061c]/76 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] flex items-center justify-center text-slate-200 hover:border-orange-400/50 active:scale-90 transition cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Slim Health & Ammo Chips */}
        <div className="flex items-center gap-2">
          {/* Slim HP Bar Chip */}
          <div
            className="flex-1 bg-[#0d061c]/72 border border-white/15 rounded-xl px-2 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] flex items-center gap-2"
            aria-label={`Health ${hud.hp} of ${hud.maxHp}`}
          >
            <Heart
              className={`w-3.5 h-3.5 shrink-0 ${
                hpPct > 50 ? 'text-teal-400 fill-teal-400/30' : hpPct > 25 ? 'text-amber-400 fill-amber-400/30' : 'text-rose-400 fill-rose-500/40'
              }`}
            />
            <div className="flex-1 h-2 bg-black/55 rounded-full overflow-hidden border border-white/10">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  hpPct > 50
                    ? 'bg-gradient-to-r from-teal-400 to-cyan-300 shadow-[0_0_8px_rgba(45,212,191,0.55)]'
                    : hpPct > 25
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                      : 'bg-gradient-to-r from-rose-600 to-orange-400'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
            {hud.shieldAvailable && (
              <Shield className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-label="Shield Revive Ready" />
            )}
          </div>

          {/* Slim Ammo Bar Chip */}
          <div
            className="w-[40%] max-w-[156px] bg-[#0d061c]/72 border border-white/15 rounded-xl px-2 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] flex items-center gap-2"
            aria-label={hud.isReloading ? 'Reloading' : `Ammo ${hud.ammo} of ${hud.maxAmmo}`}
          >
            <Crosshair className={`w-3.5 h-3.5 shrink-0 ${hud.isReloading ? 'text-amber-300' : 'text-cyan-400'}`} />
            <div className="flex-1 h-2 bg-black/55 rounded-full overflow-hidden border border-white/10">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  hud.isReloading
                    ? 'bg-gradient-to-r from-amber-500 to-amber-300'
                    : 'bg-gradient-to-r from-cyan-500 to-sky-300 shadow-[0_0_8px_rgba(0,245,255,0.45)]'
                }`}
                style={{ width: `${ammoPct}%` }}
              />
            </div>
            <span className="font-mono-num text-[10px] font-bold text-cyan-200 w-6 text-right shrink-0">
              {hud.isReloading ? '..' : hud.ammo}
            </span>
          </div>
        </div>

        {/* SKY TITAN Boss Health Bar */}
        {hud.boss.active && (
          <div className="bg-[#1b081a]/82 border border-orange-500/55 rounded-2xl px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_20px_rgba(249,115,22,0.28)]">
            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
              <span className="font-display text-orange-400 tracking-wide">{hud.boss.name}</span>
              <span className="font-mono-num text-cyan-300">{hud.boss.phaseLabel}</span>
            </div>
            <div className="w-full h-2.5 bg-black/60 rounded-full overflow-hidden border border-orange-500/35">
              <div
                className="h-full bg-gradient-to-r from-orange-500 via-rose-500 to-amber-400 transition-all duration-100"
                style={{ width: `${bossPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Center Status Callout */}
      {(hud.statusBanner || hud.isWallRunning) && (
        <div className="relative z-10 flex justify-center px-4 pointer-events-none">
          <div className="bg-[#0d061c]/82 border border-cyan-400/50 rounded-2xl px-3.5 py-1.5 text-xs font-display font-bold tracking-wide text-cyan-200 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_0_18px_rgba(0,245,255,0.28)]">
            {hud.statusBanner || 'WALL-RUNNING'}
          </div>
        </div>
      )}

      {/* BOTTOM GLASS THUMB CONTROLS (Icons Only, Ergonomic) */}
      <div className="relative z-10 px-3.5 pb-4 pt-2 flex items-end justify-between gap-2 pointer-events-none">
        {/* Left: Movement (Left / Right) */}
        <div className="flex items-center gap-2.5 pointer-events-auto pb-1">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onLane(-1);
            }}
            aria-label="Move Left"
            className="w-14 h-14 rounded-full bg-[#0e071f]/70 border border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_6px_18px_rgba(0,0,0,0.4)] flex items-center justify-center text-white/95 hover:border-cyan-300/60 active:scale-90 active:border-cyan-400 active:shadow-[0_0_16px_rgba(0,245,255,0.45)] transition touch-none"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onLane(1);
            }}
            aria-label="Move Right"
            className="w-14 h-14 rounded-full bg-[#0e071f]/70 border border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_6px_18px_rgba(0,0,0,0.4)] flex items-center justify-center text-white/95 hover:border-cyan-300/60 active:scale-90 active:border-cyan-400 active:shadow-[0_0_16px_rgba(0,245,255,0.45)] transition touch-none"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>

        {/* Right: Actions (Jump, Slide, Dash, Largest Fire) */}
        <div className="flex items-end gap-2.5 pointer-events-auto">
          {/* Jump & Slide stack */}
          <div className="flex flex-col items-center gap-2.5 pb-1">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onJump();
              }}
              aria-label="Jump"
              className="w-14 h-14 rounded-full bg-[#0e071f]/70 border border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_6px_18px_rgba(0,0,0,0.4)] flex items-center justify-center text-white/95 hover:border-cyan-300/60 active:scale-90 active:border-cyan-400 active:shadow-[0_0_16px_rgba(0,245,255,0.45)] transition touch-none"
            >
              <ArrowUp className="w-6 h-6" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onSlide();
              }}
              aria-label="Slide"
              className="w-14 h-14 rounded-full bg-[#0e071f]/70 border border-amber-300/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_6px_18px_rgba(0,0,0,0.4)] flex items-center justify-center text-amber-200 hover:border-amber-300/70 active:scale-90 active:shadow-[0_0_16px_rgba(251,191,36,0.45)] transition touch-none"
            >
              <ArrowDown className="w-6 h-6" />
            </button>
          </div>

          {/* Dash (with circular cooldown ring) above Largest Fire button */}
          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onDash();
              }}
              aria-label="Dash"
              className={`relative w-14 h-14 rounded-full bg-[#0e071f]/74 border border-cyan-300/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] flex items-center justify-center active:scale-90 transition touch-none ${
                dashReady
                  ? 'text-cyan-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_18px_rgba(0,245,255,0.5)]'
                  : 'text-cyan-500/60 opacity-80'
              }`}
            >
              <svg className="absolute inset-0 w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="3"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="#00f5ff"
                  strokeWidth="3"
                  strokeDasharray={dashRingCircumference}
                  strokeDashoffset={dashRingOffset}
                  strokeLinecap="round"
                />
              </svg>
              <Zap className="w-6 h-6 relative z-10 fill-current" />
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onFiringChange(true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onFiringChange(false);
              }}
              onPointerLeave={() => onFiringChange(false)}
              onPointerCancel={() => onFiringChange(false)}
              aria-label="Fire Weapon"
              className="w-[78px] h-[78px] rounded-full bg-gradient-to-br from-orange-500/80 via-orange-600/75 to-rose-600/80 border-2 border-orange-300/70 shadow-[inset_0_2px_0_rgba(255,255,255,0.32),0_0_24px_rgba(249,115,22,0.55)] flex items-center justify-center text-white active:scale-92 active:brightness-115 transition select-none touch-none"
            >
              <Crosshair className="w-9 h-9 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
