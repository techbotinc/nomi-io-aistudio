import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Play, RotateCcw } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { ArmoryModal } from './components/ArmoryModal';
import { GameOverModal } from './components/GameOverModal';
import { GameplayHUD } from './components/GameplayHUD';
import { MainMenu } from './components/MainMenu';
import { MissionsModal } from './components/MissionsModal';
import { SkinsModal } from './components/SkinsModal';
import { UpgradesModal } from './components/UpgradesModal';
import { GameEngine } from './game/GameEngine';
import {
  claimMission,
  getEquippedSkin,
  getEquippedWeapon,
  loadProgression,
  purchaseUpgrade,
  recordRunResults,
  saveProgression,
  unlockOrEquipSkin,
  unlockOrEquipWeapon,
} from './state/progression';
import {
  GameHUDState,
  ModalView,
  PlayerProgression,
  RunSummary,
  ScreenView,
  UpgradeId,
} from './types/game';

const INITIAL_HUD: GameHUDState = {
  hp: 100,
  maxHp: 100,
  shieldAvailable: false,
  score: 0,
  distance: 0,
  speed: 24,
  runCores: 0,
  kills: 0,
  combo: 1,
  maxCombo: 1,
  ammo: 30,
  maxAmmo: 30,
  isReloading: false,
  reloadProgress: 1,
  dashCooldownRatio: 0,
  isWallRunning: false,
  isDashing: false,
  boss: {
    active: false,
    name: 'SKY TITAN MK-1',
    hp: 420,
    maxHp: 420,
    phaseLabel: 'CHEST CORE EXPOSED',
  },
  statusBanner: null,
};

