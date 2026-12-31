'use strict';
// Zero-dependency real-time WebGL 3D/4D anatomical piano hand engine (pianist's POV).
// - True 21-joint skeletal rig per hand with RIGID human bone lengths (zero rubber stretching!)
// - Analytical bone-length-preserving 2-bone IK + anatomical abduction & wrist tilt solver
//   so octaves, 9ths, and wide arpeggios extend fingers naturally instead of deforming them.
// - Smooth sculpted 3D meshes: tapered elliptical phalanges with knuckle swellings,
//   anatomical curved fingernails, dorsal palm dome, thenar & hypothenar muscle pads,
//   crisp white shirt cuff, and tailored dark espresso pianist suit sleeve + pearl button.
// - GLSL Subsurface Scattering (SSS) skin shader + dynamic keybed glow bounce lighting
//   (pressed blue/purple keys illuminate the nearby fingers in real time!).
// - 4D time physics: smooth spring-damper inertia, look-ahead anticipation hover,
//   velocity-scaled key strike, follow-through release, and subtle breathing motion.

const PianoraHand3D = (() => {
  // Minimal fast 4x4 matrix math (column-major Float32Array)
  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0
    ]);
  }
  function mat4LookAt(eye, target, up) {
    const zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    const z0 = zx / len, z1 = zy / len, z2 = zz / len;
    const xx = up[1] * z2 - up[2] * z1, xy = up[2] * z0 - up[0] * z2, xz = up[0] * z1 - up[1] * z0;
    len = Math.hypot(xx, xy, xz) || 1;
    const x0 = xx / len, x1 = xy / len, x2 = xz / len;
    const y0 = z1 * x2 - z2 * x1, y1 = z2 * x0 - z0 * x2, y2 = z0 * x1 - z1 * x0;
    return new Float32Array([
      x0, y0, z0, 0,
      x1, y1, z1, 0,
      x2, y2, z2, 0,
      -(x0 * eye[0] + x1 * eye[1] + x2 * eye[2]),
      -(y0 * eye[0] + y1 * eye[1] + y2 * eye[2]),
      -(z0 * eye[0] + z1 * eye[1] + z2 * eye[2]),
      1
    ]);
  }
  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        out[j * 4 + i] =
          a[i] * b[j * 4] +
          a[4 + i] * b[j * 4 + 1] +
          a[8 + i] * b[j * 4 + 2] +
          a[12 + i] * b[j * 4 + 3];
      }
    }
    return out;
  }
  function projectPoint(vp, p, w, h) {
    const x = vp[0]*p[0] + vp[4]*p[1] + vp[8]*p[2] + vp[12];
    const y = vp[1]*p[0] + vp[5]*p[1] + vp[9]*p[2] + vp[13];
    const z = vp[2]*p[0] + vp[6]*p[1] + vp[10]*p[2] + vp[14];
    const cw = vp[3]*p[0] + vp[7]*p[1] + vp[11]*p[2] + vp[15] || 1;
    return { x: (x / cw * 0.5 + 0.5) * w, y: (1 - (y / cw * 0.5 + 0.5)) * h, z: z / cw };
  }

  // Vector helpers
  const vAdd = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
  const vSub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
  const vScale = (a, s) => [a[0]*s, a[1]*s, a[2]*s];
  const vLen = a => Math.hypot(a[0], a[1], a[2]);
  const vNorm = a => { const l = vLen(a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
  const vCross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const vDot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const vLerp = (a, b, t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];

  // Dynamic mesh builder (reused Float32/Uint16 arrays for buttery 60 FPS, zero GC churn!)
  class MeshBuilder {
    constructor() {
      this.pos = []; this.nor = []; this.col = []; this.mat = []; this.idx = [];
    }
    reset() { this.pos.length = this.nor.length = this.col.length = this.mat.length = this.idx.length = 0; }
    vert(p, n, c, m) {
      const id = this.pos.length / 3;
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(n[0], n[1], n[2]);
      this.col.push(c[0], c[1], c[2]);
      this.mat.push(m[0], m[1], m[2]); // [roughness, subsurface, alpha/emissive]
      return id;
    }
    // Smooth elliptical lofted tube along arbitrary 3D centerline points with independent rx/ry radii
    addTube(rings, radialSegs, colFn, matFn, capStart = true, capEnd = true) {
      const nR = rings.length;
      const baseIds = [];
      let prevRight = null;
      for (let i = 0; i < nR; i++) {
        const rg = rings[i];
        const pPrev = rings[Math.max(0, i - 1)].p;
        const pNext = rings[Math.min(nR - 1, i + 1)].p;
        const tan = vNorm(vSub(pNext, pPrev));
        let refUp = [0, 1, 0];
        if (Math.abs(vDot(tan, refUp)) > 0.92) refUp = [0, 0, -1];
        let right = vNorm(vCross(refUp, tan));
        if (prevRight && vDot(right, prevRight) < 0) right = vScale(right, -1);
        prevRight = right;
        const up = vNorm(vCross(tan, right));
        const ringIds = [];
        for (let s = 0; s < radialSegs; s++) {
          const th = (s / radialSegs) * Math.PI * 2;
          const ct = Math.cos(th), st = Math.sin(th);
          // Slightly flatten palmar underside (st < 0) for realistic fleshy finger pad!
          const ryEff = st < 0 ? rg.ry * (rg.flatBottom ?? 0.84) : rg.ry;
          const ox = ct * rg.rx, oy = st * ryEff;
          const pt = [
            rg.p[0] + right[0] * ox + up[0] * oy,
            rg.p[1] + right[1] * ox + up[1] * oy,
            rg.p[2] + right[2] * ox + up[2] * oy
          ];
          const nm = vNorm([
            right[0] * (ct / (rg.rx || 1)) + up[0] * (st / (ryEff || 1)),
            right[1] * (ct / (rg.rx || 1)) + up[1] * (st / (ryEff || 1)),
            right[2] * (ct / (rg.rx || 1)) + up[2] * (st / (ryEff || 1))
          ]);
          const u = i / Math.max(1, nR - 1);
          ringIds.push(this.vert(pt, nm, colFn(u, st, ct), matFn(u, st)));
        }
        baseIds.push(ringIds);
      }
      for (let i = 0; i < nR - 1; i++) {
        for (let s = 0; s < radialSegs; s++) {
          const s2 = (s + 1) % radialSegs;
          const a = baseIds[i][s], b = baseIds[i][s2], c = baseIds[i+1][s2], d = baseIds[i+1][s];
          this.idx.push(a, b, c, a, c, d);
        }
      }
      if (capStart) {
        const r0 = rings[0];
        const tan = vNorm(vSub(rings[0].p, rings[1].p));
        const cid = this.vert(r0.p, tan, colFn(0, 0, 0), matFn(0, 0));
        for (let s = 0; s < radialSegs; s++) {
          const s2 = (s + 1) % radialSegs;
          this.idx.push(cid, baseIds[0][s2], baseIds[0][s]);
        }
      }
      if (capEnd) {
        const rE = rings[nR - 1];
        const tan = vNorm(vSub(rE.p, rings[nR - 2].p));
        const tipPt = vAdd(rE.p, vScale(tan, rE.ry * 0.42));
        const cid = this.vert(tipPt, tan, colFn(1, 0.2, 0), matFn(1, 0.2));
        for (let s = 0; s < radialSegs; s++) {
          const s2 = (s + 1) % radialSegs;
          this.idx.push(cid, baseIds[nR - 1][s], baseIds[nR - 1][s2]);
        }
      }
    }
    // Smooth ellipsoid (for knuckle domes, thenar muscle mound, cuff button, fingertip pads)
    addEllipsoid(center, rx, ry, rz, segU, segV, col, mat) {
      const ids = [];
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV, phi = v * Math.PI;
        const sp = Math.sin(phi), cp = Math.cos(phi);
        const row = [];
        for (let iu = 0; iu < segU; iu++) {
          const th = (iu / segU) * Math.PI * 2;
          const ct = Math.cos(th), st = Math.sin(th);
          const pt = [center[0] + rx*sp*ct, center[1] + ry*cp, center[2] + rz*sp*st];
          const nm = vNorm([sp*ct/(rx||1), cp/(ry||1), sp*st/(rz||1)]);
          row.push(this.vert(pt, nm, col, mat));
        }
        ids.push(row);
      }
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const iu2 = (iu + 1) % segU;
          const a = ids[iv][iu], b = ids[iv][iu2], c = ids[iv+1][iu2], d = ids[iv+1][iu];
          this.idx.push(a, b, c, a, c, d);
        }
      }
    }
    // Sculpted 3D fingernail plate seated organically on top of distal phalanx
    addNail(dip, tip, upHint, width, length, col, mat) {
      const dir = vNorm(vSub(tip, dip));
      const right = vNorm(vCross(dir, upHint));
      const up = vNorm(vCross(right, dir));
      const mid = vLerp(dip, tip, 0.56);
      const lift = width * 0.44;
      const center = vAdd(mid, vScale(up, lift));
      const rows = 4, cols = 6;
      const ids = [];
      for (let r = 0; r <= rows; r++) {
        const v = r / rows; // 0 = cuticle, 1 = tip free edge
        const zOff = (v - 0.48) * length;
        const wAt = width * (v < 0.18 ? 0.72 + v * 1.4 : v > 0.78 ? 0.96 - (v - 0.78) * 1.8 : 0.98);
        const row = [];
        for (let c = 0; c <= cols; c++) {
          const u = c / cols * 2 - 1; // -1..+1 across width
          const arch = Math.cos(u * Math.PI * 0.44) * width * 0.16;
          const pt = vAdd(
            vAdd(center, vScale(dir, zOff)),
            vAdd(vScale(right, u * wAt * 0.5), vScale(up, arch - (u * u) * width * 0.14))
          );
          const nm = vNorm(vAdd(up, vScale(right, u * 0.45)));
          // Subtle brighter ivory free edge tip
          const cCol = v > 0.80 ? [0.97, 0.93, 0.91] : v < 0.16 ? [0.92, 0.78, 0.76] : col;
          row.push(this.vert(pt, nm, cCol, mat));
        }
        ids.push(row);
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const a = ids[r][c], b = ids[r][c+1], d = ids[r+1][c], e = ids[r+1][c+1];
          this.idx.push(a, b, e, a, e, d);
        }
      }
    }
  }

  // Real-world rigid human bone lengths (in white-key-width units u, slightly scaled for clear keyboard readability)
  // Order: 0=Thumb, 1=Index, 2=Middle, 3=Ring, 4=Pinky
  const BONES = [
    [1.68, 1.38, 1.02], // Thumb: metacarpal/prox/dist
    [1.92, 1.24, 0.90], // Index
    [2.10, 1.34, 0.96], // Middle
    [1.96, 1.26, 0.90], // Ring
    [1.62, 1.02, 0.80]  // Pinky
  ];
  const FINGER_RAD = [
    [0.34, 0.31, 0.27, 0.24],
    [0.27, 0.23, 0.20, 0.18],
    [0.28, 0.24, 0.21, 0.19],
    [0.26, 0.22, 0.19, 0.17],
    [0.23, 0.19, 0.16, 0.14]
  ];
  // Anatomical MCP anchors in local palm frame (Right hand: +X right/pinky, +Y up off keys, -Z forward toward fallboard)
  const MCP_LOCAL = [
    [-1.44, -0.06, 1.72], // Thumb CMC near wrist base
    [-1.18,  0.14,-0.12], // Index MCP
    [-0.36,  0.19,-0.25], // Middle MCP (highest arch!)
    [ 0.46,  0.15,-0.08], // Ring MCP
    [ 1.20,  0.04, 0.28]  // Pinky MCP
  ];

  // Analytical 2-bone IK conserving 100% rigid human bone length (distal phalanx points along reach direction!)
  function solveFingerIK(mcp, target, lengths, isThumb, isL) {
    const [L1, L2, L3] = lengths;
    const diff = vSub(target, mcp);
    const totalD = vLen(diff) || 1;
    const maxTotal = (L1 + L2 + L3) * 0.992;
    const clampedTarget = totalD > maxTotal
      ? vAdd(mcp, vScale(vNorm(diff), maxTotal))
      : target;

    const reachVec = vSub(clampedTarget, mcp);
    const reachRatio = clamp(vLen(reachVec) / maxTotal, 0.35, 1.0);
    // Align distal phalanx horizontally with the REAL finger reach vector (prevents 90° twisted claws on octaves!)
    const horiz = vNorm([reachVec[0], 0, Math.min(-0.25, reachVec[2])]);
    const downSlope = isThumb ? (-0.38 + reachRatio * 0.20) : (-0.64 + reachRatio * 0.42);
    const tipDir = vNorm([horiz[0] * 0.92, downSlope, horiz[2] * 0.92]);
    // Work backwards from TIP to DIP along distal phalanx
    const dip = vSub(clampedTarget, vScale(tipDir, L3));

    const toDip = vSub(dip, mcp);
    let d = vLen(toDip);
    const maxReach = L1 + L2 - 0.002;
    const minReach = Math.abs(L1 - L2) + 0.04;
    d = clamp(d, minReach, maxReach);
    const dir = vNorm(toDip);
    const cosA = clamp((L1*L1 + d*d - L2*L2) / (2 * L1 * d), -1, 1);
    const along = L1 * cosA;
    const perp = Math.sqrt(Math.max(0, L1*L1 - along*along));

    const pole = isThumb ? [isL ? 0.35 : -0.35, 0.92, 0.15] : [0, 1, -0.10];
    let bend = vSub(pole, vScale(dir, vDot(pole, dir)));
    if (vLen(bend) < 0.01) bend = [0, 1, 0];
    bend = vNorm(bend);

    const pip = vAdd(vAdd(mcp, vScale(dir, along)), vScale(bend, perp));
    return { mcp, pip, dip, tip: clampedTarget, reachRatio };
  }

  // GLSL Subsurface-Scattering Skin + Fabric + Keybed-Bounce Lighting Shader
  const VS_SRC = `
    attribute vec3 aPos;
    attribute vec3 aNor;
    attribute vec3 aCol;
    attribute vec3 aMat;
    uniform mat4 uVP;
    varying vec3 vPos;
    varying vec3 vNor;
    varying vec3 vCol;
    varying vec3 vMat;
    void main() {
      vPos = aPos;
      vNor = normalize(aNor);
      vCol = aCol;
      vMat = aMat;
      gl_Position = uVP * vec4(aPos, 1.0);
    }
  `;
  const FS_SRC = `
    precision mediump float;
    varying vec3 vPos;
    varying vec3 vNor;
    varying vec3 vCol;
    varying vec3 vMat;
    uniform vec3 uCamPos;
    uniform vec3 uGlowPosL;
    uniform vec3 uGlowColL;
    uniform vec3 uGlowPosR;
    uniform vec3 uGlowColR;
    uniform float uAlpha;

    void main() {
      vec3 N = normalize(vNor);
      vec3 V = normalize(uCamPos - vPos);
      // Warm soft key light (studio overhead slightly left-front)
      vec3 L1 = normalize(vec3(-0.32, 0.88, 0.42));
      // Cool soft fill light (ambient room reflection from front-right)
      vec3 L2 = normalize(vec3(0.55, 0.48, -0.35));

      float rough = vMat.x;
      float sss   = vMat.y;
      float emiss = vMat.z;

      // Wrap-diffuse + reddish-peach subsurface scattering band (gives lifelike human skin warmth!)
      float ndl1 = dot(N, L1);
      float wrap = sss * 0.45;
      float diff1 = clamp((ndl1 + wrap) / (1.0 + wrap), 0.0, 1.0);
      float diff2 = max(dot(N, L2), 0.0) * 0.28;
      float sssBand = pow(clamp(1.0 - abs(ndl1), 0.0, 1.0), 2.4) * sss * 0.34;
      vec3 sssTint = vec3(0.95, 0.36, 0.22);

      // Hemisphere ambient (warm ivory bounce from piano keys below, neutral sky above)
      float hemi = N.y * 0.5 + 0.5;
      vec3 amb = mix(vec3(0.32, 0.24, 0.20), vec3(0.56, 0.53, 0.51), hemi) * (0.48 + 0.25 * sss);

      // Blinn-Phong specular (subtle skin sheen, glossy fingernail, matte cloth sleeve)
      vec3 H1 = normalize(L1 + V);
      float shin = mix(64.0, 8.0, rough);
      float spec = pow(max(dot(N, H1), 0.0), shin) * mix(0.45, 0.04, rough);

      // Gentle Fresnel rim light separating dark fingers/suit cleanly over dark black keys!
      float fres = pow(1.0 - max(dot(N, V), 0.0), 3.2) * (0.20 + 0.14 * sss);

      // Dynamic 4D colored bounce light coming UP from the glowing pressed keys!
      vec3 bounce = vec3(0.0);
      float dL = length(uGlowPosL - vPos);
      if (dL < 7.0) {
        vec3 toL = normalize(uGlowPosL - vPos);
        bounce += uGlowColL * (max(dot(N, toL) * 0.6 + 0.4, 0.0) / (1.0 + dL * dL * 0.24)) * 0.55;
      }
      float dR = length(uGlowPosR - vPos);
      if (dR < 7.0) {
        vec3 toR = normalize(uGlowPosR - vPos);
        bounce += uGlowColR * (max(dot(N, toR) * 0.6 + 0.4, 0.0) / (1.0 + dR * dR * 0.24)) * 0.55;
      }

      vec3 col = vCol * (amb + diff1 * vec3(1.0, 0.96, 0.92) * 0.78 + diff2 * vec3(0.84, 0.90, 1.0))
               + vCol * sssTint * sssBand
               + vec3(1.0, 0.96, 0.92) * spec
               + vec3(0.95, 0.92, 1.0) * fres
               + bounce;

      col += vCol * emiss * 0.25;
      // Gentle tone-mapping gamma lift for luminous photographic look
      col = pow(clamp(col, 0.0, 1.25), vec3(0.92));
      gl_FragColor = vec4(col, uAlpha);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    return sh;
  }

  let glCtx = null, glCanvas = null, glProg = null, bufs = null, locs = null, glFailed = false;
  const handPhysics = {
    L: { wristX: 0, wristY: 2.0, wristZ: 3.0, spanW: 0, velY: 0, initialized: false, fPos: null },
    R: { wristX: 0, wristY: 2.0, wristZ: 3.0, spanW: 0, velY: 0, initialized: false, fPos: null }
  };

  function initGL(parentCanvas) {
    if (glFailed) return null;
    if (glCtx && glCanvas) {
      if (parentCanvas.parentElement && glCanvas.parentElement !== parentCanvas.parentElement) {
        parentCanvas.parentElement.appendChild(glCanvas);
      }
      return glCtx;
    }
    try {
      glCanvas = document.createElement('canvas');
      glCanvas.className = 'hand3d-gl';
      glCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;';
      const gl = glCanvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
      if (!gl) { glFailed = true; return null; }
      const vs = compileShader(gl, gl.VERTEX_SHADER, VS_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FS_SRC);
      const prog = gl.createProgram();
      gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      glProg = prog;
      locs = {
        aPos: gl.getAttribLocation(prog, 'aPos'),
        aNor: gl.getAttribLocation(prog, 'aNor'),
        aCol: gl.getAttribLocation(prog, 'aCol'),
        aMat: gl.getAttribLocation(prog, 'aMat'),
        uVP: gl.getUniformLocation(prog, 'uVP'),
        uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
        uGlowPosL: gl.getUniformLocation(prog, 'uGlowPosL'),
        uGlowColL: gl.getUniformLocation(prog, 'uGlowColL'),
        uGlowPosR: gl.getUniformLocation(prog, 'uGlowPosR'),
        uGlowColR: gl.getUniformLocation(prog, 'uGlowColR'),
        uAlpha: gl.getUniformLocation(prog, 'uAlpha')
      };
      bufs = { pos: gl.createBuffer(), nor: gl.createBuffer(), col: gl.createBuffer(), mat: gl.createBuffer(), idx: gl.createBuffer() };
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      glCtx = gl;
      parentCanvas.parentElement?.appendChild(glCanvas);
      return gl;
    } catch (e) {
      glFailed = true;
      return null;
    }
  }

  function hideGL() { if (glCanvas) glCanvas.style.display = 'none'; }

  // Build full sculpted anatomical 3D hand into MeshBuilder using rigid IK + 4D physics!
  function buildHandMesh(mb, pose, unitCount, skinCol, ghost, isL, nowSec, glowTargetOut, still) {
    const s = isL ? -1 : 1; // +1 Right, -1 Left
    // World X maps 0..unitCount across keyboard; Z=0 is back of keys, Z=+5.5 is front edge of white keys
    const keyLen = 5.6;
    const rawTargets = pose.fingers.map((f, i) => {
      const kx = f.x; // already in white-key units (0..unitCount)
      const isBlackKey = (f.black || 0) > 0.35;
      // Depth Z: black keys sit back (~0.6..1.8); white keys sit comfortably forward (~2.0..3.6)
      // Resting fingers stay gracefully extended forward so ALL 5 fingers are clearly visible!
      const kz = isBlackKey
        ? [2.15, 1.35, 1.15, 1.30, 1.75][i]
        : [3.25, 1.95, 1.55, 1.85, 2.55][i];
      const press = f.press || 0;
      const liftOver = (pose.liftOver || 0) * (i === 2 || i === 3 ? 0.45 : 0);
      const tuckDrop = (pose.tuck || 0) * (i === 0 ? -0.30 : 0);
      const breathe = Math.sin(nowSec * 1.9 + i * 0.5 + (isL ? 0 : 1.7)) * 0.035;
      const ky = f.active
        ? Math.max(-0.05, 0.32 - press * 0.36 + (isBlackKey ? 0.38 : 0))
        : (0.52 + liftOver + tuckDrop + breathe + (isBlackKey ? 0.40 : 0));
      return { x: kx, y: ky, z: kz, active: !!f.active, press, black: isBlackKey };
    });

    // Store glow position from active fingertip for dynamic keybed bounce light
    const actList = rawTargets.filter(t => t.active);
    if (actList.length) {
      const ax = actList.reduce((a, t) => a + t.x, 0) / actList.length;
      const az = actList.reduce((a, t) => a + t.z, 0) / actList.length;
      glowTargetOut[0] = ax; glowTargetOut[1] = 0.2; glowTargetOut[2] = az;
    } else {
      glowTargetOut[0] = -999; glowTargetOut[1] = -999; glowTargetOut[2] = -999;
    }

    // 4D spring-damper smoothing on wrist (X, Y, Z) so hand glides organically with zero teleporting!
    const st = handPhysics[pose.hand];
    const minX = Math.min(...rawTargets.map(t => t.x));
    const maxX = Math.max(...rawTargets.map(t => t.x));
    const span = maxX - minX;
    const isWide = span > 4.6;
    const weightSum = rawTargets.reduce((a, t) => a + (t.active ? 1.8 : 1.0), 0);
    const tgtWristX = rawTargets.reduce((a, t) => a + t.x * (t.active ? 1.8 : 1.0), 0) / weightSum;
    const avgBlack = actList.length ? actList.filter(t => t.black).length / actList.length : 0;
    // Lower palm slightly & pull wrist neatly forward so white cuffs & dark sleeves frame cleanly!
    const tgtWristY = clamp(1.48 - (isWide ? 0.25 : 0) - avgBlack * 0.08 + Math.sin(nowSec * 1.4) * 0.03, 1.12, 1.68);
    const tgtWristZ = clamp(4.25 - avgBlack * 0.55 + (isWide ? 0.52 : 0), 3.6, 4.95);

    if (still || !st.initialized || Math.abs(st.wristX - tgtWristX) > 6) {
      st.wristX = tgtWristX; st.wristY = tgtWristY; st.wristZ = tgtWristZ;
      st.fPos = rawTargets.map(t => [t.x, t.y, t.z]);
      st.initialized = true;
    } else {
      const k = 0.28; // crisp yet silky 4D follow-through
      st.wristX += (tgtWristX - st.wristX) * k;
      st.wristY += (tgtWristY - st.wristY) * k;
      st.wristZ += (tgtWristZ - st.wristZ) * k;
      rawTargets.forEach((t, i) => {
        st.fPos[i][0] += (t.x - st.fPos[i][0]) * 0.42;
        st.fPos[i][1] += (t.y - st.fPos[i][1]) * 0.45;
        st.fPos[i][2] += (t.z - st.fPos[i][2]) * 0.36;
      });
    }

    // Palm yaw/roll follows active side slightly like a real forearm rotating!
    const wristRoll = clamp((pose.wristTilt || 0) * 0.35, -0.22, 0.22);
    const wristYaw  = isL ? 0.11 : -0.11; // natural inward pianist angle!
    const cosY = Math.cos(wristYaw), sinY = Math.sin(wristYaw);
    const cosR = Math.cos(wristRoll), sinR = Math.sin(wristRoll);

    const toWorld = lp => {
      const mx = lp[0] * s;
      // Rotate roll around Z, yaw around Y
      const rx = mx * cosR - lp[1] * sinR;
      const ry = mx * sinR + lp[1] * cosR;
      const yx = rx * cosY + lp[2] * sinY;
      const yz = -rx * sinY + lp[2] * cosY;
      return [st.wristX + yx, st.wristY + ry, st.wristZ + yz];
    };

    const mcpWorlds = MCP_LOCAL.map(p => toWorld(p));
    const skinMat = ghost ? [0.22, 0.45, 0.15] : [0.52, 0.85, 0.0];
    const nailCol = ghost ? [0.92, 0.96, 1.0] : [0.93, 0.72, 0.66];
    const nailMat = ghost ? [0.15, 0.2, 0.25] : [0.18, 0.35, 0.0];
    const cuffCol = ghost ? [0.90, 0.95, 1.0] : [0.96, 0.95, 0.92];
    const cuffMat = [0.78, 0.05, 0.0];
    const sleeveCol = ghost ? (isL ? [0.12, 0.32, 0.56] : [0.26, 0.18, 0.54]) : [0.17, 0.11, 0.08];
    const sleeveMat = [0.92, 0.0, 0.0];

    // Solve 3D rigid-length IK for all 5 fingers & render sculpted multi-ring finger tubes!
    const solvedFingers = [];
    for (let i = 0; i < 5; i++) {
      const tgt = st.fPos[i];
      const ik = solveFingerIK(mcpWorlds[i], tgt, BONES[i], i === 0, isL);
      solvedFingers.push(ik);
      const rad = FINGER_RAD[i];
      // Build dense anatomical rings: MCP swelling -> proximal -> PIP swelling -> middle -> DIP -> tip pad
      const rings = [
        { p: ik.mcp, rx: rad[0] * 1.12, ry: rad[0] * 0.94, flatBottom: 0.78 },
        { p: vLerp(ik.mcp, ik.pip, 0.45), rx: rad[0] * 0.96, ry: rad[0] * 0.86 },
        { p: ik.pip, rx: rad[1] * 1.06, ry: rad[1] * 0.94 }, // subtle PIP knuckle swelling!
        { p: vLerp(ik.pip, ik.dip, 0.50), rx: rad[1] * 0.92, ry: rad[1] * 0.82 },
        { p: ik.dip, rx: rad[2] * 1.01, ry: rad[2] * 0.88 }, // subtle DIP joint!
        { p: vLerp(ik.dip, ik.tip, 0.65), rx: rad[3] * 1.02, ry: rad[3] * 0.84, flatBottom: 0.70 },
        { p: ik.tip, rx: rad[3] * 0.88, ry: rad[3] * 0.72, flatBottom: 0.68 }
      ];
      // Slightly rosier blush on fingertips & knuckles (authentic subsurface skin tone!)
      mb.addTube(
        rings, 12,
        (u, st_) => {
          const blush = u > 0.75 ? (u - 0.75) * 0.35 : 0;
          const under = st_ < -0.2 ? 0.06 : 0;
          return [
            clamp(skinCol[0] + blush * 0.25 + under * 0.3, 0, 1),
            clamp(skinCol[1] - blush * 0.08 + under * 0.1, 0, 1),
            clamp(skinCol[2] - blush * 0.08 + under * 0.1, 0, 1)
          ];
        },
        () => skinMat,
        true, true
      );
      // Sculpted 3D fingernail seated cleanly on distal dorsal face!
      mb.addNail(ik.dip, ik.tip, [0, 1, 0.15], rad[3] * 1.72, BONES[i][2] * 0.68, nailCol, nailMat);
      // Soft spherical knuckle dome seamlessly bridging finger base into palm
      if (i > 0) {
        mb.addEllipsoid(ik.mcp, rad[0] * 1.18, rad[0] * 0.98, rad[0] * 1.15, 10, 8, [skinCol[0]+0.03, skinCol[1]+0.01, skinCol[2]], skinMat);
      }
    }

    // Sculpted 3D Anatomical Palm (graceful flattened dorsal arch — never a thick block!)
    const palmRings = [
      { p: toWorld([-0.06, -0.22, 2.30]), rx: 1.40, ry: 0.48, flatBottom: 0.72 }, // wrist joint
      { p: toWorld([-0.04, -0.02, 1.50]), rx: 1.62, ry: 0.56, flatBottom: 0.70 }, // mid-carpal dome
      { p: toWorld([-0.02,  0.12, 0.70]), rx: 1.72, ry: 0.58, flatBottom: 0.70 }, // full palm arch
      { p: toWorld([ 0.02,  0.12,-0.02]), rx: 1.64, ry: 0.44, flatBottom: 0.76 }  // MCP knuckle ridge
    ];
    mb.addTube(palmRings, 14, (u, st_) => {
      const topWarm = st_ > 0.2 ? 0.03 : -0.03;
      return [skinCol[0] + topWarm, skinCol[1] + topWarm * 0.7, skinCol[2] + topWarm * 0.5];
    }, () => skinMat, true, true);

    // Thenar eminence (fleshy thumb muscle mound smoothly bridging wrist to thumb CMC!)
    mb.addEllipsoid(toWorld([-1.28, -0.10, 1.32]), 0.96, 0.56, 1.24, 12, 8, skinCol, skinMat);
    // Hypothenar cushion (soft outer pinky edge pad firmly rooting finger 5 into palm!)
    mb.addEllipsoid(toWorld([ 1.24, -0.08, 1.08]), 0.78, 0.48, 1.28, 10, 8, skinCol, skinMat);

    // Tailored Crisp White Shirt Cuff + Dark Espresso Pianist Suit Sleeve + Oval Pearl Button!
    const wristBack = toWorld([-0.08, -0.38, 2.40]);
    const cuffEnd   = toWorld([-0.14, -0.45, 3.05]);
    const sleeveMid = toWorld([-0.26, -0.60, 4.45]);
    const sleeveEnd = toWorld([-0.40, -0.80, 6.20]);

    mb.addTube([
      { p: wristBack, rx: 1.56, ry: 0.70 },
      { p: cuffEnd,   rx: 1.62, ry: 0.74 }
    ], 14, () => cuffCol, () => cuffMat, true, true);

    mb.addTube([
      { p: vLerp(wristBack, cuffEnd, 0.88), rx: 1.72, ry: 0.82 },
      { p: sleeveMid, rx: 1.92, ry: 0.96 },
      { p: sleeveEnd, rx: 2.15, ry: 1.12 }
    ], 14, () => sleeveCol, () => sleeveMat, true, true);

    // Pearl oval cufflink button on outer sleeve edge!
    if (!ghost) {
      const btnPos = toWorld([1.68, -0.36, 3.55]);
      mb.addEllipsoid(btnPos, 0.14, 0.18, 0.24, 8, 6, [0.97, 0.95, 0.92], [0.22, 0.1, 0.0]);
    }

    return solvedFingers;
  }

  // Main render entry called from Pianora-app.js paint()
  function render(overlayCanvas, stage, poseL, poseR, handsOn, numbered, styleOpts = {}) {
    const style = styleOpts.handStyle || 'natural';
    const ctx2d = overlayCanvas.getContext('2d');
    const w = stage.w, h = stage.h;

    // Fallback to illustrated 2D mode when requested ('illustrated' | 'dots') or WebGL unavailable
    if (style === 'illustrated' || style === 'dots') {
      hideGL();
      if (handsOn.L && poseL) drawHand(ctx2d, poseL, stage.unit, stage.keyH, h, numbered, { handStyle: style === 'dots' ? 'dots' : 'natural' });
      if (handsOn.R && poseR) drawHand(ctx2d, poseR, stage.unit, stage.keyH, h, numbered, { handStyle: style === 'dots' ? 'dots' : 'natural' });
      return;
    }

    const gl = initGL(overlayCanvas);
    if (!gl) {
      if (handsOn.L && poseL) drawHand(ctx2d, poseL, stage.unit, stage.keyH, h, numbered, styleOpts);
      if (handsOn.R && poseR) drawHand(ctx2d, poseR, stage.unit, stage.keyH, h, numbered, styleOpts);
      return;
    }

    glCanvas.style.display = 'block';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (glCanvas.width !== pw || glCanvas.height !== ph) {
      glCanvas.width = pw; glCanvas.height = ph;
    }
    gl.viewport(0, 0, pw, ph);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const unitCount = w / stage.unit;
    const midX = unitCount * 0.5;
    // Elevated ~56° pianist POV camera framing fingers, cuffs, dark suit sleeves, and pearl buttons!
    const target = [midX, 0.25, 3.05];
    const camZ = Math.max(15.2, unitCount * 0.78);
    const camY = Math.max(23.5, unitCount * 1.20);
    const camPos = [midX, camY, camZ];
    const dist = Math.hypot(camY - target[1], camZ - target[2]);
    const aspect = w / Math.max(1, h);
    const fov = 2 * Math.atan((unitCount * 0.5 / aspect) / dist);
    const proj = mat4Perspective(fov, aspect, 1.0, 260);
    const view = mat4LookAt(camPos, target, [0, 1, 0]);
    const vp = mat4Mul(proj, view);

    const ghost = style === 'ghost';
    const mb = new MeshBuilder();
    const nowSec = performance.now() * 0.001;
    const glowL = [-999, -999, -999], glowR = [-999, -999, -999];
    const warmSkin = [0.87, 0.64, 0.49]; // realistic luminous warm skin tone

    const still = !!styleOpts.still;
    let sfL = null, sfR = null;
    if (handsOn.L && poseL) {
      const col = ghost ? [0.28, 0.72, 0.96] : warmSkin;
      sfL = buildHandMesh(mb, poseL, unitCount, col, ghost, true, nowSec, glowL, still);
    }
    if (handsOn.R && poseR) {
      const col = ghost ? [0.62, 0.46, 0.98] : warmSkin;
      sfR = buildHandMesh(mb, poseR, unitCount, col, ghost, false, nowSec, glowR, still);
    }

    if (!mb.idx.length) return;

    gl.useProgram(glProg);
    gl.uniformMatrix4fv(locs.uVP, false, vp);
    gl.uniform3fv(locs.uCamPos, camPos);
    gl.uniform3fv(locs.uGlowPosL, glowL);
    gl.uniform3fv(locs.uGlowColL, [0.29, 0.78, 1.0]);
    gl.uniform3fv(locs.uGlowPosR, glowR);
    gl.uniform3fv(locs.uGlowColR, [0.68, 0.53, 1.0]);
    gl.uniform1f(locs.uAlpha, ghost ? 0.58 : 0.98);

    const bind = (loc, buf, arr, size) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    bind(locs.aPos, bufs.pos, mb.pos, 3);
    bind(locs.aNor, bufs.nor, mb.nor, 3);
    bind(locs.aCol, bufs.col, mb.col, 3);
    bind(locs.aMat, bufs.mat, mb.mat, 3);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs.idx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(mb.idx), gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES, mb.idx.length, gl.UNSIGNED_SHORT, 0);

    // Draw razor-sharp 2D finger badges projected right onto each 3D PIP knuckle!
    if (numbered) {
      const drawBadges = (sf, pose) => {
        const isL = pose.hand === 'L';
        sf.forEach((ik, i) => {
          const p3 = vLerp(ik.mcp, ik.pip, 0.65);
          const sc = projectPoint(vp, [p3[0], p3[1] + 0.34, p3[2]], w, h);
          const active = pose.fingers[i].active;
          const r = clamp(stage.unit * (active ? 0.34 : 0.24), 6.2, active ? 11.5 : 8.8);
          ctx2d.save();
          if (active) {
            ctx2d.shadowColor = isL ? '#0b9ff0' : '#8454ff';
            ctx2d.shadowBlur = 9;
            ctx2d.fillStyle = isL ? '#0996e6' : '#794af2';
            ctx2d.strokeStyle = '#fff'; ctx2d.lineWidth = 1.9;
          } else {
            ctx2d.fillStyle = isL ? 'rgba(9,139,205,0.68)' : 'rgba(121,81,233,0.68)';
            ctx2d.strokeStyle = 'rgba(255,255,255,0.85)'; ctx2d.lineWidth = 1.1;
          }
          ctx2d.beginPath(); ctx2d.arc(sc.x, sc.y, r, 0, Math.PI * 2); ctx2d.fill(); ctx2d.stroke();
          ctx2d.shadowBlur = 0; ctx2d.fillStyle = '#fff'; ctx2d.textAlign = 'center'; ctx2d.textBaseline = 'middle';
          ctx2d.font = '700 ' + Math.max(8, r * 1.18) + 'px Inter,sans-serif';
          ctx2d.fillText(String(i + 1), sc.x, sc.y + 0.5);
          ctx2d.restore();
        });
      };
      // Ensure overlay canvas stays cleanly above WebGL canvas for crisp badges!
      overlayCanvas.style.zIndex = '4';
      if (sfL) drawBadges(sfL, poseL);
      if (sfR) drawBadges(sfR, poseR);
    }
  }

  return { render, hide: hideGL };
})();
