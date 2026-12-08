import * as THREE from 'three';
import { SkinConfig, WeaponConfig } from '../types/game';

export interface HeroRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  gunGroup: THREE.Group;
  muzzleFlash: THREE.Mesh;
  dashAura: THREE.Mesh;
  shieldShell: THREE.Mesh;
  emblemHalo: THREE.Sprite;
  applySkin: (skin: SkinConfig) => void;
  applyWeapon: (weapon: WeaponConfig) => void;
  updatePose: (
    time: number,
    speed: number,
    isGrounded: boolean,
    isSliding: boolean,
    isDashing: boolean,
    wallSide: -1 | 0 | 1,
    laneTilt: number,
    muzzleTimer: number
  ) => void;
}

export function createHeroRig(
  skin: SkinConfig,
  weapon: WeaponConfig,
  glowSpriteTex: THREE.Texture
): HeroRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const hoodieMat = new THREE.MeshStandardMaterial({
    color: skin.hoodieColor,
    roughness: 0.56,
    metalness: 0.12,
  });
  const blackTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f1420,
    roughness: 0.65,
    metalness: 0.2,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: skin.pantsColor,
    roughness: 0.72,
    metalness: 0.1,
  });
  const backpackMat = new THREE.MeshStandardMaterial({
    color: skin.backpackColor,
    roughness: 0.36,
    metalness: 0.25,
  });
  const emblemMat = new THREE.MeshStandardMaterial({
    color: skin.emblemColor,
    emissive: skin.emblemColor,
    emissiveIntensity: 2.5,
    roughness: 0.18,
    metalness: 0.5,
  });
  const maskMat = new THREE.MeshStandardMaterial({
    color: skin.maskColor,
    roughness: 0.5,
    metalness: 0.18,
  });
  const goggleMat = new THREE.MeshStandardMaterial({
    color: 0xff8a1f,
    emissive: 0xff6200,
    emissiveIntensity: 1.1,
    roughness: 0.12,
    metalness: 0.88,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x0b101b,
    roughness: 0.45,
    metalness: 0.35,
  });
  const shoeAccentMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00f5ff,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });

  // Torso (teal/black hoodie)
  const torso = new THREE.Group();
  torso.position.set(0, 1.05, 0);
  bodyPivot.add(torso);

  const chestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.66, 0.32), hoodieMat);
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Black hoodie chest yoke & sculpted waist belt
  const yokeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.335), blackTrimMat);
  yokeMesh.position.set(0, 0.19, 0);
  torso.add(yokeMesh);

  const waistTrim = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.1, 0.33), blackTrimMat);
  waistTrim.position.set(0, -0.28, 0);
  torso.add(waistTrim);

  // Layered hood cowl & draped back hood
  const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.065, 8, 16), hoodieMat);
  hoodCollar.rotation.x = Math.PI / 2;
  hoodCollar.position.set(0, 0.35, 0.02);
  torso.add(hoodCollar);

  // ORANGE BACKPACK with straps (faces +Z toward camera)
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.23), backpackMat);
  backpack.position.set(0, 0.03, 0.24);
  backpack.castShadow = true;
  torso.add(backpack);

  const packTopFlap = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.25), blackTrimMat);
  packTopFlap.position.set(0, 0.25, 0.24);
  torso.add(packTopFlap);

  const packLowerPocket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.06), blackTrimMat);
  packLowerPocket.position.set(0, -0.14, 0.35);
  torso.add(packLowerPocket);

  // Shoulder straps & chest buckle
  [-0.16, 0.16].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.58, 0.39), blackTrimMat);
    strap.position.set(sx, 0.06, 0.03);
    torso.add(strap);
  });

  // CYAN GLOWING EMBLEM ON BACK + subtle bloom-like glow sprite
  const emblemOuter = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), emblemMat);
  emblemOuter.scale.set(1, 1.25, 0.3);
  emblemOuter.position.set(0, 0.05, 0.37);
  torso.add(emblemOuter);

  const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 8, 16), emblemMat);
  emblemRing.position.set(0, 0.05, 0.365);
  torso.add(emblemRing);

  const emblemHaloMat = new THREE.SpriteMaterial({
    map: glowSpriteTex,
    color: skin.emblemColor,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const emblemHalo = new THREE.Sprite(emblemHaloMat);
  emblemHalo.scale.set(0.68, 0.68, 1);
  emblemHalo.position.set(0, 0.05, 0.42);
  torso.add(emblemHalo);

  // Head with sculpted hood, teal face mask & wraparound goggles
  const head = new THREE.Group();
  head.position.set(0, 0.54, 0);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), blackTrimMat);
  skull.castShadow = true;
  head.add(skull);

  // Sculpted tapered teal face mask
  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.165, 0.36), maskMat);
  mask.position.set(0, -0.075, -0.01);
  head.add(mask);

  const maskVent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.06), blackTrimMat);
  maskVent.position.set(0, -0.09, -0.18);
  head.add(maskVent);

  // Wraparound goggles + goggle strap around hood
  const goggleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.24), blackTrimMat);
  goggleFrame.position.set(0, 0.05, -0.07);
  head.add(goggleFrame);

  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.085, 0.2), goggleMat);
  goggles.position.set(0, 0.05, -0.09);
  head.add(goggles);

  // Sculpted hood shell + brow peak + back ridge
  const hoodCrown = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.15, 0.41), hoodieMat);
  hoodCrown.position.set(0, 0.145, 0.03);
  head.add(hoodCrown);

  const hoodPeak = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.12), hoodieMat);
  hoodPeak.rotation.x = 0.25;
  hoodPeak.position.set(0, 0.17, -0.19);
  head.add(hoodPeak);

  const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.28, 0.1), hoodieMat);
  hoodBack.position.set(0, 0.03, 0.19);
  head.add(hoodBack);

  // Arms + Gloves
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.37, 0.22, 0);
  torso.add(leftArm);
  const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.16), hoodieMat);
  lSleeve.position.set(0, -0.16, 0);
  lSleeve.castShadow = true;
  leftArm.add(lSleeve);
  const lGlove = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.14, 0.155), gloveMat);
  lGlove.position.set(0, -0.4, 0);
  leftArm.add(lGlove);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.37, 0.22, 0);
  torso.add(rightArm);
  const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.16), hoodieMat);
  rSleeve.position.set(0, -0.16, 0);
  rSleeve.castShadow = true;
  rightArm.add(rSleeve);
  const rGlove = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.14, 0.155), gloveMat);
  rGlove.position.set(0, -0.4, 0);
  rightArm.add(rGlove);

  // Gun in right hand pointing forward (-Z)
  const gunGroup = new THREE.Group();
  gunGroup.position.set(0, -0.42, -0.18);
  rightArm.add(gunGroup);

  const gunBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.26,
    metalness: 0.85,
  });
  const gunAccentMat = new THREE.MeshStandardMaterial({
    color: weapon.tracerColor,
    emissive: weapon.tracerColor,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const gunReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.44), gunBodyMat);
  gunReceiver.position.set(0, 0, -0.12);
  gunGroup.add(gunReceiver);

  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.32, 8), gunBodyMat);
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.03, -0.42);
  gunGroup.add(gunBarrel);

  const gunRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.38), gunAccentMat);
  gunRail.position.set(0, 0.08, -0.18);
  gunGroup.add(gunRail);

  const muzzleMat = new THREE.MeshBasicMaterial({
    color: weapon.tracerColor,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), muzzleMat);
  muzzleFlash.scale.set(0.85, 0.85, 2.3);
  muzzleFlash.position.set(0, 0.03, -0.62);
  gunGroup.add(muzzleFlash);

  // Legs (black pants + kneepads + cyber sneakers)
  const buildLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.72, 0);
    const pant = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.22), pantsMat);
    pant.position.set(0, -0.28, 0);
    pant.castShadow = true;
    leg.add(pant);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.25), blackTrimMat);
    kneePad.position.set(0, -0.22, -0.02);
    leg.add(kneePad);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.34), blackTrimMat);
    shoe.position.set(0, -0.62, -0.05);
    shoe.castShadow = true;
    leg.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.35), shoeAccentMat);
    sole.position.set(0, -0.68, -0.05);
    leg.add(sole);

    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = buildLeg(-0.16);
  const rightLeg = buildLeg(0.16);

  // Cyan dash energy aura
  const dashAuraMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    transparent: true,
    opacity: 0,
    wireframe: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const dashAura = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.9, 10, 1, true), dashAuraMat);
  dashAura.position.set(0, 0.95, 0);
  bodyPivot.add(dashAura);

  // Shield Revive shell
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.18,
    wireframe: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shieldShell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), shieldMat);
  shieldShell.position.set(0, 1.0, 0);
  shieldShell.visible = false;
  bodyPivot.add(shieldShell);

  return {
    group,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    gunGroup,
    muzzleFlash,
    dashAura,
    shieldShell,
    emblemHalo,
    applySkin: (s: SkinConfig) => {
      hoodieMat.color.setHex(s.hoodieColor);
      pantsMat.color.setHex(s.pantsColor);
      backpackMat.color.setHex(s.backpackColor);
      emblemMat.color.setHex(s.emblemColor);
      emblemMat.emissive.setHex(s.emblemColor);
      emblemHaloMat.color.setHex(s.emblemColor);
      maskMat.color.setHex(s.maskColor);
    },
    applyWeapon: (w: WeaponConfig) => {
      gunAccentMat.color.setHex(w.tracerColor);
      gunAccentMat.emissive.setHex(w.tracerColor);
      (muzzleFlash.material as THREE.MeshBasicMaterial).color.setHex(w.tracerColor);
      gunBarrel.scale.set(1, w.id === 'solar_rail' ? 1.5 : 1, 1);
    },
    updatePose: (time, speed, isGrounded, isSliding, isDashing, wallSide, laneTilt, muzzleTimer) => {
      const cycle = time * Math.max(9, speed * 0.42);

      // Muzzle flash
      const mMat = muzzleFlash.material as THREE.MeshBasicMaterial;
      mMat.opacity = muzzleTimer > 0 ? 0.95 : 0;
      muzzleFlash.rotation.z = time * 40;

      // Subtle breathing pulse on cyan emblem halo
      const haloScale = 0.64 + Math.sin(time * 4.5) * 0.08;
      emblemHalo.scale.set(haloScale, haloScale, 1);

      // Dash aura
      const dMat = dashAura.material as THREE.MeshBasicMaterial;
      dMat.opacity = isDashing ? 0.55 : 0;
      dashAura.rotation.y = time * 12;

      if (isSliding) {
        bodyPivot.position.y = -0.52;
        bodyPivot.rotation.x = 0.65;
        bodyPivot.rotation.z = laneTilt * 0.4;
        torso.rotation.y = 0;
        leftLeg.rotation.x = -1.15;
        rightLeg.rotation.x = 0.35;
        leftArm.rotation.x = 0.45;
        rightArm.rotation.x = 1.25;
      } else if (wallSide !== 0) {
        bodyPivot.position.y = Math.sin(cycle * 1.2) * 0.06;
        bodyPivot.rotation.x = -0.18;
        bodyPivot.rotation.z = wallSide * -0.55;
        torso.rotation.y = 0;
        const swing = Math.sin(cycle * 1.2) * 0.85;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.6;
        rightArm.rotation.x = 1.45;
      } else if (!isGrounded) {
        bodyPivot.position.y = 0;
        bodyPivot.rotation.x = isDashing ? -0.4 : -0.12;
        bodyPivot.rotation.z = laneTilt;
        torso.rotation.y = 0;
        leftLeg.rotation.x = 0.55;
        rightLeg.rotation.x = -0.45;
        leftArm.rotation.x = -0.7;
        rightArm.rotation.x = 1.42;
      } else {
        // Smooth parkour sprint cycle with subtle torso counter-twist
        const stride = Math.sin(cycle);
        const bounce = (1 - Math.cos(cycle * 2)) * 0.055;
        bodyPivot.position.y = bounce;
        bodyPivot.rotation.x = isDashing ? -0.42 : -0.16;
        bodyPivot.rotation.z = laneTilt;
        torso.rotation.y = stride * 0.09;
        head.rotation.y = -stride * 0.07;
        leftLeg.rotation.x = stride * 1.02;
        rightLeg.rotation.x = -stride * 1.02;
        leftArm.rotation.x = -stride * 0.85;
        rightArm.rotation.x = 1.48 + Math.sin(cycle * 2) * 0.05;
      }
      shieldShell.rotation.y = time * 1.8;
    },
  };
}

