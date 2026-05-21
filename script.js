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
    topColor: '#F2F1EF',
    bottomColor: '#FFFEF5',
    skinColor: '#1A1A1A',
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
  const STAR_COUNT = 150;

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
    // Clear with transparent background (let CSS handle body color)
    sfCtx.clearRect(0, 0, sfCanvas.width, sfCanvas.height);
    const cx = sfCanvas.width / 2;
    const cy = sfCanvas.height / 2;
    const scroll = window.scrollY * 0.0001;

    for (let s of stars) {
      s.z -= 1.5;
      if (s.z <= 0) {
        s.x = (Math.random() - 0.5) * sfCanvas.width * 2;
        s.y = (Math.random() - 0.5) * sfCanvas.height * 2;
        s.z = 1500;
      }
      const sx = (s.x / s.z) * 250 + cx;
      const sy = (s.y / s.z) * 250 + cy + scroll * sfCanvas.height;
      const r = Math.max(0, (1 - s.z / 1500) * 1.2);
      const alpha = (1 - s.z / 1500) * 0.4;
      const platinum = Math.random() > 0.3;
      sfCtx.beginPath();
      sfCtx.arc(sx, sy, r, 0, Math.PI * 2);
      sfCtx.fillStyle = platinum
        ? `rgba(229,228,226,${alpha * 0.6})`
        : `rgba(255,253,208,${alpha * 0.4})`;
      sfCtx.fill();
    }

    // Very subtle elegant glow
    const grad = sfCtx.createRadialGradient(cx, cy * 0.8, 0, cx, cy * 0.8, sfCanvas.width * 0.6);
    grad.addColorStop(0, 'rgba(229,228,226,0.015)');
    grad.addColorStop(0.6, 'rgba(255,253,208,0.005)');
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

  // ─── Texture Renderer ───
  function renderTexture(tex, x, y, w, h) {
    bctx.save();
    switch (tex) {
      case 'stripes':
        for (let i = x; i < x + w; i += 12) {
          bctx.fillStyle = 'rgba(0,0,0,0.18)';
          bctx.fillRect(i, y, 6, h);
        }
        break;
      case 'denim':
        bctx.lineWidth = 2;
        for (let i = -h; i < w + h; i += 8) {
          bctx.beginPath();
          bctx.moveTo(x + i, y);
          bctx.lineTo(x + i + h, y + h);
          bctx.strokeStyle = 'rgba(0,0,0,0.14)';
          bctx.stroke();
        }
        break;
      case 'linen':
        bctx.lineWidth = 1;
        for (let j = y; j < y + h; j += 4) {
          bctx.beginPath(); bctx.moveTo(x, j); bctx.lineTo(x + w, j);
          bctx.strokeStyle = 'rgba(0,0,0,0.09)'; bctx.stroke();
        }
        for (let i = x; i < x + w; i += 8) {
          bctx.beginPath(); bctx.moveTo(i, y); bctx.lineTo(i, y + h);
          bctx.strokeStyle = 'rgba(0,0,0,0.06)'; bctx.stroke();
        }
        break;
      case 'silk':
        bctx.lineWidth = 5;
        for (let i = -h; i < w + h; i += 22) {
          bctx.beginPath();
          bctx.moveTo(x + i, y);
          bctx.lineTo(x + i + h, y + h);
          bctx.strokeStyle = 'rgba(255,255,255,0.22)';
          bctx.stroke();
        }
        break;
      case 'plaid':
        for (let j = y; j < y + h; j += 16) {
          bctx.fillStyle = 'rgba(0,0,0,0.12)';
          bctx.fillRect(x, j, w, 4);
        }
        for (let i = x; i < x + w; i += 16) {
          bctx.fillStyle = 'rgba(0,0,0,0.12)';
          bctx.fillRect(i, y, 4, h);
        }
        break;
      case 'dots':
        for (let j = y + 7; j < y + h; j += 14) {
          for (let i = x + 7; i < x + w; i += 14) {
            bctx.beginPath();
            bctx.arc(i, j, 3, 0, Math.PI * 2);
            bctx.fillStyle = 'rgba(0,0,0,0.2)';
            bctx.fill();
          }
        }
        break;
    }
    bctx.restore();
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

    const headW = headH * (g === 'female' ? 0.38 : 0.4);
    const armW = legW * 0.55;
    const elbowY = shoulderY + armLen * 0.48;
    const handY = shoulderY + armLen;
    const legGap = hipW * 0.15;

    // Reusable path builder so it can be traced multiple times (fill + clip passes)
    function tracePath() {
      bctx.beginPath();

      // HEAD & HAIR (top)
      if (g === 'female') {
        bctx.moveTo(midX - headW * 1.2, headTop + headH * 0.2);
        bctx.quadraticCurveTo(midX, headTop - headH * 0.1, midX + headW * 1.2, headTop + headH * 0.2);
        bctx.quadraticCurveTo(midX + headW * 1.4, shoulderY + torsoH * 0.15, midX + headW * 0.8, shoulderY + torsoH * 0.3);
      } else {
        bctx.moveTo(midX - headW, headTop + headH * 0.1);
        bctx.quadraticCurveTo(midX, headTop - headH * 0.05, midX + headW, headTop + headH * 0.1);
      }

      // RIGHT SHOULDER
      bctx.lineTo(midX + shoulderW, shoulderY);

      // RIGHT ARM
      bctx.lineTo(midX + shoulderW + armW * 0.2, shoulderY + 5);
      bctx.quadraticCurveTo(midX + shoulderW + armW * 0.7, elbowY, midX + shoulderW + armW * 0.4, elbowY);
      bctx.lineTo(midX + shoulderW + armW * 0.4, handY);
      bctx.quadraticCurveTo(midX + shoulderW + armW * 0.6, handY + armW * 0.3, midX + shoulderW + armW * 0.4, handY + armW * 0.6);
      bctx.quadraticCurveTo(midX + shoulderW - armW * 0.2, handY + armW * 0.6, midX + shoulderW - armW * 0.1, handY + armW * 0.3);
      bctx.lineTo(midX + shoulderW - armW * 0.1, handY);
      bctx.lineTo(midX + shoulderW - armW * 0.1, elbowY);
      bctx.quadraticCurveTo(midX + shoulderW - armW * 0.2, shoulderY + 5, midX + shoulderW, shoulderY);

      // RIGHT TORSO
      if (g === 'female') {
        bctx.bezierCurveTo(midX + shoulderW, chestY - 5, midX + bustW, chestY, midX + bustW, chestY);
        bctx.bezierCurveTo(midX + bustW, chestY + 10, midX + waistW, waistY - 10, midX + waistW, waistY);
        bctx.bezierCurveTo(midX + waistW, waistY + 10, midX + hipW, hipY - 10, midX + hipW, hipY);
      } else {
        bctx.bezierCurveTo(midX + shoulderW, chestY, midX + chestW, chestY, midX + chestW, chestY);
        bctx.bezierCurveTo(midX + chestW, waistY - 5, midX + waistW, waistY, midX + waistW, waistY);
        bctx.bezierCurveTo(midX + waistW, hipY - 5, midX + hipW, hipY, midX + hipW, hipY);
      }

      // RIGHT LEG
      bctx.lineTo(midX + legGap + legW * 0.5, hipY);
      bctx.bezierCurveTo(midX + legGap + legW * 0.55, kneeY, midX + legGap + ankleW * 0.6, ankleY, midX + legGap + ankleW * 0.5, footY);

      // RIGHT FOOT
      bctx.quadraticCurveTo(midX + legGap - footW * 0.3, footY, midX + legGap - footW * 0.7, footY + 6);
      bctx.quadraticCurveTo(midX + legGap - footW * 0.5, footY + 14, midX + legGap + ankleW * 0.3, footY + 10);

      // LEFT FOOT
      bctx.lineTo(midX - legGap - ankleW * 0.3, footY + 10);
      bctx.quadraticCurveTo(midX - legGap + footW * 0.5, footY + 14, midX - legGap + footW * 0.7, footY + 6);
      bctx.quadraticCurveTo(midX - legGap + footW * 0.3, footY, midX - legGap - ankleW * 0.5, footY);

      // LEFT LEG
      bctx.bezierCurveTo(midX - legGap - ankleW * 0.6, ankleY, midX - legGap - legW * 0.55, kneeY, midX - legGap - legW * 0.5, hipY);
      bctx.lineTo(midX - hipW, hipY);

      // LEFT TORSO
      if (g === 'female') {
        bctx.bezierCurveTo(midX - hipW, hipY - 10, midX - waistW, waistY + 10, midX - waistW, waistY);
        bctx.bezierCurveTo(midX - waistW, waistY - 10, midX - bustW, chestY + 10, midX - bustW, chestY);
        bctx.bezierCurveTo(midX - bustW, chestY, midX - shoulderW, chestY - 5, midX - shoulderW, shoulderY);
      } else {
        bctx.bezierCurveTo(midX - hipW, hipY - 5, midX - waistW, waistY, midX - waistW, waistY);
        bctx.bezierCurveTo(midX - chestW, waistY - 5, midX - chestW, chestY, midX - chestW, chestY);
        bctx.bezierCurveTo(midX - chestW, chestY, midX - shoulderW, chestY, midX - shoulderW, shoulderY);
      }

      // LEFT ARM
      bctx.lineTo(midX - shoulderW + armW * 0.1, shoulderY + 5);
      bctx.quadraticCurveTo(midX - shoulderW + armW * 0.2, elbowY, midX - shoulderW - armW * 0.1, elbowY);
      bctx.lineTo(midX - shoulderW - armW * 0.1, handY);
      bctx.quadraticCurveTo(midX - shoulderW + armW * 0.2, handY + armW * 0.3, midX - shoulderW - armW * 0.4, handY + armW * 0.6);
      bctx.quadraticCurveTo(midX - shoulderW - armW * 0.6, handY + armW * 0.3, midX - shoulderW - armW * 0.4, handY);
      bctx.lineTo(midX - shoulderW - armW * 0.4, elbowY);
      bctx.quadraticCurveTo(midX - shoulderW - armW * 0.7, elbowY, midX - shoulderW - armW * 0.2, shoulderY + 5);
      bctx.lineTo(midX - shoulderW, shoulderY);

      // LEFT SIDE HEAD & HAIR
      if (g === 'female') {
        bctx.lineTo(midX - headW * 0.8, shoulderY + torsoH * 0.3);
        bctx.quadraticCurveTo(midX - headW * 1.4, shoulderY + torsoH * 0.15, midX - headW * 1.2, headTop + headH * 0.2);
      } else {
        bctx.lineTo(midX - headW, headTop + headH * 0.1);
      }

      bctx.closePath();
    }

    // Pass 1 — skin base (fills the whole silhouette)
    tracePath();
    bctx.fillStyle = state.skinColor;
    bctx.fill();

    // Pass 2 — top garment zone (shoulders → waist, clipped to body)
    bctx.save();
    tracePath();
    bctx.clip();
    bctx.fillStyle = state.topColor;
    bctx.fillRect(0, shoulderY, W, waistY - shoulderY + 5);
    if (state.topTex !== 'none') renderTexture(state.topTex, 0, shoulderY, W, waistY - shoulderY + 5);
    bctx.restore();

    // Pass 3 — bottom garment zone (waist → feet, clipped to body)
    bctx.save();
    tracePath();
    bctx.clip();
    bctx.fillStyle = state.bottomColor;
    bctx.fillRect(0, waistY - 5, W, footY + 20 - waistY + 5);
    if (state.bottomTex !== 'none') renderTexture(state.bottomTex, 0, waistY - 5, W, footY + 20 - waistY + 5);
    bctx.restore();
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
