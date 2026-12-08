import {
  MissionConfig,
  PlayerProgression,
  RunSummary,
  SkinConfig,
  UpgradeConfig,
  UpgradeId,
  WeaponConfig,
} from '../types/game';

const STORAGE_KEY = 'nomi_io_save_v1';

export const UPGRADE_CONFIGS: UpgradeConfig[] = [
  {
    id: 'dashCooldown',
    name: 'Dash Cooldown',
    description: 'Accelerates cyan thruster recharge between dashes.',
    maxLevel: 5,
    costs: [30, 65, 110, 180, 260],
    effectLabel: (lv) => {
      const cd = Math.max(1.2, 3.2 - lv * 0.4);
      return `${cd.toFixed(1)}s Recharge`;
    },
  },
  {
    id: 'doubleJump',
    name: 'Double Jump',
    description: 'Unlocks mid-air boost jump and increases air thrust.',
    maxLevel: 5,
    costs: [40, 80, 130, 200, 290],
    effectLabel: (lv) => (lv === 0 ? 'Locked (1 Jump)' : `Unlocked · +${(lv - 1) * 8}% Boost`),
  },
  {
    id: 'coreMagnet',
    name: 'Core Magnet',
    description: 'Pulls nearby glowing energy cores straight into your pack.',
    maxLevel: 5,
    costs: [25, 55, 95, 150, 230],
    effectLabel: (lv) => (lv === 0 ? '2.2m Pickup' : `${(2.2 + lv * 1.9).toFixed(1)}m Radius`),
  },
  {
    id: 'shieldRevive',
    name: 'Shield Revive',
    description: 'Survive one fatal hit per run with an emergency pulse shield.',
    maxLevel: 5,
    costs: [60, 115, 185, 270, 380],
    effectLabel: (lv) => (lv === 0 ? 'Not Installed' : `1x Revive · ${35 + lv * 10} HP`),
  },
];

export const WEAPON_CONFIGS: WeaponConfig[] = [
  {
    id: 'pulse_smg',
    name: 'Pulse SMG',
    description: 'Standard issue rapid-fire cyan tracer carbine. 30-round mag.',
    cost: 0,
    fireRate: 9.5,
    damage: 14,
    magSize: 30,
    reloadTime: 1.05,
    tracerColor: 0x00f5ff,
    tracerHex: '#00f5ff',
    spreadCount: 1,
  },
  {
    id: 'arc_blaster',
    name: 'Arc Repeater',
    description: 'Overclocked twin-bolt emitter with crisp armor-piercing punch.',
    cost: 90,
    fireRate: 7.5,
    damage: 13,
    magSize: 30,
    reloadTime: 1.0,
    tracerColor: 0x38bdf8,
    tracerHex: '#38bdf8',
    spreadCount: 2,
  },
  {
    id: 'solar_rail',
    name: 'Solar Lance',
    description: 'High-velocity orange-gold rail rifle tuned for SKY TITAN cores.',
    cost: 180,
    fireRate: 5.5,
    damage: 34,
    magSize: 30,
    reloadTime: 1.15,
    tracerColor: 0xff8c00,
    tracerHex: '#ff8c00',
    spreadCount: 1,
  },
  {
    id: 'nova_triad',
    name: 'Nova Triad',
    description: 'Three-beam fan disperser that shreds drone swarms.',
    cost: 280,
    fireRate: 6.2,
    damage: 14,
    magSize: 30,
    reloadTime: 1.1,
    tracerColor: 0xf472b6,
    tracerHex: '#f472b6',
    spreadCount: 3,
  },
];