export interface DroneRig {
  group: THREE.Group;
  rotors: THREE.Mesh[];
}

// Shared enemy geometries & materials for Android GPU efficiency
const _droneHullGeo = new THREE.OctahedronGeometry(0.42, 1);
const _droneEyeGeo = new THREE.SphereGeometry(0.16, 10, 10);
const _droneArmGeo = new THREE.BoxGeometry(0.11, 0.09, 1.05);
const _droneRingGeo = new THREE.TorusGeometry(0.34, 0.045, 8, 18);
const _droneBladeGeo = new THREE.BoxGeometry(0.56, 0.02, 0.07);

const _enemyHullMat = new THREE.MeshStandardMaterial({
  color: 0x1c2434,
  roughness: 0.32,
  metalness: 0.82,
});
const _enemyRedGlowMat = new THREE.MeshStandardMaterial({
  color: 0xff2244,
  emissive: 0xff1133,
  emissiveIntensity: 2.3,
  roughness: 0.18,
});
const _droneBladeMat = new THREE.MeshStandardMaterial({
  color: 0x94a3b8,
  roughness: 0.38,
  metalness: 0.65,
});

export function createDroneRig(shadowTex?: THREE.Texture): DroneRig {
  const group = new THREE.Group();

  const core = new THREE.Mesh(_droneHullGeo, _enemyHullMat);
  core.scale.set(1.2, 0.65, 1.3);
  core.castShadow = true;
  group.add(core);

  const eye = new THREE.Mesh(_droneEyeGeo, _enemyRedGlowMat);
  eye.position.set(0, -0.04, 0.44);
  group.add(eye);

  const rotors: THREE.Mesh[] = [];
  const armAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  armAngles.forEach((ang) => {
    const dx = Math.cos(ang) * 0.85;
    const dz = Math.sin(ang) * 0.85;

    const arm = new THREE.Mesh(_droneArmGeo, _enemyHullMat);
    arm.position.set(dx * 0.5, 0.08, dz * 0.5);
    arm.rotation.y = -ang + Math.PI / 2;
    group.add(arm);

    const ring = new THREE.Mesh(_droneRingGeo, _enemyRedGlowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(dx, 0.14, dz);
    group.add(ring);

    const blade = new THREE.Mesh(_droneBladeGeo, _droneBladeMat);
    blade.position.set(dx, 0.16, dz);
    group.add(blade);
    rotors.push(blade);
  });

  if (shadowTex) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.7),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -2.35;
    group.add(shadow);
  }

  return { group, rotors };
}

