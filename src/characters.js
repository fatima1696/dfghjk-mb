export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSweatDrop(ctx, x, y, scale = 1, alpha = 0.9) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.bezierCurveTo(10, 0, 11, 14, 0, 14);
  ctx.bezierCurveTo(-11, 14, -10, 0, 0, -14);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(-3, 3, 2.2, 4.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws the Teal-Coated Protagonist with expressive poses & lighting response.
 * mood: 'sweat' | 'composed' | 'angry' | 'forced_grin' | 'steady'
 */
export function drawProtagonist(ctx, {
  x, y, scale = 1, mood = 'composed', t = 0, facing = 1
}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  const breathe = Math.sin(t * 2.4) * 3.5;
  const tremor = (mood === 'angry' || mood === 'sweat') ? Math.sin(t * 28) * 1.8 : 0;
  ctx.translate(tremor, breathe);

  // Soft floor shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 320, 140, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tailored Teal Coat Torso
  const coatGrad = ctx.createLinearGradient(-130, -20, 130, 310);
  coatGrad.addColorStop(0, '#238b9e');
  coatGrad.addColorStop(0.55, '#16697a');
  coatGrad.addColorStop(1, '#0e4754');
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(-125, 315);
  ctx.quadraticCurveTo(-132, 95, -96, 48);
  ctx.quadraticCurveTo(0, 14, 96, 48);
  ctx.quadraticCurveTo(132, 95, 125, 315);
  ctx.closePath();
  ctx.fill();

  // Inner dark shirt + V-neck collar
  ctx.fillStyle = '#18242b';
  ctx.beginPath();
  ctx.moveTo(-34, 42);
  ctx.lineTo(0, 142);
  ctx.lineTo(34, 42);
  ctx.closePath();
  ctx.fill();

  // Coat lapels (editorial layered geometry)
  ctx.fillStyle = '#299eb3';
  ctx.beginPath();
  ctx.moveTo(-48, 38);
  ctx.lineTo(-74, 112);
  ctx.lineTo(-22, 160);
  ctx.lineTo(-32, 42);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(48, 38);
  ctx.lineTo(74, 112);
  ctx.lineTo(22, 160);
  ctx.lineTo(32, 42);
  ctx.closePath();
  ctx.fill();

  // Arms / Fists if angry
  if (mood === 'angry') {
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.fillStyle = '#145e6e';
      roundRect(ctx, sx * 92 - 26, 90, 52, 145, 24);
      ctx.fill();
      // Clenched fist
      ctx.fillStyle = '#e8b396';
      roundRect(ctx, sx * 92 - 22, 222, 44, 40, 14);
      ctx.fill();
      ctx.restore();
    }
  }

  // Neck
  ctx.fillStyle = '#d49a7c';
  roundRect(ctx, -25, -18, 50, 68, 18);
  ctx.fill();

  // Head with subtle blush if angry
  const skinGrad = ctx.createLinearGradient(-58, -140, 62, -10);
  if (mood === 'angry') {
    skinGrad.addColorStop(0, '#f09e8c');
    skinGrad.addColorStop(1, '#d67465');
  } else {
    skinGrad.addColorStop(0, '#f3c6a8');
    skinGrad.addColorStop(1, '#d89f80');
  }
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.ellipse(0, -78, 66, 82, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.fillStyle = '#d89f80';
  ctx.beginPath(); ctx.ellipse(-66, -74, 11, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(66, -74, 11, 18, 0, 0, Math.PI * 2); ctx.fill();

  // Sculpted Hair
  ctx.fillStyle = '#1e1b22';
  ctx.beginPath();
  ctx.moveTo(-68, -86);
  ctx.quadraticCurveTo(-72, -172, 4, -172);
  ctx.quadraticCurveTo(78, -168, 68, -82);
  ctx.quadraticCurveTo(54, -124, 12, -126);
  ctx.quadraticCurveTo(-40, -128, -68, -86);
  ctx.closePath();
  ctx.fill();

  // Eyebrows & Eyes
  ctx.strokeStyle = '#1b171d';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  if (mood === 'angry') {
    ctx.beginPath(); ctx.moveTo(-40, -102); ctx.lineTo(-12, -90); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, -102); ctx.lineTo(12, -90); ctx.stroke();
  } else if (mood === 'sweat') {
    ctx.beginPath(); ctx.moveTo(-40, -94); ctx.lineTo(-14, -102); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, -94); ctx.lineTo(14, -102); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-40, -98); ctx.lineTo(-14, -98); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -98); ctx.lineTo(40, -98); ctx.stroke();
  }

  ctx.fillStyle = '#1b171d';
  ctx.beginPath(); ctx.arc(-26, -78, 6.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(26, -78, 6.2, 0, Math.PI * 2); ctx.fill();

  // Nose subtle shadow
  ctx.strokeStyle = 'rgba(120, 68, 48, 0.45)';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(0, -82); ctx.lineTo(-3, -58); ctx.lineTo(5, -55); ctx.stroke();

  // Mouth expressions
  ctx.strokeStyle = '#5a2d26';
  ctx.lineWidth = 4.5;
  if (mood === 'forced_grin') {
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -28, -42, 56, 18, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-26, -33); ctx.lineTo(26, -33); ctx.stroke();
  } else if (mood === 'angry') {
    ctx.beginPath();
    ctx.moveTo(-24, -30);
    ctx.quadraticCurveTo(0, -44, 24, -30);
    ctx.stroke();
  } else if (mood === 'sweat') {
    ctx.beginPath();
    ctx.moveTo(-18, -32);
    ctx.quadraticCurveTo(0, -38, 18, -32);
    ctx.stroke();
  } else {
    // Calm, steady, composed line
    ctx.beginPath();
    ctx.moveTo(-18, -34);
    ctx.quadraticCurveTo(0, -30, 18, -34);
    ctx.stroke();
  }

  // Sweat drop animation
  if (mood === 'sweat' || mood === 'forced_grin') {
    const dropY = -112 + ((t * 36) % 28);
    drawSweatDrop(ctx, 50, dropY, 0.9, 0.92);
  }

  ctx.restore();
}