export default function App() {
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [progression, setProgression] = useState<PlayerProgression>(() => {
    const p = loadProgression();
    soundEngine.setMuted(p.muted);
    return p;
  });
  const progressionRef = useRef(progression);
  progressionRef.current = progression;

  const [screen, setScreen] = useState<ScreenView>('menu');
  const screenRef = useRef(screen);
  screenRef.current = screen;

  const [modal, setModal] = useState<ModalView>('none');
  const [hud, setHud] = useState<GameHUDState>(INITIAL_HUD);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [webglLost, setWebglLost] = useState(false);

  // Initialize Three.js GameEngine once
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    const initialProg = progressionRef.current;
    const engine = new GameEngine(
      container,
      initialProg,
      getEquippedSkin(initialProg),
      getEquippedWeapon(initialProg),
      {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onGameOver: (rawSummary) => {
          const { progression: updated, summary } = recordRunResults(
            progressionRef.current,
            rawSummary
          );
          setProgression(updated);
          setRunSummary(summary);
          setScreen('gameover');
        },
        onWebglError: () => setWebglLost(true),
      }
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync skin/weapon changes to engine
  useEffect(() => {
    engineRef.current?.updateEquipment(
      progression,
      getEquippedSkin(progression),
      getEquippedWeapon(progression)
    );
  }, [progression]);

  const startRun = useCallback(() => {
    soundEngine.unlock();
    const prog = progressionRef.current;
    setModal('none');
    setRunSummary(null);
    setScreen('playing');
    engineRef.current?.startRun(prog, getEquippedSkin(prog), getEquippedWeapon(prog));
  }, []);

  const pauseGame = useCallback(() => {
    if (screenRef.current !== 'playing') return;
    setScreen('paused');
    engineRef.current?.setMode('paused');
  }, []);

  const resumeGame = useCallback(() => {
    if (screenRef.current !== 'paused') return;
    setScreen('playing');
    engineRef.current?.setMode('playing');
  }, []);

  const goMainMenu = useCallback(() => {
    setModal('none');
    setRunSummary(null);
    setScreen('menu');
    engineRef.current?.setMode('menu');
  }, []);

  const toggleMute = useCallback(() => {
    soundEngine.unlock();
    setProgression((prev) => {
      const next = { ...prev, muted: !prev.muted };
      soundEngine.setMuted(next.muted);
      saveProgression(next);
      return next;
    });
  }, []);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && e.code !== 'KeyF') return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (screenRef.current === 'playing') {
          pauseGame();
        } else if (screenRef.current === 'paused') {
          resumeGame();
        }
        return;
      }

      if (screenRef.current !== 'playing') return;

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          engineRef.current?.inputLane(-1);
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          engineRef.current?.inputLane(1);
          break;
        case 'Space':
        case 'ArrowUp':
        case 'KeyW':
          e.preventDefault();
          engineRef.current?.inputJump();
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          engineRef.current?.inputSlide();
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          e.preventDefault();
          engineRef.current?.inputDash();
          break;
        case 'KeyF':
          e.preventDefault();
          engineRef.current?.setFiring(true);
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyF') {
        engineRef.current?.setFiring(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [pauseGame, resumeGame]);

  const handleBuyUpgrade = (id: UpgradeId) => {
    soundEngine.unlock();
    setProgression((prev) => purchaseUpgrade(prev, id));
  };

  const handleSelectWeapon = (weaponId: string) => {
    soundEngine.unlock();
    setProgression((prev) => unlockOrEquipWeapon(prev, weaponId));
  };

  const handleSelectSkin = (skinId: string) => {
    soundEngine.unlock();
    setProgression((prev) => unlockOrEquipSkin(prev, skinId));
  };

  const handleClaimMission = (missionId: string) => {
    soundEngine.unlock();
    setProgression((prev) => claimMission(prev, missionId));
  };

  return (
    <div className="w-full h-dvh bg-gradient-to-b from-[#17092b] via-[#12071f] to-[#080410] flex items-center justify-center sm:p-3 overflow-hidden">
      <div className="flex items-center justify-center gap-6 w-full h-full max-w-5xl">
        {/* Centered Portrait Mobile-First Game Viewport */}
        <div className="relative w-full h-full sm:w-auto sm:h-[min(94dvh,880px)] sm:aspect-[9/16] sm:max-w-[495px] sm:rounded-3xl sm:border sm:border-white/15 sm:shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden bg-[#190933]">
          {/* Dedicated 3D WebGL Canvas Mount */}
          <div
            ref={canvasContainerRef}
            className="absolute inset-0 z-0"
            onMouseDown={(e) => {
              if (screen === 'playing' && e.button === 0) {
                engineRef.current?.setFiring(true);
              }
            }}
            onMouseUp={() => engineRef.current?.setFiring(false)}
          />

          {webglLost && (
            <div className="absolute inset-0 z-40 bg-[#140a28] flex flex-col items-center justify-center p-6 text-center">
              <h2 className="font-display text-2xl font-bold text-orange-400">Graphics Context Lost</h2>
              <p className="text-sm text-slate-300 mt-2">
                WebGL rendering paused. Reload the page to resume your rooftop run.
              </p>
            </div>
          )}

          {screen === 'menu' && (
            <MainMenu
              progression={progression}
              onPlay={startRun}
              onOpenModal={(m) => setModal(m)}
              onToggleMute={toggleMute}
            />
          )}

          {screen === 'playing' && (
            <GameplayHUD
              hud={hud}
              bankedCores={progression.cores}
              muted={progression.muted}
              onLane={(d) => engineRef.current?.inputLane(d)}
              onJump={() => engineRef.current?.inputJump()}
              onSlide={() => engineRef.current?.inputSlide()}
              onDash={() => engineRef.current?.inputDash()}
              onFiringChange={(f) => engineRef.current?.setFiring(f)}
              onPause={pauseGame}
              onToggleMute={toggleMute}
            />
          )}

          {screen === 'paused' && (
            <div className="absolute inset-0 z-30 bg-[#080312]/72 flex items-center justify-center p-5">
              <div className="w-full bg-[#100822]/90 border border-white/18 rounded-3xl p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_rgba(0,0,0,0.65)] flex flex-col gap-3">
                <div className="text-center">
                  <div className="font-display text-xs font-bold italic tracking-widest text-orange-400 mb-0.5">
                    NOMI.IO
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white tracking-wide">PAUSED</h2>
                </div>
                <button
                  type="button"
                  onClick={resumeGame}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 border border-orange-300/60 text-slate-950 font-display font-bold flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_22px_rgba(249,115,22,0.4)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-slate-950" />
                  RESUME
                </button>
                <button
                  type="button"
                  onClick={startRun}
                  className="w-full h-11 rounded-2xl bg-[#180d30]/82 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] hover:border-white/35 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Restart Run
                </button>
                <button
                  type="button"
                  onClick={goMainMenu}
                  className="w-full h-11 rounded-2xl bg-[#180d30]/82 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] hover:border-white/35 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  Main Menu
                </button>
              </div>
            </div>
          )}

          {screen === 'gameover' && runSummary && (
            <GameOverModal
              summary={runSummary}
              bestScore={progression.bestScore}
              bankedCores={progression.cores}
              onRestart={startRun}
              onMainMenu={goMainMenu}
              onOpenUpgrades={() => setModal('upgrades')}
            />
          )}

          {modal === 'upgrades' && (
            <UpgradesModal
              progression={progression}
              onBuy={handleBuyUpgrade}
              onClose={() => setModal('none')}
            />
          )}

          {modal === 'armory' && (
            <ArmoryModal
              progression={progression}
              onSelectWeapon={handleSelectWeapon}
              onClose={() => setModal('none')}
            />
          )}

          {modal === 'skins' && (
            <SkinsModal
              progression={progression}
              onSelectSkin={handleSelectSkin}
              onClose={() => setModal('none')}
            />
          )}

          {modal === 'missions' && (
            <MissionsModal
              progression={progression}
              onClaim={handleClaimMission}
              onClose={() => setModal('none')}
            />
          )}
        </div>

        {/* Desktop Keyboard Reference Card (hidden on mobile/tablet) */}
        <aside className="hidden lg:flex flex-col gap-4 w-64 bg-[#100822]/86 border border-white/15 rounded-3xl p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_18px_45px_rgba(0,0,0,0.5)] shrink-0">
          <div>
            <div className="font-display text-xl font-bold italic text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-orange-500 to-rose-600">
              NOMI.IO
            </div>
            <p className="text-xs text-slate-300/75 mt-1 leading-relaxed">
              Sprint across neon sunset rooftops, wall-run gaps, shoot drones, and blast the SKY TITAN&apos;s pulsing chest core every 450m.
            </p>
          </div>

          <div className="border-t border-white/10 pt-3 flex flex-col gap-2 text-xs">
            <div className="font-semibold text-slate-200">Desktop Controls</div>
            <div className="flex justify-between text-slate-400">
              <span>Switch Lane</span>
              <span className="font-mono-num text-cyan-300">A / D · Arrows</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Jump / 2x Jump</span>
              <span className="font-mono-num text-cyan-300">Space / W</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Slide</span>
              <span className="font-mono-num text-cyan-300">S / Down</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Dash</span>
              <span className="font-mono-num text-cyan-300">Shift</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Fire Weapon</span>
              <span className="font-mono-num text-orange-300">F / Hold Click</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Pause</span>
              <span className="font-mono-num text-slate-300">P / Esc</span>
            </div>
          </div>

          <div className="border-t border-white/10 pt-3 flex flex-col gap-1 text-xs font-mono-num">
            <div className="flex justify-between text-slate-400">
              <span>Best Score</span>
              <span className="text-white font-bold">{progression.bestScore.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Best Distance</span>
              <span className="text-orange-300 font-bold">{progression.bestDistance}m</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Banked Cores</span>
              <span className="text-cyan-300 font-bold">{progression.cores.toLocaleString()}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