const _soldierLegGeo = new THREE.BoxGeometry(0.24, 0.82, 0.26);
const _soldierChestGeo = new THREE.BoxGeometry(0.68, 0.78, 0.38);
const _soldierPlateGeo = new THREE.BoxGeometry(0.54, 0.42, 0.42);
const _soldierPadGeo = new THREE.BoxGeometry(0.24, 0.28, 0.34);
const _soldierHelmGeo = new THREE.BoxGeometry(0.38, 0.38, 0.38);
const _soldierVisorGeo = new THREE.BoxGeometry(0.39, 0.1, 0.14);
const _soldierRifleGeo = new THREE.BoxGeometry(0.12, 0.16, 0.85);

const _soldierArmorMat = new THREE.MeshStandardMaterial({
  color: 0x222530,
  roughness: 0.4,
  metalness: 0.7,
});
const _soldierTrimMat = new THREE.MeshStandardMaterial({
  color: 0x52586b,
  roughness: 0.3,
  metalness: 0.84,
});

export function createSoldierRig(shadowTex?: THREE.Texture): THREE.Group {
  const group = new THREE.Group();

  [-0.2, 0.2].forEach((lx) => {
    const leg = new THREE.Mesh(_soldierLegGeo, _soldierArmorMat);
    leg.position.set(lx, 0.41, 0);
    leg.castShadow = true;
    group.add(leg);
  });

  const chest = new THREE.Mesh(_soldierChestGeo, _soldierArmorMat);
  chest.position.set(0, 1.2, 0);
  chest.castShadow = true;
  group.add(chest);

  const chestPlate = new THREE.Mesh(_soldierPlateGeo, _soldierTrimMat);
  chestPlate.position.set(0, 1.26, 0.02);
  group.add(chestPlate);

  [-0.44, 0.44].forEach((sx) => {
    const pad = new THREE.Mesh(_soldierPadGeo, _soldierTrimMat);
    pad.position.set(sx, 1.46, 0);
    group.add(pad);
  });

  const helmet = new THREE.Mesh(_soldierHelmGeo, _soldierArmorMat);
  helmet.position.set(0, 1.78, 0);
  helmet.castShadow = true;
  group.add(helmet);

  const visor = new THREE.Mesh(_soldierVisorGeo, _enemyRedGlowMat);
  visor.position.set(0, 1.8, 0.16);
  group.add(visor);

  const rifle = new THREE.Mesh(_soldierRifleGeo, _soldierTrimMat);
  rifle.position.set(0.34, 1.22, 0.35);
  group.add(rifle);

  if (shadowTex) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);
  }

  return group;
}

