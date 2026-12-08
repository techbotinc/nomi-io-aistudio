import * as THREE from 'three';

export function createCrackedConcreteTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base weathered slate-concrete (cool neutral so hero teal/orange pops)
  ctx.fillStyle = '#2d3340';
  ctx.fillRect(0, 0, size, size);

  // Subtle concrete mottling & aggregate grit
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + Math.random() * 4;
    const h = 1 + Math.random() * 4;
    const shade = 34 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 12})`;
    ctx.fillRect(x, y, w, h);
  }

  // Expansion slab seams
  ctx.strokeStyle = '#181c24';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    const pos = (i * size) / 4;
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }
  // Vertical lane divider subtle weathered markings
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 3;
  ctx.setLineDash([22, 18]);
  [size * 0.333, size * 0.666].forEach((lx) => {
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, size);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Deep visible concrete fracture cracks
  const drawCrack = (startX: number, startY: number, steps: number, angleBase: number, width: number) => {
    let x = startX;
    let y = startY;
    let angle = angleBase;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      angle += (Math.random() - 0.5) * 1.1;
      const len = 10 + Math.random() * 18;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      ctx.lineTo(x, y);
      if (Math.random() < 0.24 && width > 1.2) {
        drawCrack(x, y, Math.floor(steps * 0.45), angle + (Math.random() > 0.5 ? 0.7 : -0.7), width * 0.6);
      }
    }
    // Highlight bevel edge
    ctx.strokeStyle = 'rgba(120, 134, 158, 0.35)';
    ctx.lineWidth = width + 1.5;
    ctx.stroke();
    // Dark crack core
    ctx.strokeStyle = '#0d1017';
    ctx.lineWidth = width;
    ctx.stroke();
  };

  const crackSeeds = [
    [90, 40, 12, 0.9, 2.8],
    [360, 110, 14, 2.3, 3.0],
    [220, 260, 11, 0.4, 2.6],
    [440, 340, 10, 2.7, 2.4],
    [130, 410, 12, -0.5, 2.7],
    [300, 470, 9, -1.8, 2.3],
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

  ctx.fillStyle = '#121024';
  ctx.fillRect(0, 0, w, h);

  // Architectural ribs
  ctx.fillStyle = '#1b1834';
  for (let x = 0; x < w; x += 32) {
    ctx.fillRect(x, 0, 4, h);
  }

  const colors = ['#00f5ff', '#ff2a85', '#ff9e00', '#e2e8f0', '#38bdf8'];
  const cols = 8;
  const rows = 20;
  const padX = 7;
  const padY = 6;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    const rowLitChance = Math.random() * 0.55 + 0.25;
    const rowTint = colors[Math.floor(Math.random() * colors.length)];
    for (let c = 0; c < cols; c++) {
      if (Math.random() < rowLitChance) {
        ctx.fillStyle = Math.random() < 0.72 ? rowTint : colors[Math.floor(Math.random() * colors.length)];
        ctx.globalAlpha = 0.65 + Math.random() * 0.35;
      } else {
        ctx.fillStyle = '#1d1b38';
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

  ctx.fillStyle = '#0c1829';
  ctx.fillRect(0, 0, w, h);

  // Subtle grid
  ctx.strokeStyle = 'rgba(0, 245, 255, 0.16)';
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

  // Glowing cyan chevrons indicating wall-run grip direction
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

  // Top & bottom neon bars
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
  grad.addColorStop(0, 'rgba(5, 6, 14, 0.72)');
  grad.addColorStop(0.55, 'rgba(5, 6, 14, 0.35)');
  grad.addColorStop(1, 'rgba(5, 6, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