export const SKIN_CONFIGS: SkinConfig[] = [
  {
    id: 'teal_runner',
    name: 'Teal Runner',
    description: 'Signature teal/black hoodie, orange pack & cyan back emblem.',
    cost: 0,
    hoodieColor: 0x0d9488,
    hoodieHex: '#0d9488',
    pantsColor: 0x111827,
    backpackColor: 0xf97316,
    backpackHex: '#f97316',
    emblemColor: 0x00f5ff,
    emblemHex: '#00f5ff',
    maskColor: 0x14b8a6,
  },
  {
    id: 'solar_flare',
    name: 'Solar Flare',
    description: 'High-visibility sunset amber jacket with obsidian carbon pack.',
    cost: 80,
    hoodieColor: 0xf97316,
    hoodieHex: '#f97316',
    pantsColor: 0x18181b,
    backpackColor: 0x06b6d4,
    backpackHex: '#06b6d4',
    emblemColor: 0xfacc15,
    emblemHex: '#facc15',
    maskColor: 0xfb923c,
  },
  {
    id: 'neon_phantom',
    name: 'Neon Phantom',
    description: 'Stealth violet runner suit with electric magenta back rig.',
    cost: 150,
    hoodieColor: 0x6d28d9,
    hoodieHex: '#6d28d9',
    pantsColor: 0x09090b,
    backpackColor: 0xec4899,
    backpackHex: '#ec4899',
    emblemColor: 0x22d3ee,
    emblemHex: '#22d3ee',
    maskColor: 0x8b5cf6,
  },
  {
    id: 'crimson_apex',
    name: 'Crimson Apex',
    description: 'Crimson combat shell with blazing white-gold reactor pack.',
    cost: 240,
    hoodieColor: 0xdc2626,
    hoodieHex: '#dc2626',
    pantsColor: 0x111827,
    backpackColor: 0xf59e0b,
    backpackHex: '#f59e0b',
    emblemColor: 0x38bdf8,
    emblemHex: '#38bdf8',
    maskColor: 0xef4444,
  },
];

export const MISSION_CONFIGS: MissionConfig[] = [
  {
    id: 'daily_run_300',
    title: 'Reach 300m in a single run',
    cadence: 'Daily',
    metric: 'bestRunDistance',
    target: 300,
    reward: 35,
  },
  {
    id: 'daily_kills_12',
    title: 'Eliminate 12 Drones or Soldiers',
    cadence: 'Daily',
    metric: 'totalKills',
    target: 12,
    reward: 40,
  },
  {
    id: 'daily_combo_4',
    title: 'Hit a x4 Combat Combo',
    cadence: 'Daily',
    metric: 'maxCombo',
    target: 4,
    reward: 45,
  },
  {
    id: 'weekly_titan_1',
    title: 'Defeat the SKY TITAN Mech',
    cadence: 'Weekly',
    metric: 'bossKills',
    target: 1,
    reward: 90,
  },
  {
    id: 'weekly_cores_150',
    title: 'Harvest 150 Energy Cores',
    cadence: 'Weekly',
    metric: 'totalCores',
    target: 150,
    reward: 75,
  },
  {
    id: 'weekly_run_950',
    title: 'Survive to 950m (2nd Titan)',
    cadence: 'Weekly',
    metric: 'bestRunDistance',
    target: 950,
    reward: 130,
  },
];

export function getDefaultProgression(): PlayerProgression {
  return {
    cores: 0,
    bestScore: 0,
    bestDistance: 0,
    totalKills: 0,
    totalCoresCollected: 0,
    bossKills: 0,
    maxComboEver: 0,
    totalRuns: 0,
    upgrades: {
      dashCooldown: 0,
      doubleJump: 0,
      coreMagnet: 0,
      shieldRevive: 0,
    },
    unlockedWeapons: ['pulse_smg'],
    equippedWeapon: 'pulse_smg',
    unlockedSkins: ['teal_runner'],
    equippedSkin: 'teal_runner',
    claimedMissions: [],
    muted: false,
  };
}

export function loadProgression(): PlayerProgression {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgression();
    const parsed = JSON.parse(raw) as Partial<PlayerProgression>;
    const def = getDefaultProgression();
    return {
      ...def,
      ...parsed,
      upgrades: {
        ...def.upgrades,
        ...(parsed.upgrades || {}),
      },
      unlockedWeapons: Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
        ? parsed.unlockedWeapons
        : def.unlockedWeapons,
      unlockedSkins: Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
        ? parsed.unlockedSkins
        : def.unlockedSkins,
      claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
    };
  } catch {
    return getDefaultProgression();
  }
}

export function saveProgression(prog: PlayerProgression): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // ignore storage quota errors
  }
}

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number | null {
  const cfg = UPGRADE_CONFIGS.find((u) => u.id === id);
  if (!cfg || currentLevel >= cfg.maxLevel) return null;
  return cfg.costs[currentLevel];
}

