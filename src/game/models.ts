import * as THREE from 'three';
import { SkinConfig, WeaponConfig } from '../types/game';

export interface CharacterTextureSet {
  fabricTex: THREE.Texture;
  strapTex: THREE.Texture;
  armorTex: THREE.Texture;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.9, hh * 0.9);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function createBeveledPanelGeometry(
  w: number,
  h: number,
  depth: number,
  radius: number,
  bevelThickness: number,
  bevelSize: number,
  bevelSegments = 5
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(w, h, radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    curveSegments: 14,
    steps: 1,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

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
    muzzleTimer: number,
    dt?: number
  ) => void;
}

export function createHeroRig(
  skin: SkinConfig,
  weapon: WeaponConfig,
  glowSpriteTex: THREE.Texture,
  charTextures?: CharacterTextureSet
): HeroRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Varied PBR materials: matte ripstop fabric, slight-sheen leather/cordura, glossy goggle lenses, emissive emblem
  const hoodieMat = new THREE.MeshStandardMaterial({
    color: skin.hoodieColor,
    map: charTextures?.fabricTex ?? null,
    roughness: 0.74,
    metalness: 0.06,
  });
  const blackFabricMat = new THREE.MeshStandardMaterial({
    color: 0x111724,
    map: charTextures?.fabricTex ?? null,
    roughness: 0.78,
    metalness: 0.06,
  });
  const leatherTrimMat = new THREE.MeshStandardMaterial({
    color: 0x151c2b,
    map: charTextures?.strapTex ?? null,
    roughness: 0.42,
    metalness: 0.22,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: skin.pantsColor,
    map: charTextures?.fabricTex ?? null,
    roughness: 0.8,
    metalness: 0.05,
  });
  const backpackMat = new THREE.MeshStandardMaterial({
    color: skin.backpackColor,
    map: charTextures?.strapTex ?? null,
    roughness: 0.48,
    metalness: 0.14,
  });
  const emblemMat = new THREE.MeshStandardMaterial({
    color: skin.emblemColor,
    emissive: skin.emblemColor,
    emissiveIntensity: 2.6,
    roughness: 0.15,
    metalness: 0.45,
  });
  const maskMat = new THREE.MeshStandardMaterial({
    color: skin.maskColor,
    map: charTextures?.fabricTex ?? null,
    roughness: 0.64,
    metalness: 0.1,
  });
  const goggleLensMat = new THREE.MeshPhysicalMaterial({
    color: 0xff8c1a,
    emissive: 0xff5a00,
    emissiveIntensity: 0.9,
    roughness: 0.08,
    metalness: 0.85,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.8,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x0d1320,
    roughness: 0.38,
    metalness: 0.25,
  });
  const shoeAccentMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00f5ff,
    emissiveIntensity: 1.35,
    roughness: 0.22,
  });

  // ── TORSO (athletic jacket + tactical vest + waist belt) ──────────────────
  const torso = new THREE.Group();
  torso.position.set(0, 1.06, 0);
  bodyPivot.add(torso);

  // Sculpted torso profile via LatheGeometry (28 segments -> smooth curve, zero flat facets)
  const torsoPoints = [
    new THREE.Vector2(0.01, -0.3),
    new THREE.Vector2(0.185, -0.28),
    new THREE.Vector2(0.182, -0.14),
    new THREE.Vector2(0.215, 0.02),
    new THREE.Vector2(0.242, 0.16),
    new THREE.Vector2(0.215, 0.28),
    new THREE.Vector2(0.125, 0.34),
    new THREE.Vector2(0.01, 0.35),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPoints, 28);
  torsoGeo.computeVertexNormals();
  const chestMesh = new THREE.Mesh(torsoGeo, hoodieMat);
  chestMesh.scale.set(1.06, 1.0, 0.72);
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Sculpted dark tactical chest vest / yoke
  const vestPanelGeo = createBeveledPanelGeometry(0.38, 0.34, 0.19, 0.08, 0.04, 0.035, 5);
  const vestPanel = new THREE.Mesh(vestPanelGeo, leatherTrimMat);
  vestPanel.position.set(0, 0.09, -0.01);
  vestPanel.castShadow = true;
  torso.add(vestPanel);

  // Upper shoulder collar yoke
  const yokeGeo = new THREE.CylinderGeometry(0.155, 0.225, 0.14, 24);
  const yokeMesh = new THREE.Mesh(yokeGeo, blackFabricMat);
  yokeMesh.scale.set(1.12, 1, 0.78);
  yokeMesh.position.set(0, 0.25, 0);
  torso.add(yokeMesh);

  // Tactical waist belt + rounded side pouches
  const waistBelt = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.032, 12, 28), leatherTrimMat);
  waistBelt.rotation.x = Math.PI / 2;
  waistBelt.scale.set(1.1, 0.78, 1);
  waistBelt.position.set(0, -0.21, 0);
  torso.add(waistBelt);

  const pouchGeo = createBeveledPanelGeometry(0.09, 0.11, 0.055, 0.025, 0.015, 0.015, 4);
  [-0.21, 0.21].forEach((px) => {
    const pouch = new THREE.Mesh(pouchGeo, leatherTrimMat);
    pouch.rotation.y = Math.PI / 2;
    pouch.position.set(px, -0.2, 0.01);
    torso.add(pouch);
  });

  // Draped hoodie collar cowl around neck
  const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.048, 14, 28), hoodieMat);
  hoodCollar.rotation.x = Math.PI / 2 + 0.14;
  hoodCollar.position.set(0, 0.33, 0.02);
  torso.add(hoodCollar);

  // ── ORANGE BACKPACK WITH CONTOURED STRAPS & GLOWING CYAN EMBLEM ─────────
  const packGeo = createBeveledPanelGeometry(0.32, 0.42, 0.11, 0.08, 0.05, 0.045, 6);
  const backpack = new THREE.Mesh(packGeo, backpackMat);
  backpack.position.set(0, 0.03, 0.215);
  backpack.castShadow = true;
  torso.add(backpack);

  // Top charcoal roll flap on backpack
  const topRoll = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 10, 20), leatherTrimMat);
  topRoll.rotation.z = Math.PI / 2;
  topRoll.position.set(0, 0.24, 0.205);
  torso.add(topRoll);

  // Lower utility pocket on backpack
  const lowerPocketGeo = createBeveledPanelGeometry(0.24, 0.13, 0.035, 0.035, 0.02, 0.02, 4);
  const packLowerPocket = new THREE.Mesh(lowerPocketGeo, leatherTrimMat);
  packLowerPocket.position.set(0, -0.14, 0.31);
  torso.add(packLowerPocket);

  // Contoured backpack shoulder straps (TubeGeometry hugging shoulders & torso)
  [-0.14, 0.14].forEach((sx) => {
    const sign = Math.sign(sx);
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.85, 0.22, 0.19),
      new THREE.Vector3(sx * 1.05, 0.31, 0.05),
      new THREE.Vector3(sx * 1.12, 0.24, -0.12),
      new THREE.Vector3(sx * 1.04, 0.04, -0.175),
      new THREE.Vector3(sx * 1.18, -0.14, -0.05),
      new THREE.Vector3(sx * 1.08, -0.16, 0.17),
    ]);
    const strapGeo = new THREE.TubeGeometry(strapCurve, 24, 0.028, 10, false);
    const strapMesh = new THREE.Mesh(strapGeo, leatherTrimMat);
    strapMesh.scale.set(1.25, 1, 0.72);
    strapMesh.position.x = sign * 0.005;
    torso.add(strapMesh);
  });

  // Sternum chest buckle strap
  const chestStrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.22, 8, 14), leatherTrimMat);
  chestStrap.rotation.z = Math.PI / 2;
  chestStrap.position.set(0, 0.08, -0.185);
  torso.add(chestStrap);

  // CYAN GLOWING EMBLEM ON BACK + soft additive bloom sprite
  const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.02, 14, 32), emblemMat);
  emblemRing.position.set(0, 0.055, 0.325);
  torso.add(emblemRing);

  const emblemShape = new THREE.Shape();
  emblemShape.moveTo(0, 0.095);
  emblemShape.lineTo(0.072, 0);
  emblemShape.lineTo(0, -0.095);
  emblemShape.lineTo(-0.072, 0);
  emblemShape.closePath();
  const emblemCoreGeo = new THREE.ExtrudeGeometry(emblemShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 4,
  });
  emblemCoreGeo.center();
  const emblemOuter = new THREE.Mesh(emblemCoreGeo, emblemMat);
  emblemOuter.position.set(0, 0.055, 0.332);
  torso.add(emblemOuter);

  const emblemHaloMat = new THREE.SpriteMaterial({
    map: glowSpriteTex,
    color: skin.emblemColor,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const emblemHalo = new THREE.Sprite(emblemHaloMat);
  emblemHalo.scale.set(0.7, 0.7, 1);
  emblemHalo.position.set(0, 0.055, 0.39);
  torso.add(emblemHalo);

  // ── HEAD (Sculpted Hood, Teal Face Mask & Curved Glossy Goggles) ──────────
  const head = new THREE.Group();
  head.position.set(0, 0.48, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.12, 20), blackFabricMat);
  neck.position.set(0, -0.11, 0);
  head.add(neck);

  // Smooth inner cranium
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 20), blackFabricMat);
  skull.position.set(0, 0.03, 0);
  skull.castShadow = true;
  head.add(skull);

  // Sculpted outer hoodie hood shell (smooth rounded dome draping over head & back)
  const hoodShell = new THREE.Mesh(new THREE.SphereGeometry(0.185, 28, 22), hoodieMat);
  hoodShell.scale.set(0.98, 1.06, 1.08);
  hoodShell.position.set(0, 0.045, 0.028);
  hoodShell.castShadow = true;
  head.add(hoodShell);

  // Rolled hood opening rim framing the front face
  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.034, 14, 28), hoodieMat);
  hoodRim.rotation.x = 0.25;
  hoodRim.position.set(0, 0.035, -0.095);
  head.add(hoodRim);

  // Contoured teal lower-face mask wrapping chin & nose bridge
  const maskMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 26, 20), maskMat);
  maskMesh.scale.set(0.95, 0.72, 1.04);
  maskMesh.position.set(0, -0.03, -0.03);
  head.add(maskMesh);

  // Respirator vent ridge on mask front
  const maskVent = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.045, 8, 16), leatherTrimMat);
  maskVent.rotation.z = Math.PI / 2;
  maskVent.position.set(0, -0.055, -0.185);
  head.add(maskVent);

  // Curved wraparound goggles (matte frame + glossy metallic orange lens + elastic strap)
  const goggleFrame = new THREE.Mesh(
    new THREE.CylinderGeometry(0.172, 0.172, 0.092, 26, 1, false, Math.PI * 0.68, Math.PI * 0.64),
    leatherTrimMat
  );
  goggleFrame.position.set(0, 0.055, -0.035);
  head.add(goggleFrame);

  const goggleLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.175, 0.068, 26, 1, false, Math.PI * 0.71, Math.PI * 0.58),
    goggleLensMat
  );
  goggleLens.position.set(0, 0.055, -0.038);
  head.add(goggleLens);

  const goggleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.017, 10, 28), leatherTrimMat);
  goggleStrap.rotation.x = Math.PI / 2;
  goggleStrap.scale.set(0.98, 1.06, 1);
  goggleStrap.position.set(0, 0.055, 0.028);
  head.add(goggleStrap);

  // ── ARTICULATED ARMS (Shoulder + Upper Sleeve + Elbow + Forearm + Glove) ─
  const buildArm = (x: number) => {
    const arm = new THREE.Group();
    arm.position.set(x, 0.23, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.084, 18, 14), hoodieMat);
    shoulderCap.castShadow = true;
    arm.add(shoulderCap);

    const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.15, 10, 20), hoodieMat);
    upperSleeve.position.set(0, -0.115, 0);
    upperSleeve.castShadow = true;
    arm.add(upperSleeve);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.23, 0);
    arm.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.145, 10, 20), hoodieMat);
    forearm.position.set(0, -0.1, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.052, 0.045, 18), blackFabricMat);
    cuff.position.set(0, -0.19, 0);
    elbow.add(cuff);

    const glove = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.055, 10, 18), gloveMat);
    glove.position.set(0, -0.245, -0.01);
    glove.castShadow = true;
    elbow.add(glove);

    torso.add(arm);
    return { arm, elbow };
  };

  const { arm: leftArm, elbow: leftElbow } = buildArm(-0.29);
  const { arm: rightArm, elbow: rightElbow } = buildArm(0.29);

  // ── DETAILED CARBINE IN RIGHT HAND ──────────────────────────────────────
  const gunGroup = new THREE.Group();
  gunGroup.position.set(0, -0.25, -0.02);
  gunGroup.rotation.x = -1.35;
  rightElbow.add(gunGroup);

  const gunBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.25,
    metalness: 0.86,
  });
  const gunAccentMat = new THREE.MeshStandardMaterial({
    color: weapon.tracerColor,
    emissive: weapon.tracerColor,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const receiverGeo = createBeveledPanelGeometry(0.085, 0.115, 0.36, 0.02, 0.014, 0.014, 4);
  const gunReceiver = new THREE.Mesh(receiverGeo, gunBodyMat);
  gunReceiver.position.set(0, 0, -0.14);
  gunGroup.add(gunReceiver);

  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.32, 16), gunBodyMat);
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.02, -0.44);
  gunGroup.add(gunBarrel);

  const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.07, 16), gunBodyMat);
  muzzleBrake.rotation.x = Math.PI / 2;
  muzzleBrake.position.set(0, 0.02, -0.61);
  gunGroup.add(muzzleBrake);

  const gunStock = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.14, 8, 14), gloveMat);
  gunStock.rotation.x = Math.PI / 2;
  gunStock.position.set(0, -0.01, 0.09);
  gunGroup.add(gunStock);

  const gunRail = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.32, 8, 14), gunAccentMat);
  gunRail.rotation.x = Math.PI / 2;
  gunRail.position.set(0, 0.072, -0.16);
  gunGroup.add(gunRail);

  const muzzleMat = new THREE.MeshBasicMaterial({
    color: weapon.tracerColor,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), muzzleMat);
  muzzleFlash.scale.set(0.85, 0.85, 2.3);
  muzzleFlash.position.set(0, 0.02, -0.68);
  gunGroup.add(muzzleFlash);

  // ── ARTICULATED LEGS (Thigh + Knee/Kneepad + Shin + Ankle/Sneaker) ──────
  const buildLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.8, 0);

    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 14), pantsMat);
    leg.add(hipCap);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.078, 0.34, 22), pantsMat);
    thigh.position.set(0, -0.185, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.37, 0);
    leg.add(knee);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 14), pantsMat);
    knee.add(kneeJoint);

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), leatherTrimMat);
    kneePad.scale.set(1.08, 1.18, 0.65);
    kneePad.position.set(0, 0, -0.055);
    knee.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.054, 0.33, 22), pantsMat);
    shin.position.set(0, -0.175, 0);
    shin.castShadow = true;
    knee.add(shin);

    const foot = new THREE.Group();
    foot.position.set(0, -0.35, 0);
    knee.add(foot);

    const heelCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.085, 18), leatherTrimMat);
    heelCollar.position.set(0, 0.005, 0.015);
    foot.add(heelCollar);

    const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.145, 10, 18), leatherTrimMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(1.06, 1, 0.78);
    shoeUpper.position.set(0, -0.028, -0.05);
    shoeUpper.castShadow = true;
    foot.add(shoeUpper);

    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.155, 8, 18), shoeAccentMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.08, 1, 0.38);
    sole.position.set(0, -0.058, -0.05);
    foot.add(sole);

    bodyPivot.add(leg);
    return { leg, knee, foot };
  };

  const { leg: leftLeg, knee: leftKnee, foot: leftFoot } = buildLeg(-0.145);
  const { leg: rightLeg, knee: rightKnee, foot: rightFoot } = buildLeg(0.145);

  // Smooth cyan dash energy aura
  const dashAuraMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    transparent: true,
    opacity: 0,
    wireframe: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const dashAura = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.68, 1.9, 16, 1, true), dashAuraMat);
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
  const shieldShell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.12, 2), shieldMat);
  shieldShell.position.set(0, 1.0, 0);
  shieldShell.visible = false;
  bodyPivot.add(shieldShell);

  // Smoothed kinematic state for fluid, skate-free damping across poses
  const animState = {
    bodyY: 0,
    bodyRotX: -0.21,
    bodyRotZ: 0,
    torsoRotY: 0,
    headRotY: 0,
    lArmX: 0,
    lElbowX: 1.05,
    rArmX: 0.52,
    rElbowX: 1.02,
    lLegX: 0,
    lKneeX: -0.2,
    lFootX: 0,
    rLegX: 0,
    rKneeX: -0.2,
    rFootX: 0,
  };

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
      gunBarrel.scale.set(1, w.id === 'solar_rail' ? 1.45 : 1, 1);
    },
    updatePose: (time, speed, isGrounded, isSliding, isDashing, wallSide, laneTilt, muzzleTimer, dt = 1 / 60) => {
      const cycle = time * Math.max(9.5, speed * 0.44);
      const stepDt = Math.min(0.05, Math.max(0.001, dt));

      // Muzzle flash
      const mMat = muzzleFlash.material as THREE.MeshBasicMaterial;
      mMat.opacity = muzzleTimer > 0 ? 0.95 : 0;
      muzzleFlash.rotation.z = time * 40;

      // Subtle breathing pulse on cyan emblem halo
      const haloScale = 0.66 + Math.sin(time * 4.5) * 0.08;
      emblemHalo.scale.set(haloScale, haloScale, 1);

      // Dash aura
      const dMat = dashAura.material as THREE.MeshBasicMaterial;
      dMat.opacity = isDashing ? 0.55 : 0;
      dashAura.rotation.y = time * 12;

      let tBodyY = 0;
      let tBodyRotX = -0.21;
      let tBodyRotZ = laneTilt;
      let tTorsoRotY = 0;
      let tHeadRotY = 0;
      let tLArmX = 0;
      let tLElbowX = 1.05;
      let tRArmX = 0.52;
      let tRElbowX = 1.02;
      let tLLegX = 0;
      let tLKneeX = -0.2;
      let tLFootX = 0;
      let tRLegX = 0;
      let tRKneeX = -0.2;
      let tRFootX = 0;
      let poseLambda = 20;

      if (isSliding) {
        poseLambda = 22;
        tBodyY = -0.58;
        tBodyRotX = 0.68;
        tBodyRotZ = laneTilt * 0.4;
        tLLegX = 1.18;
        tLKneeX = -0.18;
        tLFootX = -0.3;
        tRLegX = -0.28;
        tRKneeX = -1.32;
        tRFootX = 0.25;
        tLArmX = -0.45;
        tLElbowX = 0.55;
        tRArmX = 0.45;
        tRElbowX = 0.55;
      } else if (wallSide !== 0) {
        poseLambda = 18;
        const wCycle = cycle * 1.15;
        const wSin = Math.sin(wCycle);
        tBodyY = Math.sin(wCycle * 2) * 0.045;
        tBodyRotX = -0.22;
        tBodyRotZ = wallSide * -0.52;
        tLLegX = wSin * 0.75;
        tLKneeX = -(0.35 + Math.max(0, -wSin) * 0.85);
        tRLegX = -wSin * 0.75;
        tRKneeX = -(0.35 + Math.max(0, wSin) * 0.85);
        tLArmX = -wSin * 0.55;
        tLElbowX = 0.95;
        tRArmX = 0.5;
        tRElbowX = 1.02;
      } else if (!isGrounded) {
        poseLambda = 16;
        tBodyY = 0;
        tBodyRotX = isDashing ? -0.42 : -0.14;
        tLLegX = 0.72;
        tLKneeX = -1.15;
        tLFootX = 0.22;
        tRLegX = -0.38;
        tRKneeX = -0.45;
        tRFootX = -0.25;
        tLArmX = 0.65;
        tLElbowX = 0.95;
        tRArmX = 0.54;
        tRElbowX = 1.02;
      } else {
        // Fluid athletic parkour sprint cycle with knee articulation & anti-skate foot compensation
        poseLambda = 26;
        const lSin = Math.sin(cycle);
        const rSin = -lSin;

        tBodyY = (1 - Math.cos(cycle * 2)) * 0.045;
        tBodyRotX = isDashing ? -0.44 : -0.21;
        tTorsoRotY = lSin * 0.095;
        tHeadRotY = -lSin * 0.075;

        tLLegX = lSin * 0.88;
        tRLegX = rSin * 0.88;

        const lBackSwing = Math.max(0, -lSin);
        const rBackSwing = Math.max(0, -rSin);
        tLKneeX = -(0.18 + lBackSwing * 1.18 + Math.max(0, Math.cos(cycle)) * 0.35);
        tRKneeX = -(0.18 + rBackSwing * 1.18 + Math.max(0, -Math.cos(cycle)) * 0.35);

        tLFootX = THREE.MathUtils.clamp(-(tLLegX + tLKneeX) * 0.48 - tBodyRotX * 0.4, -0.45, 0.52);
        tRFootX = THREE.MathUtils.clamp(-(tRLegX + tRKneeX) * 0.48 - tBodyRotX * 0.4, -0.45, 0.52);

        tLArmX = -lSin * 0.78;
        tLElbowX = 1.05 + Math.max(0, -lSin) * 0.35;
        tRArmX = 0.52 + Math.sin(cycle * 2) * 0.04;
        tRElbowX = 1.02;
      }

      animState.bodyY = THREE.MathUtils.damp(animState.bodyY, tBodyY, poseLambda, stepDt);
      animState.bodyRotX = THREE.MathUtils.damp(animState.bodyRotX, tBodyRotX, poseLambda, stepDt);
      animState.bodyRotZ = THREE.MathUtils.damp(animState.bodyRotZ, tBodyRotZ, poseLambda, stepDt);
      animState.torsoRotY = THREE.MathUtils.damp(animState.torsoRotY, tTorsoRotY, poseLambda, stepDt);
      animState.headRotY = THREE.MathUtils.damp(animState.headRotY, tHeadRotY, poseLambda, stepDt);

      animState.lArmX = THREE.MathUtils.damp(animState.lArmX, tLArmX, poseLambda, stepDt);
      animState.lElbowX = THREE.MathUtils.damp(animState.lElbowX, tLElbowX, poseLambda, stepDt);
      animState.rArmX = THREE.MathUtils.damp(animState.rArmX, tRArmX, poseLambda, stepDt);
      animState.rElbowX = THREE.MathUtils.damp(animState.rElbowX, tRElbowX, poseLambda, stepDt);

      animState.lLegX = THREE.MathUtils.damp(animState.lLegX, tLLegX, poseLambda, stepDt);
      animState.lKneeX = THREE.MathUtils.damp(animState.lKneeX, tLKneeX, poseLambda, stepDt);
      animState.lFootX = THREE.MathUtils.damp(animState.lFootX, tLFootX, poseLambda, stepDt);
      animState.rLegX = THREE.MathUtils.damp(animState.rLegX, tRLegX, poseLambda, stepDt);
      animState.rKneeX = THREE.MathUtils.damp(animState.rKneeX, tRKneeX, poseLambda, stepDt);
      animState.rFootX = THREE.MathUtils.damp(animState.rFootX, tRFootX, poseLambda, stepDt);

      bodyPivot.position.y = animState.bodyY;
      bodyPivot.rotation.x = animState.bodyRotX;
      bodyPivot.rotation.z = animState.bodyRotZ;
      torso.rotation.y = animState.torsoRotY;
      head.rotation.y = animState.headRotY;

      leftArm.rotation.x = animState.lArmX;
      leftElbow.rotation.x = animState.lElbowX;
      rightArm.rotation.x = animState.rArmX;
      rightElbow.rotation.x = animState.rElbowX;

      leftLeg.rotation.x = animState.lLegX;
      leftKnee.rotation.x = animState.lKneeX;
      leftFoot.rotation.x = animState.lFootX;
      rightLeg.rotation.x = animState.rLegX;
      rightKnee.rotation.x = animState.rKneeX;
      rightFoot.rotation.x = animState.rFootX;

      shieldShell.rotation.y = time * 1.8;
    },
  };
}

