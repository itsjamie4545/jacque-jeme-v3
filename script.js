/* ============================================
   JACQUE JEME — Interactive Design Visualizer
   ============================================ */

(function () {
  'use strict';

  // ─── State ───
  const state = {
    gender: 'female',
    unit: 'cm',
    zone: 'top',
    hue: 0,
    saturation: 1,
    brightness: 1,
    topColor: '#C2F0F7',
    bottomColor: '#00474F',
    skinColor: '#D2A17A',
    topTex: 'none',
    bottomTex: 'none',
    skinTex: 'none',
    measurements: {} // set by setDefaults
  };

  const defaults = {
    female: { height: 165, shoulders: 38, chest: 88, waist: 68, hips: 96, inseam: 76, arm: 55 },
    male:   { height: 178, shoulders: 46, chest: 100, waist: 82, hips: 96, inseam: 82, arm: 60 }
  };

  const cmToIn = v => +(v / 2.54).toFixed(1);
  const inToCm = v => +(v * 2.54).toFixed(1);

  // ─── Elements ───
  const $ = id => document.getElementById(id);
  const bodyCanvas = $('body-canvas');
  const bctx = bodyCanvas.getContext('2d');
  const gradCanvas = $('gradient-canvas');
  const gctx = gradCanvas.getContext('2d');
  const hueBar = $('hue-bar');
  const hctx = hueBar.getContext('2d');
  const swatch = $('color-swatch');
  const hexInput = $('hex-input');
  const inputs = {
    height: $('m-height'), shoulders: $('m-shoulders'), chest: $('m-chest'),
    waist: $('m-waist'), hips: $('m-hips'), inseam: $('m-inseam'), arm: $('m-arm')
  };

  // ─── Helpers ───
  function hsvToRgb(h, s, v) {
    let c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
    let r, g, b;
    if (h < 60) [r, g, b] = [c, x, 0];
    else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  }

  function currentColor() {
    const [r, g, b] = hsvToRgb(state.hue, state.saturation, state.brightness);
    return rgbToHex(r, g, b);
  }

  function applyColor(color) {
    if (state.zone === 'top') state.topColor = color;
    else if (state.zone === 'bottom') state.bottomColor = color;
    else state.skinColor = color;
    drawBody();
    drawGallery();
  }

  // ─── Starfield ───
  const sfCanvas = $('starfield');
  const sfCtx = sfCanvas.getContext('2d');
  let stars = [];
  const STAR_COUNT = 300;

  function initStars() {
    sfCanvas.width = window.innerWidth;
    sfCanvas.height = window.innerHeight;
    stars = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      stars.push({
        x: (Math.random() - 0.5) * sfCanvas.width * 2,
        y: (Math.random() - 0.5) * sfCanvas.height * 2,
        z: Math.random() * 1500 + 1
      });
    }
  }

  function animateStars() {
    sfCtx.fillStyle = 'rgba(10,15,18,0.25)';
    sfCtx.fillRect(0, 0, sfCanvas.width, sfCanvas.height);
    const cx = sfCanvas.width / 2;
    const cy = sfCanvas.height / 2;
    const scroll = window.scrollY * 0.0003;

    for (let s of stars) {
      s.z -= 4;
      if (s.z <= 0) {
        s.x = (Math.random() - 0.5) * sfCanvas.width * 2;
        s.y = (Math.random() - 0.5) * sfCanvas.height * 2;
        s.z = 1500;
      }
      const sx = (s.x / s.z) * 400 + cx;
      const sy = (s.y / s.z) * 400 + cy + scroll * sfCanvas.height;
      const r = Math.max(0, (1 - s.z / 1500) * 2.5);
      const alpha = 1 - s.z / 1500;
      const teal = Math.random() > 0.5;
      sfCtx.beginPath();
      sfCtx.arc(sx, sy, r, 0, Math.PI * 2);
      sfCtx.fillStyle = teal
        ? `rgba(194,240,247,${alpha})`
        : `rgba(0,71,79,${alpha * 1.5})`;
      sfCtx.fill();

      // trail
      const tx = ((s.x / (s.z + 20)) * 400 + cx);
      const ty = ((s.y / (s.z + 20)) * 400 + cy + scroll * sfCanvas.height);
      sfCtx.beginPath();
      sfCtx.moveTo(sx, sy);
      sfCtx.lineTo(tx, ty);
      sfCtx.strokeStyle = `rgba(194,240,247,${alpha * 0.3})`;
      sfCtx.lineWidth = r * 0.5;
      sfCtx.stroke();
    }

    // subtle nebula glow
    const grad = sfCtx.createRadialGradient(cx, cy, 0, cx, cy, sfCanvas.width * 0.5);
    grad.addColorStop(0, 'rgba(0,71,79,0.02)');
    grad.addColorStop(1, 'transparent');
    sfCtx.fillStyle = grad;
    sfCtx.fillRect(0, 0, sfCanvas.width, sfCanvas.height);

    requestAnimationFrame(animateStars);
  }

  // ─── Set Defaults ───
  function setDefaults() {
    const d = defaults[state.gender];
    state.measurements = { ...d };
    populateInputs();
  }

  function populateInputs() {
    const m = state.measurements;
    for (const key in inputs) {
      const val = state.unit === 'in' ? cmToIn(m[key]) : m[key];
      inputs[key].value = val;
    }
  }

  function readInputs() {
    for (const key in inputs) {
      let v = parseFloat(inputs[key].value) || 0;
      state.measurements[key] = state.unit === 'in' ? inToCm(v) : v;
    }
  }

  // ─── Draw Body ───
  function drawBody() {
    const W = 500, H = 700;
    bctx.clearRect(0, 0, W, H);
    const m = state.measurements;
    const g = state.gender;

    // Scaling: body occupies ~80% of canvas
    const scale = (H * 0.85) / m.height;
    const midX = W / 2;
    const topY = H * 0.06;

    // proportions
    const headH = m.height * 0.13 * scale;
    const neckH = headH * 0.25;
    const shoulderW = m.shoulders * scale / 2;
    const chestW = m.chest * scale / (2 * Math.PI) * 1.1;
    const waistW = m.waist * scale / (2 * Math.PI) * 1.1;
    const hipW = m.hips * scale / (2 * Math.PI) * 1.1;
    const torsoH = m.height * 0.30 * scale;
    const inseamH = m.inseam * scale;
    const armLen = m.arm * scale;
    const legW = hipW * 0.42;
    const ankleW = legW * 0.45;
    const footW = legW * 0.7;
    const bustW = g === 'female' ? chestW * 1.08 : chestW;

    // key Y positions
    const headTop = topY;
    const headBot = headTop + headH;
    const neckBot = headBot + neckH;
    const shoulderY = neckBot;
    const chestY = shoulderY + torsoH * 0.3;
    const waistY = shoulderY + torsoH * 0.55;
    const hipY = shoulderY + torsoH;
    const kneeY = hipY + inseamH * 0.5;
    const ankleY = hipY + inseamH * 0.88;
    const footY = hipY + inseamH;

    // ─── Skin ───
    bctx.save();

    // HEAD
    const headW = headH * 0.38;
    bctx.fillStyle = state.skinColor;
    bctx.beginPath();
    if (g === 'male') {
      // slightly squarer jaw
      bctx.ellipse(midX, headTop + headH * 0.42, headW, headH * 0.42, 0, 0, Math.PI * 2);
      bctx.fill();
      bctx.beginPath();
      bctx.moveTo(midX - headW * 0.85, headTop + headH * 0.42);
      bctx.quadraticCurveTo(midX - headW * 0.7, headBot, midX, headBot + headH * 0.1);
      bctx.quadraticCurveTo(midX + headW * 0.7, headBot, midX + headW * 0.85, headTop + headH * 0.42);
      bctx.fill();
    } else {
      bctx.ellipse(midX, headTop + headH * 0.4, headW * 0.92, headH * 0.4, 0, 0, Math.PI * 2);
      bctx.fill();
      bctx.beginPath();
      bctx.moveTo(midX - headW * 0.78, headTop + headH * 0.42);
      bctx.quadraticCurveTo(midX - headW * 0.5, headBot + headH * 0.08, midX, headBot + headH * 0.12);
      bctx.quadraticCurveTo(midX + headW * 0.5, headBot + headH * 0.08, midX + headW * 0.78, headTop + headH * 0.42);
      bctx.fill();
    }

    // Hair
    bctx.fillStyle = g === 'female' ? '#1a0a00' : '#1a1a1a';
    if (g === 'female') {
      bctx.beginPath();
      bctx.ellipse(midX, headTop + headH * 0.3, headW * 1.12, headH * 0.42, 0, Math.PI, Math.PI * 2);
      bctx.fill();
      // long hair sides
      bctx.beginPath();
      bctx.moveTo(midX - headW * 1.1, headTop + headH * 0.3);
      bctx.quadraticCurveTo(midX - headW * 1.3, shoulderY + torsoH * 0.2, midX - headW * 0.7, shoulderY + torsoH * 0.35);
      bctx.lineTo(midX - headW * 0.5, shoulderY + torsoH * 0.1);
      bctx.lineTo(midX - headW * 0.8, headTop + headH * 0.5);
      bctx.fill();
      bctx.beginPath();
      bctx.moveTo(midX + headW * 1.1, headTop + headH * 0.3);
      bctx.quadraticCurveTo(midX + headW * 1.3, shoulderY + torsoH * 0.2, midX + headW * 0.7, shoulderY + torsoH * 0.35);
      bctx.lineTo(midX + headW * 0.5, shoulderY + torsoH * 0.1);
      bctx.lineTo(midX + headW * 0.8, headTop + headH * 0.5);
      bctx.fill();
    } else {
      bctx.beginPath();
      bctx.ellipse(midX, headTop + headH * 0.28, headW * 1.05, headH * 0.35, 0, Math.PI * 0.95, Math.PI * 2.05);
      bctx.fill();
    }

    // Face features
    bctx.fillStyle = state.skinColor;
    const eyeY = headTop + headH * 0.4;
    const eyeSpacing = headW * 0.35;
    // Eyes
    bctx.fillStyle = '#fff';
    bctx.beginPath();
    bctx.ellipse(midX - eyeSpacing, eyeY, headW * 0.15, headW * 0.08, 0, 0, Math.PI * 2);
    bctx.ellipse(midX + eyeSpacing, eyeY, headW * 0.15, headW * 0.08, 0, 0, Math.PI * 2);
    bctx.fill();
    bctx.fillStyle = '#2a1a0a';
    bctx.beginPath();
    bctx.arc(midX - eyeSpacing, eyeY, headW * 0.07, 0, Math.PI * 2);
    bctx.arc(midX + eyeSpacing, eyeY, headW * 0.07, 0, Math.PI * 2);
    bctx.fill();
    // Brows
    bctx.strokeStyle = '#1a0a00';
    bctx.lineWidth = g === 'male' ? 2.5 : 1.5;
    bctx.beginPath();
    bctx.moveTo(midX - eyeSpacing - headW * 0.12, eyeY - headW * 0.14);
    bctx.quadraticCurveTo(midX - eyeSpacing, eyeY - headW * 0.2, midX - eyeSpacing + headW * 0.14, eyeY - headW * 0.13);
    bctx.stroke();
    bctx.beginPath();
    bctx.moveTo(midX + eyeSpacing + headW * 0.12, eyeY - headW * 0.14);
    bctx.quadraticCurveTo(midX + eyeSpacing, eyeY - headW * 0.2, midX + eyeSpacing - headW * 0.14, eyeY - headW * 0.13);
    bctx.stroke();
    // Nose
    bctx.strokeStyle = 'rgba(0,0,0,0.25)';
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.moveTo(midX, eyeY + headW * 0.05);
    bctx.lineTo(midX - headW * 0.06, eyeY + headW * 0.22);
    bctx.quadraticCurveTo(midX, eyeY + headW * 0.26, midX + headW * 0.06, eyeY + headW * 0.22);
    bctx.stroke();
    // Lips
    const lipY = eyeY + headW * 0.38;
    const lipW = headW * (g === 'female' ? 0.3 : 0.25);
    bctx.fillStyle = g === 'female' ? '#c47070' : '#b08070';
    bctx.beginPath();
    bctx.moveTo(midX - lipW, lipY);
    bctx.quadraticCurveTo(midX, lipY - headW * 0.06, midX + lipW, lipY);
    bctx.quadraticCurveTo(midX, lipY + headW * 0.08, midX - lipW, lipY);
    bctx.fill();

    // NECK
    bctx.fillStyle = state.skinColor;
    const neckW = headW * (g === 'male' ? 0.5 : 0.38);
    bctx.fillRect(midX - neckW, headBot, neckW * 2, neckH + 4);

    // TORSO (skin behind clothes)
    // We'll draw clothes on top, so draw full skin body first
    // Torso skin path
    bctx.beginPath();
    bctx.moveTo(midX - shoulderW, shoulderY);
    if (g === 'female') {
      bctx.bezierCurveTo(midX - shoulderW, chestY - 5, midX - bustW, chestY, midX - bustW, chestY);
      bctx.bezierCurveTo(midX - bustW, chestY + 10, midX - waistW, waistY - 10, midX - waistW, waistY);
      bctx.bezierCurveTo(midX - waistW, waistY + 10, midX - hipW, hipY - 10, midX - hipW, hipY);
    } else {
      bctx.bezierCurveTo(midX - shoulderW, chestY, midX - chestW, chestY, midX - chestW, chestY);
      bctx.bezierCurveTo(midX - chestW, waistY - 5, midX - waistW, waistY, midX - waistW, waistY);
      bctx.bezierCurveTo(midX - waistW, hipY - 5, midX - hipW, hipY, midX - hipW, hipY);
    }
    // right side (mirror)
    if (g === 'female') {
      bctx.lineTo(midX + hipW, hipY);
      bctx.bezierCurveTo(midX + hipW, hipY - 10, midX + waistW, waistY + 10, midX + waistW, waistY);
      bctx.bezierCurveTo(midX + waistW, waistY - 10, midX + bustW, chestY + 10, midX + bustW, chestY);
      bctx.bezierCurveTo(midX + bustW, chestY, midX + shoulderW, chestY - 5, midX + shoulderW, shoulderY);
    } else {
      bctx.lineTo(midX + hipW, hipY);
      bctx.bezierCurveTo(midX + hipW, hipY - 5, midX + waistW, waistY, midX + waistW, waistY);
      bctx.bezierCurveTo(midX + chestW, waistY - 5, midX + chestW, chestY, midX + chestW, chestY);
      bctx.bezierCurveTo(midX + chestW, chestY, midX + shoulderW, chestY, midX + shoulderW, shoulderY);
    }
    bctx.closePath();
    bctx.fillStyle = state.skinColor;
    bctx.fill();

    // ARMS (skin)
    bctx.fillStyle = state.skinColor;
    const armW = legW * 0.55;
    const elbowY = shoulderY + armLen * 0.48;
    const handY = shoulderY + armLen;
    // Left arm
    drawArm(-1, midX, shoulderW, shoulderY, elbowY, handY, armW);
    // Right arm
    drawArm(1, midX, shoulderW, shoulderY, elbowY, handY, armW);

    // Hands
    bctx.fillStyle = state.skinColor;
    drawHand(midX - shoulderW - armW * 0.3, handY, armW, -1);
    drawHand(midX + shoulderW + armW * 0.3, handY, armW, 1);

    // LEGS (skin)
    bctx.fillStyle = state.skinColor;
    const legGap = hipW * 0.15;
    // Left leg
    drawLeg(midX - legGap, hipW, hipY, kneeY, ankleY, footY, legW, ankleW, -1);
    // Right leg
    drawLeg(midX + legGap, hipW, hipY, kneeY, ankleY, footY, legW, ankleW, 1);

    // Feet
    bctx.fillStyle = state.skinColor;
    drawFoot(midX - legGap - ankleW * 0.5, footY, footW, ankleW, -1);
    drawFoot(midX + legGap + ankleW * 0.5, footY, footW, ankleW, 1);

    // ─── Clothes overlay ───
    // TOP
    bctx.beginPath();
    bctx.moveTo(midX - shoulderW, shoulderY);
    if (g === 'female') {
      bctx.bezierCurveTo(midX - shoulderW, chestY - 5, midX - bustW, chestY, midX - bustW, chestY);
      bctx.bezierCurveTo(midX - bustW, chestY + 10, midX - waistW, waistY - 10, midX - waistW, waistY);
    } else {
      bctx.bezierCurveTo(midX - shoulderW, chestY, midX - chestW, chestY, midX - chestW, chestY);
      bctx.bezierCurveTo(midX - chestW, waistY - 5, midX - waistW, waistY, midX - waistW, waistY);
    }
    bctx.lineTo(midX + waistW, waistY);
    if (g === 'female') {
      bctx.bezierCurveTo(midX + waistW, waistY - 10, midX + bustW, chestY + 10, midX + bustW, chestY);
      bctx.bezierCurveTo(midX + bustW, chestY, midX + shoulderW, chestY - 5, midX + shoulderW, shoulderY);
    } else {
      bctx.bezierCurveTo(midX + waistW, waistY, midX + chestW, waistY - 5, midX + chestW, chestY);
      bctx.bezierCurveTo(midX + chestW, chestY, midX + shoulderW, chestY, midX + shoulderW, shoulderY);
    }
    bctx.closePath();
    bctx.fillStyle = state.topColor;
    bctx.globalAlpha = 0.85;
    bctx.fill();
    applyTexture(bctx, state.topTex, state.topColor);
    bctx.globalAlpha = 1;

    // BOTTOM
    bctx.beginPath();
    bctx.moveTo(midX - hipW, hipY);
    if (g === 'female') {
      bctx.bezierCurveTo(midX - hipW, hipY - 10, midX - waistW, waistY + 10, midX - waistW, waistY);
    } else {
      bctx.bezierCurveTo(midX - hipW, hipY - 5, midX - waistW, waistY, midX - waistW, waistY);
    }
    bctx.lineTo(midX + waistW, waistY);
    if (g === 'female') {
      bctx.bezierCurveTo(midX + waistW, waistY + 10, midX + hipW, hipY - 10, midX + hipW, hipY);
    } else {
      bctx.bezierCurveTo(midX + waistW, waistY, midX + hipW, hipY - 5, midX + hipW, hipY);
    }
    bctx.closePath();
    // extend down legs
    bctx.moveTo(midX - legGap - legW, hipY);
    bctx.lineTo(midX - legGap - ankleW, kneeY + (ankleY - kneeY) * 0.6);
    bctx.lineTo(midX - legGap + ankleW * 0.5, kneeY + (ankleY - kneeY) * 0.6);
    bctx.lineTo(midX - legGap + legW * 0.5, hipY);
    bctx.closePath();
    bctx.moveTo(midX + legGap + legW, hipY);
    bctx.lineTo(midX + legGap + ankleW, kneeY + (ankleY - kneeY) * 0.6);
    bctx.lineTo(midX + legGap - ankleW * 0.5, kneeY + (ankleY - kneeY) * 0.6);
    bctx.lineTo(midX + legGap - legW * 0.5, hipY);
    bctx.closePath();
    bctx.fillStyle = state.bottomColor;
    bctx.globalAlpha = 0.85;
    bctx.fill();
    bctx.globalAlpha = 1;

    bctx.restore();
  }

  function drawArm(dir, midX, shoulderW, shoulderY, elbowY, handY, armW) {
    const sx = midX + dir * shoulderW;
    bctx.beginPath();
    bctx.moveTo(sx, shoulderY);
    bctx.quadraticCurveTo(sx + dir * armW * 0.6, elbowY, sx + dir * armW * 0.3, elbowY);
    bctx.lineTo(sx + dir * armW * 0.3, handY);
    bctx.lineTo(sx - dir * armW * 0.3, handY);
    bctx.lineTo(sx - dir * armW * 0.3, elbowY);
    bctx.quadraticCurveTo(sx - dir * armW * 0.2, shoulderY + 5, sx, shoulderY);
    bctx.fill();
  }

  function drawHand(x, y, armW, dir) {
    bctx.beginPath();
    bctx.ellipse(x, y + armW * 0.3, armW * 0.35, armW * 0.45, 0, 0, Math.PI * 2);
    bctx.fill();
    // fingers
    for (let i = -1; i <= 2; i++) {
      bctx.beginPath();
      bctx.ellipse(x + i * armW * 0.13, y + armW * 0.7, armW * 0.06, armW * 0.15, 0, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  function drawLeg(cx, hipW, hipY, kneeY, ankleY, footY, legW, ankleW, dir) {
    bctx.beginPath();
    bctx.moveTo(cx - legW * 0.5, hipY);
    bctx.bezierCurveTo(cx - legW * 0.55, kneeY, cx - ankleW * 0.6, ankleY, cx - ankleW * 0.5, footY);
    bctx.lineTo(cx + ankleW * 0.5, footY);
    bctx.bezierCurveTo(cx + ankleW * 0.6, ankleY, cx + legW * 0.55, kneeY, cx + legW * 0.5, hipY);
    bctx.closePath();
    bctx.fill();
    // calf bulge highlight
    bctx.save();
    bctx.globalAlpha = 0.08;
    bctx.fillStyle = '#fff';
    bctx.beginPath();
    const calfY = kneeY + (ankleY - kneeY) * 0.3;
    bctx.ellipse(cx + legW * 0.05, calfY, legW * 0.25, (ankleY - kneeY) * 0.25, 0, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();
  }

  function drawFoot(cx, footY, footW, ankleW, dir) {
    bctx.beginPath();
    bctx.moveTo(cx - ankleW * 0.5, footY);
    bctx.quadraticCurveTo(cx + dir * footW * 0.3, footY, cx + dir * footW * 0.7, footY + 6);
    bctx.quadraticCurveTo(cx + dir * footW * 0.5, footY + 14, cx - ankleW * 0.3, footY + 10);
    bctx.closePath();
    bctx.fill();
  }

  function applyTexture(ctx, tex, baseColor) {
    if (tex === 'none') return;
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    // simple pattern hints (overlay on clip)
    if (tex === 'stripes') {
      for (let y = 0; y < 700; y += 8) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(500, y); ctx.stroke();
      }
    } else if (tex === 'dots') {
      for (let y = 10; y < 700; y += 14) for (let x = 10; x < 500; x += 14) {
        ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (tex === 'plaid') {
      for (let i = 0; i < 700; i += 16) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(500, i); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(i * 500 / 700, 0); ctx.lineTo(i * 500 / 700, 700); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ─── Gradient Picker ───
  function drawGradient() {
    // SV gradient
    const imgData = gctx.createImageData(500, 300);
    for (let y = 0; y < 300; y++) {
      for (let x = 0; x < 500; x++) {
        const s = x / 499, v = 1 - y / 299;
        const [r, g, b] = hsvToRgb(state.hue, s, v);
        const i = (y * 500 + x) * 4;
        imgData.data[i] = r; imgData.data[i + 1] = g; imgData.data[i + 2] = b; imgData.data[i + 3] = 255;
      }
    }
    gctx.putImageData(imgData, 0, 0);
  }

  function drawHueBar() {
    const imgData = hctx.createImageData(500, 40);
    for (let x = 0; x < 500; x++) {
      const h = (x / 499) * 360;
      const [r, g, b] = hsvToRgb(h, 1, 1);
      for (let y = 0; y < 40; y++) {
        const i = (y * 500 + x) * 4;
        imgData.data[i] = r; imgData.data[i + 1] = g; imgData.data[i + 2] = b; imgData.data[i + 3] = 255;
      }
    }
    hctx.putImageData(imgData, 0, 0);
  }

  function updateColorDisplay() {
    const hex = currentColor();
    swatch.style.backgroundColor = hex;
    hexInput.value = hex;
  }

  // Pointer event handlers for gradient
  let gradDragging = false, hueDragging = false;

  function gradPick(e) {
    const rect = gradCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    state.saturation = x;
    state.brightness = 1 - y;
    updateColorDisplay();
    applyColor(currentColor());
  }

  function huePick(e) {
    const rect = hueBar.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    state.hue = x * 360;
    drawGradient();
    updateColorDisplay();
    applyColor(currentColor());
  }

  gradCanvas.addEventListener('pointerdown', e => { gradDragging = true; gradCanvas.setPointerCapture(e.pointerId); gradPick(e); });
  gradCanvas.addEventListener('pointermove', e => { if (gradDragging) gradPick(e); });
  gradCanvas.addEventListener('pointerup', () => { gradDragging = false; });

  hueBar.addEventListener('pointerdown', e => { hueDragging = true; hueBar.setPointerCapture(e.pointerId); huePick(e); });
  hueBar.addEventListener('pointermove', e => { if (hueDragging) huePick(e); });
  hueBar.addEventListener('pointerup', () => { hueDragging = false; });

  hexInput.addEventListener('change', () => {
    let v = hexInput.value.trim();
    if (!v.startsWith('#')) v = '#' + v;
    if (/^#[0-9a-fA-F]{6}$/.test(v)) {
      applyColor(v);
      swatch.style.backgroundColor = v;
    }
  });

  // ─── Toggle Groups ───
  function setupToggleGroup(containerId, callback) {
    const container = document.getElementById(containerId) || document.querySelector('#' + containerId);
    if (!container) return;
    const btns = container.querySelectorAll('.toggle-btn');
    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        btns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        callback(btn.dataset.value);
      });
    });
  }

  setupToggleGroup('gender-toggle', val => {
    state.gender = val;
    setDefaults();
    drawBody();
  });

  setupToggleGroup('unit-toggle', val => {
    state.unit = val;
    populateInputs();
  });

  setupToggleGroup('zone-selector', val => {
    state.zone = val;
  });

  // Zone selector is nested, handle its btn-group
  const zoneBtns = document.querySelectorAll('#zone-selector .toggle-btn');
  zoneBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      zoneBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.zone = btn.dataset.value;
    });
  });

  // Measurement inputs
  Object.values(inputs).forEach(inp => {
    inp.addEventListener('input', () => {
      readInputs();
      drawBody();
    });
  });

  // Texture swatches
  document.querySelectorAll('#texture-swatches .swatch-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#texture-swatches .swatch-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tex = btn.dataset.tex;
      if (state.zone === 'top') state.topTex = tex;
      else if (state.zone === 'bottom') state.bottomTex = tex;
      else state.skinTex = tex;
      drawBody();
    });
  });

  // CTA button
  $('cta-btn').addEventListener('click', () => {
    document.getElementById('visualizer').scrollIntoView({ behavior: 'smooth' });
  });

  // ─── Gallery ───
  const garmentShapes = {
    tee: (ctx, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(w*0.2, h*0.15, w*0.6, h*0.6); ctx.fillRect(w*0.05, h*0.15, w*0.2, h*0.3); ctx.fillRect(w*0.75, h*0.15, w*0.2, h*0.3); },
    blazer: (ctx, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(w*0.15, h*0.1, w*0.7, h*0.75); ctx.fillStyle='#0003'; ctx.fillRect(w*0.45, h*0.1, w*0.05, h*0.75); },
    tank: (ctx, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(w*0.25, h*0.15, w*0.5, h*0.65); },
    hoodie: (ctx, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(w*0.15, h*0.1, w*0.7, h*0.7); ctx.fillRect(w*0.05, h*0.15, w*0.15, h*0.35); ctx.fillRect(w*0.8, h*0.15, w*0.15, h*0.35); ctx.beginPath(); ctx.arc(w*0.5, h*0.1, w*0.15, Math.PI, 0); ctx.fill(); },
    jeans: (ctx, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(w*0.2, h*0.1, w*0.25, h*0.8); ctx.fillRect(w*0.55, h*0.1, w*0.25, h*0.8); ctx.fillRect(w*0.2, h*0.1, w*0.6, h*0.25); },
    chinos: (ctx, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(w*0.22, h*0.1, w*0.23, h*0.78); ctx.fillRect(w*0.55, h*0.1, w*0.23, h*0.78); ctx.fillRect(w*0.22, h*0.1, w*0.56, h*0.22); },
    shorts: (ctx, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(w*0.2, h*0.2, w*0.25, h*0.4); ctx.fillRect(w*0.55, h*0.2, w*0.25, h*0.4); ctx.fillRect(w*0.2, h*0.2, w*0.6, h*0.2); },
    skirt: (ctx, w, h, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(w*0.25, h*0.2); ctx.lineTo(w*0.75, h*0.2); ctx.lineTo(w*0.85, h*0.8); ctx.lineTo(w*0.15, h*0.8); ctx.closePath(); ctx.fill(); }
  };

  function drawGallery() {
    document.querySelectorAll('.garment-card').forEach(card => {
      const canvas = card.querySelector('canvas');
      const ctx = canvas.getContext('2d');
      const g = card.dataset.garment;
      ctx.clearRect(0, 0, 120, 150);
      const isBottom = ['jeans','chinos','shorts','skirt'].includes(g);
      const col = isBottom ? state.bottomColor : state.topColor;
      if (garmentShapes[g]) garmentShapes[g](ctx, 120, 150, col);
    });
  }

  document.querySelectorAll('.garment-card').forEach(card => {
    card.addEventListener('click', () => {
      const g = card.dataset.garment;
      const isBottom = ['jeans','chinos','shorts','skirt'].includes(g);
      const col = currentColor();
      if (isBottom) state.bottomColor = col; else state.topColor = col;
      drawBody();
      drawGallery();
    });
  });

  // ─── File Upload ───
  const dropZone = $('drop-zone');
  const fileInput = $('file-input');
  const previews = $('upload-previews');

  dropZone.addEventListener('click', () => fileInput.click());
  dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', e => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
  });
  fileInput.addEventListener('change', () => handleFiles(fileInput.files));

  function handleFiles(files) {
    for (const file of files) {
      const div = document.createElement('div');
      div.className = 'preview-item';
      if (file.type.startsWith('image/')) {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        div.appendChild(img);
      } else {
        div.innerHTML = '<span class="pdf-icon">📄</span>';
      }
      previews.appendChild(div);
    }
  }

  // ─── Init ───
  window.addEventListener('resize', () => {
    sfCanvas.width = window.innerWidth;
    sfCanvas.height = window.innerHeight;
  });

  initStars();
  animateStars();
  setDefaults();
  drawBody();
  drawGradient();
  drawHueBar();
  updateColorDisplay();
  drawGallery();

})();
