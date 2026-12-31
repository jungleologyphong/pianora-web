'use strict';
// Editorial illustrated piano hand renderer (pianist's POV) styled cleanly after
// a flat-illustrated vector aesthetic: seamless warm-matte hand silhouette (zero base seams),
// crisp white dress shirt cuff, tailored espresso-brown pianist jacket sleeve with oval pearl
// cufflink button, subtle fingernails & organic linework, and natural inward wrist tilt.

(function(){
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

    // Project the same skeleton as the WebGL view, reserving space for
    // the illustrated cuff. All lateral positions stay in keyboard units.
    const rig = styleOpts.rig;
    const W = unit * 3.35;
    const centerX = (rig ? rig.world(0,0,0)[0] : pose.center) * unit;
    const scale = Math.min(unit*.92, keyH/8.9);
    const top = (keyH-8.9*scale)*.43;
    const project = p => [(p[0]*unit-centerX)*s, top + scale*(p[2]-.16*p[1]+.36)];
    const wristY = rig ? project(rig.world(0,0,3.05))[1] : keyH*.79;
    const cuffH = Math.min(unit*.55,keyH*.086);
    const sleeveVisH = h-wristY-cuffH;
    const bottomY = h+14;
    const wristL = -W*.36, wristR = W*.36;
    const slDx = W*.22, slL0 = wristL-W*.03, slR0 = wristR+W*.03;
    const slL1 = slL0+slDx*.52, slR1 = slR0+slDx*1.25;
    const lw = clamp(unit*.044,.7,1.45);
    const fingers = raw.map((t,i)=>{
      const joint = rig?.fingers[i];
      const [mx,my] = joint ? project(joint.mcp) : [unit*[-1,-1.25,-.39,.45,1.22][i],keyH*(i ? .5 : .67)];
      const [tx,ty] = joint ? project(joint.tip) : [(t.wx-centerX)*s,t.wy];
      const rBase = unit*[.46,.38,.39,.36,.32][i];
      const rTip = rBase*.79;
      // A round root closes the silhouette even when the little finger
      // fans out nearly sideways.
      const angle = Math.atan2(ty-my,tx-mx);
      const nx = -Math.sin(angle), ny = Math.cos(angle);
      const bow = (i===0 ? -.62 : i===4 ? .36 : 0)*rBase;
      const cx = (mx+tx)*.5+nx*bow, cy = (my+ty)*.5+ny*bow;
      const path = new Path2D();
      path.moveTo(mx+nx*rBase,my+ny*rBase);
      path.quadraticCurveTo(cx+nx*rBase,cy+ny*rBase,tx+nx*rTip,ty+ny*rTip);
      path.arc(tx,ty,rTip,angle+Math.PI/2,angle-Math.PI/2,true);
      path.quadraticCurveTo(cx-nx*rBase,cy-ny*rBase,mx-nx*rBase,my-ny*rBase);
      path.arc(mx,my,rBase,angle-Math.PI/2,angle+Math.PI/2,true);
      path.closePath();
      return {mx,my,tx,ty,rBase,rTip,path,angle,active:t.active};
    });

    const [,index,middle,ring,little]=fingers;
    const archY = middle.my;
    const palmH = wristY-archY;
    const palm = new Path2D();
    palm.moveTo(wristL,wristY+1);
    palm.bezierCurveTo(-W*.54,wristY-palmH*.32,-W*.51,archY+palmH*.25,index.mx-index.rBase*.94,index.my);
    palm.quadraticCurveTo(middle.mx,middle.my-middle.rBase*.4,ring.mx,ring.my);
    palm.lineTo(little.mx+little.rBase,little.my);
    palm.bezierCurveTo(W*.53,archY+palmH*.43,W*.48,wristY-palmH*.22,wristR,wristY+1);
    palm.closePath();

    c.save();
    c.globalAlpha = alpha;
    c.translate(centerX,0);
    c.scale(s,1);
    c.lineJoin='round';
    c.lineWidth=lw*2;
    c.strokeStyle=skinStroke;
    c.fillStyle=skinFill;
    const paths=[palm,...fingers.map(f=>f.path)];
    // Stroke all parts first, then erase their internal seams with the fill.
    paths.forEach(path=>c.stroke(path));
    paths.forEach(path=>c.fill(path));
    fingers.forEach((f,i)=>{
      if(!ghost){
        c.save();
        c.translate(mix(f.mx,f.tx,.52),mix(f.my,f.ty,.52));
        c.rotate(f.angle+Math.PI/2);
        c.lineWidth=lw*.74;
        c.strokeStyle=skinShadow;
        c.beginPath();
        c.moveTo(-f.rBase*.38,0);
        c.quadraticCurveTo(0,-f.rBase*.14,f.rBase*.38,0);
        c.stroke();
        c.restore();
      }
      drawEditorialNail(c,f.tx,f.ty,f.angle,f.rTip,i===0,ghost,skinStroke);
    });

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
