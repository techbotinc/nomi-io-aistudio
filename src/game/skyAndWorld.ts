import * as THREE from 'three';

export function createSunsetSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(420, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.18, 0.16, -0.96).normalize() },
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
        float h = clamp(vWorldDir.y, -0.25, 1.0);

        // Deep saturated sunset orange -> magenta -> royal purple -> deep indigo zenith
        vec3 abyssColor   = vec3(0.09, 0.03, 0.18);
        vec3 horizonGlow  = vec3(1.00, 0.34, 0.04); // Saturated burnt orange
        vec3 lowerSunset  = vec3(0.95, 0.22, 0.28); // Vibrant sunset crimson-orange
        vec3 midMagenta   = vec3(0.56, 0.10, 0.48); // Deep magenta-violet
        vec3 upperPurple  = vec3(0.20, 0.05, 0.36); // Deep royal purple
        vec3 zenithViolet = vec3(0.07, 0.02, 0.17); // Dark violet zenith

        vec3 col = abyssColor;
        if (h < 0.0) {
          col = mix(horizonGlow * 0.85, abyssColor, smoothstep(0.0, -0.24, h));
        } else if (h < 0.14) {
          col = mix(horizonGlow, lowerSunset, smoothstep(0.0, 0.14, h));
        } else if (h < 0.34) {
          col = mix(lowerSunset, midMagenta, smoothstep(0.14, 0.34, h));
        } else if (h < 0.62) {
          col = mix(midMagenta, upperPurple, smoothstep(0.34, 0.62, h));
        } else {
          col = mix(upperPurple, zenithViolet, smoothstep(0.62, 1.0, h));
        }

        // Solar disc + atmospheric sunset corona
        float sunDot = max(dot(normalize(vWorldDir), uSunDir), 0.0);
        float corona = pow(sunDot, 12.0) * 0.55;
        float disc = smoothstep(0.9965, 0.9985, sunDot);
        col += vec3(1.0, 0.55, 0.12) * corona;
        col = mix(col, vec3(1.0, 0.88, 0.45), disc);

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
  seed: number
): THREE.Group {
  const island = new THREE.Group();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x2b1f3d,
    roughness: 0.9,
    metalness: 0.08,
  });
  const topConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x3b3554,
    roughness: 0.78,
    metalness: 0.1,
  });
  const buildingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: facadeTex,
    emissive: 0xffffff,
    emissiveMap: facadeTex,
    emissiveIntensity: 0.75,
    roughness: 0.5,
    metalness: 0.25,
  });
  const accentColor = seed % 2 === 0 ? 0x00f5ff : 0xff2a85;
  const neonMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.8,
  });

  // Craggy inverted cone underside
  const rock = new THREE.Mesh(new THREE.ConeGeometry(8.5 * scale, 14 * scale, 7), rockMat);
  rock.rotation.x = Math.PI;
  rock.position.y = -7 * scale;
  island.add(rock);

  // Top urban deck
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(8.8 * scale, 8.2 * scale, 1.4 * scale, 7), topConcreteMat);
  deck.position.y = 0.2 * scale;
  island.add(deck);

  // Neon rim ring around island edge
  const rim = new THREE.Mesh(new THREE.TorusGeometry(8.6 * scale, 0.18 * scale, 6, 14), neonMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.85 * scale;
  island.add(rim);

  // Cluster of skyscrapers on the floating island
  const towerCount = 4 + (seed % 3);
  for (let i = 0; i < towerCount; i++) {
    const angle = (i / towerCount) * Math.PI * 2 + seed;
    const rad = (2.2 + (i % 2) * 2.5) * scale;
    const tw = (2.2 + ((i + seed) % 3) * 0.9) * scale;
    const th = (5.5 + ((i * 3 + seed) % 5) * 2.4) * scale;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), buildingMat);
    tower.position.set(Math.cos(angle) * rad, 0.9 * scale + th / 2, Math.sin(angle) * rad);
    island.add(tower);

    // Roof spire
    if (i % 2 === 0) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 2.5 * scale, 6), neonMat);
      spire.position.set(tower.position.x, tower.position.y + th / 2 + 1.25 * scale, tower.position.z);
      island.add(spire);
    }
  }

  return island;
}

export function createCloudDeck(): THREE.Group {
  const group = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0x3b1854,
    emissive: 0x7c2048,
    emissiveIntensity: 0.35,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.85,
  });

  for (let i = 0; i < 28; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(12 + (i % 4) * 5, 10, 8), cloudMat);
    puff.scale.set(2.2, 0.42, 1.8);
    const angle = (i / 28) * Math.PI * 2;
    const dist = 48 + (i % 5) * 32;
    puff.position.set(Math.cos(angle) * dist, -34 - (i % 3) * 5, Math.sin(angle) * dist - 60);
    group.add(puff);
  }
  return group;
}
