'use strict';
// Pianora Practice Lab (#luyen-tap) — 4 interactive modules:
// 1. Sight-Reading Flashcards (treble / bass / both, reaction ms & accuracy)
// 2. Ear Training (intervals, chords, progressions using current Yamaha/Kawai engine)
// 3. Chord & Scale Explorer (root, quality, inversions, scales, play block/arp, send to 3D Practice Room)
// 4. Practice Recorder (live note event-log replay + convert take to sheet + optional mic MediaRecorder)

const PianoraLab = (() => {
  let activeTab = 'flash';

  // ---- Shared piano helper ----
  const ROOTS = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
  const ROOT_VN = ['Đô','Đô♯','Rê','Mi♭','Mi','Fa','Fa♯','Sol','La♭','La','Si♭','Si'];
  const CHORD_TYPES = {
    maj:   { name:'Trưởng (Maj)', sym:'', steps:[0,4,7], fingR:'1-3-5', fingL:'5-3-1' },
    min:   { name:'Thứ (m)', sym:'m', steps:[0,3,7], fingR:'1-3-5', fingL:'5-3-1' },
    dim:   { name:'Giảm (dim)', sym:'dim', steps:[0,3,6], fingR:'1-3-5', fingL:'5-3-1' },
    aug:   { name:'Tăng (aug)', sym:'aug', steps:[0,4,8], fingR:'1-3-5', fingL:'5-3-1' },
    sus2:  { name:'Treo bậc 2 (sus2)', sym:'sus2', steps:[0,2,7], fingR:'1-2-5', fingL:'5-4-1' },
    sus4:  { name:'Treo bậc 4 (sus4)', sym:'sus4', steps:[0,5,7], fingR:'1-3-5', fingL:'5-2-1' },
    maj7:  { name:'Trưởng 7 (maj7)', sym:'maj7', steps:[0,4,7,11], fingR:'1-2-3-5', fingL:'5-3-2-1' },
    dom7:  { name:'Bảy át (7)', sym:'7', steps:[0,4,7,10], fingR:'1-2-3-5', fingL:'5-3-2-1' },
    min7:  { name:'Thứ 7 (m7)', sym:'m7', steps:[0,3,7,10], fingR:'1-2-3-5', fingL:'5-3-2-1' },
    m7b5:  { name:'Nửa giảm (m7♭5)', sym:'m7♭5', steps:[0,3,6,10], fingR:'1-2-3-5', fingL:'5-3-2-1' },
    add9:  { name:'Thêm bậc 9 (add9)', sym:'add9', steps:[0,4,7,14], fingR:'1-2-3-5', fingL:'5-3-2-1' },
    six:   { name:'Trưởng 6 (6)', sym:'6', steps:[0,4,7,9], fingR:'1-2-3-5', fingL:'5-3-2-1' }
  };
  const SCALE_TYPES = {
    major:   { name:'Trưởng (Major)', steps:[0,2,4,5,7,9,11,12], fingR:'1-2-3-1-2-3-4-5', fingL:'5-4-3-2-1-3-2-1' },
    natmin:  { name:'Thứ tự nhiên (Minor)', steps:[0,2,3,5,7,8,10,12], fingR:'1-2-3-1-2-3-4-5', fingL:'5-4-3-2-1-3-2-1' },
    harmmin: { name:'Thứ hòa âm (Harmonic)', steps:[0,2,3,5,7,8,11,12], fingR:'1-2-3-1-2-3-4-5', fingL:'5-4-3-2-1-3-2-1' },
    pentM:   { name:'Ngũ cung trưởng', steps:[0,2,4,7,9,12], fingR:'1-2-3-1-2-5', fingL:'5-3-2-1-3-1' },
    pentm:   { name:'Ngũ cung thứ', steps:[0,3,5,7,10,12], fingR:'1-2-3-1-3-5', fingL:'5-3-2-1-3-1' },
    blues:   { name:'Blues', steps:[0,3,5,6,7,10,12], fingR:'1-2-3-4-1-3-5', fingL:'5-3-2-1-3-2-1' },
    dorian:  { name:'Dorian', steps:[0,2,3,5,7,9,10,12], fingR:'1-2-3-1-2-3-4-5', fingL:'5-4-3-2-1-3-2-1' },
    mixo:    { name:'Mixolydian', steps:[0,2,4,5,7,9,10,12], fingR:'1-2-3-1-2-3-4-5', fingL:'5-4-3-2-1-3-2-1' }
  };

  function miniKeyboardHTML(lo, hi, activeMap = new Map(), attrs = 'data-labkey') {
    const count = whiteIndex(hi) - whiteIndex(lo) + 1;
    let out = '';
    for (let m = lo; m <= hi; m++) {
      const black = isBlack(m), center = keyPos(m, lo);
      const info = activeMap.get(m);
      const cls = 'key ' + (black ? 'black' : 'white') + (info ? ' labOn ' + (info.cls || '') : '');
      const lbl = info?.label ? `<b class="labDot">${escapeHtml(info.label)}</b>` : (m % 12 === 0 ? `<span>C${m/12-1}</span>` : '');
      out += `<button type="button" ${attrs}="${m}" class="${cls}" aria-label="${noteName(m, true)}" style="left:${((center-(black?.3:.5))*100/count)}%;width:${((black?.60:1)*100/count)}%">${lbl}</button>`;
    }
    return `<div class="labKeys">${out}</div>`;
  }

  function playNotes(arr, dur = 1.1, arp = 0, vel = 0.85) {
    if (!ensureAudio()) return;
    audio.silence();
    const t0 = audio.time() + 0.02;
    arr.forEach((m, i) => audio.strike(m, t0 + i * arp, dur, vel));
  }

  // ---- 1. Sight-Reading Flashcards ----
  const flash = {
    clef: 'treble', acc: false, target: 64, startedAt: 0,
    ok: 0, total: 0, streak: 0, sumMs: 0, status: '', locked: false, lastHit: null
  };
  function pickFlashNote() {
    let pool = [];
    const range = flash.clef === 'bass' ? [43, 62] : flash.clef === 'both' ? [45, 79] : [59, 81];
    for (let m = range[0]; m <= range[1]; m++) {
      if (!flash.acc && isBlack(m)) continue;
      if (m !== flash.target) pool.push(m);
    }
    flash.target = pool[Math.floor(Math.random() * pool.length)] || 64;
    flash.startedAt = performance.now();
    flash.status = '';
    flash.locked = false;
    flash.lastHit = null;
  }
  function flashStaffSVG() {
    const m = flash.target;
    const isTreble = flash.clef === 'treble' || (flash.clef === 'both' && m >= 60);
    const hand = isTreble ? 'R' : 'L';
    const center = isTreble ? 69 : 165;
    const topLine = isTreble ? 47 : 143;
    const sp = spelledStep({ m, preferFlat: false }, 0);
    const py = noteYByW(sp.w, hand);
    let svg = '<g stroke="#2a2d44" stroke-width="1.2">';
    for (let i = 0; i < 5; i++) svg += line(36, topLine + i * 11, 286, topLine + i * 11, '#2a2d44', 1.15);
    svg += '</g>';
    svg += '<g fill="currentColor">';
    svg += musicGlyph(isTreble ? 'treble' : 'bass', 44, topLine + 44, 0.048);
    // Ledger lines
    for (let ly = center - 33; ly >= py - 1; ly -= 11) svg += line(160, ly, 198, ly, 'currentColor', 1.4);
    for (let ly = center + 33; ly <= py + 1; ly += 11) svg += line(160, ly, 198, ly, 'currentColor', 1.4);
    if (sp.alter === 1) svg += musicGlyph('sharp', 152, py + 5.5, 0.026);
    if (sp.alter === -1) svg += musicGlyph('flat', 153, py + 4.5, 0.026);
    const noteColor = flash.locked ? '#139962' : (flash.status.startsWith('Chưa') ? '#d13462' : '#6c42e8');
    svg += `<g fill="${noteColor}">` + musicGlyph('full', 170, py + 5.6, 0.046) + '</g>';
    svg += '</g>';
    const vbY = Math.min(topLine - 28, py - 24);
    const vbH = Math.max(106, (Math.max(topLine + 58, py + 24) - vbY));
    return `<svg class="flashSvg" viewBox="0 ${vbY} 320 ${vbH}" aria-label="Nốt cần đọc trên khuông nhạc">${svg}</svg>`;
  }
  function checkFlashKey(m) {
    if (flash.locked) return;
    playNotes([m], 0.55, 0, 0.8);
    flash.lastHit = m;
    const isCorrect = (m === flash.target) || (flash.clef === 'both' ? false : (m % 12 === flash.target % 12 && Math.abs(m - flash.target) <= 12));
    if (isCorrect) {
      const dt = Math.max(100, performance.now() - flash.startedAt);
      flash.ok++; flash.total++; flash.streak++; flash.sumMs += dt;
      flash.locked = true;
      flash.status = `Chính xác! ${noteName(flash.target, true, state.labels === 'en' ? 'en' : 'vn')} · ${(dt / 1000).toFixed(2)}s`;
      render();
      setTimeout(() => { if (view === 'luyen-tap' && activeTab === 'flash') { pickFlashNote(); render(); } }, 620);
    } else {
      flash.total++; flash.streak = 0;
      flash.status = `Chưa đúng (bạn bấm ${noteName(m, true, state.labels === 'en' ? 'en' : 'vn')}). Thử lại!`;
      render();
    }
  }
  function renderFlash() {
    const accPct = flash.total ? Math.round(flash.ok * 100 / flash.total) : 0;
    const avgSec = flash.ok ? (flash.sumMs / flash.ok / 1000).toFixed(2) + 's' : '—';
    const lo = flash.clef === 'bass' ? 41 : flash.clef === 'both' ? 43 : 57;
    const hi = flash.clef === 'bass' ? 65 : 83;
    const marks = new Map();
    if (flash.lastHit) marks.set(flash.lastHit, { cls: flash.locked ? 'ok' : 'bad' });
    return `<div class="labCard">
      <div class="labControls">
        <div class="labGroup"><span>Khóa nhạc:</span>
          ${[['treble','Khóa Sol'],['bass','Khóa Fa'],['both','Cả hai']].map(([k,v]) => `<button class="chip mini ${flash.clef===k?'selected':''}" data-lab="fclef-${k}">${v}</button>`).join('')}
        </div>
        <button class="chip mini ${flash.acc?'selected':''}" data-lab="facc">${flash.acc?'Đang bật ♯/♭':'Chỉ phím trắng'}</button>
        <button class="btn tiny" data-lab="fhear">${icon('volume',15)}Nghe nốt</button>
        <button class="btn tiny" data-lab="fskip">Đổi nốt</button>
      </div>
      <div class="flashStage">
        <div class="flashCard">${flashStaffSVG()}</div>
        <div class="flashStats">
          <div><small>Độ chính xác</small><b>${accPct}%</b></div>
          <div><small>Chuỗi đúng</small><b>${flash.streak}</b></div>
          <div><small>Phản xạ TB</small><b>${avgSec}</b></div>
        </div>
      </div>
      <p class="labStatus ${flash.locked?'ok':flash.status.startsWith('Chưa')?'bad':''}">${flash.status || 'Chạm phím đúng cao độ & quãng tám (hoặc gõ phím máy tính A–L / Z–M).'}</p>
      ${miniKeyboardHTML(lo, hi, marks)}
    </div>`;
  }

  // ---- 2. Ear Training ----
  const INTERVALS = [
    { id:'m2', name:'Quãng 2 thứ (m2)', semis:1 },
    { id:'M2', name:'Quãng 2 trưởng (M2)', semis:2 },
    { id:'m3', name:'Quãng 3 thứ (m3)', semis:3 },
    { id:'M3', name:'Quãng 3 trưởng (M3)', semis:4 },
    { id:'P4', name:'Quãng 4 đúng (P4)', semis:5 },
    { id:'P5', name:'Quãng 5 đúng (P5)', semis:7 },
    { id:'M6', name:'Quãng 6 trưởng (M6)', semis:9 },
    { id:'P8', name:'Quãng 8 đúng (P8)', semis:12 }
  ];
  const EAR_CHORDS = [
    { id:'maj', name:'Trưởng (Maj)', steps:[0,4,7] },
    { id:'min', name:'Thứ (m)', steps:[0,3,7] },
    { id:'dim', name:'Giảm (dim)', steps:[0,3,6] },
    { id:'aug', name:'Tăng (aug)', steps:[0,4,8] },
    { id:'maj7', name:'Trưởng 7 (maj7)', steps:[0,4,7,11] },
    { id:'dom7', name:'Bảy át (7)', steps:[0,4,7,10] },
    { id:'min7', name:'Thứ 7 (m7)', steps:[0,3,7,10] }
  ];
  const EAR_PROGS = [
    { id:'1451', name:'I – IV – V – I (Cổ điển)', chords:[[0,4,7],[5,9,12],[7,11,14],[0,4,7]] },
    { id:'1564', name:'I – V – vi – IV (Pop)', chords:[[0,4,7],[-5,-1,2],[-3,0,4],[-7,-3,0]] },
    { id:'251',  name:'ii – V – I (Jazz)', chords:[[2,5,9,12],[7,11,14,17],[0,4,7,11]] },
    { id:'6415', name:'vi – IV – I – V (Ballad)', chords:[[-3,0,4],[-7,-3,0],[0,4,7],[-5,-1,2]] }
  ];
  const ear = { mode: 'interval', answer: null, root: 60, picked: null, ok: 0, total: 0, streak: 0 };
  function newEarQuestion(autoPlay = true) {
    ear.picked = null;
    ear.root = 55 + Math.floor(Math.random() * 14);
    const pool = ear.mode === 'interval' ? INTERVALS : ear.mode === 'chord' ? EAR_CHORDS : EAR_PROGS;
    ear.answer = pool[Math.floor(Math.random() * pool.length)];
    if (autoPlay) playEar();
  }
  function playEar() {
    if (!ear.answer) newEarQuestion(false);
    if (!ensureAudio()) return;
    audio.silence();
    const t0 = audio.time() + 0.03;
    if (ear.mode === 'interval') {
      audio.strike(ear.root, t0, 0.9, 0.85);
      audio.strike(ear.root + ear.answer.semis, t0 + 0.55, 1.15, 0.88);
    } else if (ear.mode === 'chord') {
      ear.answer.steps.forEach((s, i) => audio.strike(ear.root + s, t0 + i * 0.035, 1.6, 0.78));
    } else {
      ear.answer.chords.forEach((ch, ci) => {
        const at = t0 + ci * 0.88;
        audio.strike(48 + ch[0], at, 0.85, 0.62);
        ch.forEach(s => audio.strike(60 + s, at, 0.85, 0.72));
      });
    }
  }
  function renderEar() {
    if (!ear.answer) newEarQuestion(false);
    const pool = ear.mode === 'interval' ? INTERVALS : ear.mode === 'chord' ? EAR_CHORDS : EAR_PROGS;
    const acc = ear.total ? Math.round(ear.ok * 100 / ear.total) : 0;
    const modelLbl = typeof pianoOutput !== 'undefined' ? pianoOutput.label() : 'Piano';
    return `<div class="labCard">
      <div class="labControls">
        <div class="labGroup">
          ${[['interval','Quãng'],['chord','Hợp âm'],['prog','Vòng hòa âm']].map(([k,v]) => `<button class="chip mini ${ear.mode===k?'selected':''}" data-lab="emode-${k}">${v}</button>`).join('')}
        </div>
        <span class="labPill">Tiếng: ${escapeHtml(modelLbl)}</span>
      </div>
      <div class="earHero">
        <button class="btn primary" data-lab="eplay">${icon('volume',19)}Nghe câu hỏi</button>
        <button class="btn" data-lab="enext">${icon('next',17)}Câu mới</button>
        <div class="earScore"><b>${ear.ok}/${ear.total}</b> (${acc}%) · Chuỗi <b>${ear.streak}</b></div>
      </div>
      <div class="earGrid">
        ${pool.map(item => {
          let cls = '';
          if (ear.picked) {
            if (item.id === ear.answer.id) cls = 'ok';
            else if (item.id === ear.picked) cls = 'bad';
          }
          return `<button class="earOpt ${cls}" data-lab="eans-${item.id}">${escapeHtml(item.name)}</button>`;
        }).join('')}
      </div>
      <p class="labStatus ${ear.picked ? (ear.picked===ear.answer.id?'ok':'bad') : ''}">${
        ear.picked ? (ear.picked===ear.answer.id ? 'Đúng rồi! Bạn có đôi tai rất tốt.' : 'Đáp án đúng là: ' + ear.answer.name) : 'Bấm “Nghe câu hỏi”, sau đó chọn đáp án đúng bên trên.'
      }</p>
    </div>`;
  }

  // ---- 3. Chord & Scale Explorer ----
  const exp = { mode: 'chord', root: 0, chord: 'maj', scale: 'major', inv: 0 };
  function currentExplorerNotes() {
    const base = 60 + exp.root;
    if (exp.mode === 'scale') {
      const sc = SCALE_TYPES[exp.scale];
      return { notes: sc.steps.map(s => base + s), fingR: sc.fingR, fingL: sc.fingL, title: `${ROOT_VN[exp.root]} ${sc.name}`, sym: ROOTS[exp.root] };
    }
    const ch = CHORD_TYPES[exp.chord];
    const pcs = ch.steps.slice();
    const inv = Math.min(exp.inv, pcs.length - 1);
    for (let i = 0; i < inv; i++) pcs.push(pcs.shift() + 12);
    const notes = pcs.map(s => base + s);
    return {
      notes, fingR: ch.fingR, fingL: ch.fingL,
      title: `${ROOTS[exp.root]}${ch.sym}${inv ? ` / ${ROOTS[notes[0] % 12]}` : ''}`,
      sym: ROOTS[exp.root] + ch.sym
    };
  }
  function sendExplorerToRoom() {
    const info = currentExplorerNotes();
    const inv = exp.mode === 'chord' ? exp.inv : 0;
    const isScale = exp.mode === 'scale';
    const meter = 4, bars = 4, total = 16;
    const notes = [], groups = [];
    if (isScale) {
      const up = info.notes, down = [...info.notes].reverse().slice(1);
      const seq = [...up, ...down];
      let t = 0;
      seq.forEach((m, idx) => {
        const fR = +((info.fingR.split('-')[idx % 8]) || 3);
        const fL = +((info.fingL.split('-')[idx % 8]) || 3);
        if (t >= total) return;
        const nR = { m, f: fR, t, d: 1, hand: 'R', id: 'expR' + idx };
        const nL = { m: m - 12, f: fL, t, d: 1, hand: 'L', id: 'expL' + idx };
        notes.push(nR, nL);
        groups.push({ hand: 'R', bar: Math.floor(t / 4), t, d: 1, notes: [nR] });
        groups.push({ hand: 'L', bar: Math.floor(t / 4), t, d: 1, notes: [nL] });
        t += 1;
      });
      while (t < total) {
        const b = Math.floor(t / 4);
        groups.push({ hand: 'R', bar: b, t, d: 1, notes: [] }, { hand: 'L', bar: b, t, d: 1, notes: [] });
        t += 1;
      }
    } else {
      for (let b = 0; b < bars; b++) {
        const t0 = b * 4;
        const chordNs = info.notes.map((m, i) => ({ m, f: i === 0 ? 1 : i === info.notes.length - 1 ? 5 : i + 1, t: t0, d: 4, hand: 'R', id: `expC${b}-${i}` }));
        const bassN = { m: info.notes[0] - 12, f: 5, t: t0, d: 4, hand: 'L', id: `expB${b}` };
        if (b < 2) {
          notes.push(...chordNs, bassN);
          groups.push({ hand: 'R', bar: b, t: t0, d: 4, notes: chordNs }, { hand: 'L', bar: b, t: t0, d: 4, notes: [bassN] });
        } else {
          // Arpeggio bars!
          const seq = [...info.notes, ...info.notes.slice().reverse().slice(1)];
          for (let s = 0; s < 4; s++) {
            const m = seq[s % seq.length];
            const nr = { m, f: clamp((s % 5) + 1, 1, 5), t: t0 + s, d: 1, hand: 'R', id: `expA${b}-${s}` };
            notes.push(nr);
            groups.push({ hand: 'R', bar: b, t: t0 + s, d: 1, notes: [nr] });
          }
          notes.push(bassN);
          groups.push({ hand: 'L', bar: b, t: t0, d: 4, notes: [bassN] });
        }
      }
    }
    const id = 'lab-' + Date.now();
    const obj = {
      id, title: (isScale ? 'Gam ' : 'Hợp âm ') + info.title, composer: 'Practice Lab',
      level: 0, genre: 'Luyện ngón', category: isScale ? 'Gam & Điệu thức' : 'Hợp âm & Thế đảo',
      local: true, cover: 14, bars, meter, den: 4, total, key: ROOT_VN[exp.root], fifths: 0, bpm: 84,
      notes: notes.sort((a, b) => a.t - b.t || a.m - b.m), groups: groups.sort((a, b) => a.t - b.t),
      steps: [...new Set(notes.map(n => n.t))], chords: isScale ? [] : [{ t: 0, bar: 0, label: info.sym }],
      source: 'Tự tạo từ Hợp âm & Gam Explorer để tập với bàn tay 3D WebGL.'
    };
    byId[id] = obj;
    library.push(obj);
    openPiece(id, false);
    toast('Đã mở trong Phòng tập với bàn tay 3D!');
  }
  function renderExplorer() {
    const info = currentExplorerNotes();
    const marks = new Map();
    const fingArr = info.fingR.split('-');
    info.notes.forEach((m, i) => marks.set(m, { cls: 'ok', label: fingArr[i] || String(i + 1) }));
    const noteNames = info.notes.map(m => noteName(m, true, state.labels === 'en' ? 'en' : 'vn')).join(' · ');
    return `<div class="labCard">
      <div class="labControls">
        <div class="labGroup">
          <button class="chip mini ${exp.mode==='chord'?'selected':''}" data-lab="xmode-chord">Hợp âm</button>
          <button class="chip mini ${exp.mode==='scale'?'selected':''}" data-lab="xmode-scale">Gam & Điệu thức</button>
        </div>
        <div class="labGroup">
          ${ROOTS.map((r, i) => `<button class="chip mini ${exp.root===i?'selected':''}" data-lab="xroot-${i}">${r}</button>`).join('')}
        </div>
      </div>
      <div class="expRow">
        <label>Loại ${exp.mode==='chord'?'hợp âm':'gam'}<select id="expTypeSel">${Object.entries(exp.mode==='chord'?CHORD_TYPES:SCALE_TYPES).map(([k,v]) => `<option value="${k}" ${(exp.mode==='chord'?exp.chord:exp.scale)===k?'selected':''}>${v.name}</option>`).join('')}</select></label>
        ${exp.mode==='chord' ? `<label>Thế đảo<select id="expInvSel">${[0,1,2,3].map(i => `<option value="${i}" ${exp.inv===i?'selected':''}>${i===0?'Thế gốc':'Thế đảo '+i}</option>`).join('')}</select></label>` : ''}
      </div>
      <div class="expInfo">
        <h3>${escapeHtml(info.title)}</h3>
        <p><b>Các nốt:</b> ${escapeHtml(noteNames)}</p>
        <p><b>Gợi ý số ngón:</b> Tay phải <code>${info.fingR}</code> · Tay trái <code>${info.fingL}</code></p>
        <div class="expActions">
          <button class="btn primary" data-lab="xplay">${icon('play',16)}${exp.mode==='chord'?'Nghe hợp âm (chặn)':'Chạy gam lên'}</button>
          <button class="btn" data-lab="xarp">${icon('music',16)}Rải từng nốt</button>
          <button class="btn accent" data-lab="xroom">${icon('hand',16)}Tập với tay 3D</button>
        </div>
      </div>
      ${miniKeyboardHTML(55, 84, marks)}
    </div>`;
  }

  // ---- 4. Practice Recorder (Event Log + Optional Mic Audio) ----
  const rec = {
    active: false, startTime: 0, events: [],
    mediaRec: null, chunks: [], audioUrl: null, micErr: '', micOn: false, replaying: false
  };
  function logNote(m, vel = 0.85, hand = 'R') {
    if (!rec.active) return;
    const t = Math.max(0, (performance.now() - rec.startTime) / 1000);
    rec.events.push({ m, t, d: 0.45, vel, hand });
  }
  async function toggleRecord(withMic = false) {
    if (rec.active) {
      rec.active = false;
      if (rec.mediaRec && rec.mediaRec.state !== 'inactive') {
        try { rec.mediaRec.stop(); } catch {}
      }
      rec.micOn = false;
      updateRoomRecBtn();
      toast(`Đã dừng thu · ghi nhận ${rec.events.length} nốt.`);
      if (view === 'luyen-tap' && activeTab === 'record') render();
      return;
    }
    rec.active = true;
    rec.startTime = performance.now();
    rec.events = [];
    rec.micErr = '';
    if (withMic && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        rec.chunks = [];
        rec.mediaRec = new MediaRecorder(stream);
        rec.mediaRec.ondataavailable = e => { if (e.data.size) rec.chunks.push(e.data); };
        rec.mediaRec.onstop = () => {
          stream.getTracks().forEach(tr => tr.stop());
          if (rec.chunks.length) {
            if (rec.audioUrl) URL.revokeObjectURL(rec.audioUrl);
            rec.audioUrl = URL.createObjectURL(new Blob(rec.chunks, { type: rec.mediaRec.mimeType || 'audio/webm' }));
          }
          if (view === 'luyen-tap' && activeTab === 'record') render();
        };
        rec.mediaRec.start();
        rec.micOn = true;
      } catch (e) {
        rec.micErr = 'Không mở được micro (' + e.message + '). Vẫn ghi lại nốt đàn ảo bình thường.';
      }
    }
    updateRoomRecBtn();
    toast('Đang thu buổi tập… Hãy chơi đàn ảo hoặc bàn phím máy tính!');
    if (view === 'luyen-tap' && activeTab === 'record') render();
  }
  function updateRoomRecBtn() {
    const b = $('[data-act="recToggle"]');
    if (!b) return;
    b.classList.toggle('recActive', rec.active);
    b.innerHTML = `<i class="recDot"></i>${rec.active ? 'Đang ghi' : 'Ghi'}`;
  }
  function replayTake() {
    if (!rec.events.length || !ensureAudio()) return;
    audio.silence();
    const t0 = audio.time() + 0.04;
    rec.events.forEach(ev => audio.strike(ev.m, t0 + ev.t, ev.d, ev.vel));
    toast(`Đang phát lại ${rec.events.length} nốt bằng tiếng ${pianoOutput.label()}…`);
  }
  function convertTakeToSheet() {
    if (!rec.events.length) { toast('Chưa có nốt nào được thu.'); return; }
    const bpm = 96;
    const notes = [], groups = [];
    let maxT = 0;
    const bySlot = new Map();
    rec.events.forEach((ev, idx) => {
      const beatT = Math.round(ev.t * bpm / 60 * 2) / 2;
      const hand = ev.m < 60 ? 'L' : 'R';
      const n = { m: ev.m, f: 0, t: beatT, d: 0.5, hand, id: 'rec' + idx };
      notes.push(n);
      maxT = Math.max(maxT, beatT + 0.5);
      const key = hand + ':' + beatT;
      if (!bySlot.has(key)) { const g = { hand, bar: Math.floor(beatT / 4), t: beatT, d: 0.5, notes: [] }; bySlot.set(key, g); groups.push(g); }
      bySlot.get(key).notes.push(n);
    });
    const bars = Math.max(1, Math.ceil(maxT / 4));
    const id = 'take-' + Date.now();
    const obj = {
      id, title: 'Bản thu ' + new Date().toLocaleTimeString('vi-VN', { hour:'2-digit', minute:'2-digit' }),
      composer: state.name || 'Bản thu cá nhân', level: 0, genre: 'Của tôi', local: true, cover: 12,
      bars, meter: 4, den: 4, total: bars * 4, key: 'Đô trưởng', fifths: 0, bpm,
      notes: notes.sort((a, b) => a.t - b.t || a.m - b.m), groups: groups.sort((a, b) => a.t - b.t),
      steps: [...new Set(notes.map(n => n.t))], chords: [], source: 'Chuyển tự động từ bản thu trong Phòng tập / Practice Lab.'
    };
    if (typeof PianoraCoach !== 'undefined') {
      PianoraCoach.solveFingering(obj.groups, 'R');
      PianoraCoach.solveFingering(obj.groups, 'L');
      PianoraCoach.convertToLesson(obj);
    }
    byId[id] = obj;
    library.push(obj);
    openPiece(id, false);
    toast('Đã chuyển bản thu thành bản nhạc có số ngón!');
  }
  function renderRecorder() {
    const dur = rec.events.length ? Math.max(1, rec.events.at(-1).t + 0.5) : 1;
    const rollBars = rec.events.map(ev => {
      const x = Math.min(98, ev.t / dur * 96);
      const y = clamp(96 - (ev.m - 36) / 48 * 88, 4, 92);
      return `<i style="left:${x}%;top:${y}%;background:${ev.hand==='L'?'#0ea5e9':'#7c3aed'}"></i>`;
    }).join('');
    return `<div class="labCard">
      <div class="labControls">
        <button class="btn ${rec.active?'accent recActive':'primary'}" data-lab="rtoggle"><i class="recDot"></i>${rec.active?'Dừng thu':'Thu nốt đàn ảo'}</button>
        <button class="btn" data-lab="rmic" ${rec.active?'disabled':''}>${icon('volume',16)}Thu kèm Micro</button>
        <button class="btn" data-lab="rplay" ${!rec.events.length?'disabled':''}>${icon('play',16)}Phát lại</button>
        <button class="btn accent" data-lab="rsheet" ${!rec.events.length?'disabled':''}>${icon('sheet',16)}Chuyển thành sheet</button>
      </div>
      ${rec.micErr ? `<p class="labStatus bad">${escapeHtml(rec.micErr)}</p>` : ''}
      <div class="recVisual">${rollBars || '<span>Nhấn “Thu nốt đàn ảo” rồi chơi phím bên dưới hoặc ngay trong Phòng tập…</span>'}</div>
      ${rec.audioUrl ? `<div class="recAudio"><audio controls src="${rec.audioUrl}"></audio><a class="btn tiny" download="pianora-take.webm" href="${rec.audioUrl}">${icon('download',15)}Tải .webm</a></div>` : ''}
      <p class="source">${rec.active ? 'Đang ghi nhận nốt trực tiếp… ' : ''}Đã ghi <b>${rec.events.length}</b> nốt. Bạn có thể vừa luyện trong Phòng tập vừa bấm nút <b>Ghi</b> trên thanh công cụ để thu rồi quay lại đây phát lại hoặc chuyển thành sheet.</p>
      ${miniKeyboardHTML(48, 84, new Map(), 'data-reckey')}
    </div>`;
  }

  // ---- Main render & event delegation ----
  function render() {
    if (view !== 'luyen-tap') return;
    const tabs = [
      ['flash', 'sheet', 'Đọc nốt nhanh'],
      ['ear', 'music', 'Luyện tai'],
      ['explorer', 'piano', 'Hợp âm & Gam'],
      ['record', 'target', 'Thu âm']
    ];
    let body = '';
    if (activeTab === 'flash') body = renderFlash();
    else if (activeTab === 'ear') body = renderEar();
    else if (activeTab === 'explorer') body = renderExplorer();
    else body = renderRecorder();

    main.innerHTML = `<div class="section-title">
      <div><h1>Phòng Luyện Tập (Lab)</h1><p>Đọc nốt phản xạ nhanh, luyện tai theo tiếng Yamaha/Kawai, tra cứu hợp âm/gam và thu âm buổi tập.</p></div>
    </div>
    <div class="labTabs">${tabs.map(([id, ic, lbl]) => `<button class="modeBtn ${activeTab===id?'active':''}" data-lab="tab-${id}">${icon(ic,18)}${lbl}</button>`).join('')}</div>
    ${body}`;

    const tSel = $('#expTypeSel');
    if (tSel) tSel.onchange = e => { if (exp.mode === 'chord') exp.chord = e.target.value; else exp.scale = e.target.value; exp.inv = 0; render(); };
    const iSel = $('#expInvSel');
    if (iSel) iSel.onchange = e => { exp.inv = +e.target.value; render(); };
  }

  document.addEventListener('click', e => {
    if (view !== 'luyen-tap') return;
    const lk = e.target.closest('[data-labkey]');
    if (lk) {
      const m = +lk.dataset.labkey;
      if (activeTab === 'flash') checkFlashKey(m);
      else playNotes([m], 0.9, 0, 0.85);
      return;
    }
    const rk = e.target.closest('[data-reckey]');
    if (rk) {
      const m = +rk.dataset.reckey;
      playNotes([m], 0.75, 0, 0.85);
      logNote(m, 0.85, m < 60 ? 'L' : 'R');
      if (rec.active) { const vis = $('.recVisual'); if (vis) render(); }
      return;
    }
    const act = e.target.closest('[data-lab]')?.dataset.lab;
    if (!act) return;
    if (act.startsWith('tab-')) { activeTab = act.slice(4); if (activeTab === 'flash' && !flash.startedAt) pickFlashNote(); render(); return; }
    if (act.startsWith('fclef-')) { flash.clef = act.slice(6); pickFlashNote(); render(); return; }
    if (act === 'facc') { flash.acc = !flash.acc; pickFlashNote(); render(); return; }
    if (act === 'fhear') { playNotes([flash.target], 0.95, 0, 0.85); return; }
    if (act === 'fskip') { pickFlashNote(); render(); return; }
    if (act.startsWith('emode-')) { ear.mode = act.slice(6); newEarQuestion(true); render(); return; }
    if (act === 'eplay') { playEar(); return; }
    if (act === 'enext') { newEarQuestion(true); render(); return; }
    if (act.startsWith('eans-') && !ear.picked) {
      ear.picked = act.slice(5); ear.total++;
      if (ear.picked === ear.answer.id) { ear.ok++; ear.streak++; } else ear.streak = 0;
      render(); return;
    }
    if (act.startsWith('xmode-')) { exp.mode = act.slice(6); exp.inv = 0; render(); return; }
    if (act.startsWith('xroot-')) { exp.root = +act.slice(6); render(); return; }
    if (act === 'xplay') { const ns = currentExplorerNotes().notes; playNotes(ns, exp.mode === 'chord' ? 1.6 : 0.75, exp.mode === 'chord' ? 0.02 : 0.24, 0.82); return; }
    if (act === 'xarp') { playNotes(currentExplorerNotes().notes, 1.15, 0.2, 0.85); return; }
    if (act === 'xroom') { sendExplorerToRoom(); return; }
    if (act === 'rtoggle') { toggleRecord(false); return; }
    if (act === 'rmic') { toggleRecord(true); return; }
    if (act === 'rplay') { replayTake(); return; }
    if (act === 'rsheet') { convertTakeToSheet(); return; }
  });

  function onKey(m) {
    if (view !== 'luyen-tap') return false;
    if (activeTab === 'flash') { checkFlashKey(m); return true; }
    if (activeTab === 'record') { playNotes([m], 0.75, 0, 0.85); logNote(m, 0.85, m < 60 ? 'L' : 'R'); return true; }
    return false;
  }

  return { render, onKey, logNote, toggleRecord, updateRoomRecBtn, isRecording: () => rec.active };
})();
