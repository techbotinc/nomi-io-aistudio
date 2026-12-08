import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import {
  GameHUDState,
  PlayerProgression,
  RunSummary,
  SkinConfig,
  WeaponConfig,
} from '../types/game';
import {
  CharacterTextureSet,
  createCoreMesh,
  createDroneRig,
  createHeroRig,
  createSkyTitanRig,
  createSoldierRig,
  DroneRig,
  HeroRig,
  setSoldierArmorTexture,
  SkyTitanRig,
} from './models';
import {
  createCloudDeck,
  createFloatingIsland,
  createSunsetSkyDome,
} from './skyAndWorld';
import {
  createArmorMetalTexture,
  createBuildingFacadeTexture,
  createContactShadowTexture,
  createCrackedConcreteTexture,
  createFabricWeaveTexture,
  createGlowSpriteTexture,
  createStrapTexture,
  createWallRunTexture,
} from './textures';

const LANES = [-3.1, 0, 3.1];
const TRACK_WIDTH = 10.6;
const CHUNK_POOL_COUNT = 10;

interface RooftopObstacle {
  type: 'low' | 'high';
  lane: number;
  zLocal: number;
  mesh: THREE.Group;
  hit: boolean;
}

interface WallPanel {
  side: -1 | 1;
  zStartLocal: number;
  length: number;
  mesh: THREE.Mesh;
}

interface RooftopChunk {
  group: THREE.Group;
  zStart: number; // back edge (closer to +Z)
  length: number;
  gapAfter: number;
  obstacles: RooftopObstacle[];
  wallPanels: WallPanel[];
}

interface EnemyEntity {
  id: number;
  type: 'drone' | 'soldier';
  lane: number;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  bobPhase: number;
  fireCooldown: number;
  mesh: THREE.Group;
  droneRig?: DroneRig;
}

interface CorePickup {
  x: number;
  y: number;
  z: number;
  vy: number;
  magnetized: boolean;
  mesh: THREE.Group;
}

interface BulletEntity {
  fromPlayer: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  mesh: THREE.Mesh;
  life: number;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scaleStart: number;
  gravity: number;
}

interface SideBuilding {
  group: THREE.Group;
  z: number;
}

interface FloatingIslandObj {
  group: THREE.Group;
  z: number;
  baseY: number;
  phase: number;
  speedMult: number;
}