export function purchaseUpgrade(prog: PlayerProgression, id: UpgradeId): PlayerProgression {
  const level = prog.upgrades[id];
  const cost = getUpgradeCost(id, level);
  if (cost === null || prog.cores < cost) return prog;
  const next: PlayerProgression = {
    ...prog,
    cores: prog.cores - cost,
    upgrades: {
      ...prog.upgrades,
      [id]: level + 1,
    },
  };
  saveProgression(next);
  return next;
}

export function unlockOrEquipWeapon(prog: PlayerProgression, weaponId: string): PlayerProgression {
  const cfg = WEAPON_CONFIGS.find((w) => w.id === weaponId);
  if (!cfg) return prog;
  if (prog.unlockedWeapons.includes(weaponId)) {
    const next = { ...prog, equippedWeapon: weaponId };
    saveProgression(next);
    return next;
  }
  if (prog.cores < cfg.cost) return prog;
  const next: PlayerProgression = {
    ...prog,
    cores: prog.cores - cfg.cost,
    unlockedWeapons: [...prog.unlockedWeapons, weaponId],
    equippedWeapon: weaponId,
  };
  saveProgression(next);
  return next;
}

export function unlockOrEquipSkin(prog: PlayerProgression, skinId: string): PlayerProgression {
  const cfg = SKIN_CONFIGS.find((s) => s.id === skinId);
  if (!cfg) return prog;
  if (prog.unlockedSkins.includes(skinId)) {
    const next = { ...prog, equippedSkin: skinId };
    saveProgression(next);
    return next;
  }
  if (prog.cores < cfg.cost) return prog;
  const next: PlayerProgression = {
    ...prog,
    cores: prog.cores - cfg.cost,
    unlockedSkins: [...prog.unlockedSkins, skinId],
    equippedSkin: skinId,
  };
  saveProgression(next);
  return next;
}

export function recordRunResults(
  prog: PlayerProgression,
  summary: Omit<RunSummary, 'isNewBestScore' | 'isNewBestDistance'>
): { progression: PlayerProgression; summary: RunSummary } {
  const isNewBestScore = summary.score > prog.bestScore;
  const isNewBestDistance = summary.distance > prog.bestDistance;

  const next: PlayerProgression = {
    ...prog,
    cores: prog.cores + summary.coresEarned,
    bestScore: Math.max(prog.bestScore, summary.score),
    bestDistance: Math.max(prog.bestDistance, summary.distance),
    totalKills: prog.totalKills + summary.kills,
    totalCoresCollected: prog.totalCoresCollected + summary.coresEarned,
    bossKills: prog.bossKills + summary.bossesDefeated,
    maxComboEver: Math.max(prog.maxComboEver, summary.maxCombo),
    totalRuns: prog.totalRuns + 1,
  };
  saveProgression(next);

  return {
    progression: next,
    summary: {
      ...summary,
      isNewBestScore,
      isNewBestDistance,
    },
  };
}

export function getMissionProgress(prog: PlayerProgression, mission: MissionConfig): number {
  switch (mission.metric) {
    case 'bestRunDistance':
      return prog.bestDistance;
    case 'totalKills':
      return prog.totalKills;
    case 'totalCores':
      return prog.totalCoresCollected;
    case 'bossKills':
      return prog.bossKills;
    case 'maxCombo':
      return prog.maxComboEver;
    case 'totalRuns':
      return prog.totalRuns;
  }
}

export function claimMission(prog: PlayerProgression, missionId: string): PlayerProgression {
  const mission = MISSION_CONFIGS.find((m) => m.id === missionId);
  if (!mission || prog.claimedMissions.includes(missionId)) return prog;
  if (getMissionProgress(prog, mission) < mission.target) return prog;
  const next: PlayerProgression = {
    ...prog,
    cores: prog.cores + mission.reward,
    claimedMissions: [...prog.claimedMissions, missionId],
  };
  saveProgression(next);
  return next;
}

export function getEquippedWeapon(prog: PlayerProgression): WeaponConfig {
  return WEAPON_CONFIGS.find((w) => w.id === prog.equippedWeapon) || WEAPON_CONFIGS[0];
}

export function getEquippedSkin(prog: PlayerProgression): SkinConfig {
  return SKIN_CONFIGS.find((s) => s.id === prog.equippedSkin) || SKIN_CONFIGS[0];
}
