import * as THREE from 'three';

export function createSunsetSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(430, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.14, 0.17, -0.97).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform vec3 uSunDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.25, 1.0);

        // Rich sunset orange-to-purple gradient
        vec3 abyssColor   = vec3(0.10, 0.03, 0.20);
        vec3 horizonGlow  = vec3(1.00, 0.40, 0.06); // Warm sunset orange
        vec3 lowerSunset  = vec3(0.95, 0.24, 0.26); // Coral-orange sunset
        vec3 midMagenta   = vec3(0.58, 0.11, 0.48); // Deep magenta-plum
        vec3 upperPurple  = vec3(0.22, 0.06, 0.38); // Royal sunset purple
        vec3 zenithViolet = vec3(0.08, 0.02, 0.19); // Deep twilight violet

        vec3 col = abyssColor;
        if (h < 0.0) {
          col = mix(horizonGlow * 0.85, abyssColor, smoothstep(0.0, -0.24, h));
        } else if (h < 0.16) {
          col = mix(horizonGlow, lowerSunset, smoothstep(0.0, 0.16, h));
        } else if (h < 0.36) {
          col = mix(lowerSunset, midMagenta, smoothstep(0.16, 0.36, h));
        } else if (h < 0.64) {
          col = mix(midMagenta, upperPurple, smoothstep(0.36, 0.64, h));
        } else {
          col = mix(upperPurple, zenithViolet, smoothstep(0.64, 1.0, h));
        }

        // Visible glowing sunset sun + warm golden-orange solar corona
        float sunDot = max(dot(dir, uSunDir), 0.0);
        float outerCorona = pow(sunDot, 7.0) * 0.48;
        float innerHalo = pow(sunDot, 42.0) * 0.85;
        float sunDisc = smoothstep(0.992, 0.9955, sunDot);
        col += vec3(1.0, 0.48, 0.12) * outerCorona;
        col += vec3(1.0, 0.72, 0.28) * innerHalo;
        col = mix(col, vec3(1.0, 0.93, 0.65), sunDisc);

        // Soft painted sunset cloud bands across the sky horizon
        float cloudWave1 = sin(dir.x * 11.0 + sin(dir.z * 6.0)) * 0.5 + 0.5;
        float cloudBand1 = exp(-pow((h - 0.14) * 14.0, 2.0)) * smoothstep(0.35, 0.85, cloudWave1);
        float cloudWave2 = sin(dir.x * 17.0 - dir.z * 8.0) * 0.5 + 0.5;
        float cloudBand2 = exp(-pow((h - 0.26) * 16.0, 2.0)) * smoothstep(0.45, 0.9, cloudWave2);
        col = mix(col, vec3(1.0, 0.56, 0.25), cloudBand1 * 0.32);
        col = mix(col, vec3(0.82, 0.26, 0.54), cloudBand2 * 0.26);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(geo, mat);
  dome.frustumCulled = false;
  return dome;
}

export function createFloatingIsland(
  scale: number,
  facadeTex: THREE.CanvasTexture,
  seed: number,
  isDistantSilhouette = false
): THREE.Group {
  const island = new THREE.Group();

  if (isDistantSilhouette) {
    // Lightweight distant floating-island silhouette for layered skyline depth
    const silMat = new THREE.MeshBasicMaterial({
      color: seed % 2 === 0 ? 0x2a1042 : 0x36144d,
      fog: true,
    });
    const silRock = new THREE.Mesh(new THREE.ConeGeometry(10 * scale, 16 * scale, 6), silMat);
    silRock.rotation.x = Math.PI;
    silRock.position.y = -8 * scale;
    island.add(silRock);

    const silDeck = new THREE.Mesh(new THREE.CylinderGeometry(10.2 * scale, 9.6 * scale, 1.6 * scale, 6), silMat);
    island.add(silDeck);

    for (let i = 0; i < 4; i++) {
      const th = (6 + ((i + seed) % 4) * 3.5) * scale;
      const tw = (2.2 + (i % 2) * 1.1) * scale;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), silMat);
      tower.position.set(((i - 1.5) * 3.5) * scale, th * 0.5 + 0.6 * scale, ((i % 2) - 0.5) * 3 * scale);
      island.add(tower);
    }
    return island;
  }

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x221636,
    roughness: 0.9,
    metalness: 0.08,
  });
  const topConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x2c2442,
    roughness: 0.72,
    metalness: 0.15,
  });
  const buildingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: facadeTex,
    emissive: 0xffffff,
    emissiveMap: facadeTex,
    emissiveIntensity: 0.9,
    roughness: 0.45,
    metalness: 0.3,
  });
  const accentPalette = [0x00f5ff, 0xff2a85, 0xff7b00];
  const accentColor = accentPalette[seed % accentPalette.length];
  const neonMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 2.1,
  });

  // Craggy inverted rock spire underside
  const rock = new THREE.Mesh(new THREE.ConeGeometry(8.5 * scale, 14.5 * scale, 7), rockMat);
  rock.rotation.x = Math.PI;
  rock.position.y = -7.2 * scale;
  island.add(rock);

  // Top urban deck
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(8.8 * scale, 8.2 * scale, 1.4 * scale, 7), topConcreteMat);
  deck.position.y = 0.2 * scale;
  island.add(deck);

  // Neon rim ring around island edge
  const rim = new THREE.Mesh(new THREE.TorusGeometry(8.6 * scale, 0.18 * scale, 6, 14), neonMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.88 * scale;
  island.add(rim);

  // Cluster of skyscrapers with antennas and neon roof strips
  const towerCount = 4 + (seed % 3);
  for (let i = 0; i < towerCount; i++) {
    const angle = (i / towerCount) * Math.PI * 2 + seed;
    const rad = (2.1 + (i % 2) * 2.6) * scale;
    const tw = (2.1 + ((i + seed) % 3) * 0.9) * scale;
    const th = (5.8 + ((i * 3 + seed) % 5) * 2.5) * scale;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), buildingMat);
    tower.position.set(Math.cos(angle) * rad, 0.9 * scale + th / 2, Math.sin(angle) * rad);
    island.add(tower);

    // Rooftop neon trim cap
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(tw * 1.04, 0.22 * scale, tw * 1.04), neonMat);
    roofTrim.position.set(tower.position.x, tower.position.y + th / 2 + 0.1 * scale, tower.position.z);
    island.add(roofTrim);

    if (i % 2 === 0) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 3.0 * scale, 6), neonMat);
      spire.position.set(tower.position.x, tower.position.y + th / 2 + 1.5 * scale, tower.position.z);
      island.add(spire);
    }
  }

  return island;
}

export function createCloudDeck(): THREE.Group {
  const group = new THREE.Group();
  const lowCloudMat = new THREE.MeshStandardMaterial({
    color: 0x3b1854,
    emissive: 0x8a2450,
    emissiveIntensity: 0.42,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.85,
  });
  const warmCloudMat = new THREE.MeshStandardMaterial({
    color: 0x6b2654,
    emissive: 0xd95838,
    emissiveIntensity: 0.4,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
  });

  for (let i = 0; i < 32; i++) {
    const isWarm = i % 3 === 0;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(12 + (i % 4) * 5, 9, 7),
      isWarm ? warmCloudMat : lowCloudMat
    );
    puff.scale.set(2.4, 0.38, 1.8);
    const angle = (i / 32) * Math.PI * 2;
    const dist = 48 + (i % 5) * 34;
    puff.position.set(Math.cos(angle) * dist, -31 - (i % 4) * 4.5, Math.sin(angle) * dist - 65);
    group.add(puff);
  }
  return group;
}
