export type ScreenView = 'menu' | 'playing' | 'paused' | 'gameover';
export type ModalView = 'none' | 'upgrades' | 'armory' | 'skins' | 'missions';

export type UpgradeId = 'dashCooldown' | 'doubleJump' | 'coreMagnet' | 'shieldRevive';

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: number[];
  effectLabel: (level: number) => string;
}

export interface WeaponConfig {
  id: string;
  name: string;
  description: string;
  cost: number;
  fireRate: number; // shots per second
  damage: number;
  magSize: number;
  reloadTime: number; // seconds
  tracerColor: number;
  tracerHex: string;
  spreadCount: number; // 1 for single, 2 for twin, 3 for scatter
}

export interface SkinConfig {
  id: string;
  name: string;
  description: string;
  cost: number;
  hoodieColor: number;
  hoodieHex: string;
  pantsColor: number;
  backpackColor: number;
  backpackHex: string;
  emblemColor: number;
  emblemHex: string;
  maskColor: number;
}

export type MissionMetric =
  | 'bestRunDistance'
  | 'totalKills'
  | 'totalCores'
  | 'bossKills'
  | 'maxCombo'
  | 'totalRuns';

export interface MissionConfig {
  id: string;
  title: string;
  cadence: 'Daily' | 'Weekly';
  metric: MissionMetric;
  target: number;
  reward: number;
}

export interface PlayerProgression {
  cores: number;
  bestScore: number;
  bestDistance: number;
  totalKills: number;
  totalCoresCollected: number;
  bossKills: number;
  maxComboEver: number;
  totalRuns: number;
  upgrades: Record<UpgradeId, number>;
  unlockedWeapons: string[];
  equippedWeapon: string;
  unlockedSkins: string[];
  equippedSkin: string;
  claimedMissions: string[];
  muted: boolean;
}

export interface BossHUDState {
  active: boolean;
  name: string;
  hp: number;
  maxHp: number;
  phaseLabel: string;
}

export interface GameHUDState {
  hp: number;
  maxHp: number;
  shieldAvailable: boolean;
  score: number;
  distance: number;
  speed: number;
  runCores: number;
  kills: number;
  combo: number;
  maxCombo: number;
  ammo: number;
  maxAmmo: number;
  isReloading: boolean;
  reloadProgress: number; // 0 to 1
  dashCooldownRatio: number; // 0 = ready, 1 = just used
  isWallRunning: boolean;
  isDashing: boolean;
  boss: BossHUDState;
  statusBanner: string | null;
}

export interface RunSummary {
  score: number;
  distance: number;
  coresEarned: number;
  kills: number;
  bossesDefeated: number;
  maxCombo: number;
  isNewBestScore: boolean;
  isNewBestDistance: boolean;
}
