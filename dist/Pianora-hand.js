'use strict';
// Editorial illustrated piano hand renderer (pianist's POV) styled cleanly after
// a flat-illustrated vector aesthetic: seamless warm-matte hand silhouette (zero base seams),
// crisp white dress shirt cuff, tailored espresso-brown pianist jacket sleeve with oval pearl
// cufflink button, subtle fingernails & organic linework, and natural inward wrist tilt.

(function(){
  // Compute one graceful tapered finger shape and stroke ONLY its open sides + rounded tip
  // (never stroking the flat base cap inside the palm -> zero box/V seam artifacts!)
  function drawSeamlessFinger(c, bx, by, tx, ty, rBase, rTip, bendDir, fill, stroke, lw) {
    const dx = tx - bx, dy = ty - by;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const bow = bendDir * Math.min(len * 0.11, rBase * 0.85);
    const mx = (bx + tx) * 0.5 + nx * bow;
    const my = (by + ty) * 0.5 + ny * bow;
    const ang1 = Math.atan2(my - by, mx - bx);
    const ang2 = Math.atan2(ty - my, tx - mx);
    const n1x = -Math.sin(ang1), n1y = Math.cos(ang1);
    const n2x = -Math.sin(ang2), n2y = Math.cos(ang2);
    const nmx = (n1x + n2x) * 0.5, nmy = (n1y + n2y) * 0.5;
    const rMid = rBase * 0.88 + rTip * 0.12;

    // 1. Fill full closed finger shape
    c.beginPath();
    c.moveTo(bx + n1x * rBase, by + n1y * rBase);
    c.quadraticCurveTo(mx + nmx * rMid, my + nmy * rMid, tx + n2x * rTip, ty + n2y * rTip);
    c.arc(tx, ty, rTip, ang2 + Math.PI / 2, ang2 - Math.PI / 2, true);
    c.quadraticCurveTo(mx - nmx * rMid, my - nmy * rMid, bx - n1x * rBase, by - n1y * rBase);
    c.closePath();
    c.fillStyle = fill;
    c.fill();

    // 2. Stroke ONLY the open left side -> tip arc -> right side (leaves palm base 100% seamless!)
    c.beginPath();
    c.moveTo(bx + n1x * rBase, by + n1y * rBase);
    c.quadraticCurveTo(mx + nmx * rMid, my + nmy * rMid, tx + n2x * rTip, ty + n2y * rTip);
    c.arc(tx, ty, rTip, ang2 + Math.PI / 2, ang2 - Math.PI / 2, true);
    c.quadraticCurveTo(mx - nmx * rMid, my - nmy * rMid, bx - n1x * rBase, by - n1y * rBase);
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.stroke();

    return { mx, my, ang2 };
  }

  // Clean minimal fingernail matching the warm editorial illustration
  function drawEditorialNail(c, tx, ty, ang2, rTip, isThumb, ghost, skinStroke) {
    c.save();
    c.translate(tx, ty);
    c.rotate(ang2 + Math.PI / 2);
    const nw = rTip * (isThumb ? 0.62 : 0.56);
    const nh = rTip * (isThumb ? 0.68 : 0.72);
    c.beginPath();
    c.roundRect(-nw, -rTip * 0.72, nw * 2, nh * 1.44, [nw * 0.85, nw * 0.85, nw * 0.45, nw * 0.45]);
    if (ghost) {
      c.fillStyle = 'rgba(255,255,255,0.32)';
      c.fill();
    } else {
      c.fillStyle = '#e8a886';
      c.fill();
      c.strokeStyle = skinStroke;
      c.lineWidth = Math.max(0.7, rTip * 0.11);
      c.stroke();
      c.fillStyle = 'rgba(255,244,234,0.48)';
      c.beginPath();
      c.ellipse(0, -rTip * 0.34, nw * 0.52, nh * 0.20, 0, Math.PI, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  window.drawHand = function(c, pose, unit, keyH, h, numbered, styleOpts = {}) {
    if (!pose || !pose.fingers) return;
    const style = styleOpts.handStyle || 'natural';
    const isL = pose.hand === 'L';
    // Mirror horizontally for Left hand (local -X = thumb/center, +X = pinky/outer)
    const s = isL ? -1 : 1;
    const ghost = style === 'ghost';
    const alpha = ghost ? 0.54 : (styleOpts.handAlpha ?? 0.99);

    const skinFill   = ghost ? (isL ? 'rgba(56,168,235,0.46)' : 'rgba(138,100,240,0.46)') : '#c98258';
    const skinShadow = ghost ? (isL ? 'rgba(28,118,185,0.32)' : 'rgba(90,58,185,0.32)') : '#b36b44';
    const skinStroke = ghost ? 'rgba(255,255,255,0.68)' : '#7f482b';
    const cuffFill   = ghost ? 'rgba(255,255,255,0.52)' : '#faf8f5';
    const cuffEdge   = ghost ? 'rgba(255,255,255,0.65)' : '#d5cbc2';
    const sleeveFill = ghost ? (isL ? 'rgba(18,74,126,0.48)' : 'rgba(58,36,120,0.48)') : '#2e1d15';
    const sleeveEdge = ghost ? 'rgba(255,255,255,0.38)' : '#1d110c';

    // Target key coordinates in world space (kept compact so wrist + cuff + jacket sleeve show clearly inside keyboard!)
    const raw = pose.fingers.map((f, i) => {
      const wx = f.x * unit;
      const pressDip = (f.press || 0) * keyH * 0.042;
      const blackShift = (f.black || 0) * keyH * (i === 0 ? 0.17 : 0.16);
      const liftY = (pose.liftOver || 0) * (i === 2 || i === 3 ? -keyH * 0.035 : 0);
      // Positioned cleanly across upper-mid keys so palm -> cuff -> suit sleeve all fit above bottom edge!
      const baseY = keyH * [0.54, 0.34, 0.28, 0.33, 0.44][i];
      return {
        wx,
        wy: Math.max(keyH * 0.12, baseY - blackShift + pressDip + liftY),
        active: !!f.active,
        black: f.black || 0,
        press: f.press || 0
      };
    });

    // Minimal dots-only mode
    if (style === 'dots') {
      raw.forEach((t, i) => {
        const r = clamp(unit * (t.active ? 0.39 : 0.27), 7, t.active ? 15 : 11);
        c.save();
        c.fillStyle = t.active ? (isL ? '#0b9ff0' : '#8454ff') : (isL ? 'rgba(11,159,240,0.42)' : 'rgba(132,84,255,0.42)');
        c.strokeStyle = '#fff'; c.lineWidth = t.active ? 2.2 : 1.2;
        c.beginPath(); c.arc(t.wx, t.wy, r, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '700 ' + Math.max(10, r * 1.2) + 'px Inter,sans-serif';
        c.fillText(String(i + 1), t.wx, t.wy + 0.5);
        c.restore();
      });
      return;
    }

    // Proportions tuned so ENTIRE hand + white cuff + tailored jacket sleeve + pearl button sit INSIDE #keyboard!
    const minX = Math.min(...raw.map(t => t.wx));
    const maxX = Math.max(...raw.map(t => t.wx));
    const spanPx = maxX - minX;
    const natW = clamp(unit * 3.82, 56, 128);
    const W = clamp(Math.max(natW, Math.min(spanPx * 0.72, natW * 1.15)), 54, 144);
    const isWide = spanPx > natW * 1.28;

    // Reserve bottom ~24% of keyboard height explicitly for crisp white cuff + dark jacket sleeve + pearl button!
    const cuffH = clamp(keyH * 0.085, 8, 15);
    const sleeveVisH = clamp(keyH * 0.165, 18, 34);
    const wristY = Math.min(h - cuffH - sleeveVisH, keyH * 0.76);
    const palmH = clamp(wristY - keyH * 0.42, W * 0.42, W * 0.66);
    const archY = wristY - palmH;
    const bottomY = h + 14;

    let xSum = 0, wSum = 0;
    raw.forEach((t, i) => {
      const wt = (t.active ? 2.2 : 1.0) * (i === 0 ? 0.8 : i === 2 ? 1.25 : 1.0);
      xSum += t.wx * wt; wSum += wt;
    });
    const centerX = mix(pose.center * unit, xSum / wSum, 0.58);

    // Natural rounded knuckle arch
    const mcpSpread = isWide ? 1.12 : 1.0;
    const MCP_X = [-0.46, -0.32, -0.08, 0.14, 0.36];
    const MCP_Y = [ 0.34,  0.04,  0.00, 0.06, 0.16];
    const F_LEN = [ 0.58,  0.90,  1.00, 0.90, 0.70];
    const F_R0  = [ 0.122, 0.095, 0.100, 0.094, 0.082];
    const toLocalX = wx => (wx - centerX) * s;

    const fingers = raw.map((t, i) => {
      const mx = MCP_X[i] * W * (i === 0 ? 1.0 : mcpSpread);
      const my = archY + MCP_Y[i] * palmH;
      let tx = toLocalX(t.wx), ty = t.wy;
      const dx = tx - mx, dy = ty - my;
      const dist = Math.hypot(dx, dy) || 1;
      const maxLen = Math.max(palmH * F_LEN[i] * (isWide && (i === 0 || i === 4) ? 1.48 : 1.18), unit * 1.4);
      const minLen = palmH * F_LEN[i] * 0.45;
      const cDist = clamp(dist, minLen, maxLen);
      const rawAng = Math.atan2(dx, -dy);
      const minAng = i === 0 ? -0.78 : -0.44;
      const maxAng = i === 0 ?  0.48 : (i === 4 ? 0.58 : 0.36);
      const cAng = clamp(rawAng, minAng, maxAng);

      if (t.active) {
        const blend = isWide && (i === 0 || i === 4) ? 0.90 : 0.75;
        tx = mix(mx + Math.sin(cAng) * cDist, tx, blend);
        ty = mix(my - Math.cos(cAng) * cDist, Math.min(ty, my - palmH * 0.25), 0.76);
      } else {
        const restAng = i === 0 ? -0.24 : [-0.20, -0.11, -0.04, 0.07, 0.20][i];
        const restLen = palmH * F_LEN[i] * 0.88;
        tx = mix(mx + Math.sin(restAng) * restLen, mx + Math.sin(cAng) * Math.min(cDist, restLen * 1.06), 0.30);
        ty = mix(my - Math.cos(restAng) * restLen, my - palmH * 0.40, 0.22);
      }

      const rBase = W * F_R0[i];
      const rTip  = rBase * (i === 0 ? 0.84 : 0.76);
      const bendDir = i === 0 ? -0.50 : i === 4 ? 0.78 : i === 3 ? 0.40 : i === 2 ? 0.22 : 0.14;
      return { i, mx, my, tx, ty, rBase, rTip, bendDir, active: t.active, press: t.press };
    });

    const thumbTuck = (pose.tuck || 0) > 0.22;
    const lw = Math.max(0.85, Math.min(1.45, W * 0.013));
    const wristL = -W * 0.34;
    const wristR =  W * 0.34;
    // Slight diagonal outward sleeve tilt (Left hand sleeve goes down-left, Right hand goes down-right!)
    const slDx = W * 0.22;
    const slL0 = wristL - W * 0.03, slR0 = wristR + W * 0.03;
    const slL1 = slL0 + slDx * 0.52, slR1 = slR0 + slDx * 1.25;

    c.save();
    c.globalAlpha = clamp(alpha, 0.25, 1);
    c.translate(centerX, 0);
    c.scale(s, 1);

    // Soft ambient shadow behind hand
    if (!ghost) {
      c.save();
      c.fillStyle = 'rgba(20, 14, 24, 0.15)';
      c.filter = 'blur(' + Math.max(3, W * 0.05) + 'px)';
      c.beginPath();
      c.ellipse(0.02 * W, archY + palmH * 0.48 + 5, W * 0.46, palmH * 0.56, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Active fingertip luminous glow
    fingers.forEach(f => {
      if (!f.active || ghost) return;
      const g = c.createRadialGradient(f.tx, f.ty, f.rTip * 0.3, f.tx, f.ty, f.rTip * 2.5);
      g.addColorStop(0, isL ? 'rgba(73,199,255,0.52)' : 'rgba(174,136,255,0.52)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(f.tx - f.rTip * 2.6, f.ty - f.rTip * 2.6, f.rTip * 5.2, f.rTip * 5.2);
    });

    // Helper: completely SEAMLESS thumb + rounded thenar pad (zero base seam!)
    function drawThumbGroup() {
      const th = fingers[0];
      // Rounded thenar eminence merging invisibly into palm
      c.beginPath();
      c.moveTo(wristL - 1, wristY + 1);
      c.bezierCurveTo(-W * 0.56, archY + palmH * 0.65, th.mx - th.rBase * 1.15, th.my + palmH * 0.14, th.mx - th.rBase * 0.85, th.my - th.rBase * 0.1);
      c.lineTo(th.mx + th.rBase * 0.88, th.my - th.rBase * 0.15);
      c.lineTo(-W * 0.14, archY + palmH * 0.42);
      c.lineTo(-W * 0.14, wristY + 1);
      c.closePath();
      c.fillStyle = skinFill; c.fill();

      // Seamless outer contour stroke along thumb pad edge only
      c.beginPath();
      c.moveTo(wristL, wristY - 1);
      c.bezierCurveTo(-W * 0.56, archY + palmH * 0.65, th.mx - th.rBase * 1.15, th.my + palmH * 0.14, th.mx - th.rBase * 0.88, th.my);
      c.strokeStyle = skinStroke; c.lineWidth = lw; c.stroke();

      const info = drawSeamlessFinger(c, th.mx, th.my, th.tx, th.ty, th.rBase, th.rTip, th.bendDir, skinFill, skinStroke, lw);
      // Soft skin cap erasing any inner angle line cleanly inside palm
      c.fillStyle = skinFill;
      c.beginPath();
      c.ellipse(th.mx + th.rBase * 0.25, th.my + th.rBase * 0.45, th.rBase * 1.05, th.rBase * 0.65, -0.35, 0, Math.PI * 2);
      c.fill();

      // Delicate subtle curved crease line (NO straight box seam!)
      if (!ghost) {
        c.beginPath();
        c.moveTo(th.mx + th.rBase * 0.72, th.my + palmH * 0.16);
        c.quadraticCurveTo(th.mx + th.rBase * 0.82, th.my + palmH * 0.34, -W * 0.28, wristY - palmH * 0.18);
        c.strokeStyle = skinShadow; c.lineWidth = lw * 0.72; c.stroke();
      }
      drawEditorialNail(c, th.tx, th.ty, info.ang2, th.rTip, true, ghost, skinStroke);
    }

    if (thumbTuck) drawThumbGroup();

    // Unified Palm Back (warm matte silhouette)
    const fI = fingers[1], fM = fingers[2], fR = fingers[3], fP = fingers[4];
    const palmPath = new Path2D();
    palmPath.moveTo(wristL, wristY + 2);
    palmPath.bezierCurveTo(-W * 0.48, archY + palmH * 0.62, fI.mx - fI.rBase * 1.18, fI.my + palmH * 0.14, fI.mx - fI.rBase * 0.90, fI.my);
    palmPath.quadraticCurveTo((fI.mx + fM.mx) * 0.5, fM.my - palmH * 0.06, fM.mx, fM.my - fM.rBase * 0.25);
    palmPath.quadraticCurveTo((fM.mx + fR.mx) * 0.5, fR.my - palmH * 0.05, fR.mx, fR.my - fR.rBase * 0.22);
    palmPath.quadraticCurveTo((fR.mx + fP.mx) * 0.5, fP.my - palmH * 0.03, fP.mx + fP.rBase * 0.96, fP.my);
    palmPath.bezierCurveTo(fP.mx + W * 0.22, archY + palmH * 0.40, W * 0.46, archY + palmH * 0.70, wristR, wristY + 2);
    palmPath.closePath();
    c.fillStyle = skinFill;
    c.fill(palmPath);

    // Outer palm side contours only
    c.strokeStyle = skinStroke; c.lineWidth = lw; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(wristL, wristY - 1);
    c.bezierCurveTo(-W * 0.48, archY + palmH * 0.62, fI.mx - fI.rBase * 1.18, fI.my + palmH * 0.14, fI.mx - fI.rBase * 0.90, fI.my);
    c.stroke();
    c.beginPath();
    c.moveTo(fP.mx + fP.rBase * 0.96, fP.my);
    c.bezierCurveTo(fP.mx + W * 0.22, archY + palmH * 0.40, W * 0.46, archY + palmH * 0.70, wristR, wristY - 1);
    c.stroke();

    // Seamless Fingers 5 -> 4 -> 3 -> 2
    for (let i = 4; i >= 1; i--) {
      const f = fingers[i];
      const info = drawSeamlessFinger(c, f.mx, f.my, f.tx, f.ty, f.rBase, f.rTip, f.bendDir, skinFill, skinStroke, lw);
      // Soft skin fill blend at finger base
      c.fillStyle = skinFill;
      c.beginPath();
      c.ellipse(f.mx, f.my + f.rBase * 0.44, f.rBase * 0.94, f.rBase * 0.62, 0, 0, Math.PI * 2);
      c.fill();
      if (i > 1 && !ghost) {
        const prev = fingers[i - 1];
        const vx = (prev.mx + f.mx) * 0.5, vy = (prev.my + f.my) * 0.5 + f.rBase * 0.30;
        c.strokeStyle = skinStroke; c.lineWidth = lw * 0.80;
        c.beginPath(); c.moveTo(vx, vy + f.rBase * 0.05); c.lineTo(vx, vy + f.rBase * 0.78); c.stroke();
      }
      if (!ghost) {
        c.save();
        c.translate(info.mx, info.my);
        c.rotate(info.ang2 + Math.PI / 2);
        c.strokeStyle = 'rgba(112,62,36,0.30)'; c.lineWidth = lw * 0.75;
        c.beginPath();
        c.moveTo(-f.rBase * 0.38, 0);
        c.quadraticCurveTo(0, -f.rBase * 0.13, f.rBase * 0.38, 0);
        c.stroke();
        c.restore();
      }
      drawEditorialNail(c, f.tx, f.ty, info.ang2, f.rTip, false, ghost, skinStroke);
    }

    // Minimal delicate dorsal metacarpal lines
    if (!ghost) {
      c.strokeStyle = 'rgba(128,72,42,0.20)'; c.lineWidth = lw * 0.72;
      [fI, fM, fR].forEach((f, idx) => {
        const wx0 = (-0.14 + idx * 0.13) * W;
        c.beginPath();
        c.moveTo(wx0, wristY - palmH * 0.18);
        c.quadraticCurveTo((wx0 + f.mx) * 0.5, archY + palmH * 0.45, f.mx, f.my + f.rBase * 0.82);
        c.stroke();
      });
    }

    if (!thumbTuck) drawThumbGroup();

    // ------------------------------------------------------------------
    // Crisp White Dress Shirt Cuff + Tailored Espresso Suit Sleeve + Pearl Button!
    // ------------------------------------------------------------------
    const cuffY0 = wristY - 1;
    const cuffY1 = cuffY0 + cuffH;
    const tiltDrop = Math.min(7, cuffH * 0.48);

    // White shirt cuff
    c.beginPath();
    c.moveTo(wristL - 2, cuffY0 - tiltDrop * 0.4);
    c.lineTo(wristR + 2, cuffY0 + tiltDrop * 0.65);
    c.lineTo(slR0 + slDx * 0.10, cuffY1 + tiltDrop * 0.75);
    c.lineTo(slL0 + slDx * 0.04, cuffY1 - tiltDrop * 0.30);
    c.closePath();
    c.fillStyle = cuffFill; c.fill();
    c.strokeStyle = cuffEdge; c.lineWidth = lw * 0.85; c.stroke();

    // Tailored dark brown/black pianist jacket sleeve angled diagonally!
    c.beginPath();
    c.moveTo(slL0 + slDx * 0.02, cuffY1 - tiltDrop * 0.38);
    c.lineTo(slR0 + slDx * 0.12, cuffY1 + tiltDrop * 0.65);
    c.lineTo(slR1, bottomY);
    c.lineTo(slL1, bottomY);
    c.closePath();
    c.fillStyle = sleeveFill; c.fill();
    c.strokeStyle = sleeveEdge; c.lineWidth = lw * 0.9; c.stroke();

    // Crisp oval ivory cufflink button clearly visible on the outer sleeve edge!
    if (!ghost) {
      const btnX = slR0 + slDx * 0.12 - W * 0.065;
      const btnY = cuffY1 + tiltDrop * 0.65 + Math.max(7, sleeveVisH * 0.34);
      const btnR = clamp(W * 0.042, 2.8, 5.2);
      c.fillStyle = '#f8f5f0';
      c.beginPath();
      c.ellipse(btnX, btnY, btnR * 0.75, btnR * 1.15, -0.18, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();

    // Sleek unobtrusive finger-number badges (placed mid-finger so nails & cuffs shine!)
    if (numbered) {
      fingers.forEach((f, i) => {
        const bx = centerX + s * mix(f.mx, f.tx, i === 0 ? 0.50 : 0.44);
        const by = mix(f.my, f.ty, i === 0 ? 0.50 : 0.44);
        const r = clamp(f.rBase * (f.active ? 1.15 : 0.86), 5.6, f.active ? 11.2 : 8.8);
        c.save();
        if (f.active) {
          c.shadowColor = isL ? '#0b9ff0' : '#8454ff';
          c.shadowBlur = 8;
          c.fillStyle = isL ? '#0996e6' : '#794af2';
          c.strokeStyle = '#fff'; c.lineWidth = 1.8;
        } else {
          c.fillStyle = isL ? 'rgba(9,139,205,0.68)' : 'rgba(121,81,233,0.68)';
          c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.1;
        }
        c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2); c.fill(); c.stroke();
        c.shadowBlur = 0; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '700 ' + Math.max(8, r * 1.16) + 'px Inter,sans-serif';
        c.fillText(String(i + 1), bx, by + 0.5);
        c.restore();
      });
    }
  };
})();
