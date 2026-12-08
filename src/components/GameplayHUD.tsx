import React, { useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crosshair,
  Pause,
  Shield,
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
  const bossPct = hud.boss.maxHp > 0 ? Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100)) : 0;
  const dashReady = hud.dashCooldownRatio <= 0.01;
  const dashRingCircumference = 2 * Math.PI * 24;
  const dashRingOffset = dashRingCircumference * hud.dashCooldownRatio;

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Swipe Layer across center playfield */}
      <div
        className="absolute inset-0 pointer-events-auto touch-none"
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handleSurfacePointerMove}
        onPointerUp={handleSurfacePointerUp}
        onPointerCancel={handleSurfacePointerUp}
      />

      {/* TOP HUD */}
      <div className="relative z-10 p-2.5 sm:p-3 flex flex-col gap-2 pointer-events-none">
        {/* Row 1: Health + Score + Cores + Utility */}
        <div className="flex items-center justify-between gap-2">
          {/* Health Bar */}
          <div className="flex-1 min-w-0 bg-[#120b24]/90 border border-white/15 rounded-xl px-2.5 py-1.5">
            <div className="flex items-center justify-between text-[10px] font-semibold mb-1">
              <span className="text-slate-300 flex items-center gap-1">
                HP
                {hud.shieldAvailable && (
                  <Shield className="w-3 h-3 text-cyan-400" aria-label="Shield Revive Ready" />
                )}
              </span>
              <span className="font-mono-num text-white">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  hpPct > 50 ? 'bg-teal-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* Score & Cores */}
          <div className="bg-[#120b24]/90 border border-white/15 rounded-xl px-2.5 py-1.5 text-right shrink-0">
            <div className="font-mono-num text-sm font-bold text-white leading-tight">
              {hud.score.toLocaleString()}
            </div>
            <div className="flex items-center justify-end gap-1 text-[10px] font-mono-num text-cyan-300 leading-tight">
              <Zap className="w-3 h-3 text-cyan-400" />
              <span>+{hud.runCores}</span>
              <span className="text-slate-400">/ {bankedCores + hud.runCores}</span>
            </div>
          </div>

          {/* Mute & Pause */}
          <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="w-10 h-10 bg-[#120b24]/90 border border-white/15 rounded-xl flex items-center justify-center text-slate-200 active:scale-95"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause"
              className="w-10 h-10 bg-[#120b24]/90 border border-white/15 rounded-xl flex items-center justify-center text-slate-200 active:scale-95"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Row 2: Distance, Speed, Combo, Magazine */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="bg-[#120b24]/88 border border-white/10 rounded-lg px-2.5 py-1 flex items-center gap-2.5 font-mono-num">
            <span className="text-orange-300 font-bold">{hud.distance}m</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-200">{hud.speed} m/s</span>
            {hud.combo > 1 && (
              <>
                <span className="text-slate-500">·</span>
                <span className="text-amber-400 font-bold">x{hud.combo}</span>
              </>
            )}
          </div>

          <div className="bg-[#120b24]/88 border border-white/10 rounded-lg px-2.5 py-1 flex items-center gap-2 font-mono-num">
            <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
            {hud.isReloading ? (
              <span className="text-amber-300 font-bold text-[11px]">
                RELOAD {Math.round(hud.reloadProgress * 100)}%
              </span>
            ) : (
              <span className="text-cyan-200 font-bold">
                {hud.ammo}/{hud.maxAmmo}
              </span>
            )}
          </div>
        </div>

        {/* SKY TITAN Boss Health Bar */}
        {hud.boss.active && (
          <div className="bg-[#1b0a18]/92 border border-orange-500/60 rounded-xl px-3 py-2">
            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
              <span className="font-display text-orange-400 tracking-wide">{hud.boss.name}</span>
              <span className="font-mono-num text-cyan-300">{hud.boss.phaseLabel}</span>
            </div>
            <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-orange-500/30">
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
          <div className="bg-[#120b24]/90 border border-cyan-400/50 rounded-xl px-3.5 py-1.5 text-xs font-display font-bold tracking-wide text-cyan-200 text-center">
            {hud.statusBanner || 'WALL-RUNNING'}
          </div>
        </div>
      )}

      {/* BOTTOM THUMB CONTROLS */}
      <div className="relative z-10 p-3 pb-4 flex items-end justify-between gap-2 pointer-events-none">
        {/* Left Thumb Cluster: Left, Right, Slide */}
        <div className="flex flex-col gap-2 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onLane(-1);
              }}
              aria-label="Move Left"
              className="w-14 h-14 rounded-2xl bg-[#120b24]/88 border border-white/20 flex items-center justify-center text-white active:scale-90 active:border-cyan-400 transition"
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
              className="w-14 h-14 rounded-2xl bg-[#120b24]/88 border border-white/20 flex items-center justify-center text-white active:scale-90 active:border-cyan-400 transition"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onSlide();
            }}
            aria-label="Slide"
            className="w-[120px] h-12 rounded-xl bg-[#120b24]/88 border border-amber-400/35 flex items-center justify-center gap-1.5 text-xs font-display font-bold text-amber-200 active:scale-95 transition"
          >
            <ArrowDown className="w-4 h-4" />
            SLIDE
          </button>
        </div>

        {/* Right Thumb Cluster: Jump, Dash (Cyan Ring), Fire */}
        <div className="flex items-end gap-2.5 pointer-events-auto">
          <div className="flex flex-col items-center gap-2">
            {/* DASH with Cyan Glow Ring */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onDash();
              }}
              aria-label="Dash"
              className={`relative w-14 h-14 rounded-full bg-[#120b24]/90 flex items-center justify-center active:scale-90 transition ${
                dashReady ? 'shadow-[0_0_16px_rgba(0,245,255,0.55)]' : 'opacity-75'
              }`}
            >
              <svg className="absolute inset-0 w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="3.5"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="#00f5ff"
                  strokeWidth="3.5"
                  strokeDasharray={dashRingCircumference}
                  strokeDashoffset={dashRingOffset}
                  strokeLinecap="round"
                />
              </svg>
              <span className="font-display text-[11px] font-bold text-cyan-300">DASH</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onJump();
              }}
              aria-label="Jump"
              className="w-14 h-14 rounded-2xl bg-[#120b24]/88 border border-white/20 flex flex-col items-center justify-center text-white active:scale-90 active:border-cyan-400 transition"
            >
              <ArrowUp className="w-5 h-5" />
              <span className="text-[10px] font-display font-bold leading-none">JUMP</span>
            </button>
          </div>

          {/* Large Thumb FIRE Hold Button */}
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
            className="w-[74px] h-[118px] rounded-2xl bg-gradient-to-b from-orange-500 to-rose-600 border border-orange-300/60 flex flex-col items-center justify-center gap-1.5 text-slate-950 font-display font-bold shadow-[0_6px_22px_rgba(249,115,22,0.45)] active:scale-95 transition select-none touch-none"
          >
            <Crosshair className="w-7 h-7" />
            <span className="text-sm tracking-wide">FIRE</span>
          </button>
        </div>
      </div>
    </div>
  );
}