export interface DroneRig {
  group: THREE.Group;
  rotors: THREE.Mesh[];
}

// Shared smooth enemy geometries & materials for Android GPU efficiency
const _droneHullGeo = new THREE.SphereGeometry(0.38, 22, 16);
const _droneCapGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.16, 20);
const _droneEyeGeo = new THREE.SphereGeometry(0.15, 16, 14);
const _droneArmGeo = new THREE.CapsuleGeometry(0.045, 0.88, 6, 12);
const _droneHubGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.12, 14);
const _droneRingGeo = new THREE.TorusGeometry(0.34, 0.042, 12, 28);
const _droneBladeGeo = new THREE.CapsuleGeometry(0.015, 0.52, 4, 8);

const _enemyHullMat = new THREE.MeshStandardMaterial({
  color: 0x1e2638,
  roughness: 0.3,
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
  roughness: 0.36,
  metalness: 0.68,
});

export function createDroneRig(shadowTex?: THREE.Texture): DroneRig {
  const group = new THREE.Group();

  const core = new THREE.Mesh(_droneHullGeo, _enemyHullMat);
  core.scale.set(1.18, 0.56, 1.28);
  core.castShadow = true;
  group.add(core);

  const topCap = new THREE.Mesh(_droneCapGeo, _enemyHullMat);
  topCap.position.set(0, 0.16, 0);
  group.add(topCap);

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
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = -ang;
    group.add(arm);

    const hub = new THREE.Mesh(_droneHubGeo, _enemyHullMat);
    hub.position.set(dx, 0.11, dz);
    group.add(hub);

    const ring = new THREE.Mesh(_droneRingGeo, _enemyRedGlowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(dx, 0.14, dz);
    group.add(ring);

    const blade = new THREE.Mesh(_droneBladeGeo, _droneBladeMat);
    blade.rotation.z = Math.PI / 2;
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

// Smooth soldier geometries & materials
const _soldierThighGeo = new THREE.CylinderGeometry(0.115, 0.095, 0.44, 16);
const _soldierShinGeo = new THREE.CylinderGeometry(0.092, 0.072, 0.42, 16);
const _soldierBootGeo = new THREE.CapsuleGeometry(0.075, 0.16, 8, 14);
const _soldierTorsoGeo = new THREE.CylinderGeometry(0.28, 0.23, 0.74, 20);
const _soldierPlateGeo = createBeveledPanelGeometry(0.46, 0.4, 0.2, 0.08, 0.04, 0.035, 4);
const _soldierPadGeo = new THREE.SphereGeometry(0.165, 16, 12);
const _soldierArmGeo = new THREE.CapsuleGeometry(0.075, 0.4, 8, 16);
const _soldierHelmGeo = new THREE.SphereGeometry(0.215, 22, 16);
const _soldierVisorGeo = new THREE.CylinderGeometry(0.222, 0.222, 0.09, 22, 1, false, -Math.PI * 0.32, Math.PI * 0.64);
const _soldierRifleGeo = createBeveledPanelGeometry(0.08, 0.12, 0.68, 0.02, 0.015, 0.015, 3);
const _soldierBarrelGeo = new THREE.CylinderGeometry(0.025, 0.028, 0.36, 12);

const _soldierArmorMat = new THREE.MeshStandardMaterial({
  color: 0x242834,
  roughness: 0.44,
  metalness: 0.68,
});
const _soldierTrimMat = new THREE.MeshStandardMaterial({
  color: 0x5c6478,
  roughness: 0.28,
  metalness: 0.84,
});

export function setSoldierArmorTexture(armorTex: THREE.Texture) {
  _soldierArmorMat.map = armorTex;
  _soldierArmorMat.needsUpdate = true;
  _soldierTrimMat.map = armorTex;
  _soldierTrimMat.needsUpdate = true;
}

export function createSoldierRig(shadowTex?: THREE.Texture): THREE.Group {
  const group = new THREE.Group();

  [-0.18, 0.18].forEach((lx) => {
    const thigh = new THREE.Mesh(_soldierThighGeo, _soldierArmorMat);
    thigh.position.set(lx, 0.64, 0);
    thigh.castShadow = true;
    group.add(thigh);

    const shin = new THREE.Mesh(_soldierShinGeo, _soldierTrimMat);
    shin.position.set(lx, 0.25, 0);
    shin.castShadow = true;
    group.add(shin);

    const boot = new THREE.Mesh(_soldierBootGeo, _soldierArmorMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(lx, 0.075, 0.05);
    group.add(boot);
  });

  const chest = new THREE.Mesh(_soldierTorsoGeo, _soldierArmorMat);
  chest.scale.set(1.12, 1, 0.78);
  chest.position.set(0, 1.22, 0);
  chest.castShadow = true;
  group.add(chest);

  const chestPlate = new THREE.Mesh(_soldierPlateGeo, _soldierTrimMat);
  chestPlate.position.set(0, 1.26, 0.04);
  chestPlate.castShadow = true;
  group.add(chestPlate);

  [-0.36, 0.36].forEach((sx) => {
    const pad = new THREE.Mesh(_soldierPadGeo, _soldierTrimMat);
    pad.scale.set(1, 0.9, 1.1);
    pad.position.set(sx, 1.46, 0);
    group.add(pad);

    const arm = new THREE.Mesh(_soldierArmGeo, _soldierArmorMat);
    arm.position.set(sx, 1.18, 0.08);
    arm.rotation.x = -0.35;
    group.add(arm);
  });

  const helmet = new THREE.Mesh(_soldierHelmGeo, _soldierArmorMat);
  helmet.scale.set(0.95, 1.04, 1.04);
  helmet.position.set(0, 1.78, 0);
  helmet.castShadow = true;
  group.add(helmet);

  const visor = new THREE.Mesh(_soldierVisorGeo, _enemyRedGlowMat);
  visor.position.set(0, 1.79, 0.01);
  group.add(visor);

  const rifle = new THREE.Mesh(_soldierRifleGeo, _soldierTrimMat);
  rifle.position.set(0.32, 1.18, 0.34);
  group.add(rifle);

  const barrel = new THREE.Mesh(_soldierBarrelGeo, _soldierTrimMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0.32, 1.2, 0.78);
  group.add(barrel);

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

export function createSkyTitanRig(
  glowSpriteTex?: THREE.Texture,
  armorTex?: THREE.Texture
): SkyTitanRig {
  const group = new THREE.Group();

  const greyArmor = new THREE.MeshStandardMaterial({
    color: 0x556072,
    map: armorTex ?? null,
    roughness: 0.36,
    metalness: 0.78,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x1b2230,
    map: armorTex ?? null,
    roughness: 0.3,
    metalness: 0.88,
  });
  const orangeArmor = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    map: armorTex ?? null,
    roughness: 0.38,
    metalness: 0.36,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xff7b00,
    emissive: 0xff5500,
    emissiveIntensity: 3.2,
    roughness: 0.1,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xff9500,
    emissive: 0xff6200,
    emissiveIntensity: 3.2,
    roughness: 0.12,
    metalness: 0.28,
  });
  const coreRingMat = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xff7700,
    emissiveIntensity: 2.0,
    roughness: 0.22,
    metalness: 0.7,
  });

  // Sculpted beveled armored chest hull
  const torso = new THREE.Mesh(
    createBeveledPanelGeometry(3.9, 3.8, 2.3, 0.45, 0.24, 0.22, 4),
    greyArmor
  );
  torso.position.set(0, 3.85, 0);
  torso.castShadow = true;
  group.add(torso);

  const flankGeo = createBeveledPanelGeometry(1.1, 3.2, 2.6, 0.25, 0.15, 0.14, 4);
  [-1.65, 1.65].forEach((cx) => {
    const flank = new THREE.Mesh(flankGeo, orangeArmor);
    flank.position.set(cx, 3.85, 0.12);
    flank.castShadow = true;
    group.add(flank);
  });

  const pelvis = new THREE.Mesh(
    createBeveledPanelGeometry(2.8, 1.35, 1.9, 0.3, 0.15, 0.14, 4),
    darkSteel
  );
  pelvis.position.set(0, 1.25, 0);
  group.add(pelvis);

  [-1.2, 1.2].forEach((tx) => {
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.92, 1.25, 20), darkSteel);
    thruster.position.set(tx, 0.22, 0);
    group.add(thruster);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 1.6, 18),
      new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.82 })
    );
    flame.rotation.x = Math.PI;
    flame.position.set(tx, -0.9, 0);
    group.add(flame);
  });

  // Rounded dome shoulder pauldrons
  const pauldronGeo = new THREE.SphereGeometry(1.25, 22, 18);
  const pauldronStripeGeo = new THREE.TorusGeometry(1.18, 0.16, 12, 28);
  [-3.1, 3.1].forEach((sx) => {
    const pauldron = new THREE.Mesh(pauldronGeo, greyArmor);
    pauldron.scale.set(0.95, 0.95, 1.15);
    pauldron.position.set(sx, 5.2, 0);
    pauldron.castShadow = true;
    group.add(pauldron);

    const stripe = new THREE.Mesh(pauldronStripeGeo, orangeArmor);
    stripe.rotation.y = Math.PI / 2;
    stripe.position.set(sx, 5.25, 0);
    group.add(stripe);
  });

  // Sculpted Skull-like Mecha Head
  const head = new THREE.Group();
  head.position.set(0, 6.75, 0.4);
  group.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(1.18, 24, 18), greyArmor);
  cranium.scale.set(0.95, 0.88, 0.98);
  head.add(cranium);

  const brow = new THREE.Mesh(
    createBeveledPanelGeometry(1.95, 0.36, 1.85, 0.12, 0.08, 0.08, 4),
    orangeArmor
  );
  brow.position.set(0, 0.52, 0.12);
  head.add(brow);

  const jaw = new THREE.Mesh(
    createBeveledPanelGeometry(1.3, 0.72, 1.55, 0.18, 0.08, 0.08, 4),
    darkSteel
  );
  jaw.position.set(0, -0.82, 0.15);
  head.add(jaw);

  for (let i = -2; i <= 2; i++) {
    const tooth = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.3, 6, 10), greyArmor);
    tooth.position.set(i * 0.25, -0.78, 0.98);
    head.add(tooth);
  }

  const eyeGeo = new THREE.CapsuleGeometry(0.11, 0.28, 8, 12);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.rotation.z = Math.PI / 2 - 0.18;
  leftEye.position.set(-0.48, 0.12, 0.98);
  head.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.rotation.z = Math.PI / 2 + 0.18;
  rightEye.position.set(0.48, 0.12, 0.98);
  head.add(rightEye);

  // High-segment glowing chest reactor core
  const coreHousing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.24, 16, 36), darkSteel);
  coreHousing.position.set(0, 3.85, 1.44);
  group.add(coreHousing);

  const coreGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.11, 14, 32), coreRingMat);
  coreGlowRing.position.set(0, 3.85, 1.54);
  group.add(coreGlowRing);

  const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.74, 26, 20), coreMat);
  coreMesh.position.set(0, 3.85, 1.56);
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
    coreHalo.scale.set(4.3, 4.3, 1);
    coreHalo.position.set(0, 3.85, 1.85);
    group.add(coreHalo);
  }

  const gunArm = new THREE.Group();
  gunArm.position.set(-3.4, 3.2, 0.8);
  group.add(gunArm);

  const armMount = new THREE.Mesh(
    createBeveledPanelGeometry(1.15, 1.35, 1.55, 0.18, 0.1, 0.1, 4),
    darkSteel
  );
  gunArm.add(armMount);

  const minigunBarrels = new THREE.Group();
  minigunBarrels.position.set(0, -0.2, 1.6);
  gunArm.add(minigunBarrels);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.8, 14), greyArmor);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0);
    minigunBarrels.add(barrel);
  }
  const barrelClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 20), orangeArmor);
  barrelClamp.rotation.x = Math.PI / 2;
  barrelClamp.position.set(0, 0, 0.85);
  minigunBarrels.add(barrelClamp);

  const minigunMuzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 14, 12),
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
  const shieldPlate = new THREE.Mesh(
    createBeveledPanelGeometry(0.95, 2.85, 1.85, 0.2, 0.12, 0.12, 4),
    greyArmor
  );
  shieldArm.add(shieldPlate);
  const shieldTrim = new THREE.Mesh(
    createBeveledPanelGeometry(1.02, 0.45, 1.92, 0.12, 0.08, 0.08, 4),
    orangeArmor
  );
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

const _coreCrystalGeo = new THREE.OctahedronGeometry(0.36, 1);
const _coreRingGeo = new THREE.TorusGeometry(0.48, 0.045, 12, 26);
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