interface WindStreak {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: GameHUDState) => void;
  onGameOver: (summary: Omit<RunSummary, 'isNewBestScore' | 'isNewBestDistance'>) => void;
  onWebglError?: () => void;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private maxPixelRatio = 1;
  private currentPixelRatio = 1;
  private perfTimeAccum = 0;
  private perfFrameCount = 0;
  private perfGoodWindows = 0;

  // Textures & shared geometries
  private concreteTex!: THREE.CanvasTexture;
  private facadeTex!: THREE.CanvasTexture;
  private wallRunTex!: THREE.CanvasTexture;
  private shadowTex!: THREE.CanvasTexture;
  private glowSpriteTex!: THREE.CanvasTexture;
  private charTextures!: CharacterTextureSet;

  // Shared track materials (reused across chunks for mobile GPU efficiency)
  private roofTopMat!: THREE.MeshStandardMaterial;
  private roofBodyMat!: THREE.MeshStandardMaterial;
  private cyanEdgeMat!: THREE.MeshStandardMaterial;
  private altEdgeMat!: THREE.MeshStandardMaterial;
  private ventMat!: THREE.MeshStandardMaterial;
  private wallRunMat!: THREE.MeshStandardMaterial;

  // World & hero
  private skyDome!: THREE.Mesh;
  private hero!: HeroRig;
  private heroShadow!: THREE.Mesh;
  private chunks: RooftopChunk[] = [];
  private sideBuildings: SideBuilding[] = [];
  private floatingIslands: FloatingIslandObj[] = [];
  private windStreaks: WindStreak[] = [];

  // Active run entities
  private enemies: EnemyEntity[] = [];
  private cores: CorePickup[] = [];
  private bullets: BulletEntity[] = [];
  private particles: ParticleEntity[] = [];
  private nextEnemyId = 1;

  // Boss state
  private bossRig!: SkyTitanRig;
  private bossActive = false;
  private bossHp = 0;
  private bossMaxHp = 420;
  private bossX = 0;
  private bossTargetX = 0;
  private bossZ = -23;
  private bossAttackTimer = 1.6;
  private bossBurstLeft = 0;
  private bossBurstCooldown = 0;
  private bossWarnLanes: number[] = [];
  private bossWarnTimer = 0;
  private bossCoreFlash = 0;
  private bossLaneWarnMeshes: THREE.Mesh[] = [];
  private nextBossDistance = 450;
  private bossesDefeated = 0;
  private pendingBossExplosions: number[] = [];

  // Run state
  private mode: 'menu' | 'playing' | 'paused' | 'gameover' = 'menu';
  private progression: PlayerProgression;
  private weapon: WeaponConfig;
  private skin: SkinConfig;

  private distance = 0;
  private score = 0;
  private baseSpeed = 24;
  private currentSpeed = 24;
  private runCores = 0;
  private kills = 0;
  private combo = 1;
  private maxCombo = 1;
  private comboDecayTimer = 0;

  private hp = 100;
  private maxHp = 100;
  private shieldAvailable = false;
  private invulnTimer = 0;

  // Hero physics
  private targetLane = 1;
  private heroX = 0;
  private heroY = 0;
  private heroVy = 0;
  private isGrounded = true;
  private jumpsUsed = 0;
  private slideTimer = 0;
  private dashTimer = 0;
  private dashCooldownTimer = 0;
  private dashTrailAccum = 0;
  private wallSide: -1 | 0 | 1 = 0;
  private laneTilt = 0;

  // Combat
  private isFiring = false;
  private fireCooldown = 0;
  private ammo = 30;
  private isReloading = false;
  private reloadTimer = 0;
  private muzzleTimer = 0;

  // HUD throttle & banner
  private hudAccum = 0;
  private statusBanner: string | null = null;
  private statusBannerTimer = 0;
  private cameraShake = 0;

  // Shared materials/geoms for bullets & particles
  private bulletGeo = new THREE.BoxGeometry(0.14, 0.14, 1.35);
  private particleGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  private lowBarrierMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.35,
  });
  private hazardNeonMat = new THREE.MeshStandardMaterial({
    color: 0xff2a85,
    emissive: 0xff1e6e,
    emissiveIntensity: 2.0,
  });
  private gantryLaserMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
  });

  constructor(
    container: HTMLElement,
    progression: PlayerProgression,
    skin: SkinConfig,
    weapon: WeaponConfig,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.progression = progression;
    this.skin = skin;
    this.weapon = weapon;
    this.callbacks = callbacks;
    this.ammo = weapon.magSize;

    this.initRendererAndScene();
    this.buildWorld();
    this.resetTrackForMenu();
    this.startLoop();
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRendererAndScene() {
    this.isSoftwareGl = this.detectSoftwareWebGL();
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.maxPixelRatio = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.currentPixelRatio = this.maxPixelRatio;
    this.renderer.setPixelRatio(this.currentPixelRatio);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    // Warm-purple atmospheric distance fog (never grey)
    this.scene.fog = new THREE.Fog(0x2e1047, 110, 290);

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.2, 520);
    this.camera.position.set(0, 4.3, 7.6);
    this.camera.lookAt(0, 1.8, -14);

    // Mandatory RoomEnvironment IBL for rich metallic/stone specular highlights
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm directional sunset light + purple ambient fill + sunset rim
    const keyLight = new THREE.DirectionalLight(0xffd2a6, 2.2);
    keyLight.position.set(12, 22, 10);
    keyLight.target.position.set(0, 0, -6);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.camera.left = -11;
    keyLight.shadow.camera.right = 11;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.018;
    this.scene.add(keyLight);
    this.scene.add(keyLight.target);

    const hemiLight = new THREE.HemisphereLight(0x9a78ff, 0x240f3d, 1.2);
    this.scene.add(hemiLight);

    const purpleAmbient = new THREE.AmbientLight(0x4b2473, 0.35);
    this.scene.add(purpleAmbient);

    const sunsetRim = new THREE.DirectionalLight(0xff6b2b, 0.95);
    sunsetRim.position.set(-16, 11, -30);
    this.scene.add(sunsetRim);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.concreteTex = createCrackedConcreteTexture(maxAniso);
    this.concreteTex.repeat.set(1.5, 3.0);
    this.facadeTex = createBuildingFacadeTexture(maxAniso);
    this.wallRunTex = createWallRunTexture(maxAniso);
    this.shadowTex = createContactShadowTexture();
    this.glowSpriteTex = createGlowSpriteTexture();
    this.charTextures = {
      fabricTex: createFabricWeaveTexture(maxAniso),
      strapTex: createStrapTexture(maxAniso),
      armorTex: createArmorMetalTexture(maxAniso),
    };
    setSoldierArmorTexture(this.charTextures.armorTex);

    // Shared track & rooftop materials
    this.roofTopMat = new THREE.MeshStandardMaterial({
      map: this.concreteTex,
      roughness: 0.48,
      metalness: 0.28,
      envMapIntensity: 1.25,
    });
    this.roofBodyMat = new THREE.MeshStandardMaterial({
      color: 0x100c20,
      roughness: 0.72,
      metalness: 0.25,
    });
    this.cyanEdgeMat = new THREE.MeshStandardMaterial({
      color: 0x00f5ff,
      emissive: 0x00f5ff,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    this.altEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xff2a85,
      emissive: 0xff2a85,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    });
    this.ventMat = new THREE.MeshStandardMaterial({
      color: 0x353c4f,
      roughness: 0.55,
      metalness: 0.45,
    });
    this.wallRunMat = new THREE.MeshStandardMaterial({
      map: this.wallRunTex,
      emissive: 0x00f5ff,
      emissiveMap: this.wallRunTex,
      emissiveIntensity: 1.0,
      roughness: 0.22,
      metalness: 0.45,
    });

    window.addEventListener('resize', this.handleResize);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebglError?.();
  };

  public handleResize = () => {
    if (this.disposed || !this.container) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private buildWorld() {
    this.skyDome = createSunsetSkyDome();
    this.scene.add(this.skyDome);

    const clouds = createCloudDeck();
    this.scene.add(clouds);

    // Hero
    this.hero = createHeroRig(this.skin, this.weapon, this.glowSpriteTex, this.charTextures);
    this.scene.add(this.hero.group);

    this.heroShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.55),
      new THREE.MeshBasicMaterial({
        map: this.shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      })
    );
    this.heroShadow.rotation.x = -Math.PI / 2;
    this.heroShadow.position.y = 0.03;
    this.scene.add(this.heroShadow);

    // SKY TITAN Boss Rig (reused across boss encounters)
    this.bossRig = createSkyTitanRig(this.glowSpriteTex, this.charTextures.armorTex);
    this.bossRig.group.visible = false;
    this.scene.add(this.bossRig.group);

    // Lane warning floor strips for Boss Minigun attacks
    const warnMat = new THREE.MeshBasicMaterial({
      color: 0xff2233,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let l = 0; l < 3; l++) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 34), warnMat.clone());
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(LANES[l], 0.05, -14);
      strip.visible = false;
      this.scene.add(strip);
      this.bossLaneWarnMeshes.push(strip);
    }

    // Layered cityscape buildings on both sides (stepped heights, roof trim, antennas, neon signs)
    const bldgMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.facadeTex,
      emissive: 0xffffff,
      emissiveMap: this.facadeTex,
      emissiveIntensity: 0.95,
      roughness: 0.45,
      metalness: 0.32,
    });
    const signMats = [
      new THREE.MeshStandardMaterial({ color: 0x00f5ff, emissive: 0x00f5ff, emissiveIntensity: 2.1 }),
      new THREE.MeshStandardMaterial({ color: 0xff2a85, emissive: 0xff2a85, emissiveIntensity: 2.1 }),
      new THREE.MeshStandardMaterial({ color: 0xff7b00, emissive: 0xff7b00, emissiveIntensity: 2.1 }),
    ];
    const antennaGeo = new THREE.CylinderGeometry(0.08, 0.14, 5.5, 6);
    const beaconGeo = new THREE.SphereGeometry(0.24, 6, 6);

    for (let i = 0; i < 22; i++) {
      const bGroup = new THREE.Group();
      const isLeft = i % 2 === 0;
      const w = 9 + (i % 3) * 3.2;
      const h = 38 + (i % 5) * 12;
      const d = 13 + (i % 4) * 3;
      const mainMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat);
      mainMesh.position.y = h * 0.5 - 26;
      bGroup.add(mainMesh);

      const neonMat = signMats[i % signMats.length];
      // Stepped upper penthouse tier on alternating buildings
      if (i % 2 === 0) {
        const subH = 8 + (i % 3) * 4;
        const subMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, subH, d * 0.62), bldgMat);
        subMesh.position.y = h - 26 + subH * 0.5;
        bGroup.add(subMesh);

        const subTrim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.64, 0.32, d * 0.64), neonMat);
        subTrim.position.y = h - 26 + subH + 0.16;
        bGroup.add(subTrim);

        // Rooftop antenna + glowing tip
        const ant = new THREE.Mesh(antennaGeo, this.ventMat);
        ant.position.set(0, h - 26 + subH + 2.75, 0);
        bGroup.add(ant);
        const tip = new THREE.Mesh(beaconGeo, neonMat);
        tip.position.set(0, h - 26 + subH + 5.5, 0);
        bGroup.add(tip);
      } else {
        // Neon roof edge trim
        const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.35, d + 0.2), neonMat);
        roofTrim.position.y = h - 26 + 0.18;
        bGroup.add(roofTrim);
      }

      // Vertical neon sign strip facing the track corridor
      const signStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 7 + (i % 3) * 3, 1.4),
        signMats[(i + 1) % signMats.length]
      );
      signStrip.position.set(isLeft ? w * 0.5 + 0.15 : -w * 0.5 - 0.15, h * 0.5 - 20, 0);
      bGroup.add(signStrip);

      const x = isLeft ? -(14.5 + (i % 3) * 4.5) : 14.5 + (i % 3) * 4.5;
      const z = 12 - Math.floor(i / 2) * 23;
      bGroup.position.set(x, 0, z);
      this.scene.add(bGroup);
      this.sideBuildings.push({ group: bGroup, z });
    }

    // Midground Floating Islands
    for (let i = 0; i < 8; i++) {
      const scale = 0.78 + (i % 3) * 0.38;
      const island = createFloatingIsland(scale, this.facadeTex, i + 1, false);
      const side = i % 2 === 0 ? -1 : 1;
      const baseY = 5 + (i % 3) * 7;
      const z = -25 - i * 32;
      island.position.set(side * (28 + (i % 3) * 12), baseY, z);
      this.scene.add(island);
      this.floatingIslands.push({ group: island, z, baseY, phase: i * 1.1, speedMult: 0.35 });
    }

    // Distant Floating-Island Silhouettes
    for (let i = 0; i < 6; i++) {
      const scale = 1.3 + (i % 3) * 0.45;
      const sil = createFloatingIsland(scale, this.facadeTex, i + 10, true);
      const side = i % 2 === 0 ? -1 : 1;
      const baseY = 10 + (i % 3) * 9;
      const z = -85 - i * 42;
      sil.position.set(side * (56 + (i % 2) * 22), baseY, z);
      this.scene.add(sil);
      this.floatingIslands.push({ group: sil, z, baseY, phase: i * 1.7, speedMult: 0.14 });
    }

    // Wind / speed streaks pool (lightweight translucent lines rushing past player)
    const streakGeo = new THREE.BoxGeometry(0.045, 0.045, 3.2);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    for (let i = 0; i < 18; i++) {
      const mesh = new THREE.Mesh(streakGeo, streakMat);
      const x = (Math.random() > 0.5 ? 1 : -1) * (3.5 + Math.random() * 6.5);
      const y = 0.8 + Math.random() * 4.5;
      const z = -Math.random() * 55;
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.windStreaks.push({ mesh, x, y, z });
    }

    // Rooftop chunk pool
    for (let i = 0; i < CHUNK_POOL_COUNT; i++) {
      const chunk = this.createEmptyChunk();
      this.chunks.push(chunk);
      this.scene.add(chunk.group);
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private createEmptyChunk(): RooftopChunk {
    const group = new THREE.Group();
    return {
      group,
      zStart: 0,
      length: 22,
      gapAfter: 0,
      obstacles: [],
      wallPanels: [],
    };
  }

  private clearChunkContents(chunk: RooftopChunk) {
    while (chunk.group.children.length > 0) {
      const child = chunk.group.children[0];
      chunk.group.remove(child);
    }
    chunk.obstacles = [];
    chunk.wallPanels = [];
  }

  private populateChunk(chunk: RooftopChunk, zStart: number, safeMode: boolean) {
    this.clearChunkContents(chunk);
    chunk.zStart = zStart;

    const length = safeMode ? 24 : 18 + Math.floor(Math.random() * 8);
    chunk.length = length;

    const chunkDist = this.distance + Math.max(0, -zStart);
    const isWarmup = chunkDist < 100;
    const isEarlyRun = chunkDist < 200;

    const nearBossDist = chunkDist % 450;
    const inBossApproach = chunkDist > 380 && (nearBossDist >= 410 || nearBossDist <= 40);
    const addGap = !safeMode && !this.bossActive && !inBossApproach && chunkDist > 90 && Math.random() < (isEarlyRun ? 0.22 : 0.34);
    chunk.gapAfter = addGap ? 8.5 + Math.min(3.5, (this.currentSpeed - 24) * 0.14) : 0;

    // Cracked Dark-Stone Rooftop Surface (reusing shared materials for smooth mobile performance)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(TRACK_WIDTH, 0.5, length), this.roofTopMat);
    deck.position.set(0, -0.25, -length / 2);
    deck.receiveShadow = true;
    chunk.group.add(deck);

    const buildingMass = new THREE.Mesh(new THREE.BoxGeometry(TRACK_WIDTH - 0.3, 18, length - 0.2), this.roofBodyMat);
    buildingMass.position.set(0, -9.5, -length / 2);
    chunk.group.add(buildingMass);

    // Glowing cyan edge lines along rooftops (+ subtle magenta curb stripe on alternating chunks)
    const rightMat = Math.random() < 0.7 ? this.cyanEdgeMat : this.altEdgeMat;
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, length), this.cyanEdgeMat);
    leftRail.position.set(-TRACK_WIDTH / 2 + 0.08, 0.1, -length / 2);
    chunk.group.add(leftRail);

    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, length), rightMat);
    rightRail.position.set(TRACK_WIDTH / 2 - 0.08, 0.1, -length / 2);
    chunk.group.add(rightRail);

    // Rooftop parapet / AC vents on outside curb
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 1.8), this.ventMat);
    vent.position.set(Math.random() > 0.5 ? -4.85 : 4.85, 0.27, -length * 0.35);
    chunk.group.add(vent);

    // Wall-run holographic panel bridging the gap!
    if (chunk.gapAfter > 0) {
      const side: -1 | 1 = Math.random() > 0.5 ? 1 : -1;
      const wallLen = chunk.gapAfter + 4.5;
      const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.8, wallLen), this.wallRunMat);
      const zCenter = -(length + chunk.gapAfter * 0.5);
      wallMesh.position.set(side * (TRACK_WIDTH / 2 + 0.15), 2.1, zCenter);
      chunk.group.add(wallMesh);
      chunk.wallPanels.push({
        side,
        zStartLocal: -length + 2.0,
        length: wallLen,
        mesh: wallMesh,
      });
    }

    chunk.group.position.set(0, 0, zStart);

    if (safeMode) return;

    // Reserve at least one guaranteed clear lane in every chunk
    const safeLane = Math.floor(Math.random() * 3);
    const hazardLanes = [0, 1, 2].filter((l) => l !== safeLane);

    // Obstacles: gentler warm-up in first 100m
    const obstacleChance = isWarmup ? 0.35 : isEarlyRun ? 0.62 : 0.82;
    if (!this.bossActive && Math.random() < obstacleChance) {
      const lane = hazardLanes[Math.floor(Math.random() * hazardLanes.length)];
      const zLocal = -(4 + Math.random() * (length - 9));
      const isHigh = Math.random() < 0.42;

      if (isHigh) {
        // Overhead neon laser gantry — SLIDE underneath!
        const gGroup = new THREE.Group();
        const postL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.24), this.lowBarrierMat);
        postL.position.set(-1.35, 1.6, 0);
        const postR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.24), this.lowBarrierMat);
        postR.position.set(1.35, 1.6, 0);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.45, 0.42), this.lowBarrierMat);
        beam.position.set(0, 2.25, 0);
        const laserBar = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.2, 0.48), this.gantryLaserMat);
        laserBar.position.set(0, 1.42, 0);
        gGroup.add(postL, postR, beam, laserBar);
        gGroup.position.set(LANES[lane], 0, zLocal);
        chunk.group.add(gGroup);
        chunk.obstacles.push({ type: 'high', lane, zLocal, mesh: gGroup, hit: false });
      } else {
        // Low rooftop concrete/neon barrier — JUMP over!
        const bGroup = new THREE.Group();
        const block = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 0.65), this.lowBarrierMat);
        block.position.set(0, 0.52, 0);
        block.castShadow = true;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.22, 0.7), this.hazardNeonMat);
        stripe.position.set(0, 0.92, 0);
        bGroup.add(block, stripe);
        bGroup.position.set(LANES[lane], 0, zLocal);
        chunk.group.add(bGroup);
        chunk.obstacles.push({ type: 'low', lane, zLocal, mesh: bGroup, hit: false });
      }
    }

    // Spawn core line & enemies in world space
    const worldZCenter = zStart - length * 0.55;
    if (Math.random() < 0.78) {
      const cLane = Math.random() < 0.5 ? safeLane : Math.floor(Math.random() * 3);
      const count = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        this.spawnCore(LANES[cLane], 1.05, zStart - 4 - i * 2.3);
      }
    }

    if (!this.bossActive) {
      // Check which lanes already have bots nearby so at least one lane stays completely clear of bots
      const nearbyBotLanes = new Set<number>();
      for (const existing of this.enemies) {
        if (Math.abs(existing.z - worldZCenter) < 12) {
          nearbyBotLanes.add(existing.lane);
        }
      }
      const allowedBotLanes = hazardLanes.filter((l) => !nearbyBotLanes.has(l));
      const fallbackLanes = allowedBotLanes.length > 0 ? allowedBotLanes : hazardLanes;

      // Reduced soldier/enemy density in first 100m and first 200m
      const enemyChance = isWarmup
        ? 0.32
        : isEarlyRun
          ? 0.48
          : Math.min(0.92, 0.6 + this.distance * 0.0007);

      if (Math.random() < enemyChance && fallbackLanes.length > 0 && nearbyBotLanes.size < 2) {
        const eLane = fallbackLanes[Math.floor(Math.random() * fallbackLanes.length)];
        // Fewer ground soldiers in first 200m (mostly drones early)
        const droneWeight = isWarmup ? 0.78 : isEarlyRun ? 0.72 : 0.56;
        const isDrone = Math.random() < droneWeight;
        this.spawnEnemy(isDrone ? 'drone' : 'soldier', eLane, worldZCenter - 2);
        nearbyBotLanes.add(eLane);
      }

      if (!isEarlyRun && Math.random() < 0.38 && nearbyBotLanes.size < 2) {
        const openSecondary = hazardLanes.filter((l) => !nearbyBotLanes.has(l));
        if (openSecondary.length > 0) {
          const eLane2 = openSecondary[Math.floor(Math.random() * openSecondary.length)];
          this.spawnEnemy('drone', eLane2, worldZCenter - 7);
        }
      }
    }
  }

  private spawnCore(x: number, y: number, z: number, vy = 0) {
    const mesh = createCoreMesh();
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.cores.push({ x, y, z, vy, magnetized: false, mesh });
  }

  private spawnEnemy(type: 'drone' | 'soldier', lane: number, z: number) {
    const scaleHp = 1 + Math.floor(this.distance / 350) * 0.35;
    if (type === 'drone') {
      const rig = createDroneRig(this.shadowTex);
      const y = 2.4 + Math.random() * 0.7;
      rig.group.position.set(LANES[lane], y, z);
      this.scene.add(rig.group);
      const hp = Math.round(28 * scaleHp);
      this.enemies.push({
        id: this.nextEnemyId++,
        type: 'drone',
        lane,
        x: LANES[lane],
        y,
        z,
        hp,
        maxHp: hp,
        bobPhase: Math.random() * Math.PI * 2,
        fireCooldown: 1.5 + Math.random() * 1.5,
        mesh: rig.group,
        droneRig: rig,
      });
    } else {
      const rig = createSoldierRig(this.shadowTex);
      rig.position.set(LANES[lane], 0, z);
      this.scene.add(rig);
      const hp = Math.round(38 * scaleHp);
      this.enemies.push({
        id: this.nextEnemyId++,
        type: 'soldier',
        lane,
        x: LANES[lane],
        y: 0,
        z,
        hp,
        maxHp: hp,
        bobPhase: 0,
        fireCooldown: 1.3 + Math.random() * 1.4,
        mesh: rig,
      });
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    color: number,
    count: number,
    speed: number,
    scale = 1,
    gravity = 12
  ) {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(scale);
      this.scene.add(mesh);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI - Math.PI * 0.3;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        mesh,
        vx: Math.cos(theta) * Math.cos(phi) * spd,
        vy: Math.abs(Math.sin(phi)) * spd + 2,
        vz: Math.sin(theta) * Math.cos(phi) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        scaleStart: scale,
        gravity,
      });
    }
  }

  private clearActiveEntities() {
    this.enemies.forEach((e) => this.scene.remove(e.mesh));
    this.enemies = [];
    this.cores.forEach((c) => this.scene.remove(c.mesh));
    this.cores = [];
    this.bullets.forEach((b) => this.scene.remove(b.mesh));
    this.bullets = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
    this.bossWarnLanes = [];
    this.bossWarnTimer = 0;
    this.bossLaneWarnMeshes.forEach((m) => (m.visible = false));
    this.pendingBossExplosions = [];
  }

  private resetTrackForMenu() {
    this.clearActiveEntities();
    this.bossActive = false;
    this.bossRig.group.visible = false;
    let cursorZ = 10;
    for (let i = 0; i < this.chunks.length; i++) {
      this.populateChunk(this.chunks[i], cursorZ, true);
      cursorZ -= this.chunks[i].length + this.chunks[i].gapAfter;
    }
    this.heroX = 0;
    this.heroY = 0;
    this.targetLane = 1;
    this.invulnTimer = 0;
    this.hero.bodyPivot.visible = true;
    this.hero.group.position.set(0, 0, 0);
  }

  public startRun(progression: PlayerProgression, skin: SkinConfig, weapon: WeaponConfig) {
    this.progression = progression;
    this.skin = skin;
    this.weapon = weapon;
    this.hero.applySkin(skin);
    this.hero.applyWeapon(weapon);

    this.clearActiveEntities();
    this.bossActive = false;
    this.bossRig.group.visible = false;
    this.nextBossDistance = 450;
    this.bossesDefeated = 0;

    this.distance = 0;
    this.score = 0;
    this.baseSpeed = 24;
    this.currentSpeed = 24;
    this.runCores = 0;
    this.kills = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboDecayTimer = 0;

    this.maxHp = 100;
    this.hp = 100;
    this.shieldAvailable = progression.upgrades.shieldRevive > 0;
    this.hero.shieldShell.visible = this.shieldAvailable;
    this.invulnTimer = 0;
    this.hero.bodyPivot.visible = true;

    this.targetLane = 1;
    this.heroX = 0;
    this.heroY = 0;
    this.heroVy = 0;
    this.isGrounded = true;
    this.jumpsUsed = 0;
    this.slideTimer = 0;
    this.dashTimer = 0;
    this.dashCooldownTimer = 0;
    this.wallSide = 0;
    this.laneTilt = 0;

    this.isFiring = false;
    this.fireCooldown = 0;
    this.ammo = weapon.magSize;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.muzzleTimer = 0;
    this.statusBanner = null;
    this.statusBannerTimer = 0;

    let cursorZ = 12;
    for (let i = 0; i < this.chunks.length; i++) {
      this.populateChunk(this.chunks[i], cursorZ, i < 3);
      cursorZ -= this.chunks[i].length + this.chunks[i].gapAfter;
    }

    this.mode = 'playing';
    this.pushHud(true);
    soundEngine.startMusic();
  }

  public setMode(mode: 'menu' | 'playing' | 'paused' | 'gameover') {
    this.mode = mode;
    if (mode === 'menu') {
      this.isFiring = false;
      this.resetTrackForMenu();
      soundEngine.stopMusic();
    } else if (mode === 'paused' || mode === 'gameover') {
      this.isFiring = false;
    }
  }

  public updateEquipment(progression: PlayerProgression, skin: SkinConfig, weapon: WeaponConfig) {
    this.progression = progression;
    this.skin = skin;
    this.weapon = weapon;
    this.hero.applySkin(skin);
    this.hero.applyWeapon(weapon);
  }

  // Player Input Handlers
  public inputLane(delta: -1 | 1) {
    if (this.mode !== 'playing') return;
    const next = THREE.MathUtils.clamp(this.targetLane + delta, 0, 2);
    if (next !== this.targetLane) {
      this.targetLane = next;
    }
  }

  public inputJump() {
    if (this.mode !== 'playing') return;
    const maxJumps = this.progression.upgrades.doubleJump > 0 ? 2 : 1;

    if (this.wallSide !== 0) {
      // Jump off wall toward center
      this.wallSide = 0;
      this.heroVy = 15.8;
      this.isGrounded = false;
      this.jumpsUsed = 1;
      if (this.targetLane === 0) this.targetLane = 1;
      if (this.targetLane === 2) this.targetLane = 1;
      soundEngine.playJump(false);
      return;
    }

    if (this.isGrounded || this.jumpsUsed < maxJumps) {
      const isSecond = !this.isGrounded && this.jumpsUsed === 1;
      const doubleBoost = isSecond
        ? 14.2 + (this.progression.upgrades.doubleJump - 1) * 1.15
        : 15.6;
      this.heroVy = doubleBoost;
      this.isGrounded = false;
      this.slideTimer = 0;
      this.jumpsUsed++;
      if (isSecond) {
        this.spawnParticles(this.heroX, this.heroY + 0.2, 0, 0x00f5ff, 10, 5, 0.9, 6);
      }
      soundEngine.playJump(isSecond);
    }
  }

  public inputSlide() {
    if (this.mode !== 'playing') return;
    if (this.wallSide !== 0) {
      this.wallSide = 0;
    }
    if (!this.isGrounded) {
      // Fast drop into slide
      this.heroVy = Math.min(this.heroVy, -26);
    }
    this.slideTimer = 0.65;
  }

  public inputDash() {
    if (this.mode !== 'playing') return;
    if (this.dashCooldownTimer > 0 || this.dashTimer > 0) return;
    const cd = Math.max(1.2, 3.2 - this.progression.upgrades.dashCooldown * 0.4);
    this.dashTimer = 0.36;
    this.dashCooldownTimer = cd;
    this.slideTimer = 0;
    this.cameraShake = 0.22;
    this.spawnParticles(this.heroX, this.heroY + 1.0, 0.3, 0x00f5ff, 14, 7, 1.1, 2);
    soundEngine.playDash();
  }

  public setFiring(firing: boolean) {
    if (this.mode !== 'playing') {
      this.isFiring = false;
      return;
    }
    this.isFiring = firing;
  }

  private setBanner(text: string, duration = 2.0) {
    this.statusBanner = text;
    this.statusBannerTimer = duration;
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(0.05, rawDt);
      this.elapsed += dt;

      // Dynamic-resolution guard on GPU devices: gradually step down DPR toward 1.25 floor if FPS drops
      if (!this.isSoftwareGl && this.maxPixelRatio > 1.25 && rawDt > 0 && rawDt < 0.25) {
        this.perfTimeAccum += rawDt;
        this.perfFrameCount++;
        if (this.perfTimeAccum >= 1.0 && this.perfFrameCount >= 10) {
          const avgDt = this.perfTimeAccum / this.perfFrameCount;
          const floorDpr = Math.min(1.25, this.maxPixelRatio);
          if (avgDt > 0.022 && this.currentPixelRatio > floorDpr) {
            this.perfGoodWindows = 0;
            this.currentPixelRatio = Math.max(floorDpr, +(this.currentPixelRatio - 0.15).toFixed(2));
            this.renderer.setPixelRatio(this.currentPixelRatio);
          } else if (avgDt < 0.0172 && this.currentPixelRatio < this.maxPixelRatio) {
            this.perfGoodWindows++;
            if (this.perfGoodWindows >= 3) {
              this.perfGoodWindows = 0;
              this.currentPixelRatio = Math.min(this.maxPixelRatio, +(this.currentPixelRatio + 0.1).toFixed(2));
              this.renderer.setPixelRatio(this.currentPixelRatio);
            }
          } else {
            this.perfGoodWindows = 0;
          }
          this.perfTimeAccum = 0;
          this.perfFrameCount = 0;
        }
      }

      if (this.mode === 'menu') {
        this.updateMenuWorld(dt);
      } else if (this.mode === 'playing') {
        this.updatePlaying(dt);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateMenuWorld(dt: number) {
    const scrollSpeed = 14;
    this.scrollEnvironment(scrollSpeed, dt);
    this.hero.updatePose(this.elapsed, 18, true, false, false, 0, 0, 0, dt);
    this.hero.group.position.set(0, 0, 0);
    this.heroShadow.position.set(0, 0.03, 0);

    // Subtle cinematic camera orbit on menu
    this.camera.position.x = Math.sin(this.elapsed * 0.45) * 1.4;
    this.camera.position.y = 3.7 + Math.sin(this.elapsed * 0.6) * 0.25;
    this.camera.position.z = 6.6;
    this.camera.lookAt(0, 1.7, -14);
  }

  private scrollEnvironment(speed: number, dt: number) {
    const dz = speed * dt;

    // Recycle rooftop chunks
    let furthestZ = Infinity;
    for (const c of this.chunks) {
      c.zStart += dz;
      c.group.position.z = c.zStart;
      const endZ = c.zStart - c.length - c.gapAfter;
      if (endZ < furthestZ) furthestZ = endZ;
    }

    for (const c of this.chunks) {
      if (c.zStart - c.length - c.gapAfter > 22) {
        this.populateChunk(c, furthestZ, this.mode === 'menu');
        furthestZ -= c.length + c.gapAfter;
      }
    }

    // Side buildings
    for (const b of this.sideBuildings) {
      b.z += dz;
      if (b.z > 32) {
        b.z -= 253;
      }
      b.group.position.z = b.z;
    }

    // Floating islands drift slower (parallax depth)
    for (const isl of this.floatingIslands) {
      isl.z += dz * isl.speedMult;
      if (isl.z > 40) {
        isl.z -= 260;
      }
      isl.group.position.z = isl.z;
      isl.group.position.y = isl.baseY + Math.sin(this.elapsed * 0.7 + isl.phase) * 1.2;
    }

    // Wind / speed streaks rushing past player
    const streakDz = dz * 1.45;
    for (const ws of this.windStreaks) {
      ws.z += streakDz;
      if (ws.z > 10) {
        ws.z = -50 - Math.random() * 20;
        ws.x = (Math.random() > 0.5 ? 1 : -1) * (3.2 + Math.random() * 6.5);
        ws.y = 0.8 + Math.random() * 4.5;
      }
      ws.mesh.position.set(ws.x, ws.y, ws.z);
    }
  }

  private getGroundAndWallAtZero(): { hasGround: boolean; wallSide: -1 | 0 | 1 } {
    let hasGround = false;
    let wallSide: -1 | 0 | 1 = 0;

    for (const c of this.chunks) {
      const zFront = c.zStart;
      const zBack = c.zStart - c.length;
      if (zFront >= -0.55 && zBack <= 0.55) {
        hasGround = true;
      }
      for (const wp of c.wallPanels) {
        const wFront = c.zStart + wp.zStartLocal;
        const wBack = wFront - wp.length;
        if (wFront >= -0.6 && wBack <= 0.6) {
          wallSide = wp.side;
        }
      }
    }
    return { hasGround, wallSide };
  }

  private updatePlaying(dt: number) {
    // Timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.slideTimer > 0) this.slideTimer = Math.max(0, this.slideTimer - dt);
    if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - dt);
    if (this.dashCooldownTimer > 0) this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dt);
    if (this.muzzleTimer > 0) this.muzzleTimer = Math.max(0, this.muzzleTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 2.5);
    if (this.statusBannerTimer > 0) {
      this.statusBannerTimer -= dt;
      if (this.statusBannerTimer <= 0) this.statusBanner = null;
    }

    // Combo decay
    if (this.combo > 1) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) {
        this.combo = 1;
      }
    }

    // Reloading
    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        this.ammo = this.weapon.magSize;
        soundEngine.playReload();
      }
    }

    // Speed escalation
    this.baseSpeed = Math.min(48, 24 + this.distance * 0.014 + this.bossesDefeated * 3.5);
    const dashMult = this.dashTimer > 0 ? 1.75 : 1.0;
    this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, this.baseSpeed * dashMult, 8, dt);

    const distDelta = this.currentSpeed * dt;
    this.distance += distDelta;
    this.score += distDelta * 1.5 * (1 + (this.combo - 1) * 0.15);

    // Trigger SKY TITAN every 450m
    if (!this.bossActive && this.distance >= this.nextBossDistance) {
      this.spawnBoss();
    }

    // Scroll world
    this.scrollEnvironment(this.currentSpeed, dt);

    // Hero horizontal lane damping
    const prevX = this.heroX;
    this.heroX = THREE.MathUtils.damp(this.heroX, LANES[this.targetLane], 15, dt);
    const vx = (this.heroX - prevX) / Math.max(0.001, dt);
    this.laneTilt = THREE.MathUtils.clamp(-vx * 0.032, -0.35, 0.35);

    // Ground & Wall-Run check
    const { hasGround, wallSide: panelSide } = this.getGroundAndWallAtZero();

    if (
      panelSide !== 0 &&
      ((panelSide === -1 && this.targetLane === 0) || (panelSide === 1 && this.targetLane === 2)) &&
      (!hasGround || !this.isGrounded)
    ) {
      this.wallSide = panelSide;
      this.heroVy = 0;
      this.heroY = Math.max(1.5, THREE.MathUtils.damp(this.heroY, 2.0, 8, dt));
      this.isGrounded = false;
      this.jumpsUsed = 1;
      if (Math.random() < 0.45) {
        this.spawnParticles(this.heroX + panelSide * 0.4, this.heroY, 0.2, 0x00f5ff, 1, 3.5, 0.6, 5);
      }
    } else {
      this.wallSide = 0;
      const wasGrounded = this.isGrounded;
      this.heroVy -= 41 * dt;
      this.heroY += this.heroVy * dt;

      if (hasGround && this.heroY <= 0) {
        if (!wasGrounded && this.heroVy < -8) {
          // Landing dust puff!
          this.spawnParticles(this.heroX, 0.15, 0, 0x94a3b8, 7, 4.5, 0.85, 8);
        }
        this.heroY = 0;
        this.heroVy = 0;
        this.isGrounded = true;
        this.jumpsUsed = 0;
      } else if (!hasGround && this.heroY <= 0) {
        this.isGrounded = false;
      }

      // Fell into rooftop gap
      if (this.heroY < -3.2) {
        this.applyDamage(40, 'GAP FALL!');
        this.heroY = 3.2;
        this.heroVy = 6;
        this.jumpsUsed = 1;
      }
    }

    // Dash trail VFX
    if (this.dashTimer > 0) {
      this.dashTrailAccum += dt;
      if (this.dashTrailAccum > 0.025) {
        this.dashTrailAccum = 0;
        this.spawnParticles(this.heroX, this.heroY + 0.9, 0.45, 0x00f5ff, 2, 3.2, 1.1, 0);
      }
    }

    this.hero.group.position.set(this.heroX, this.heroY, 0);
    // Visible blink/flash during post-hit invulnerability
    this.hero.bodyPivot.visible =
      this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 16) % 2 === 0;
    this.hero.updatePose(
      this.elapsed,
      this.currentSpeed,
      this.isGrounded,
      this.slideTimer > 0,
      this.dashTimer > 0,
      this.wallSide,
      this.laneTilt,
      this.muzzleTimer,
      dt
    );

    this.heroShadow.visible = hasGround;
    const shadowScale = THREE.MathUtils.clamp(1.25 - this.heroY * 0.14, 0.35, 1.25);
    this.heroShadow.position.set(this.heroX, 0.03, 0);
    this.heroShadow.scale.set(shadowScale, shadowScale, 1);

    // Camera follow + FOV speed surge
    const targetFov = this.dashTimer > 0 ? 74 : 62 + Math.min(8, (this.currentSpeed - 24) * 0.28);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    this.camera.updateProjectionMatrix();

    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.heroX * 0.52, 8, dt) + shakeX;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 4.1 + this.heroY * 0.45, 8, dt) + shakeY;
    this.camera.position.z = 7.4;
    this.camera.lookAt(this.heroX * 0.35, 1.7 + this.heroY * 0.35, -16);

    // Firing
    if (this.isFiring && !this.isReloading && this.fireCooldown <= 0) {
      this.firePlayerWeapon();
    }

    this.updateObstaclesCollision();
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateBullets(dt);
    this.updateCores(dt);
    this.updateParticles(dt);

    // Update throttled HUD
    this.hudAccum += dt;
    if (this.hudAccum >= 0.05) {
      this.hudAccum = 0;
      this.pushHud(false);
    }
  }

  private firePlayerWeapon() {
    if (this.ammo <= 0) {
      this.isReloading = true;
      this.reloadTimer = this.weapon.reloadTime;
      return;
    }

    this.ammo--;
    this.fireCooldown = 1 / this.weapon.fireRate;
    this.muzzleTimer = 0.05;
    soundEngine.playGunshot(this.weapon.id === 'solar_rail' ? 0.78 : 1.0);

    const startX = this.heroX + 0.32;
    const startY = this.heroY + (this.slideTimer > 0 ? 0.6 : 1.18);
    const startZ = -0.65;

    const bulletSpeed = 95;
    let vxBase = 0;
    let vyBase = 0;
    let vzBase = -bulletSpeed;

    if (this.bossActive) {
      // Aim directly toward SKY TITAN's pulsing chest reactor core from any dodging lane
      const corePos = this.bossRig.coreWorldPos;
      const targetX = corePos.x;
      const targetY = corePos.y;
      const targetZ = this.bossZ + 1.55;
      const dx = targetX - startX;
      const dy = targetY - startY;
      const dz = targetZ - startZ;
      const len = Math.max(0.01, Math.hypot(dx, dy, dz));
      vxBase = (dx / len) * bulletSpeed;
      vyBase = (dy / len) * bulletSpeed;
      vzBase = (dz / len) * bulletSpeed;
    } else {
      // Determine vertical aim target (drone or soldier or level)
      let aimY = startY;
      const aheadDrone = this.enemies.find(
        (e) => e.type === 'drone' && e.z < -1 && e.z > -55 && Math.abs(e.x - this.heroX) < 2.2
      );
      if (aheadDrone) {
        aimY = aheadDrone.y;
      } else {
        const aheadSoldier = this.enemies.find(
          (e) => e.type === 'soldier' && e.z < -1 && e.z > -55 && Math.abs(e.x - this.heroX) < 2.0
        );
        if (aheadSoldier) aimY = 1.15;
      }
      const dz = -24;
      const dy = aimY - startY;
      const len = Math.hypot(dy, dz);
      vyBase = (dy / len) * bulletSpeed;
      vzBase = (dz / len) * bulletSpeed;
    }

    const spreadOffsets =
      this.weapon.spreadCount === 3
        ? [-4.2, 0, 4.2]
        : this.weapon.spreadCount === 2
          ? [-1.6, 1.6]
          : [0];

    for (const vxOff of spreadOffsets) {
      const mat = new THREE.MeshBasicMaterial({ color: this.weapon.tracerColor });
      const mesh = new THREE.Mesh(this.bulletGeo, mat);
      mesh.position.set(startX, startY, startZ);
      this.scene.add(mesh);
      this.bullets.push({
        fromPlayer: true,
        x: startX,
        y: startY,
        z: startZ,
        vx: vxBase + vxOff,
        vy: vyBase,
        vz: vzBase,
        damage: this.weapon.damage,
        mesh,
        life: 0.85,
      });
    }

    if (this.ammo <= 0) {
      this.isReloading = true;
      this.reloadTimer = this.weapon.reloadTime;
    }
  }

  private updateObstaclesCollision() {
    if (this.bossActive) return;
    const heroHeight = this.slideTimer > 0 ? 0.9 : 1.85;
    for (const c of this.chunks) {
      for (const obs of c.obstacles) {
        if (obs.hit) continue;
        const worldZ = c.zStart + obs.zLocal;
        if (Math.abs(worldZ) < 0.85 && Math.abs(this.heroX - LANES[obs.lane]) < 1.15) {
          if (obs.type === 'low') {
            if (this.heroY < 1.0) {
              obs.hit = true;
              if (this.dashTimer > 0) {
                this.spawnParticles(LANES[obs.lane], 0.8, 0, 0x00f5ff, 10, 7, 1.0, 10);
                obs.mesh.visible = false;
              } else {
                this.applyDamage(25, 'BARRIER HIT');
              }
            }
          } else {
            // High laser gantry: safe if sliding or jumping completely above 3.0m
            if (this.heroY + heroHeight > 1.32 && this.heroY < 2.95) {
              obs.hit = true;
              if (this.dashTimer > 0) {
                this.spawnParticles(LANES[obs.lane], 1.8, 0, 0xfacc15, 10, 7, 1.0, 10);
              } else {
                this.applyDamage(25, 'GANTRY HIT');
              }
            }
          }
        }
      }
    }
  }

  private updateEnemies(dt: number) {
    const dz = this.currentSpeed * dt;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.z += dz;
      if (e.type === 'drone') {
        e.bobPhase += dt * 4;
        e.mesh.position.set(e.x, e.y + Math.sin(e.bobPhase) * 0.28, e.z);
        e.droneRig?.rotors.forEach((r) => (r.rotation.y += dt * 32));
      } else {
        e.mesh.position.set(e.x, e.y, e.z);
      }

      // Enemy shoots occasional telegraphed bolt when ahead at distance > 180m
      if (this.distance > 180 && e.z < -12 && e.z > -42) {
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0) {
          e.fireCooldown = 2.6 + Math.random() * 1.4;
          const bMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
          const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bMat);
          const by = e.type === 'drone' ? e.y : 1.2;
          bMesh.position.set(e.x, by, e.z + 0.6);
          this.scene.add(bMesh);
          this.bullets.push({
            fromPlayer: false,
            x: e.x,
            y: by,
            z: e.z + 0.6,
            vx: 0,
            vy: 0,
            vz: this.currentSpeed + 22,
            damage: 15,
            mesh: bMesh,
            life: 1.8,
          });
        }
      }

      // Hero collision with enemy (15 HP)
      if (Math.abs(e.z) < 1.1 && Math.abs(this.heroX - e.x) < 1.25) {
        const yOverlap =
          e.type === 'drone'
            ? Math.abs(this.heroY + 1.0 - e.y) < 1.35
            : this.heroY < 1.85;
        if (yOverlap) {
          if (this.dashTimer > 0) {
            this.destroyEnemy(i, true);
            continue;
          } else {
            this.applyDamage(15, e.type === 'drone' ? 'DRONE COLLISION' : 'BOT COLLISION');
            this.destroyEnemy(i, false);
            continue;
          }
        }
      }

      if (e.z > 8) {
        this.scene.remove(e.mesh);
        this.enemies.splice(i, 1);
      }
    }
  }

  private destroyEnemy(index: number, byDash: boolean) {
    const e = this.enemies[index];
    this.spawnParticles(e.x, e.y + 0.8, e.z, 0xff6b00, 14, 9, 1.2, 12);
    this.spawnParticles(e.x, e.y + 0.8, e.z, 0x00f5ff, 8, 7, 0.9, 6);
    soundEngine.playExplosion(false);

    // Drop 2–3 energy cores
    const dropCount = byDash ? 3 : 2;
    for (let k = 0; k < dropCount; k++) {
      this.spawnCore(e.x + (k - 1) * 0.45, e.y + 0.8, e.z - k * 0.8, 3.5);
    }

    this.kills++;
    this.combo = Math.min(10, this.combo + 1);
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboDecayTimer = 4.5;
    this.score += (byDash ? 180 : 120) * this.combo;
    if (byDash) this.setBanner('DASH SMASH!', 1.0);

    this.scene.remove(e.mesh);
    this.enemies.splice(index, 1);
  }

  private spawnBoss() {
    this.bossActive = true;
    const encounterIdx = this.bossesDefeated;
    this.bossMaxHp = 980 + encounterIdx * 320;
    this.bossHp = this.bossMaxHp;
    this.bossX = 0;
    this.bossTargetX = 0;
    this.bossZ = -34;
    this.bossAttackTimer = 2.2;
    this.bossBurstLeft = 0;
    this.bossWarnTimer = 0;
    this.bossWarnLanes = [];
    this.bossCoreFlash = 0;

    // Restore hero to full 100 HP and grant 3 seconds of invulnerability on boss arrival
    this.hp = this.maxHp;
    this.invulnTimer = 3.0;

    // Clear all active bots and barriers so the player can focus on dodging minigun & shooting core
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      this.scene.remove(this.enemies[i].mesh);
    }
    this.enemies = [];
    for (const c of this.chunks) {
      for (const obs of c.obstacles) {
        obs.hit = true;
        obs.mesh.visible = false;
      }
    }

    this.bossRig.group.visible = true;
    this.bossRig.group.position.set(0, 1.0, this.bossZ);
    this.bossRig.group.updateMatrixWorld(true);
    this.bossRig.updateAnimation(this.elapsed, false, this.elapsed);

    this.setBanner('SKY TITAN! FULL HP + SHIELD — SHOOT CHEST CORE!', 3.0);
    this.pushHud(true);
    soundEngine.playExplosion(true);
  }

  private updateBoss(dt: number) {
    // Staggered triple explosion queue even after boss finishes dying
    for (let i = this.pendingBossExplosions.length - 1; i >= 0; i--) {
      this.pendingBossExplosions[i] -= dt;
      if (this.pendingBossExplosions[i] <= 0) {
        this.pendingBossExplosions.splice(i, 1);
        this.spawnParticles(
          this.bossX + (Math.random() - 0.5) * 4,
          3.8 + (Math.random() - 0.5) * 2.5,
          -22,
          0xff6600,
          26,
          15,
          1.7,
          10
        );
        this.spawnParticles(this.bossX, 3.8, -22, 0x00f5ff, 14, 12, 1.4, 8);
        this.cameraShake = 0.45;
        soundEngine.playExplosion(true);
      }
    }

    if (!this.bossActive) return;

    this.bossZ = THREE.MathUtils.damp(this.bossZ, -23, 3.2, dt);
    if (Math.random() < 0.015) {
      this.bossTargetX = LANES[Math.floor(Math.random() * 3)] * 0.65;
    }
    this.bossX = THREE.MathUtils.damp(this.bossX, this.bossTargetX, 2.5, dt);

    const hoverY = 0.8 + Math.sin(this.elapsed * 2.4) * 0.35;
    this.bossRig.group.position.set(this.bossX, hoverY, this.bossZ);
    this.bossRig.group.updateMatrixWorld(true);

    if (this.bossCoreFlash > 0) {
      this.bossCoreFlash -= dt;
    }
    this.bossRig.setCoreFlash(this.bossCoreFlash);
    this.bossRig.updateAnimation(this.elapsed, this.bossBurstLeft > 0, this.elapsed);

    // Boss attack state machine
    if (this.bossWarnTimer > 0) {
      this.bossWarnTimer -= dt;
      const pulse = 0.35 + Math.abs(Math.sin(this.elapsed * 14)) * 0.5;
      this.bossLaneWarnMeshes.forEach((m, idx) => {
        m.visible = this.bossWarnLanes.includes(idx);
        (m.material as THREE.MeshBasicMaterial).opacity = pulse;
      });
      if (this.bossWarnTimer <= 0) {
        this.bossLaneWarnMeshes.forEach((m) => (m.visible = false));
        this.bossBurstLeft = 4;
        this.bossBurstCooldown = 0;
      }
    } else if (this.bossBurstLeft > 0) {
      this.bossBurstCooldown -= dt;
      if (this.bossBurstCooldown <= 0) {
        this.bossBurstLeft--;
        this.bossBurstCooldown = 0.24;
        for (const lane of this.bossWarnLanes) {
          const mat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
          const mesh = new THREE.Mesh(this.bulletGeo, mat);
          const bx = LANES[lane];
          const by = 1.05;
          const bz = this.bossZ + 2.2;
          mesh.position.set(bx, by, bz);
          this.scene.add(mesh);
          this.bullets.push({
            fromPlayer: false,
            x: bx,
            y: by,
            z: bz,
            vx: 0,
            vy: 0,
            vz: this.currentSpeed + 15,
            damage: 12,
            mesh,
            life: 2.2,
          });
        }
        soundEngine.playGunshot(0.62);
      }
    } else {
      this.bossAttackTimer -= dt;
      if (this.bossAttackTimer <= 0) {
        this.bossAttackTimer = Math.max(1.6, 2.5 - this.bossesDefeated * 0.2);
        // Telegraph 1 lane (or 2 at <50% HP) with at least 1 guaranteed safe lane
        const all = [0, 1, 2];
        const safe = Math.floor(Math.random() * 3);
        const attackCount = this.bossHp < this.bossMaxHp * 0.45 ? 2 : 1;
        const candidates = all.filter((l) => l !== safe);
        this.bossWarnLanes = attackCount === 2 ? candidates : [candidates[Math.floor(Math.random() * candidates.length)]];
        this.bossWarnTimer = 1.45;
      }
    }
  }

  private defeatBoss() {
    this.bossActive = false;
    this.bossRig.group.visible = false;
    this.bossLaneWarnMeshes.forEach((m) => (m.visible = false));
    this.bossesDefeated++;
    this.nextBossDistance = Math.max(Math.floor(this.distance) + 180, 450 * (this.bossesDefeated + 1));

    // Triple explosion VFX!
    this.pendingBossExplosions = [0, 0.22, 0.44];

    const coreReward = 50 + (this.bossesDefeated - 1) * 20;
    this.setBanner(`SKY TITAN DESTROYED! +${coreReward} CORES`, 3.0);
    this.runCores += coreReward;
    this.score += 1500 * this.bossesDefeated;
    this.kills += 1;

    // Bonus airborne core shower
    for (let i = 0; i < 9; i++) {
      this.spawnCore(LANES[i % 3], 1.2 + (i % 3) * 0.4, -18 - i * 2.2);
    }
  }

  private updateBullets(dt: number) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.mesh.position.set(b.x, b.y, b.z);

      let removed = false;

      if (b.fromPlayer) {
        // Check hit on enemies
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const e = this.enemies[ei];
          const hitY = e.type === 'drone' ? e.y : 1.15;
          if (Math.abs(b.z - e.z) < 1.8 && Math.abs(b.x - e.x) < 1.4 && Math.abs(b.y - hitY) < 1.45) {
            e.hp -= b.damage;
            this.spawnParticles(b.x, b.y, b.z, this.weapon.tracerColor, 4, 5, 0.7, 6);
            if (e.hp <= 0) {
              this.destroyEnemy(ei, false);
            }
            removed = true;
            break;
          }
        }

        // Check hit on SKY TITAN mech (swept Z check prevents high-speed tunneling)
        if (!removed && this.bossActive && b.z <= this.bossZ + 2.8 && b.z >= this.bossZ - 5.0) {
          const corePos = this.bossRig.coreWorldPos;
          const dxCore = Math.abs(b.x - corePos.x);
          const dyCore = Math.abs(b.y - corePos.y);
          if (dxCore < 2.2 && dyCore < 2.2) {
            // Direct hit on glowing chest reactor core!
            this.bossHp = Math.max(0, this.bossHp - b.damage);
            this.bossCoreFlash = 0.08;
            this.score += 35 * this.combo;
            this.spawnParticles(corePos.x, corePos.y, corePos.z + 0.6, 0x00f5ff, 6, 8, 0.9, 6);
            soundEngine.playBossHit(true);
            if (this.bossHp <= 0) {
              this.defeatBoss();
            }
            removed = true;
          } else if (Math.abs(b.x - this.bossX) < 4.5 && b.y < 8.5) {
            // Hit armored chassis — ricochet!
            this.spawnParticles(b.x, b.y, this.bossZ + 1.5, 0xffaa00, 4, 6, 0.7, 10);
            soundEngine.playBossHit(false);
            removed = true;
          }
        }
      } else {
        // Enemy / Boss projectile vs Hero
        const heroHeight = this.slideTimer > 0 ? 0.9 : 1.85;
        if (
          Math.abs(b.z) < 0.85 &&
          Math.abs(b.x - this.heroX) < 0.95 &&
          b.y >= this.heroY &&
          b.y <= this.heroY + heroHeight
        ) {
          if (this.dashTimer <= 0) {
            this.applyDamage(b.damage, 'ENEMY FIRE');
          }
          removed = true;
        }
      }

      if (removed || b.life <= 0) {
        this.scene.remove(b.mesh);
        this.bullets.splice(i, 1);
      }
    }
  }

  private updateCores(dt: number) {
    const magnetLevel = this.progression.upgrades.coreMagnet;
    const magnetRadius = 2.2 + magnetLevel * 1.9;
    const dz = this.currentSpeed * dt;

    for (let i = this.cores.length - 1; i >= 0; i--) {
      const c = this.cores[i];
      c.z += dz;
      if (c.vy !== 0 || c.y > 1.05) {
        c.vy -= 14 * dt;
        c.y = Math.max(1.05, c.y + c.vy * dt);
        if (c.y <= 1.05) c.vy = 0;
      }

      const dx = this.heroX - c.x;
      const dy = this.heroY + 0.95 - c.y;
      const dzHero = -c.z;
      const dist = Math.hypot(dx, dy, dzHero);

      if (dist < magnetRadius) {
        c.magnetized = true;
      }
      if (c.magnetized) {
        const pull = 28 * dt;
        const inv = 1 / Math.max(0.01, dist);
        c.x += dx * inv * pull;
        c.y += dy * inv * pull;
        c.z += dzHero * inv * pull;
      }

      c.mesh.position.set(c.x, c.y, c.z);
      c.mesh.rotation.y += dt * 3.8;

      if (dist < 1.35) {
        this.runCores++;
        this.score += 30 * this.combo;
        this.comboDecayTimer = Math.max(this.comboDecayTimer, 2.8);
        this.spawnParticles(c.x, c.y, c.z, 0x00f5ff, 5, 4.5, 0.7, 2);
        soundEngine.playCorePickup(this.combo);
        this.scene.remove(c.mesh);
        this.cores.splice(i, 1);
        continue;
      }

      if (c.z > 8) {
        this.scene.remove(c.mesh);
        this.cores.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const ratio = Math.max(0, p.life / p.maxLife);
      p.mesh.scale.setScalar(p.scaleStart * ratio);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private applyDamage(amount: number, reason: string) {
    if (this.invulnTimer > 0 || this.dashTimer > 0) return;

    this.hp -= amount;
    this.combo = 1;
    this.cameraShake = 0.35;
    this.invulnTimer = 2.0;

    if (this.hp <= 0) {
      if (this.shieldAvailable) {
        this.shieldAvailable = false;
        this.hero.shieldShell.visible = false;
        const reviveHp = 35 + this.progression.upgrades.shieldRevive * 10;
        this.hp = reviveHp;
        this.invulnTimer = 2.0;
        this.setBanner('SHIELD REVIVE ACTIVATED!', 2.0);
        this.spawnParticles(this.heroX, this.heroY + 1.0, 0, 0x38bdf8, 22, 10, 1.3, 4);
        soundEngine.playDamage(true);
        return;
      }

      this.hp = 0;
      this.mode = 'gameover';
      this.isFiring = false;
      this.invulnTimer = 0;
      this.hero.bodyPivot.visible = true;
      this.spawnParticles(this.heroX, this.heroY + 1.0, 0, 0xf97316, 20, 10, 1.2, 8);
      soundEngine.playDamage(false);
      this.pushHud(true);

      this.callbacks.onGameOver({
        score: Math.floor(this.score),
        distance: Math.floor(this.distance),
        coresEarned: this.runCores,
        kills: this.kills,
        bossesDefeated: this.bossesDefeated,
        maxCombo: this.maxCombo,
      });
      return;
    }

    this.setBanner(reason, 0.9);
    this.spawnParticles(this.heroX, this.heroY + 1.0, 0, 0xff2244, 10, 6, 0.9, 8);
    soundEngine.playDamage(false);
  }

  private pushHud(force: boolean) {
    if (!force && this.disposed) return;
    const cdTotal = Math.max(1.2, 3.2 - this.progression.upgrades.dashCooldown * 0.4);
    this.callbacks.onHudUpdate({
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      shieldAvailable: this.shieldAvailable,
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      speed: Math.round(this.currentSpeed),
      runCores: this.runCores,
      kills: this.kills,
      combo: this.combo,
      maxCombo: this.maxCombo,
      ammo: this.ammo,
      maxAmmo: this.weapon.magSize,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading
        ? 1 - Math.max(0, this.reloadTimer / this.weapon.reloadTime)
        : 1,
      dashCooldownRatio: THREE.MathUtils.clamp(this.dashCooldownTimer / cdTotal, 0, 1),
      isWallRunning: this.wallSide !== 0,
      isDashing: this.dashTimer > 0,
      boss: {
        active: this.bossActive,
        name: `SKY TITAN MK-${this.bossesDefeated + 1}`,
        hp: Math.ceil(this.bossHp),
        maxHp: this.bossMaxHp,
        phaseLabel: this.bossWarnTimer > 0 ? 'MINIGUN LOCKING' : 'CHEST CORE EXPOSED',
      },
      statusBanner: this.statusBanner,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    soundEngine.stopMusic();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    this.concreteTex?.dispose();
    this.facadeTex?.dispose();
    this.wallRunTex?.dispose();
    this.shadowTex?.dispose();
    this.glowSpriteTex?.dispose();
    this.charTextures?.fabricTex?.dispose();
    this.charTextures?.strapTex?.dispose();
    this.charTextures?.armorTex?.dispose();
    this.roofTopMat?.dispose();
    this.roofBodyMat?.dispose();
    this.cyanEdgeMat?.dispose();
    this.altEdgeMat?.dispose();
    this.ventMat?.dispose();
    this.wallRunMat?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
