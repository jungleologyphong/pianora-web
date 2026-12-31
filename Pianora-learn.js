'use strict';
// Pianora Self-Learning Engine for Favorite Songs (Sheet & MIDI):
// - Live Web MIDI IN (plug in Yamaha/Kawai/Roland/Casio USB keyboard to play Wait/Tempo/Lab/Recorder)
// - Non-destructive Transpose (±12 semitones + 1-click Auto C major / A minor for easy reading)
// - Non-destructive Easy Arrangement Mode (keeps melody intact, simplifies heavy accompaniment chords)
// - Smart Phrase & Repeated-Section Detector + Interactive Measure Difficulty Chart
// - Count-in (1-2-3-4 audible & visual lead-in before playback/Play-Along)

const PianoraLearn = (() => {
  // ---- 1. Live Web MIDI IN (USB Digital Piano / Controller) ----
  let midiInAccess = null, activeInId = '', midiInStatus = 'Chưa kết nối đàn MIDI';
  const activeMidiNotes = new Map(); // note -> id string

  function listInputs() {
    if (!midiInAccess) return [];
    return [...midiInAccess.inputs.values()].filter(p => p.state === 'connected');
  }
  function updateMidiBadge() {
    const el = $('[data-act="midiInPanel"]');
    if (!el) return;
    const connected = listInputs().some(i => i.id === activeInId);
    el.classList.toggle('connected', connected);
    el.title = connected ? ('Đang nhận phím từ ' + (listInputs().find(i => i.id === activeInId)?.name || 'MIDI IN')) : 'Kết nối đàn piano USB (MIDI IN)';
    const lbl = el.querySelector('.midiLbl');
    if (lbl) lbl.textContent = connected ? 'MIDI đã nối' : 'MIDI IN';
  }
  function onMidiMsg(e) {
    const [status, d1, d2] = e.data || [];
    if (status === undefined) return;
    const type = status & 0xf0;
    const ch = status & 0x0f;
    if (ch === 9) return; // ignore drums
    // CC64 Sustain pedal
    if (type === 0xb0 && d1 === 64) {
      if (typeof pianoOutput !== 'undefined') pianoOutput.setSustain(d2 >= 64);
      if (view === 'phong-tap' && typeof syncControls === 'function') syncControls();
      return;
    }
    const keyId = 'midiIn-' + d1;
    if (type === 0x90 && d2 > 0) {
      if (d1 < 21 || d1 > 108) return;
      if (view === 'luyen-tap' && typeof PianoraLab !== 'undefined') {
        PianoraLab.onKey(d1);
        return;
      }
      if (view === 'phong-tap') {
        activeMidiNotes.set(d1, keyId);
        manualPress(keyId, d1, clamp(0.28 + (d2 / 127) * 0.92, 0.25, 1.2));
      }
    } else if (type === 0x80 || (type === 0x90 && d2 === 0)) {
      if (activeMidiNotes.has(d1)) {
        manualOff(activeMidiNotes.get(d1));
        activeMidiNotes.delete(d1);
      }
    }
  }
  function bindInput(port) {
    for (const inp of listInputs()) {
      if (inp.id !== port?.id) inp.onmidimessage = null;
    }
    if (port) {
      port.onmidimessage = onMidiMsg;
      activeInId = port.id;
      midiInStatus = 'Đang nhận tín hiệu từ: ' + (port.name || 'MIDI IN');
    } else {
      activeInId = '';
      midiInStatus = 'Đã ngắt kết nối MIDI IN';
    }
    updateMidiBadge();
  }
  async function scanInputs() {
    if (!navigator.requestMIDIAccess) {
      midiInStatus = 'Trình duyệt này chưa hỗ trợ Web MIDI. Hãy dùng Chrome, Edge hoặc Opera.';
      renderMidiInStatus();
      return;
    }
    try {
      midiInAccess = await navigator.requestMIDIAccess({ sysex: false });
      midiInAccess.onstatechange = () => {
        if (activeInId && !listInputs().some(i => i.id === activeInId)) {
          bindInput(null);
          toast('Đã ngắt kết nối đàn MIDI.');
        }
        renderMidiInModalBody();
      };
      const inputs = listInputs();
      if (inputs.length && !activeInId) bindInput(inputs[0]);
      else if (!inputs.length) midiInStatus = 'Chưa thấy đàn MIDI nào cắm qua USB / Bluetooth.';
      renderMidiInModalBody();
    } catch (e) {
      midiInStatus = 'Chưa cấp quyền MIDI (' + e.message + ').';
      renderMidiInStatus();
    }
  }
  function renderMidiInStatus() {
    const st = $('#midiInStatus');
    if (st) st.textContent = midiInStatus;
  }
  function renderMidiInModalBody() {
    const sel = $('#midiInSel');
    if (sel) {
      const inputs = listInputs();
      sel.innerHTML = inputs.length
        ? inputs.map(i => `<option value="${escapeHtml(i.id)}" ${i.id === activeInId ? 'selected' : ''}>${escapeHtml(i.name || 'MIDI Keyboard')}</option>`).join('')
        : '<option value="">Chưa tìm thấy thiết bị MIDI IN</option>';
    }
    renderMidiInStatus();
  }
  function openMidiInModal() {
    const inputs = listInputs();
    const opts = inputs.length
      ? inputs.map(i => `<option value="${escapeHtml(i.id)}" ${i.id === activeInId ? 'selected' : ''}>${escapeHtml(i.name || 'MIDI Keyboard')}</option>`).join('')
      : '<option value="">Nhấn “Tìm đàn MIDI” để quét thiết bị USB</option>';
    dialog('Kết nối bàn phím thật (Web MIDI IN)',
      `<p>Cắm đàn piano điện (Yamaha, Kawai, Roland, Casio…) hoặc MIDI controller qua cáp <b>USB</b> để chơi trực tiếp trên phím thật trong chế độ <b>Chờ nốt</b>, <b>Chơi theo nhịp</b>, <b>Luyện đọc nốt</b> và <b>Thu âm</b> — hỗ trợ cả lực đánh (velocity) và pedal ngân (CC64).</p>
       <label class="field" style="margin-top:12px">Thiết bị đầu vào (MIDI IN)<select id="midiInSel" style="width:100%;margin-top:6px">${opts}</select></label>
       <div class="audioRow">
         <button class="btn primary" id="midiInScanBtn">${icon('search', 16)}Tìm đàn MIDI</button>
         <button class="btn" id="midiInConnBtn">${activeInId ? 'Đổi thiết bị' : 'Kết nối'}</button>
         ${activeInId ? '<button class="btn" id="midiInOffBtn">Ngắt kết nối</button>' : ''}
       </div>
       <p class="source" id="midiInStatus" role="status">${escapeHtml(midiInStatus)}</p>`,
      action('close', 'Xong'), 'guide');

    $('#midiInScanBtn').onclick = () => scanInputs();
    $('#midiInConnBtn').onclick = () => {
      const id = $('#midiInSel')?.value;
      const port = listInputs().find(i => i.id === id);
      if (!port) { midiInStatus = 'Hãy nhấn “Tìm đàn MIDI” trước.'; renderMidiInStatus(); return; }
      bindInput(port);
      renderMidiInStatus();
      toast('Đã kết nối ' + (port.name || 'MIDI IN') + '!');
    };
    const off = $('#midiInOffBtn');
    if (off) off.onclick = () => { bindInput(null); openMidiInModal(); };
    if (!midiInAccess && navigator.requestMIDIAccess) scanInputs();
  }

  // ---- 2. Non-destructive Snapshot, Transpose (±12) & Easy Arrangement Mode ----
  const origCache = new WeakMap();
  function ensureSnapshot(q) {
    if (!q || origCache.has(q)) return;
    origCache.set(q, {
      key: q.key,
      fifths: q.fifths !== undefined ? q.fifths : keyFifths(q.key),
      notes: q.notes.map(n => ({ ...n })),
      groups: q.groups.map(g => ({ ...g, notes: g.notes.map(n => ({ ...n })) })),
      chords: (q.chords || []).map(c => ({ ...c })),
      easyOn: false,
      transpose: 0
    });
  }

  function spellForFifths(m, fifths) {
    if (typeof spellMIDIPitch === 'function') return spellMIDIPitch(m, fifths);
    const SHARP = [['C',0],['C',1],['D',0],['D',1],['E',0],['F',0],['F',1],['G',0],['G',1],['A',0],['A',1],['B',0]];
    const FLAT  = [['C',0],['D',-1],['D',0],['E',-1],['E',0],['F',0],['G',-1],['G',0],['A',-1],['A',0],['B',-1],['B',0]];
    const [stepLetter, stepAlter] = (fifths < 0 ? FLAT : SHARP)[m % 12];
    return { stepLetter, stepOct: Math.floor(m / 12) - 1, stepAlter, preferFlat: stepAlter < 0 };
  }

  function rebuildFromSnapshot(q, semiShift, easyOn) {
    ensureSnapshot(q);
    const base = origCache.get(q);
    const shift = clamp(Math.round(semiShift), -12, 12);
    const mode = typeof keyMode === 'function' ? keyMode(base.key) : 'major';
    const circleShift = (shift * 7) % 12;
    let newFifths = base.fifths + (circleShift > 6 ? circleShift - 12 : circleShift < -6 ? circleShift + 12 : circleShift);
    if (newFifths > 6) newFifths -= 12;
    if (newFifths < -6) newFifths += 12;

    // Clone notes & groups cleanly, mapping note IDs so group refs stay linked!
    const noteById = new Map();
    let newGroups = base.groups.map(g => {
      const gClone = { ...g, notes: [] };
      for (const n of g.notes) {
        const mNew = clamp(n.m + shift, 21, 108);
        const sp = spellForFifths(mNew, newFifths);
        const nc = { ...n, m: mNew, ...sp };
        if (shift === 0 && n.stepLetter) {
          nc.stepLetter = n.stepLetter; nc.stepOct = n.stepOct; nc.stepAlter = n.stepAlter; nc.preferFlat = n.preferFlat;
        }
        gClone.notes.push(nc);
        if (!nc.isTieCont) noteById.set(nc.id, nc);
      }
      return gClone;
    });

    // Easy Arrangement Mode: keep melody top note intact, thin heavy LH/RH chords & drop ornaments <1/8th
    if (easyOn) {
      newGroups = newGroups.map(g => {
        if (!g.notes.length) return g;
        const sorted = g.notes.slice().sort((a, b) => a.m - b.m);
        let kept = sorted;
        if (g.hand === 'L' && sorted.length > 2) {
          // Keep root (lowest) + top note (open 5th/octave feeling!)
          kept = [sorted[0], sorted.at(-1)];
        } else if (g.hand === 'R' && sorted.length > 2) {
          // Keep melody (highest) + lowest inner harmony note for easy grip!
          kept = [sorted[0], sorted.at(-1)];
        }
        // Keep IDs synchronized
        const keptSet = new Set(kept.map(x => x.id));
        for (const n of sorted) if (!keptSet.has(n.id)) noteById.delete(n.id);
        return { ...g, notes: kept };
      });
      // Thin consecutive rapid 16th/32nd LH broken notes into simpler downbeat/half-bar anchors
      const newNotesCheck = [...noteById.values()];
      const lhCount = newNotesCheck.filter(n => n.hand === 'L').length;
      if (lhCount > q.bars * 3) {
        const dropIds = new Set();
        const meter = q.meter || 4;
        for (let b = 0; b < q.bars; b++) {
          const lhInBar = newGroups.filter(g => g.hand === 'L' && g.bar === b && g.notes.length).sort((a, b) => a.t - b.t);
          if (lhInBar.length >= 4) {
            lhInBar.forEach((g, idx) => {
              const onBeat = Math.abs((g.t - b * meter) % (meter >= 4 ? 2 : meter)) < 0.05;
              if (!onBeat && idx > 0) {
                g.notes.forEach(n => dropIds.add(n.id));
                g.notes = [];
              } else {
                g.d = Math.min((b + 1) * meter - g.t, meter >= 4 ? 2 : meter);
                g.notes.forEach(n => { n.d = g.d; });
              }
            });
          }
        }
        dropIds.forEach(id => noteById.delete(id));
      }
    }

    const newNotes = [...noteById.values()].sort((a, b) => a.t - b.t || a.m - b.m);
    // Re-solve fingering gently only when arrangement changed significantly
    if ((shift !== 0 || easyOn) && typeof PianoraCoach !== 'undefined') {
      newGroups.forEach(g => g.notes.forEach(n => { n.f = 0; }));
      PianoraCoach.solveFingering(newGroups, 'R');
      PianoraCoach.solveFingering(newGroups, 'L');
    }

    // Transpose chord symbols accurately
    const pcNames = newFifths < 0 ? ['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'] : ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
    const pcLookup = { C:0,'C#':1,'C♯':1,Db:1,'D♭':1,D:2,'D#':3,'D♯':3,Eb:3,'E♭':3,E:4,F:5,'F#':6,'F♯':6,Gb:6,'G♭':6,G:7,'G#':8,'G♯':8,Ab:8,'A♭':8,A:9,'A#':10,'A♯':10,Bb:10,'B♭':10,B:11 };
    const newChords = base.chords.map(c => {
      if (shift === 0) return { ...c };
      const m = /^([A-G][#b♯♭]?)(.*)$/.exec(c.label);
      if (!m || pcLookup[m[1]] === undefined) return { ...c };
      const np = (pcLookup[m[1]] + shift + 120) % 12;
      return { ...c, label: pcNames[np] + m[2] };
    });

    q.fifths = newFifths;
    q.key = typeof keyNameFromFifths === 'function' ? keyNameFromFifths(newFifths, mode) : base.key;
    q.notes = newNotes;
    q.groups = newGroups;
    q.steps = [...new Set(newNotes.map(n => n.t))];
    q.chords = newChords;
    q.transpose = shift;
    q.easyOn = easyOn;
    if (typeof PianoraTools !== 'undefined') PianoraTools.applyEdits(q);
    if (typeof PianoraCoach !== 'undefined') q.plan = PianoraCoach.analyzePiece(q);
    return q;
  }

  function autoEasyKeyShift(q) {
    ensureSnapshot(q);
    const base = origCache.get(q);
    const mode = typeof keyMode === 'function' ? keyMode(base.key) : 'major';
    // Shift current key root so major -> C (pc 0), minor -> A (pc 9)
    const majFifthsToPC = { '-6':6,'-5':1,'-4':8,'-3':3,'-2':10,'-1':5,'0':0,'1':7,'2':2,'3':9,'4':4,'5':11,'6':6 };
    const curMajorPC = majFifthsToPC[String(base.fifths)] ?? 0;
    let delta = -curMajorPC;
    if (delta < -6) delta += 12;
    if (delta > 6) delta -= 12;
    return delta;
  }

  function openTransposeModal(q) {
    if (!q) return;
    ensureSnapshot(q);
    const base = origCache.get(q);
    const cur = q.transpose || 0;
    const easyShift = autoEasyKeyShift(q);
    dialog('Dịch giọng & Chế độ dễ tập · ' + escapeHtml(q.title),
      `<p>Dịch toàn bộ bản nhạc (khuông nhạc, hợp âm, bàn tay 3D và ngón tay) mà <b>không làm mất bản gốc</b>.</p>
       <div class="transBox">
         <div class="transReadout"><small>Giọng gốc: <b>${escapeHtml(base.key)}</b></small> → <b>${escapeHtml(q.key)} (${cur >= 0 ? '+' : ''}${cur} bán cung)</b></div>
         <div class="transSliderRow">
           <button class="btn tiny" data-tr="step" data-v="-1">−1</button>
           <input type="range" id="trRange" min="-6" max="6" step="1" value="${cur}">
           <button class="btn tiny" data-tr="step" data-v="1">+1</button>
         </div>
         <div class="transQuick">
           <button class="btn tiny accent" data-tr="autoC">Về Đô trưởng / La thứ dễ đọc (${easyShift >= 0 ? '+' : ''}${easyShift})</button>
           <button class="btn tiny" data-tr="reset">Khôi phục gốc (0)</button>
         </div>
       </div>
       <label class="snap" style="margin-top:14px"><input type="checkbox" id="easyArrChk" ${q.easyOn ? 'checked' : ''}> <b>Chế độ dễ tập (Rút gọn hợp âm):</b> giữ nguyên giai điệu chính, giản lược bè đệm dày để tập nhanh trong ngày đầu.</label>`,
      action('close', 'Xong', '', 'primary'), 'guide');

    const apply = (val, easy) => {
      stop();
      if (practice) exitTraining();
      rebuildFromSnapshot(q, val, easy);
      stage = null; buildStage(); renderSheet(); paint(); syncControls();
      const kPill = $('.keyPill'); if (kPill) kPill.textContent = q.key;
      const eBtn = $('[data-act="toggleEasy"]'); if (eBtn) eBtn.classList.toggle('active', !!q.easyOn);
      const tBtn = $('[data-act="transpose"]'); if (tBtn) tBtn.classList.toggle('active', !!(q.transpose));
      const rd = $('.transReadout');
      if (rd) rd.innerHTML = `<small>Giọng gốc: <b>${escapeHtml(base.key)}</b></small> → <b>${escapeHtml(q.key)} (${q.transpose >= 0 ? '+' : ''}${q.transpose} bán cung)</b>`;
      const sl = $('#trRange'); if (sl) sl.value = String(q.transpose);
    };
    $('#trRange').oninput = e => apply(+e.target.value, $('#easyArrChk').checked);
    $('#easyArrChk').onchange = e => apply(q.transpose || 0, e.target.checked);
    modal.querySelectorAll('[data-tr]').forEach(btn => btn.onclick = () => {
      if (btn.dataset.tr === 'step') apply(clamp((q.transpose || 0) + (+btn.dataset.v), -6, 6), $('#easyArrChk').checked);
      else if (btn.dataset.tr === 'autoC') apply(easyShift, $('#easyArrChk').checked);
      else apply(0, false);
    });
  }

  function toggleEasyMode(q) {
    if (!q) return;
    ensureSnapshot(q);
    const next = !q.easyOn;
    stop();
    if (practice) exitTraining();
    rebuildFromSnapshot(q, q.transpose || 0, next);
    stage = null; buildStage(); renderSheet(); paint(); syncControls();
    const eBtn = $('[data-act="toggleEasy"]');
    if (eBtn) eBtn.classList.toggle('active', next);
    toast(next ? 'Đã bật Chế độ dễ tập (giữ giai điệu, rút gọn bè đệm dày)!' : 'Đã khôi phục đầy đủ hợp âm gốc!');
  }

  // ---- 3. Smart Phrase Detection & Interactive Difficulty Chart ----
  function detectPhrases(q) {
    if (!q || !q.notes?.length) return [];
    const bars = q.bars || 1, meter = q.meter || 4;
    // Signature per bar using melodic RH pitch intervals (relative transposition-invariant!)
    const sigs = [];
    for (let b = 0; b < bars; b++) {
      const rNs = q.notes.filter(n => n.hand === 'R' && n.t >= b * meter && n.t < (b + 1) * meter).sort((a, b) => a.t - b.t || b.m - a.m);
      const top = rNs.filter((n, i) => i === 0 || n.t > rNs[i - 1].t + 0.05).slice(0, 8);
      if (!top.length) { sigs.push(''); continue; }
      sigs.push(top.map((n, i) => i === 0 ? 'R' : (n.m - top[i - 1].m)).join(','));
    }
    const phraseLen = bars >= 16 ? 4 : bars >= 8 ? 4 : Math.max(2, Math.ceil(bars / 2));
    const phrases = [];
    const seen = new Map();
    for (let b = 0; b < bars; b += phraseLen) {
      const to = Math.min(bars, b + phraseLen);
      const key = sigs.slice(b, to).join('|');
      let tag = '';
      if (key.replace(/\|/g, '').length > 2) {
        if (seen.has(key)) tag = 'Giống câu ' + seen.get(key);
        else seen.set(key, phrases.length + 1);
      }
      phrases.push({ idx: phrases.length + 1, from: b + 1, to, tag });
    }
    return phrases;
  }

  function difficultyChartHTML(q) {
    const stats = q.plan?.barStats || [];
    if (!stats.length) return '';
    const errMap = state.heat?.[q.id] || {};
    const barsHTML = stats.map(bs => {
      const errs = errMap[bs.bar - 1] || 0;
      const cls = errs > 0 ? 'err' : bs.score >= 55 ? 'hard' : bs.score >= 28 ? 'mid' : 'easy';
      const h = Math.max(12, Math.min(100, bs.score));
      return `<button type="button" class="diffBar ${cls}" data-act="jumpBarLoop" data-id="${bs.bar}" title="Ô ${bs.bar} · Độ khó ${bs.score}/100${errs ? ' · ' + errs + ' lỗi' : ''} (bấm để lặp nhanh)">
        <i style="height:${h}%"></i>
      </button>`;
    }).join('');
    const phrases = detectPhrases(q);
    const phraseHTML = phrases.length
      ? `<div class="phraseRow">${phrases.map(ph => `<button type="button" class="chip mini" data-act="loopPhrase" data-id="${ph.from}-${ph.to}">Câu ${ph.idx} (Ô ${ph.from}–${ph.to})${ph.tag ? ' · ' + ph.tag : ''}</button>`).join('')}</div>`
      : '';
    return `<div class="diffWrap">
      <div class="diffHead"><b>Bản đồ độ khó từng ô nhịp</b><small>Bấm cột bất kỳ để lặp nhanh ô đó · Đỏ = từng bấm nhầm</small></div>
      <div class="diffChart">${barsHTML}</div>
      ${phraseHTML}
    </div>`;
  }

  // ---- 4. Count-in (1-2-3-4 audible & visual beat lead-in) ----
  let countInTimer = null;
  function cancelCountIn() {
    if (countInTimer) { clearInterval(countInTimer); countInTimer = null; }
    const el = $('#countInBadge'); if (el) el.remove();
  }
  function runWithCountIn(q, onDone) {
    cancelCountIn();
    if (!state.countIn || !ensureAudio()) { onDone(); return; }
    const beats = Math.min(4, Math.max(2, q.meter || 4));
    const stepMs = Math.max(220, Math.round(60000 / Math.max(40, (findTempo(q, beat).bpm || 90) * (state.rate || 1))));
    let left = beats;
    const badge = document.createElement('div');
    badge.id = 'countInBadge';
    badge.className = 'countInBadge';
    $('#player')?.appendChild(badge);
    const tick = () => {
      if (view !== 'phong-tap') { cancelCountIn(); return; }
      badge.textContent = String(beats - left + 1);
      audio.tick(audio.time() + 0.01, left === beats);
      left--;
      if (left < 0) { cancelCountIn(); onDone(); }
    };
    tick();
    countInTimer = setInterval(tick, stepMs);
  }

  return {
    openMidiInModal, scanInputs, updateMidiBadge, listInputs,
    openTransposeModal, toggleEasyMode, rebuildFromSnapshot, autoEasyKeyShift,
    detectPhrases, difficultyChartHTML, runWithCountIn, cancelCountIn
  };
})();
