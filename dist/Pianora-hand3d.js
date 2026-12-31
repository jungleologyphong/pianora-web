'use strict';
// The hand is posed in keyboard space, independent of playback frame rate.
const PianoraHand3D = (() => {
  // World units are white key widths. X runs along the keys, Y points up,
  // Z towards the pianist. An orthographic view keeps every key centre fixed.
  function keyboardView({w, h, unit, keyH}, cameraAngle = 'artist') {
    const tilt = cameraAngle === 'top' ? 0.04 : cameraAngle === 'side' ? 0.36 : 0.16;
    const scale = Math.min(unit * .96, keyH / 6.15);
    const offset = (keyH - 6.15 * scale) * .45 + .24 * scale;
    return new Float32Array([
      2 * unit / w, 0, 0, 0,
      0, tilt * 2 * scale / h, -1 / 32, 0,
      0, -2 * scale / h, -tilt / 32, 0,
      -1, 1 - 2 * offset / h, 0, 1
    ]);
  }
  function projectPoint(vp, p, w, h) {
    return { x: vp[0] * p[0] * w / 2, y: (1 - vp[13] - vp[5]*p[1] - vp[9]*p[2]) * h / 2 };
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

  class MeshBuilder {
    constructor() {
      this.pos = []; this.nor = []; this.col = []; this.mat = []; this.idx = [];
    }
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
  }

  // Lengths end at the centre of the fingertip pad. For the thumb the
  // first link starts at the carpometacarpal joint inside the palm.
  const BONES = [
    [1.76, 1.14, .81], [1.68, 1.04, .66], [1.83, 1.13, .70],
    [1.72, 1.06, .65], [1.38, .88, .56]
  ];
  const ROOT = [
    [-.87, -.30, 2.03], [-1.25, .08, -.06], [-.39, .16, -.20],
    [.45, .10, -.04], [1.22, -.06, .18]
  ];
  const RADII = [.39, .33, .34, .316, .283];
  // Couple the two flexion angles. The length of their resultant decreases
  // monotonically over this range, so one scalar solve determines the pose.
  // Rotating all three rigid links together avoids a reversed last joint.
  function articulate(root, target, digit, side) {
    const [a,b,c] = BONES[digit];
    const delta = vSub(target, root);
    const distance = vLen(delta);
    const axis = vNorm(delta);
    const pole = digit ? [0,1,0] : [-side,.64,0];
    const bend = vNorm(vSub(pole, vScale(axis, vDot(axis,pole))));
    const coupling = digit ? 1.55 : 1.38;
    let low = 0, high = digit ? 1.42 : 1.12;
    let x, y, angle;
    for (let j=0; j<16; j++) {
      angle = (low+high)/2;
      x = a + b*Math.cos(angle) + c*Math.cos(angle*coupling);
      y = b*Math.sin(angle) + c*Math.sin(angle*coupling);
      if (x*x+y*y > distance*distance) low = angle;
      else high = angle;
    }
    const slope = Math.atan2(y,x);
    function link(p, len, theta) {
      return vAdd(p,vAdd(vScale(axis,len*Math.cos(theta)),vScale(bend,len*Math.sin(theta))));
    }
    const pip = link(root,a,slope);
    const dip = link(pip,b,slope-angle);
    const tip = link(dip,c,slope-angle*coupling);
    return {mcp:root, pip, dip, tip};
  }

  // Move resting digits with the wrist while keeping playing digits over
  // their keys. Work from the little finger inwards so the thumb has room.
  function placeHand(pose, shift) {
    const side = pose.hand === 'L' ? -1 : 1;
    const xs = pose.fingers.map(f=>f.x*side - pose.center*side);
    for (let i=0; i<5; i++) {
      shift = Math.min(shift, xs[i]-fingerLimits[i][0]+(1-pose.fingers[i].pin));
    }
    for (let i=4; i>=0; i--) {
      const room = i===4 ? shift : Math.max(0,xs[i+1]-xs[i]-.62);
      xs[i]+=Math.min(room,shift*(1-pose.fingers[i].pin));
    }
    return {pose,side,center:pose.center*side+shift,xs:xs.map(x=>x-shift)};
  }

  function solveHand({pose,side,center,xs}, stagger) {
    const spread = clamp((xs[4]-xs[0]-4.2)/2.8,0,1);
    const depth = pose.handDepth;
    const pressure = Math.max(...pose.fingers.map(f=>f.press));
    const height = 1.52 - .22*spread + .19*depth - .07*pressure + .18*pose.liftOver;
    const z = Math.max(3.18,4.68 - depth*(.98+.5*spread) + .10*spread - side*stagger);
    const roll = -pose.wristTilt * .36;
    const world = (x,y,d) => [side*(center+x),height+y+roll*x,z+d];
    const fingers = ROOT.map(([x,y,d],i) => {
      const f = pose.fingers[i];
      const root = world(x,y,d);
      const lift = .22*f.lift + ((i===2 || i===3) ? pose.liftOver*.26 : 0)
        - (i===0 ? .24*pose.tuck : 0);
      const padY = RADII[i] + .40*f.black + lift*(1-f.press) + .36 - .44*f.press;
      const dx = xs[i]-x, dy = padY-root[1];
      const length = BONES[i].reduce((sum,n)=>sum+n);
      const gap = Math.min(i ? xs[i]-xs[i-1] : 1,i<4 ? xs[i+1]-xs[i] : 1);
      const curl = clamp((.76-gap)/.26,0,1);
      const extension = i===0 ? .974 + .014*f.press
        : .916 - .078*curl*(1-f.black) - .018*f.press;
      const stretch = clamp(Math.abs(dx)/1.8,0,1);
      const reach = length * mix(extension,.986,spread*stretch);
      // Curl resting fingers away from the back edge when the thumb is on black.
      const minZ = i===0 ? .80 : .56;
      const forward = Math.min(root[2]-minZ, Math.sqrt(Math.max(.45,reach*reach-dx*dx-dy*dy)));
      return articulate(root, [side*(center+xs[i]),padY,root[2]-forward], i, side);
    });
    return {fingers,world,side,pose};
  }

  function solveHands(left,right) {
    const gap = left && right ? right.center-left.center : Infinity;
    const thumbGap = left && right ? right.fingers[0].x-left.fingers[0].x : Infinity;
    const shift = clamp(Math.max((5.68-gap)/2,.84-thumbGap),0,.92);
    const l = left && placeHand(left,shift), r = right && placeHand(right,shift);
    // For unisons or neighbouring thumbs, use different depths on the key.
    const space = l && r ? l.center+l.xs[0]+r.center+r.xs[0] : Infinity;
    const stagger = .66 * ease(clamp((1.02-space)/.54,0,1));
    return [l && solveHand(l,stagger),r && solveHand(r,stagger)];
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

    uniform vec3 uGlowPosL;
    uniform vec3 uGlowColL;
    uniform vec3 uGlowPosR;
    uniform vec3 uGlowColR;
    uniform float uAlpha;

    void main() {
      vec3 N = normalize(vNor);
      vec3 V = normalize(vec3(0.0, 1.0, 0.16));
      // Warm soft key light (studio overhead slightly left-front)
      vec3 L1 = normalize(vec3(-0.50, 0.86, 0.25));
      // Cool soft fill light (ambient room reflection from front-right)
      vec3 L2 = normalize(vec3(0.42, 0.38, -0.62));

      float rough = vMat.x;
      float sss   = vMat.y;
      float emiss = vMat.z;

      // Wrap-diffuse + reddish-peach subsurface scattering band (gives lifelike human skin warmth!)
      float ndl1 = dot(N, L1);
      float wrap = sss * 0.45;
      float diff1 = clamp((ndl1 + wrap) / (1.0 + wrap), 0.0, 1.0);
      float diff2 = max(dot(N, L2), 0.0) * 0.28;
      float sssBand = pow(clamp(1.0 - abs(ndl1), 0.0, 1.0), 2.4) * sss * 0.23;
      vec3 sssTint = vec3(0.95, 0.36, 0.22);

      // Hemisphere ambient (warm ivory bounce from piano keys below, neutral sky above)
      float hemi = N.y * 0.5 + 0.5;
      vec3 amb = mix(vec3(0.32, 0.24, 0.20), vec3(0.56, 0.53, 0.51), hemi) * (0.48 + 0.25 * sss);

      // Blinn-Phong specular (subtle skin sheen, glossy fingernail, matte cloth sleeve)
      vec3 H1 = normalize(L1 + V);
      float shin = mix(64.0, 8.0, rough);
      float spec = pow(max(dot(N, H1), 0.0), shin) * mix(0.23, 0.015, rough);

      // Gentle Fresnel rim light separating dark fingers/suit cleanly over dark black keys!
      float fres = pow(1.0 - max(dot(N, V), 0.0), 3.2) * (0.04 + 0.045 * sss);

      // Dynamic 4D colored bounce light coming UP from the glowing pressed keys!
      vec3 bounce = vec3(0.0);
      float dL = length(uGlowPosL - vPos);
      if (dL < 7.0) {
        vec3 toL = normalize(uGlowPosL - vPos);
        bounce += uGlowColL * (max(dot(N, toL) * 0.6 + 0.4, 0.0) / (1.0 + dL * dL * 0.24)) * 0.28;
      }
      float dR = length(uGlowPosR - vPos);
      if (dR < 7.0) {
        vec3 toR = normalize(uGlowPosR - vPos);
        bounce += uGlowColR * (max(dot(N, toR) * 0.6 + 0.4, 0.0) / (1.0 + dR * dR * 0.24)) * 0.28;
      }

      vec3 col = vCol * (amb + diff1 * vec3(1.0, 0.96, 0.92) * 0.64 + diff2 * vec3(0.84, 0.90, 1.0))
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
        uGlowPosL: gl.getUniformLocation(prog, 'uGlowPosL'),
        uGlowColL: gl.getUniformLocation(prog, 'uGlowColL'),
        uGlowPosR: gl.getUniformLocation(prog, 'uGlowPosR'),
        uGlowColR: gl.getUniformLocation(prog, 'uGlowColR'),
        uAlpha: gl.getUniformLocation(prog, 'uAlpha')
      };
      bufs = { pos: gl.createBuffer(), nor: gl.createBuffer(), col: gl.createBuffer(), mat: gl.createBuffer(), idx: gl.createBuffer() };
      gl.enable(gl.DEPTH_TEST);

      glCtx = gl;
      parentCanvas.parentElement?.appendChild(glCanvas);
      return gl;
    } catch (e) {
      glFailed = true;
      return null;
    }
  }

  function hideGL() { if (glCanvas) glCanvas.style.display = 'none'; }

  const skinMat = [.78,.62,0], nailMat = [.46,.34,0];
  const segments = 20;
  const half = segments/2;
  const tint = (rgb,gain,red=0) => [rgb[0]*gain+red,rgb[1]*gain,rgb[2]*gain];

  function join(mb,a,b,closed=true,cut=0) {
    for(let j=0; j<a.length-(closed?0:1); j++) {
      if(j<cut || j>=a.length-cut) continue;
      const k=(j+1)%a.length;
      mb.idx.push(a[j],b[j],a[k],a[k],b[j],b[k]);
    }
  }

  // Derive the surface normal from both tangents. This includes longitudinal
  // changes in thickness at joints and the curvature of the fingertip.
  function loft(mb,rows,palm=false) {
    const ids = rows.map((row,i)=>row.map(({p,n,col},j)=>{
      const along = vSub(rows[Math.min(rows.length-1,i+1)][j].p,rows[Math.max(0,i-1)][j].p);
      const around = vSub(row[(j+1)%row.length].p,row[(j+row.length-1)%row.length].p);
      let normal = vNorm(vCross(along,around));
      if (vDot(normal,n)<0) normal=vScale(normal,-1);
      if (i===0 || vLen(normal)<.01) normal=n;
      return mb.vert(p,normal,col,skinMat);
    }));
    for(let i=1;i<rows.length;i++) join(mb,ids[i-1],ids[i],true,palm && i>=2 && i<=5 ? 3 : 0);
    return ids;
  }

  function fingerMesh(mb,hand,i,skin,ghost) {
    const {mcp,pip,dip,tip}=hand.fingers[i], side=hand.side;
    const r=RADII[i];
    const d1=vNorm(vSub(pip,mcp)), d2=vNorm(vSub(dip,pip)), d3=vNorm(vSub(tip,dip));
    // Transport the transverse axis along the finger, including when its
    // last phalanx points straight down. The thumbnail faces inward.
    const axis=vNorm(vCross(i ? d1 : vSub(tip,mcp),[0,1,0]));
    const rings=[];
    function ring(p,dir,width,thickness,shade=1,cap=0) {
      const up=vNorm(vCross(axis,dir));
      const across=vScale(vNorm(vCross(dir,up)),side);
      const twist=i===0 ? -.68 : 0;
      const at = (angle,offset=0) => {
        const x=-Math.cos(angle), y=Math.sin(angle);
        const n=vAdd(vScale(across,x),vScale(up,y));
        const radial=vAdd(vScale(across,x*width*r),vScale(up,y*thickness*r));
        return {p:vAdd(vAdd(p,radial),vScale(n,offset)),n,
          col:tint(skin,shade*(.97+.03*y),cap*.035)};
      };
      rings.push({points:Array.from({length:segments},(_,j)=>at(j*Math.PI/half)),at,twist});
    }
    const mid=(a,b)=>vNorm(vAdd(a,b));
    if (i) {
      // The four root loops are also the forward boundary of the palm.
      // Share a point with each neighbour at the bottom of the web.
      const left = i===1 ? -1.67 : (ROOT[i][0]+ROOT[i-1][0])/2;
      const right = i===4 ? 1.59 : (ROOT[i][0]+ROOT[i+1][0])/2;
      const points=Array.from({length:segments},(_,j)=>{
        const angle=j*Math.PI/half, x=-Math.cos(angle), y=Math.sin(angle);
        const edge=x<0?left:right;
        const flare=i===4 ? clamp(side*d1[0],0,1) : 0;
        const u=Math.abs(x);
        const neighbour=ROOT[i+Math.sign(x)];
        const shared=(i>1 && x<0) || (i<4 && x>0);
        const [,h,z]=ROOT[i];
        const p=hand.world(mix(ROOT[i][0],edge,u)+(x>0 ? flare*.17*u : 0),
          h+(shared ? (neighbour[1]-h)*.5*u*u : 0)+y*r*1.22,
          z+(shared ? ((neighbour[2]-z)*.5+.20)*u*u : flare*.52*u*u));
        const n=vNorm([side*x*(shared?.26:1),y+(shared && j<=half?.48:0),0]);
        return {p,n,col:tint(skin,shared ? 1-.15*u**4 : 1)};
      });
      rings.push({points});
      ring(vLerp(mcp,pip,.32),d1,1.16,1.12,.98);
      ring(vLerp(mcp,pip,.68),d1,1.05,1.01);
      ring(vLerp(mcp,pip,.88),mid(d1,mid(d1,d2)),1.09,1.05,.985);
    }
    // A narrow, shallow fold over each knuckle follows the bending plane.
    const hinge=mid(d1,d2);
    const width=i ? 1.10 : 1.18;
    if (i) ring(vAdd(pip,vScale(hinge,-.065)),vNorm(vLerp(hinge,d1,.17)),width,1.057,.97);
    ring(pip,hinge,width,1.05,.92);
    ring(vAdd(pip,vScale(hinge,.065)),vNorm(vLerp(hinge,d2,.17)),width,1.057,.98);
    ring(vLerp(pip,dip,.15),mid(d2,mid(d1,d2)),1.04,1,.99);
    ring(vLerp(pip,dip,.48),d2,.97,.94);
    ring(vLerp(pip,dip,.86),mid(d2,mid(d2,d3)),.95,.93,.97);
    ring(dip,mid(d2,d3),.97,.94,.94);
    const nailStart=rings.length;
    ring(vLerp(dip,tip,.22),d3,.94,.89,.98);
    ring(vLerp(dip,tip,.48),d3,.91,.86,.99);
    ring(vLerp(dip,tip,.77),d3,.90,.86,.985);
    ring(tip,d3,.89,.84,.97,1);
    for(const a of [.36,.74,1.09,1.40,Math.PI/2]){
      ring(vAdd(tip,vScale(d3,.86*r*Math.sin(a))),d3,.89*Math.cos(a),.84*Math.cos(a),.96,1);
    }
    const ids=loft(mb,rings.map(rg=>rg.points));
    // Follow the same rings as the pad so the nail cannot float or turn
    // upside down when the player curls a finger.
    let prev;
    [.42,.69,.74,.72,.64,.45].forEach((width,k)=>{
      const rg=rings[nailStart+k];
      const row=Array.from({length:9},(_,j)=>{
        const u=(j-4)/4;
        const {p,n}=rg.at(Math.PI/2+rg.twist+width*u, .008+.014*(1-u*u));
        const col=ghost ? [.85,.88,1] : k===5 ? [.98,.85,.78] : tint([.96,.70,.62],1-u*u*.08);
        return mb.vert(p,n,col,nailMat);
      });
      if(prev) join(mb,prev,row,false);
      prev=row;
    });
    return ids[0];
  }

  function palmMesh(mb,hand,roots,thumb,skin) {
    const {world,side}=hand;
    const boundary=[];
    // Stitch the dorsal and palmar halves of all four root loops into
    // one perimeter. Adjacent fingers meet at their shared web point.
    for (const loop of roots) boundary.push(...loop.slice(0,half));
    for (const loop of roots.slice().reverse()) boundary.push(...loop.slice(half));
    const rows=[boundary.map(id=>({
      p:mb.pos.slice(3*id,3*id+3),n:mb.nor.slice(3*id,3*id+3),col:mb.col.slice(3*id,3*id+3)
    }))];
    const start=world(0,0,0);
    // Depth, half-width, half-thickness, lateral offset, height, ridge relief.
    for (const [z,w,h,dx,y,relief] of [
      [.48,1.67,.52,0,.09,.57],[.87,1.72,.59,0,.06,.24],
      [1.36,1.73,.64,0,.01,.12],[1.95,1.68,.65,.02,-.06,.06],
      [2.52,1.54,.62,.07,-.15,0],[3.06,1.36,.60,.14,-.21,0],
      [3.56,1.28,.61,.21,-.26,0],[4.16,1.30,.65,.30,-.30,0]
    ]) {
      rows.push(rows[0].map(({p},j)=>{
        const u=j/(4*half);
        const x=u<=1 ? u*2-1 : 3-u*2;
        const sy=u<=1 ? 1 : -1;
        const crown=Math.sqrt(Math.max(0,1-x**4));
        const ridge = Math.cos(Math.PI*2*j/half);
        const tendon = sy>0 ? -.046*ridge*crown*Math.max(0,1-z/2.8) : 0;
        const target=world(dx+x*w,y+sy*h*crown+tendon,z);
        const pt=[mix(target[0],p[0],relief),mix(target[1],p[1]+sy*.07,relief),target[2]+(p[2]-start[2])*relief];
        return {p:pt,n:[side*x,sy*crown,0],col:tint(skin,1-.035*Math.abs(x))};
      }));
    }
    // The opening occupies six columns and four rows on the radial
    // side of the palm. Wrap its 20 edges onto the first thumb loop.
    const ids=loft(mb,rows,true);
    const rim=[];
    const edge=(row,j)=>rim.push(ids[row][(j+boundary.length)%boundary.length]);
    for(let j=0;j<3;j++)edge(5,j);
    for(let k=5;k>1;k--)edge(k,3);
    for(let j=3;j>-3;j--)edge(1,j);
    for(let k=1;k<5;k++)edge(k,-3);
    for(let j=-3;j<0;j++)edge(5,j);
    const xyz=(array,id)=>array.slice(3*id,3*id+3);
    let prev=rim;
    for(const u of [.25,.50,.75]){
      const row=rim.map((id,j)=>{
        const a=xyz(mb.pos,id),b=xyz(mb.pos,thumb[j]);
        const na=xyz(mb.nor,id),nb=xyz(mb.nor,thumb[j]);
        const web = Math.max(0,-Math.cos(j*Math.PI/half));
        const n=vNorm(vLerp(na,nb,u));
        const p=vAdd(vLerp(a,b,u),vScale(n,.15*(1-web)*4*u*(1-u)));
        p[2]+=.28*web*4*u*(1-u);
        return mb.vert(p,n,skin,skinMat);
      });
      join(mb,prev,row);
      prev=row;
    }
    join(mb,prev,thumb);
  }

  function buildHandMesh(mb,hand,skin,ghost,glow) {
    const {world,side,pose,fingers}=hand;
    const active=fingers.filter((_,i)=>pose.fingers[i].active);
    if(active.length) {
      const mean=vScale(active.reduce((a,f)=>vAdd(a,f.tip),[0,0,0]),1/active.length);
      glow[0]=mean[0];glow[1]=0;glow[2]=mean[2];
    }
    const roots=fingers.map((_,i)=>fingerMesh(mb,hand,i,skin,ghost));
    palmMesh(mb,hand,roots.slice(1),roots[0],skin);
    const sleeve=ghost ? (side<0 ? [.12,.32,.56] : [.26,.18,.54]) : [.16,.105,.085];
    const cloth=()=>[.92,0,0];
    mb.addTube([
      {p:world(.25,-.27,3.72),rx:1.46,ry:.76},
      {p:world(.38,-.33,4.30),rx:1.52,ry:.80}
    ],20,()=>[.96,.95,.93],cloth);
    mb.addTube([
      {p:world(.35,-.34,4.23),rx:1.67,ry:.9},
      {p:world(.70,-.45,6.3),rx:1.79,ry:1},
      {p:world(2.4,-.9,18),rx:2.12,ry:1.22}
    ],20,()=>sleeve,cloth);
  }

  // Main render entry called from Pianora-app.js paint()
  function render(overlayCanvas, stage, poseL, poseR, handsOn, numbered, styleOpts = {}) {
    const style = styleOpts.handStyle || 'natural';
    const ctx2d = overlayCanvas.getContext('2d');
    const w = stage.w, h = stage.h;

    const [left,right] = solveHands(handsOn.L && poseL,handsOn.R && poseR);
    const hands = [left,right].filter(Boolean);
    function drawCues() {
      for (const hand of hands) {
        for (const note of hand.pose.cues) {
          const x=note.x*stage.unit, y=stage.keyH*.14;
          const r=clamp(stage.unit*.31,5,11);
          ctx2d.save();
          ctx2d.fillStyle=hand.side<0?'#0996e6':'#794af2';
          ctx2d.strokeStyle='#fff';
          ctx2d.lineWidth=1.5;
          ctx2d.beginPath();ctx2d.arc(x,y,r,0,2*Math.PI);ctx2d.fill();ctx2d.stroke();
          if (numbered || style==='dots') {
            ctx2d.fillStyle='#fff';
            ctx2d.font='700 '+r*1.3+'px Inter,sans-serif';
            ctx2d.textAlign='center';ctx2d.textBaseline='middle';
            ctx2d.fillText(String(note.f),x,y);
          }
          ctx2d.restore();
        }
      }
    }
    const gl = style==='illustrated' || style==='dots' ? null : initGL(overlayCanvas);
    if (!gl) {
      hideGL();
      for (const rig of hands)
        drawHand(ctx2d,rig.pose,stage.unit,stage.keyH,h,numbered,{...styleOpts,rig});
      drawCues();
      return;
    }

    glCanvas.style.display = 'block';
    glCanvas.style.filter = style === 'ghost' ? 'none' : 'drop-shadow(1px 4px 3px #200f244d)';
    const dpr = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (glCanvas.width !== pw || glCanvas.height !== ph) {
      glCanvas.width = pw; glCanvas.height = ph;
    }
    gl.viewport(0, 0, pw, ph);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const vp = keyboardView(stage, styleOpts.cameraAngle || 'artist');
    const ghost = style === 'ghost';
    const mb = new MeshBuilder();
    const glowL = [-99,-99,-99], glowR = [-99,-99,-99];
    const warmSkin = [.84,.57,.43];
    if (left) buildHandMesh(mb,left,ghost ? [.28,.72,.96] : warmSkin,ghost,glowL);
    if (right) buildHandMesh(mb,right,ghost ? [.62,.46,.98] : warmSkin,ghost,glowR);

    if (!mb.idx.length) return;

    gl.useProgram(glProg);
    gl.uniformMatrix4fv(locs.uVP, false, vp);
    gl.uniform3fv(locs.uGlowPosL, glowL);
    gl.uniform3fv(locs.uGlowColL, [0.29, 0.78, 1.0]);
    gl.uniform3fv(locs.uGlowPosR, glowR);
    gl.uniform3fv(locs.uGlowColR, [0.68, 0.53, 1.0]);
    gl.uniform1f(locs.uAlpha, ghost ? 0.58 : 1);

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

    drawCues();
    // Draw razor-sharp 2D finger badges projected right onto each 3D PIP knuckle!
    if (numbered) {
      const drawBadges = (sf, pose) => {
        const isL = pose.hand === 'L';
        sf.forEach((ik, i) => {
          const p3 = i ? vLerp(ik.mcp, ik.pip, .79) : vLerp(ik.pip, ik.dip, .42);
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
      if (left) drawBadges(left.fingers, poseL);
      if (right) drawBadges(right.fingers, poseR);
    }
  }

  return { render, hide: hideGL, solveHands };
})();
