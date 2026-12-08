import * as THREE from 'three';

export function createCrackedConcreteTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Cracked dark-stone basalt base
  ctx.fillStyle = '#1b1f2b';
  ctx.fillRect(0, 0, size, size);

  // Subtle stone grain & dark specular variation
  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + Math.random() * 4;
    const h = 1 + Math.random() * 4;
    const shade = 22 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 14})`;
    ctx.fillRect(x, y, w, h);
  }

  // Slab expansion joints with subtle cyan micro-seam glow
  for (let i = 0; i <= 4; i++) {
    const pos = (i * size) / 4;
    ctx.strokeStyle = '#0c0f17';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 245, 255, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  // Glowing cyan lane guide seams
  ctx.strokeStyle = 'rgba(0, 245, 255, 0.34)';
  ctx.lineWidth = 3;
  ctx.setLineDash([28, 22]);
  [size * 0.333, size * 0.666].forEach((lx) => {
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, size);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Deep visible stone fracture cracks
  const drawCrack = (startX: number, startY: number, steps: number, angleBase: number, width: number) => {
    let x = startX;
    let y = startY;
    let angle = angleBase;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      angle += (Math.random() - 0.5) * 1.15;
      const len = 10 + Math.random() * 18;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      ctx.lineTo(x, y);
      if (Math.random() < 0.26 && width > 1.2) {
        drawCrack(x, y, Math.floor(steps * 0.45), angle + (Math.random() > 0.5 ? 0.72 : -0.72), width * 0.6);
      }
    }
    ctx.strokeStyle = 'rgba(90, 120, 155, 0.28)';
    ctx.lineWidth = width + 1.5;
    ctx.stroke();
    ctx.strokeStyle = '#080a10';
    ctx.lineWidth = width;
    ctx.stroke();
  };

  const crackSeeds = [
    [85, 35, 13, 0.9, 2.8],
    [355, 105, 14, 2.3, 3.0],
    [215, 255, 12, 0.4, 2.6],
    [435, 335, 11, 2.7, 2.4],
    [125, 405, 12, -0.5, 2.7],
    [300, 468, 10, -1.8, 2.4],
  ];
  for (const [sx, sy, st, ang, w] of crackSeeds) {
    drawCrack(sx, sy, st, ang, w);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBuildingFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Darker architectural obsidian facade
  ctx.fillStyle = '#090714';
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical structural piers & floor bands
  ctx.fillStyle = '#120e24';
  for (let x = 0; x < w; x += 32) {
    ctx.fillRect(x, 0, 5, h);
  }
  for (let y = 0; y < h; y += 64) {
    ctx.fillRect(0, y, w, 4);
  }

  // Dense lit neon windows in cyan, pink, and orange
  const neonPalette = ['#00f5ff', '#ff2a85', '#ff7b00', '#38bdf8', '#ff4fa3'];
  const cols = 10;
  const rows = 26;
  const padX = 6;
  const padY = 6;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    const bandColor = neonPalette[(r >> 2) % neonPalette.length];
    const rowDensity = 0.35 + Math.random() * 0.45;
    for (let c = 0; c < cols; c++) {
      if (Math.random() < rowDensity) {
        const useBand = Math.random() < 0.76;
        ctx.fillStyle = useBand ? bandColor : neonPalette[Math.floor(Math.random() * neonPalette.length)];
        ctx.globalAlpha = 0.72 + Math.random() * 0.28;
      } else {
        ctx.fillStyle = '#141028';
        ctx.globalAlpha = 1;
      }
      ctx.fillRect(c * cellW + padX * 0.5, r * cellH + padY * 0.5, cellW - padX, cellH - padY);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWallRunTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#091426';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(0, 245, 255, 0.2)';
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#00f5ff';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let x = 56; x < w; x += 110) {
    ctx.beginPath();
    ctx.moveTo(x + 28, 70);
    ctx.lineTo(x, h / 2);
    ctx.lineTo(x + 28, h - 70);
    ctx.stroke();
  }

  ctx.fillStyle = '#00f5ff';
  ctx.fillRect(0, 0, w, 12);
  ctx.fillStyle = '#ff2a85';
  ctx.fillRect(0, h - 12, w, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(6, 4, 16, 0.78)');
  grad.addColorStop(0.55, 'rgba(6, 4, 16, 0.36)');
  grad.addColorStop(1, 'rgba(6, 4, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
  grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.1)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFabricWeaveTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ebebeb';
  ctx.fillRect(0, 0, size, size);

  // Ripstop micro-weave cross-hatch
  ctx.fillStyle = 'rgba(180, 185, 195, 0.35)';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillRect(x, 0, 1, size);
  }

  // Reinforced ripstop grid threads every 32px
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  for (let i = 0; i < size; i += 32) {
    ctx.fillRect(0, i, size, 2);
    ctx.fillRect(i, 0, 2, size);
  }

  // Subtle fiber grain
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 215 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStrapTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e6e6e6';
  ctx.fillRect(0, 0, size, size);

  // Ribbed ballistic nylon webbing
  for (let y = 0; y < size; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(170, 175, 185, 0.45)' : 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(0, y, size, 3);
  }
  ctx.fillStyle = 'rgba(155, 160, 170, 0.25)';
  for (let x = 0; x < size; x += 8) {
    ctx.fillRect(x, 0, 2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createArmorMetalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e8ecf2';
  ctx.fillRect(0, 0, size, size);

  // Fine horizontal brushed metal streaks
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 12 + Math.random() * 44;
    const shade = 212 + Math.floor(Math.random() * 38);
    ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${Math.min(255, shade + 6)}, 0.4)`;
    ctx.fillRect(x, y, len, 1);
  }

  // Subtle armor panel seam
  ctx.strokeStyle = 'rgba(130, 140, 160, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
