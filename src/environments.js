import { roundRect } from './characters.js';

export function drawBookshelfRoom(ctx, t = 0) {
  const W = 1080, H = 1920;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0d0b0e');
  bg.addColorStop(0.32, '#181316');
  bg.addColorStop(0.75, '#1f1715');
  bg.addColorStop(1, '#120d0c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle dark mahogany bookshelf architecture in mid-background
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#241916';
  for (let row = 0; row < 4; row++) {
    const sy = 560 + row * 210;
    ctx.fillRect(40, sy, W - 80, 18);
    // Books on shelf
    let bx = 72;
    let seed = row * 17 + 5;
    while (bx < W - 110) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const bw = 24 + (seed % 26);
      const bh = 95 + (seed % 62);
      const palette = ['#2d2022', '#1f2b30', '#3a221d', '#28232d', '#342b21'];
      ctx.fillStyle = palette[seed % palette.length];
      ctx.fillRect(bx, sy - bh, bw - 3, bh);
      // Subtle gold spine accent
      if (seed % 4 === 0) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
        ctx.fillRect(bx + 3, sy - bh + 18, bw - 9, 4);
      }
      bx += bw + 4;
    }
    ctx.fillStyle = '#241916';
  }
  ctx.restore();

  // Warm wood floor plane
  const floorG = ctx.createLinearGradient(0, 1460, 0, H);
  floorG.addColorStop(0, '#201614');
  floorG.addColorStop(1, '#0e0a0a');
  ctx.fillStyle = floorG;
  ctx.fillRect(0, 1460, W, H - 1460);

  // Drifting warm dust motes
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const px = ((i * 173 + t * (12 + (i % 5) * 3)) % (W - 80)) + 40;
    const py = 460 + ((i * 97 + Math.sin(t * 0.8 + i) * 38) % 1080);
    const r = 1.6 + (i % 3) * 1.1;
    ctx.fillStyle = `rgba(255, 218, 155, ${0.14 + (i % 4) * 0.06})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Volumetric spotlight cone from top center.
 * tint: 'warm' | 'crimson' | 'yellow' | 'cool'
 */
export function drawSpotlight(ctx, cx = 540, tint = 'warm', spread = 430, alpha = 0.42) {
  const colors = {
    warm:    ['rgba(255, 212, 140, ' + alpha + ')', 'rgba(255, 196, 115, 0)'],
    crimson: ['rgba(239, 68, 68, ' + (alpha + 0.12) + ')', 'rgba(220, 38, 38, 0)'],
    yellow:  ['rgba(250, 204, 21, ' + (alpha + 0.08) + ')', 'rgba(234, 179, 8, 0)'],
    cool:    ['rgba(125, 211, 252, ' + alpha + ')', 'rgba(56, 189, 248, 0)'],
  };
  const [c0, c1] = colors[tint] || colors.warm;

  ctx.save();
  const g = ctx.createLinearGradient(cx, 180, cx, 1680);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - 85, 180);
  ctx.lineTo(cx + 85, 180);
  ctx.lineTo(cx + spread, 1720);
  ctx.lineTo(cx - spread, 1720);
  ctx.closePath();
  ctx.fill();

  // Floor pool
  const pool = ctx.createRadialGradient(cx, 1560, 20, cx, 1560, spread * 0.85);
  pool.addColorStop(0, c0);
  pool.addColorStop(1, c1);
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(cx, 1560, spread * 0.85, 95, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawChessboardFloor(ctx, wipeProgress = 1) {
  const yTop = 1360;
  const yBot = 1920;
  const rows = 7;
  const cols = 8;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, yTop, 1080 * Math.max(0, Math.min(1, wipeProgress)), yBot - yTop);
  ctx.clip();

  for (let r = 0; r < rows; r++) {
    const t0 = r / rows;
    const t1 = (r + 1) / rows;
    const y0 = yTop + Math.pow(t0, 1.35) * (yBot - yTop);
    const y1 = yTop + Math.pow(t1, 1.35) * (yBot - yTop);
    const w0 = 620 + t0 * 960;
    const w1 = 620 + t1 * 960;

    for (let c = 0; c < cols; c++) {
      const f0 = c / cols - 0.5;
      const f1 = (c + 1) / cols - 0.5;
      const x00 = 540 + f0 * w0;
      const x01 = 540 + f1 * w0;
      const x11 = 540 + f1 * w1;
      const x10 = 540 + f0 * w1;

      ctx.fillStyle = (r + c) % 2 === 0 ? '#b91c1c' : '#f5efe6';
      ctx.beginPath();
      ctx.moveTo(x00, y0);
      ctx.lineTo(x01, y0);
      ctx.lineTo(x11, y1);
      ctx.lineTo(x10, y1);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Soft top horizon shadow
  const fade = ctx.createLinearGradient(0, yTop, 0, yTop + 120);
  fade.addColorStop(0, 'rgba(14, 10, 12, 0.85)');
  fade.addColorStop(1, 'rgba(14, 10, 12, 0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, yTop, 1080, 120);
  ctx.restore();
}

export function drawGoldenScales(ctx, cx, cy, tiltRad = 0, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Pillar
  ctx.strokeStyle = '#fbbf24';
  ctx.fillStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(0, 75); ctx.stroke();
  roundRect(ctx, -46, 68, 92, 16, 6);
  ctx.fill();

  // Tilting beam
  ctx.save();
  ctx.translate(0, -64);
  ctx.rotate(tiltRad);
  ctx.beginPath(); ctx.moveTo(-98, 0); ctx.lineTo(98, 0); ctx.stroke();

  for (const sx of [-94, 94]) {
    ctx.save();
    ctx.translate(sx, 0);
    ctx.rotate(-tiltRad);
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, 66); ctx.moveTo(0, 0); ctx.lineTo(26, 66); ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 66, 30, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
}

export function drawJudgeBench(ctx, y = 1040) {
  ctx.save();
  const g = ctx.createLinearGradient(0, y, 0, y + 360);
  g.addColorStop(0, '#5a321e');
  g.addColorStop(1, '#2b160d');
  ctx.fillStyle = g;
  roundRect(ctx, 130, y, 820, 340, 18);
  ctx.fill();
  ctx.fillStyle = '#7c482d';
  roundRect(ctx, 108, y - 22, 864, 34, 10);
  ctx.fill();
  // Carved front panel trim
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 4;
  roundRect(ctx, 175, y + 48, 730, 235, 12);
  ctx.stroke();
  ctx.restore();
}

export function drawDefendantDock(ctx, y = 1280) {
  ctx.save();
  const g = ctx.createLinearGradient(0, y, 0, y + 420);
  g.addColorStop(0, '#4a2919');
  g.addColorStop(1, '#20100a');
  ctx.fillStyle = g;
  roundRect(ctx, 270, y, 540, 380, 16);
  ctx.fill();
  ctx.fillStyle = '#6f4027';
  roundRect(ctx, 248, y - 20, 584, 32, 10);
  ctx.fill();
  // Vertical wooden rails
  ctx.fillStyle = '#2d180e';
  for (let rx = 318; rx <= 740; rx += 54) {
    roundRect(ctx, rx, y + 36, 22, 290, 6);
    ctx.fill();
  }
  ctx.restore();
}

export function drawGlassCracks(ctx, cx, cy, progress = 1, color = 'rgba(255, 255, 255, 0.85)') {
  const rays = [
    [-0.95, -0.32], [-0.55, -0.82], [0.12, -0.96], [0.76, -0.64],
    [0.98, 0.14], [0.68, 0.74], [-0.18, 0.94], [-0.84, 0.52],
  ];
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const p = Math.max(0, Math.min(1, progress));
  rays.forEach(([dx, dy], idx) => {
    const len = (360 + (idx % 3) * 140) * p;
    ctx.lineWidth = 4.5 - (idx % 2) * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const mx = cx + dx * len * 0.52 + (idx % 2 === 0 ? 18 : -18);
    const my = cy + dy * len * 0.52 - 14;
    ctx.lineTo(mx, my);
    ctx.lineTo(cx + dx * len, cy + dy * len);
    ctx.stroke();
    if (p > 0.45) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + dy * 85 * p, my - dx * 85 * p);
      ctx.stroke();
    }
  });
  ctx.restore();
}

export function drawAllowedStamp(ctx, text, slamProgress) {
  if (slamProgress <= 0.01) return;
  const sc = 2.6 - 1.6 * Math.min(1, slamProgress);
  ctx.save();
  ctx.translate(540, 1080);
  ctx.rotate(-0.22);
  ctx.scale(sc, sc);
  ctx.globalAlpha = Math.min(0.95, slamProgress * 1.4);

  roundRect(ctx, -260, -82, 520, 164, 18);
  ctx.fillStyle = 'rgba(185, 28, 28, 0.24)';
  ctx.fill();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 12;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ef4444';
  ctx.font = '900 84px Liberation Sans, DejaVu Sans, sans-serif';
  ctx.fillText(text, 0, 4);
  ctx.restore();
}

export function drawRingTimer(ctx, cx, cy, countNum, arcProgress) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 88, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, Math.min(1, arcProgress)));
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fdf8ef';
  ctx.font = '900 76px Liberation Sans, DejaVu Sans, sans-serif';
  ctx.fillText(String(countNum), 0, 4);
  ctx.restore();
}
