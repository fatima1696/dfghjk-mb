import { drawProtagonist, drawProvoker, drawCrowdSilhouettes, roundRect } from './characters.js';
import {
  drawBookshelfRoom, drawSpotlight, drawChessboardFloor, drawGoldenScales,
  drawJudgeBench, drawDefendantDock, drawGlassCracks, drawAllowedStamp, drawRingTimer
} from './environments.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const W = 1080;
const H = 1920;

let TIMELINE = null;
let KEY_SET = new Set();

function cleanTok(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9áéíóúüñ%]+/gi, '');
}

function easeOutCubic(x) {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(x) {
  const t = Math.max(0, Math.min(1, x));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function drawSpeechBubble(ctx, x, y, text, scale = 1) {
  if (scale <= 0.02) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.font = '900 38px Liberation Sans, DejaVu Sans, sans-serif';
  const tw = ctx.measureText(text).width;
  const bw = tw + 74;
  const bh = 96;

  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 28);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Tail pointing down-left toward protagonist
  ctx.beginPath();
  ctx.moveTo(-24, bh / 2 - 2);
  ctx.lineTo(-42, bh / 2 + 30);
  ctx.lineTo(14, bh / 2 - 2);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#18181b';
  ctx.fillText(text, 0, 2);
  ctx.restore();
}

function drawOptionCard(ctx, x, y, w, h, code, title, sub, accentColor, scale = 1) {
  if (scale <= 0.02) return;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);

  roundRect(ctx, 0, 0, w, h, 24);
  ctx.fillStyle = 'rgba(18, 14, 17, 0.92)';
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = accentColor;
  ctx.font = '800 22px Liberation Sans, DejaVu Sans, sans-serif';
  ctx.fillText(code, w / 2, 54);

  ctx.fillStyle = '#fdf8ef';
  ctx.font = '900 38px Liberation Sans, DejaVu Sans, sans-serif';
  ctx.fillText(title, w / 2, 114);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.font = '700 21px Liberation Sans, DejaVu Sans, sans-serif';
  ctx.fillText(sub, w / 2, 162);
  ctx.restore();
}