export interface SkyTitanRig {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreGlowRing: THREE.Mesh;
  minigunBarrels: THREE.Group;
  minigunMuzzle: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  coreWorldPos: THREE.Vector3;
  setCoreFlash: (flash: number) => void;
  updateAnimation: (time: number, firing: boolean, corePulse: number) => void;
}

export function createSkyTitanRig(glowSpriteTex?: THREE.Texture): SkyTitanRig {
  const group = new THREE.Group();

  const greyArmor = new THREE.MeshStandardMaterial({
    color: 0x4d5666,
    roughness: 0.36,
    metalness: 0.78,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    roughness: 0.32,
    metalness: 0.88,
  });
  const orangeArmor = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.34,
    metalness: 0.4,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xff7b00,
    emissive: 0xff5500,
    emissiveIntensity: 3.2,
    roughness: 0.1,
  });
  // Glowing orange chest reactor core
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xff9500,
    emissive: 0xff6200,
    emissiveIntensity: 3.2,
    roughness: 0.14,
    metalness: 0.3,
  });
  const coreRingMat = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xff7700,
    emissiveIntensity: 2.0,
    roughness: 0.22,
    metalness: 0.7,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.2, 2.8), greyArmor);
  torso.position.set(0, 3.8, 0);
  torso.castShadow = true;
  group.add(torso);

  [-1.65, 1.65].forEach((cx) => {
    const flank = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.6, 3.0), orangeArmor);
    flank.position.set(cx, 3.8, 0.1);
    group.add(flank);
  });

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 2.2), darkSteel);
  pelvis.position.set(0, 1.2, 0);
  group.add(pelvis);

  [-1.2, 1.2].forEach((tx) => {
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 1.2, 10), darkSteel);
    thruster.position.set(tx, 0.2, 0);
    group.add(thruster);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 1.6, 10),
      new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.82 })
    );
    flame.rotation.x = Math.PI;
    flame.position.set(tx, -0.9, 0);
    group.add(flame);
  });

  [-3.1, 3.1].forEach((sx) => {
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 2.8), greyArmor);
    pauldron.position.set(sx, 5.2, 0);
    group.add(pauldron);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.55, 2.86), orangeArmor);
    stripe.position.set(sx, 5.8, 0);
    group.add(stripe);
  });

  const head = new THREE.Group();
  head.position.set(0, 6.7, 0.4);
  group.add(head);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.8, 2.0), greyArmor);
  head.add(cranium);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.45, 2.15), orangeArmor);
  brow.position.set(0, 0.65, 0.08);
  head.add(brow);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 1.85), darkSteel);
  jaw.position.set(0, -0.9, 0.12);
  head.add(jaw);

  for (let i = -2; i <= 2; i++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.18), greyArmor);
    tooth.position.set(i * 0.26, -0.82, 1.02);
    head.add(tooth);
  }

  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.2), eyeMat);
  leftEye.position.set(-0.5, 0.15, 0.98);
  leftEye.rotation.z = -0.16;
  head.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.2), eyeMat);
  rightEye.position.set(0.5, 0.15, 0.98);
  rightEye.rotation.z = 0.16;
  head.add(rightEye);

  const coreHousing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.24, 12, 24), darkSteel);
  coreHousing.position.set(0, 3.85, 1.48);
  group.add(coreHousing);

  const coreGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.11, 10, 24), coreRingMat);
  coreGlowRing.position.set(0, 3.85, 1.56);
  group.add(coreGlowRing);

  const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.76, 1), coreMat);
  coreMesh.position.set(0, 3.85, 1.58);
  group.add(coreMesh);

  if (glowSpriteTex) {
    const coreHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: 0xff7b00,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    coreHalo.scale.set(4.2, 4.2, 1);
    coreHalo.position.set(0, 3.85, 1.85);
    group.add(coreHalo);
  }

  const gunArm = new THREE.Group();
  gunArm.position.set(-3.4, 3.2, 0.8);
  group.add(gunArm);

  const armMount = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 1.8), darkSteel);
  gunArm.add(armMount);

  const minigunBarrels = new THREE.Group();
  minigunBarrels.position.set(0, -0.2, 1.6);
  gunArm.add(minigunBarrels);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.8, 8), greyArmor);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0);
    minigunBarrels.add(barrel);
  }
  const barrelClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12), orangeArmor);
  barrelClamp.rotation.x = Math.PI / 2;
  barrelClamp.position.set(0, 0, 0.85);
  minigunBarrels.add(barrelClamp);

  const minigunMuzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 10, 10),
    new THREE.MeshBasicMaterial({
      color: 0xff3b30,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  minigunMuzzle.position.set(0, 0, 1.55);
  minigunBarrels.add(minigunMuzzle);

  const shieldArm = new THREE.Group();
  shieldArm.position.set(3.4, 3.1, 0.6);
  group.add(shieldArm);
  const shieldPlate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.1, 2.1), greyArmor);
  shieldArm.add(shieldPlate);
  const shieldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.5, 2.15), orangeArmor);
  shieldTrim.position.set(0, 0.9, 0);
  shieldArm.add(shieldTrim);

  const coreWorldPos = new THREE.Vector3();

  return {
    group,
    coreMesh,
    coreGlowRing,
    minigunBarrels,
    minigunMuzzle,
    leftEye,
    rightEye,
    coreWorldPos,
    setCoreFlash: (flash: number) => {
      if (flash > 0) {
        coreMat.emissive.setHex(0xffffff);
        coreMat.emissiveIntensity = 4.6;
      } else {
        coreMat.emissive.setHex(0xff6200);
        coreMat.emissiveIntensity = 3.0;
      }
    },
    updateAnimation: (time, firing, corePulse) => {
      const s = 1 + Math.sin(corePulse * 5.5) * 0.14;
      coreMesh.scale.set(s, s, s);
      coreMesh.rotation.y = time * 1.8;
      coreMesh.rotation.x = time * 1.1;
      coreGlowRing.rotation.z = -time * 2.2;
      if (firing) {
        minigunBarrels.rotation.z += 0.42;
        (minigunMuzzle.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.random() * 0.5;
      } else {
        (minigunMuzzle.material as THREE.MeshBasicMaterial).opacity = 0;
      }
      coreMesh.getWorldPosition(coreWorldPos);
    },
  };
}

const _coreCrystalGeo = new THREE.OctahedronGeometry(0.36, 0);
const _coreRingGeo = new THREE.TorusGeometry(0.48, 0.045, 8, 18);
const _coreCrystalMat = new THREE.MeshStandardMaterial({
  color: 0x00f5ff,
  emissive: 0x00e5ff,
  emissiveIntensity: 2.3,
  roughness: 0.15,
  metalness: 0.25,
});
const _coreRingMat = new THREE.MeshStandardMaterial({
  color: 0xffa600,
  emissive: 0xff8c00,
  emissiveIntensity: 1.6,
  roughness: 0.25,
});

export function createCoreMesh(): THREE.Group {
  const group = new THREE.Group();
  const crystal = new THREE.Mesh(_coreCrystalGeo, _coreCrystalMat);
  group.add(crystal);

  const ring = new THREE.Mesh(_coreRingGeo, _coreRingMat);
  ring.rotation.x = Math.PI / 3;
  group.add(ring);
  return group;
}