/**
 * Draws the Crimson-Blazered Provoker.
 * mood: 'smug_point' | 'judge' | 'shocked' | 'defensive' | 'shrinking'
 */
export function drawProvoker(ctx, {
  x, y, scale = 1, mood = 'smug_point', t = 0, facing = 1, gavelAngle = 0
}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  const breathe = Math.sin(t * 2.2 + 1.1) * 3;
  const shiver = (mood === 'shocked' || mood === 'shrinking') ? Math.sin(t * 24) * 1.5 : 0;
  ctx.translate(shiver, breathe);

  // Floor shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 320, 146, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crimson Blazer Torso
  const coatGrad = ctx.createLinearGradient(-135, -10, 135, 315);
  coatGrad.addColorStop(0, '#c63b3b');
  coatGrad.addColorStop(0.55, '#992629');
  coatGrad.addColorStop(1, '#5e1418');
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(-132, 315);
  ctx.quadraticCurveTo(-140, 92, -102, 44);
  ctx.quadraticCurveTo(0, 10, 102, 44);
  ctx.quadraticCurveTo(140, 92, 132, 315);
  ctx.closePath();
  ctx.fill();

  // Dark charcoal inner shirt
  ctx.fillStyle = '#1b1417';
  ctx.beginPath();
  ctx.moveTo(-36, 40);
  ctx.lineTo(0, 148);
  ctx.lineTo(36, 40);
  ctx.closePath();
  ctx.fill();

  // Lapels
  ctx.fillStyle = '#db4b4b';
  ctx.beginPath(); ctx.moveTo(-50, 36); ctx.lineTo(-78, 114); ctx.lineTo(-22, 162); ctx.lineTo(-34, 40); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(50, 36); ctx.lineTo(78, 114); ctx.lineTo(22, 162); ctx.lineTo(34, 40); ctx.closePath(); ctx.fill();

  // Pointing arm (for smug_point)
  if (mood === 'smug_point') {
    ctx.save();
    ctx.translate(-92, 95);
    ctx.rotate(Math.sin(t * 4) * 0.05);
    ctx.fillStyle = '#9e2629';
    roundRect(ctx, -135, -24, 150, 48, 22);
    ctx.fill();
    ctx.fillStyle = '#ebb699';
    roundRect(ctx, -168, -16, 42, 32, 12);
    ctx.fill();
    // Extended pointing finger
    roundRect(ctx, -198, -12, 40, 14, 7);
    ctx.fill();
    ctx.restore();
  }

  // Defensive raised hands (for option_take_back)
  if (mood === 'defensive') {
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#992629';
      roundRect(ctx, sx * 108 - 22, 20, 44, 115, 20);
      ctx.fill();
      ctx.fillStyle = '#ebb699';
      roundRect(ctx, sx * 108 - 22, -26, 44, 52, 16);
      ctx.fill();
    }
  }

  // Judge Gavel arm
  if (mood === 'judge') {
    ctx.save();
    ctx.translate(108, 72);
    ctx.rotate(gavelAngle);
    ctx.fillStyle = '#992629';
    roundRect(ctx, -22, -95, 44, 115, 20);
    ctx.fill();
    // Wooden Gavel handle & head
    ctx.fillStyle = '#8b5a2b';
    roundRect(ctx, -8, -195, 16, 110, 6);
    ctx.fill();
    ctx.fillStyle = '#6b3e1b';
    roundRect(ctx, -46, -212, 92, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-34, -212, 8, 38);
    ctx.fillRect(26, -212, 8, 38);
    ctx.restore();
  }

  // Neck & Head
  ctx.fillStyle = '#d49a7c';
  roundRect(ctx, -26, -18, 52, 68, 18);
  ctx.fill();

  const skinGrad = ctx.createLinearGradient(-60, -140, 60, -10);
  skinGrad.addColorStop(0, '#f2c4a6');
  skinGrad.addColorStop(1, '#d29778');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.ellipse(0, -80, 68, 84, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair or White Judge Wig
  if (mood === 'judge') {
    ctx.fillStyle = '#e5e7eb';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(i * 22, -148 + Math.abs(i) * 8, 28, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let j = 0; j < 4; j++) {
      ctx.beginPath(); ctx.arc(-72, -110 + j * 24, 22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(72, -110 + j * 24, 22, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#241a1d';
    ctx.beginPath();
    ctx.moveTo(-70, -88);
    ctx.quadraticCurveTo(-72, -176, 8, -174);
    ctx.quadraticCurveTo(80, -170, 70, -86);
    ctx.quadraticCurveTo(46, -128, -4, -126);
    ctx.quadraticCurveTo(-48, -124, -70, -88);
    ctx.closePath();
    ctx.fill();
  }

  // Eyebrows & Eyes
  ctx.strokeStyle = '#1b1417';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  if (mood === 'shocked' || mood === 'defensive' || mood === 'shrinking') {
    ctx.beginPath(); ctx.moveTo(-42, -104); ctx.lineTo(-14, -110); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(42, -104); ctx.lineTo(14, -110); ctx.stroke();
    // Wide eyes with white sclera
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-26, -78, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26, -78, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1417';
    ctx.beginPath(); ctx.arc(-26, -78, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26, -78, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Smug asymmetric brows
    ctx.beginPath(); ctx.moveTo(-42, -96); ctx.lineTo(-12, -104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -98); ctx.lineTo(42, -92); ctx.stroke();
    ctx.fillStyle = '#1b1417';
    ctx.beginPath(); ctx.arc(-26, -78, 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26, -78, 6.2, 0, Math.PI * 2); ctx.fill();
  }

  // Mouth
  ctx.strokeStyle = '#5a2626';
  ctx.lineWidth = 4.5;
  if (mood === 'shocked' || mood === 'defensive') {
    ctx.fillStyle = '#3b1518';
    ctx.beginPath();
    ctx.ellipse(0, -34, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'shrinking') {
    ctx.beginPath(); ctx.moveTo(-18, -30); ctx.quadraticCurveTo(0, -38, 18, -30); ctx.stroke();
  } else {
    // Smug smirk
    ctx.beginPath(); ctx.moveTo(-20, -34); ctx.quadraticCurveTo(6, -24, 26, -42); ctx.stroke();
  }

  // Sweat drops when caught off guard
  if (mood === 'shocked' || mood === 'defensive' || mood === 'shrinking') {
    drawSweatDrop(ctx, -52, -108 + ((t * 42) % 30), 1.0, 0.94);
    drawSweatDrop(ctx, 54, -92 + ((t * 34 + 12) % 26), 0.78, 0.85);
  }

  ctx.restore();
}

export function drawCrowdSilhouettes(ctx, yBase = 1520, count = 6, alpha = 0.65, focusCenter = false) {
  ctx.save();
  ctx.fillStyle = `rgba(14, 12, 16, ${alpha})`;
  const positions = [95, 225, 360, 720, 855, 985];
  for (let i = 0; i < Math.min(count, positions.length); i++) {
    const cx = positions[i];
    const hScale = 0.88 + (i % 2) * 0.14;
    const tilt = focusCenter ? (cx < 540 ? 0.08 : -0.08) : 0;
    ctx.save();
    ctx.translate(cx, yBase);
    ctx.rotate(tilt);
    ctx.scale(hScale, hScale);
    ctx.beginPath();
    ctx.arc(0, -148, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-88, 160);
    ctx.quadraticCurveTo(-86, -65, 0, -92);
    ctx.quadraticCurveTo(86, -65, 88, 160);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