function renderScene(shot, u, localT, globalT) {
  const ui = TIMELINE.ui;
  const cam = shot.camera || { zoomStart: 1.0, zoomEnd: 1.04 };
  let zoom = lerp(cam.zoomStart ?? 1.0, cam.zoomEnd ?? 1.04, u);
  let camX = 0;
  let camY = 0;
  let shakeX = 0;
  let shakeY = 0;

  if (shot.scene === 'defendant_jury') {
    camY = lerp(190, -40, easeOutCubic(u));
  } else if (shot.scene === 'wait_two_seconds') {
    // Two-stage zoom: slow 4% during 1->2 count, then steeper 14% push-in on eye contact
    zoom = u < 0.52 ? lerp(1.0, 1.06, u / 0.52) : lerp(1.06, 1.24, easeOutCubic((u - 0.52) / 0.48));
  } else if (shot.scene === 'courtroom_judge' && u >= 0.35 && u <= 0.58) {
    const d = 1 - (u - 0.35) / 0.23;
    shakeX = Math.sin(localT * 62) * 14 * d;
    shakeY = Math.cos(localT * 54) * 10 * d;
  } else if (shot.scene === 'laugh_allowed_stamp' && u >= 0.45 && u <= 0.65) {
    const d = 1 - (u - 0.45) / 0.20;
    shakeX = Math.sin(localT * 70) * 16 * d;
    shakeY = Math.cos(localT * 64) * 12 * d;
  }

  ctx.save();
  ctx.translate(W / 2 + camX + shakeX, H * 0.56 + camY + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H * 0.56);

  // Base environment for every shot
  drawBookshelfRoom(ctx, globalT);

  switch (shot.scene) {
    case 'hook_spotlight': {
      drawSpotlight(ctx, 360, 'warm', 420, 0.44);
      drawCrowdSilhouettes(ctx, 1520, 6, 0.58, true);
      drawProtagonist(ctx, { x: 350, y: 1240, scale: 1.04, mood: 'sweat', t: globalT });
      drawProvoker(ctx, { x: 760, y: 1240, scale: 1.08, mood: 'smug_point', t: globalT });
      break;
    }

    case 'question_badge': {
      drawSpotlight(ctx, 540, 'warm', 390, 0.46);
      drawProtagonist(ctx, { x: 540, y: 1255, scale: 1.18, mood: 'composed', t: globalT });
      const pop = easeOutBack(Math.min(1, u * 3.0));
      ctx.save();
      ctx.translate(540, 790);
      ctx.scale(pop, pop);
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 36;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#181316';
      ctx.font = '900 92px Liberation Sans, DejaVu Sans, sans-serif';
      ctx.fillText('?', 0, 5);
      ctx.restore();
      break;
    }

    case 'bubble_not_true': {
      drawSpotlight(ctx, 540, 'warm', 480, 0.42);
      drawCrowdSilhouettes(ctx, 1525, 6, 0.52, true);
      drawProtagonist(ctx, { x: 345, y: 1255, scale: 1.02, mood: 'sweat', t: globalT });
      drawProvoker(ctx, { x: 755, y: 1250, scale: 1.05, mood: 'smug_point', t: globalT });
      const bScale = easeOutBack(Math.min(1, (u - 0.12) * 3.2));
      drawSpeechBubble(ctx, 375, 860, ui.bubbleNotTrue, Math.max(0, bScale));
      break;
    }

    case 'chessboard_game': {
      drawSpotlight(ctx, 540, 'warm', 520, 0.42);
      drawChessboardFloor(ctx, easeOutCubic(Math.min(1, u * 1.9)));
      const pScale = lerp(1.0, 0.72, easeOutCubic(u));
      const vScale = lerp(1.05, 1.32, easeOutCubic(u));
      drawProtagonist(ctx, { x: 330, y: 1295, scale: pScale, mood: 'sweat', t: globalT });
      drawProvoker(ctx, { x: 735, y: 1215, scale: vScale, mood: 'smug_point', t: globalT });
      break;
    }

    case 'courtroom_judge': {
      drawSpotlight(ctx, 540, 'warm', 480, 0.44);
      drawGoldenScales(ctx, 540, 620, lerp(-0.18, 0.24, easeOutCubic(u)), 1.05);
      const gavelAngle = u < 0.35 ? lerp(-0.55, -0.75, u / 0.35) : lerp(-0.75, 0.35, Math.min(1, (u - 0.35) / 0.16));
      drawProvoker(ctx, { x: 540, y: 950, scale: 1.15, mood: 'judge', t: globalT, gavelAngle });
      drawJudgeBench(ctx, 1070);
      drawProtagonist(ctx, { x: 540, y: 1470, scale: 0.68, mood: 'sweat', t: globalT });
      break;
    }

    case 'defendant_jury': {
      drawSpotlight(ctx, 540, 'warm', 440, 0.40);
      drawCrowdSilhouettes(ctx, 1340, 6, 0.76, true);
      drawProtagonist(ctx, { x: 540, y: 1220, scale: 0.96, mood: 'sweat', t: globalT });
      drawDefendantDock(ctx, 1280);
      break;
    }

    case 'angry_shatter': {
      drawSpotlight(ctx, 540, 'crimson', 480, 0.48);
      drawProtagonist(ctx, { x: 540, y: 1230, scale: 1.18, mood: 'angry', t: globalT });
      const crackP = Math.max(0, (u - 0.18) / 0.45);
      drawGlassCracks(ctx, 540, 1080, crackP, 'rgba(255, 255, 255, 0.85)');
      break;
    }

    case 'laugh_allowed_stamp': {
      drawSpotlight(ctx, 540, 'yellow', 480, 0.46);
      drawProtagonist(ctx, { x: 540, y: 1230, scale: 1.16, mood: 'forced_grin', t: globalT });
      drawGlassCracks(ctx, 540, 1080, Math.min(1, u * 1.4), 'rgba(254, 240, 138, 0.55)');
      const slamP = Math.max(0, (u - 0.42) / 0.18);
      drawAllowedStamp(ctx, ui.stampAllowed, slamP);
      break;
    }

    case 'wait_two_seconds': {
      drawSpotlight(ctx, 540, 'warm', 400, 0.42);
      drawProtagonist(ctx, { x: 540, y: 1265, scale: 1.18, mood: 'steady', t: globalT });

      // Ring timer counts 1 -> 2 overhead during first half of shot
      if (u >= 0.10 && u <= 0.62) {
        const timerU = (u - 0.10) / 0.52;
        const countNum = timerU < 0.5 ? 1 : 2;
        const arc = timerU < 0.5 ? (timerU * 2) : ((timerU - 0.5) * 2);
        drawRingTimer(ctx, 540, 780, countNum, arc);
      }

      // Clean fade-in from black at start of shot
      if (u < 0.10) {
        ctx.fillStyle = `rgba(10, 8, 10, ${1 - u / 0.10})`;
        ctx.fillRect(0, 0, W, H);
      }
      break;
    }

    case 'kinetic_quote': {
      drawSpotlight(ctx, 540, 'cool', 510, 0.36);
      drawProtagonist(ctx, { x: 330, y: 1320, scale: 1.02, mood: 'steady', t: globalT });
      drawProvoker(ctx, { x: 755, y: 1320, scale: 1.02, mood: 'shocked', t: globalT });

      // Multi-line kinetic quote building word-by-word above both characters
      const allLines = ui.quoteLines || [];
      const flatWords = allLines.flatMap((ln, li) => ln.split(' ').map((w) => ({ w, li })));
      const visibleCount = Math.max(1, Math.ceil(u * flatWords.length * 1.15));

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let cursor = 0;
      allLines.forEach((ln, li) => {
        const words = ln.split(' ');
        const shown = words.slice(0, Math.max(0, visibleCount - cursor));
        cursor += words.length;
        if (!shown.length) return;
        const yPos = 660 + li * 82;
        ctx.font = '900 62px Liberation Sans, DejaVu Sans, sans-serif';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 18;
        ctx.fillStyle = li === allLines.length - 1 ? '#fbbf24' : '#fdf8ef';
        ctx.fillText(shown.join(' '), 540, yPos);
      });
      ctx.restore();
      break;
    }

    case 'two_options_fork': {
      drawSpotlight(ctx, 300, 'crimson', 240, 0.36);
      drawSpotlight(ctx, 780, 'yellow', 240, 0.32);
      drawProvoker(ctx, { x: 540, y: 1120, scale: 1.06, mood: 'shocked', t: globalT });
      // Forking glowing paths downward
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(540, 1440); ctx.lineTo(540, 1510);
      ctx.moveTo(540, 1510); ctx.lineTo(290, 1620);
      ctx.moveTo(540, 1510); ctx.lineTo(790, 1620);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'option_admit': {
      drawSpotlight(ctx, 540, 'crimson', 440, 0.44);
      drawCrowdSilhouettes(ctx, 1520, 6, 0.65, true);
      drawProvoker(ctx, { x: 540, y: 1320, scale: lerp(1.06, 0.90, u), mood: 'shrinking', t: globalT });
      const s1 = easeOutBack(Math.min(1, u * 3.0));
      drawOptionCard(ctx, 115, 670, 850, 210, ui.opt1Code, ui.opt1Title, ui.opt1Sub, '#ef4444', s1);
      break;
    }

    case 'option_take_back': {
      drawSpotlight(ctx, 540, 'yellow', 450, 0.40);
      drawCrowdSilhouettes(ctx, 1520, 6, 0.72, true);
      drawProvoker(ctx, { x: 540, y: 1310, scale: 1.02, mood: 'defensive', t: globalT });
      const s2 = easeOutBack(Math.min(1, u * 3.0));
      drawOptionCard(ctx, 115, 670, 850, 210, ui.opt2Code, ui.opt2Title, ui.opt2Sub, '#f59e0b', s2);
      break;
    }

    case 'power_reversal': {
      drawSpotlight(ctx, 340, 'warm', 360, 0.48);
      drawProtagonist(ctx, { x: 340, y: 1220, scale: 1.14, mood: 'steady', t: globalT });
      ctx.save();
      ctx.globalAlpha = 0.68;
      drawProvoker(ctx, { x: 760, y: 1330, scale: 0.82, mood: 'shrinking', t: globalT });
      ctx.restore();
      // Tangled fragmented explanation lines around provoker
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(760, 1180, 95 + i * 16, i * 0.9 + globalT, i * 0.9 + globalT + 2.1);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'dignified_closing':
    default: {
      drawSpotlight(ctx, 540, 'warm', 440, 0.48);
      drawGoldenScales(ctx, 540, 690, lerp(0.18, 0.0, easeOutCubic(u)), 1.08);
      drawProtagonist(ctx, { x: 540, y: 1260, scale: 1.20, mood: 'steady', t: globalT });

      // Closing takeaway pill
      const fade = Math.min(1, u * 2.2);
      ctx.save();
      ctx.globalAlpha = fade;
      roundRect(ctx, 90, 1665, 900, 74, 18);
      ctx.fillStyle = 'rgba(14, 11, 14, 0.90)';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde68a';
      ctx.font = '900 28px Liberation Sans, DejaVu Sans, sans-serif';
      ctx.fillText(ui.closingTag, 540, 1703);
      ctx.restore();
      break;
    }
  }

  ctx.restore();
}

function drawCaptionsAndProgress(timeSec, frameIdx) {
  const totalFrames = TIMELINE.meta.total_frames;

  // Soft top scrim for guaranteed caption readability
  const scrim = ctx.createLinearGradient(0, 0, 0, 390);
  scrim.addColorStop(0, 'rgba(10, 9, 12, 0.94)');
  scrim.addColorStop(0.68, 'rgba(10, 9, 12, 0.66)');
  scrim.addColorStop(1, 'rgba(10, 9, 12, 0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, 390);

  // Top progress hairline
  const barX = 72;
  const barY = 44;
  const barW = W - 144;
  roundRect(ctx, barX, barY, barW, 5, 3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fill();
  const prog = Math.min(1, Math.max(0, frameIdx / Math.max(1, totalFrames - 1)));
  roundRect(ctx, barX, barY, Math.max(6, barW * prog), 5, 3);
  ctx.fillStyle = '#fbbf24';
  ctx.fill();

  // Active phrase
  const phrases = TIMELINE.phrases || [];
  let active = null;
  for (const p of phrases) {
    if (timeSec >= p.start - 0.04 && timeSec <= (p.displayEnd || p.end + 0.15)) {
      active = p;
      break;
    }
  }
  if (!active || !active.words || !active.words.length) return;

  const fontSize = 52;
  const lineHeight = 68;
  const maxW = 910;
  const gap = 16;

  const lines = [];
  let curLine = [];
  let curW = 0;
  for (const w of active.words) {
    ctx.font = `900 ${fontSize}px Liberation Sans, DejaVu Sans, sans-serif`;
    const tw = ctx.measureText(w.text).width + 20;
    if (curLine.length > 0 && curW + gap + tw > maxW) {
      lines.push({ items: curLine, totalW: curW });
      curLine = [{ w, tw }];
      curW = tw;
    } else {
      curLine.push({ w, tw });
      curW += (curLine.length > 1 ? gap : 0) + tw;
    }
  }
  if (curLine.length) lines.push({ items: curLine, totalW: curW });

  const startY = 215 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((ln, li) => {
    let x = (W - ln.totalW) / 2;
    const y = startY + li * lineHeight;
    for (const item of ln.items) {
      const w = item.w;
      const isCurrent = timeSec >= w.start - 0.03 && timeSec <= w.end + 0.08;
      const isPast = timeSec > w.end + 0.08;
      const isKey = KEY_SET.has(cleanTok(w.text));

      ctx.save();
      ctx.font = `${isCurrent ? 900 : 700} ${fontSize}px Liberation Sans, DejaVu Sans, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const cx = x + item.tw / 2;
      if (isCurrent && isKey) {
        roundRect(ctx, x - 6, y - 33, item.tw + 12, 66, 12);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.94)';
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }

      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = isCurrent
        ? (isKey ? '#fde68a' : '#ffffff')
        : isPast
          ? 'rgba(248, 244, 236, 0.88)'
          : 'rgba(218, 212, 202, 0.45)';
      ctx.fillText(w.text, cx, y);
      ctx.restore();

      x += item.tw + gap;
    }
  });
}

window.initTimeline = (tl) => {
  TIMELINE = tl;
  KEY_SET = new Set((tl.keyWords || []).map(cleanTok));
  window.__READY__ = true;
};

window.renderFrame = (frameIdx) => {
  const fps = TIMELINE.meta.fps;
  const globalT = frameIdx / fps;
  const shots = TIMELINE.shots;
  let shot = shots[shots.length - 1];
  for (const s of shots) {
    if (frameIdx >= s.start_frame && frameIdx < s.end_frame) {
      shot = s;
      break;
    }
  }
  const localF = Math.max(0, frameIdx - shot.start_frame);
  const u = Math.min(1, localF / Math.max(1, shot.frame_count - 1));
  renderScene(shot, u, localF / fps, globalT);
  drawCaptionsAndProgress(globalT, frameIdx);
};
