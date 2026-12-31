'use strict';
// Pianora Tools Module:
// - #2: Play-Along Rhythm Scoring (pitch + ms timing), Real-Data Error Heatmap, Speed Trainer
// - #3: Interactive Fingering / Hand / Articulation / Pedal / Measure Memo Editor (persisted)
// - #4: Full Local JSON Backup & Restore (progress, edits, sheets, heatmap, streak)
// - #9: Daily Practice Streak, Goal & 7-Day History Chart

const PianoraTools = (() => {
  const EDITS_KEY = 'pianora-edits-v1';

  // ---- #3: Persistent Score Edits (fingers, hand, stacc, accent, tie, pedals, bar memos) ----
  function loadAllEdits() {
    try { return JSON.parse(localStorage.getItem(EDITS_KEY) || '{}') || {}; } catch { return {}; }
  }
  function saveAllEdits(all) {
    try { localStorage.setItem(EDITS_KEY, JSON.stringify(all)); } catch {}
  }
  function getEdits(pieceId) { return loadAllEdits()[pieceId] || null; }

  function applyEdits(q) {
    if (!q) return q;
    const ed = getEdits(q.id);
    if (!ed) return q;
    if (ed.notes) {
      for (const n of q.notes) {
        const key = n.id || (n.t + ':' + n.m);
        const ov = ed.notes[key];
        if (!ov) continue;
        if (ov.f >= 1 && ov.f <= 5) n.f = ov.f;
        if (ov.hand === 'L' || ov.hand === 'R') n.hand = ov.hand;
        if (typeof ov.stacc === 'boolean') n.stacc = ov.stacc;
        if (typeof ov.accent === 'boolean') n.accent = ov.accent;
        if (typeof ov.tie === 'boolean') n.tie = ov.tie;
      }
      // Keep groups synchronized if hand changed
      for (const g of q.groups) {
        for (const n of g.notes) {
          const ov = ed.notes[n.id || (n.t + ':' + n.m)];
          if (ov?.f) n.f = ov.f;
          if (ov?.stacc !== undefined) n.stacc = ov.stacc;
          if (ov?.accent !== undefined) n.accent = ov.accent;
          if (ov?.tie !== undefined) n.tie = ov.tie;
        }
      }
    }
    if (ed.pedals) {
      q.pedals = ed.pedals.map(x => ({ ...x }));
    }
    if (ed.memos) {
      q.memos = { ...ed.memos };
    }
    return q;
  }

  function openGroupEditor(q, beatPos) {
    if (!q) return;
    const bar = clamp(Math.floor(beatPos / q.meter), 0, q.bars - 1);
    const nearNotes = q.notes
      .filter(n => Math.abs(n.t - beatPos) <= Math.max(0.25, q.meter * 0.14))
      .sort((a, b) => b.m - a.m);
    const all = loadAllEdits();
    const curEd = all[q.id] || { notes: {}, memos: {} };
    const memo = curEd.memos?.[bar] || '';
    const hasPed = (q.pedals || []).some(pd => Math.floor(pd.t / q.meter) === bar);

    const rows = nearNotes.length
      ? nearNotes.map(n => {
          const nid = n.id || (n.t + ':' + n.m);
          return `<div class="editNoteRow" data-nid="${escapeHtml(nid)}">
            <b>${escapeHtml(noteName(n.m, true, state.labels === 'en' ? 'en' : 'vn', n.preferFlat || (q.fifths || 0) < 0))}</b>
            <label>Ngón<select class="edF">${[1,2,3,4,5].map(f => `<option value="${f}" ${n.f === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
            <label>Tay<select class="edH"><option value="R" ${n.hand === 'R' ? 'selected' : ''}>Phải</option><option value="L" ${n.hand === 'L' ? 'selected' : ''}>Trái</option></select></label>
            <label class="edChk"><input type="checkbox" class="edS" ${n.stacc ? 'checked' : ''}>Stacc</label>
            <label class="edChk"><input type="checkbox" class="edA" ${n.accent ? 'checked' : ''}>Nhấn</label>
            <label class="edChk"><input type="checkbox" class="edT" ${n.tie ? 'checked' : ''}>Tie</label>
          </div>`;
        }).join('')
      : '<p class="source">Không có nốt ngay phách này — bạn vẫn có thể bật Pedal hoặc thêm ghi chú cho ô nhịp.</p>';

    dialog(`Chỉnh sửa ô ${bar + 1} · ${escapeHtml(q.title)}`,
      `<div class="editList">${rows}</div>
       <div class="editBarMeta">
         <label class="snap"><input type="checkbox" id="edPedal" ${hasPed ? 'checked' : ''}> Gắn ký hiệu Pedal (Ped. ___|) cho ô ${bar + 1}</label>
         <label class="field">Ghi chú cá nhân ô ${bar + 1}<input id="edMemo" maxlength="60" placeholder="VD: Nhấn nhẹ tay trái, chậm lại..." value="${escapeHtml(memo)}"></label>
       </div>
       <p class="source">Thay đổi lưu cục bộ trong trình duyệt và sẽ được giữ nguyên khi xuất tệp MusicXML.</p>`,
      action('resetEdits', 'Đặt lại bài này', 'reset', '', q.id) +
      `<button class="btn primary" id="saveEditsBtn">${icon('check', 18)}Lưu chỉnh sửa</button>`,
      'guide');

    const saveBtn = $('#saveEditsBtn');
    if (saveBtn) saveBtn.onclick = () => {
      curEd.notes = curEd.notes || {};
      curEd.memos = curEd.memos || {};
      $$('.editNoteRow').forEach(row => {
        const nid = row.dataset.nid;
        const ov = {
          f: +row.querySelector('.edF').value,
          hand: row.querySelector('.edH').value,
          stacc: row.querySelector('.edS').checked,
          accent: row.querySelector('.edA').checked,
          tie: row.querySelector('.edT').checked
        };
        curEd.notes[nid] = ov;
        const orig = q.notes.find(n => (n.id || (n.t + ':' + n.m)) === nid);
        if (orig) Object.assign(orig, ov);
      });
      const memoVal = $('#edMemo').value.trim();
      if (memoVal) curEd.memos[bar] = memoVal; else delete curEd.memos[bar];
      q.memos = { ...curEd.memos };

      const pedOn = $('#edPedal').checked;
      let peds = (q.pedals || []).slice().filter(pd => Math.floor(pd.t / q.meter) !== bar);
      if (pedOn) peds.push({ t: bar * q.meter, end: (bar + 1) * q.meter - 0.15 });
      peds.sort((a, b) => a.t - b.t);
      q.pedals = peds;
      curEd.pedals = peds;

      all[q.id] = curEd;
      saveAllEdits(all);
      modal.close();
      stage = null; buildStage(); renderSheet(); paint();
      toast(`Đã lưu chỉnh sửa ô ${bar + 1}!`);
    };
  }

  function resetPieceEdits(pieceId) {
    const all = loadAllEdits();
    delete all[pieceId];
    saveAllEdits(all);
    toast('Đã xóa chỉnh sửa tùy biến. Tải lại trang để khôi phục mặc định.');
    modal.close();
    if (byId[pieceId]) { delete byId[pieceId].memos; renderSheet(); paint(); }
  }

  // ---- #2: Error Heatmap & Speed Trainer ----
  function recordMistake(pieceId, beatPos) {
    const q = byId[pieceId];
    if (!q) return;
    const bar = clamp(Math.floor(beatPos / q.meter), 0, q.bars - 1);
    state.heat = state.heat || {};
    state.heat[pieceId] = state.heat[pieceId] || {};
    state.heat[pieceId][bar] = Math.min(20, (state.heat[pieceId][bar] || 0) + 1);
    save();
  }

  function getHeatmapHotspots(q) {
    const h = state.heat?.[q?.id];
    if (!h) return [];
    const entries = Object.entries(h)
      .map(([b, cnt]) => ({ from: +b + 1, to: +b + 1, count: +cnt, heat: Math.min(1, +cnt / 6), realError: true }))
      .filter(x => x.count > 0);
    return entries;
  }

  function recordBestScore(pieceId, pct, avgMs, mode) {
    state.scores = state.scores || {};
    const prev = state.scores[pieceId] || { bestPct: 0, runs: 0, cleanStreak: 0 };
    prev.runs++;
    if (pct >= prev.bestPct) { prev.bestPct = pct; prev.bestMs = avgMs; prev.mode = mode; }
    if (pct >= 95) prev.cleanStreak = (prev.cleanStreak || 0) + 1;
    else prev.cleanStreak = 0;
    state.scores[pieceId] = prev;
    save();
    return prev;
  }

  function checkSpeedTrainer(pieceId, pct) {
    if (!state.speedTrainer) return null;
    const rec = state.scores?.[pieceId];
    if (pct >= 95 && rec && rec.cleanStreak >= 2 && state.rate < 1) {
      const nextRate = Math.min(1, Math.round((state.rate + 0.05) * 100) / 100);
      if (nextRate > state.rate) {
        state.rate = nextRate;
        rec.cleanStreak = 0;
        save();
        return nextRate;
      }
    }
    return null;
  }

  // ---- #9: Daily Streak, Practice Goal & 7-Day History ----
  function todayKey(offsetDays = 0) {
    const d = new Date(Date.now() + offsetDays * 86400000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addPracticeSeconds(secs) {
    if (!(secs > 0)) return;
    state.secs = (state.secs || 0) + secs;
    state.history = state.history || {};
    const t = todayKey();
    state.history[t] = (state.history[t] || 0) + secs;
    // Update streak whenever user logs >= 20 seconds on a new day
    if (state.history[t] >= 20) {
      const y = todayKey(-1);
      if (state.lastDay !== t) {
        state.streak = (state.lastDay === y ? (state.streak || 0) : 0) + 1;
        state.lastDay = t;
      }
    }
    // Keep last 45 days only to stay lightweight
    const keys = Object.keys(state.history).sort();
    if (keys.length > 45) for (const k of keys.slice(0, keys.length - 45)) delete state.history[k];
    save();
  }
  function weeklyChartHTML() {
    const goal = Math.max(5, +(state.dailyGoalMin || 15));
    const hist = state.history || {};
    const days = Array.from({ length: 7 }, (_, i) => {
      const k = todayKey(i - 6);
      const mins = Math.round((hist[k] || 0) / 60 * 10) / 10;
      const pct = Math.min(100, Math.round(mins / goal * 100));
      const d = new Date(Date.now() + (i - 6) * 86400000);
      const lbl = ['CN','T2','T3','T4','T5','T6','T7'][d.getDay()];
      return { lbl, mins, pct, today: i === 6 };
    });
    const todayMin = days[6].mins;
    return `<div class="streakBox">
      <div class="streakHead">
        <span>🔥 Chuỗi ngày tập: <b>${state.streak || 0} ngày</b></span>
        <span>Hôm nay: <b>${todayMin} / ${goal} phút</b></span>
      </div>
      <div class="weekBars">${days.map(d => `<div class="wCol ${d.today ? 'today' : ''}">
        <div class="wTrack"><i style="height:${d.pct}%"></i></div>
        <small>${d.lbl}</small>
      </div>`).join('')}</div>
      <label class="goalPick">Mục tiêu mỗi ngày<select id="dailyGoalSel">${[10,15,20,30,45].map(m => `<option value="${m}" ${goal === m ? 'selected' : ''}>${m} phút</option>`).join('')}</select></label>
    </div>`;
  }

  // ---- #4: Full Local JSON Backup & Restore ----
  function exportBackup() {
    const payload = {
      app: 'Pianora',
      version: 2,
      exportedAt: new Date().toISOString(),
      state: JSON.parse(localStorage.getItem('pianora-v1') || '{}'),
      edits: loadAllEdits(),
      sheets: typeof getStoredSheets === 'function' ? getStoredSheets() : [],
      audioPrefs: {
        model: localStorage.getItem('pianora-audio-model'),
        monitor: localStorage.getItem('pianora-audio-monitor'),
        reverb: localStorage.getItem('pianora-audio-reverb'),
        lid: localStorage.getItem('pianora-audio-lid')
      }
    };
    const stamp = todayKey();
    downloadLocal(JSON.stringify(payload, null, 2), `pianora-backup-${stamp}.json`, 'application/json');
    toast('Đã xuất tệp sao lưu JSON thành công!');
  }

  async function importBackup(file) {
    if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      if (!obj || obj.app !== 'Pianora' || typeof obj.state !== 'object') {
        throw Error('Tệp JSON không phải bản sao lưu hợp lệ của Pianora.');
      }
      // Merge progress safely (union done/saved, keep newer history/drills/edits)
      const mergedDone = [...new Set([...(state.done || []), ...(obj.state.done || [])])];
      const mergedSaved = [...new Set([...(state.saved || []), ...(obj.state.saved || [])])];
      state = { ...defaultState, ...state, ...obj.state, done: mergedDone, saved: mergedSaved };
      save();
      if (obj.edits && typeof obj.edits === 'object') {
        saveAllEdits({ ...loadAllEdits(), ...obj.edits });
      }
      if (Array.isArray(obj.sheets)) {
        const cur = typeof getStoredSheets === 'function' ? getStoredSheets() : [];
        const existingIds = new Set(cur.map(s => s.id));
        const mergedSheets = [...cur];
        for (const s of obj.sheets) {
          if (s?.id && (s.xml || s.abc) && !existingIds.has(s.id)) {
            mergedSheets.push(s);
            try {
              const parsed = s.abc ? parseABC(s.abc, s.id) : parseMusicXML(s.xml, s.id);
              byId[s.id] = parsed; library.push(parsed);
            } catch {}
          }
        }
        try { localStorage.setItem(localScoresKey, JSON.stringify(mergedSheets)); } catch {}
      }
      if (obj.audioPrefs) {
        Object.entries(obj.audioPrefs).forEach(([k, v]) => {
          if (v !== null && v !== undefined) try { localStorage.setItem('pianora-audio-' + k, v); } catch {}
        });
      }
      document.documentElement.dataset.theme = state.theme || 'light';
      modal.close();
      route();
      toast('Đã khôi phục toàn bộ dữ liệu từ bản sao lưu!');
    } catch (e) {
      toast('Lỗi khôi phục: ' + e.message);
    }
  }

  return {
    applyEdits, getEdits, openGroupEditor, resetPieceEdits,
    recordMistake, getHeatmapHotspots, recordBestScore, checkSpeedTrainer,
    addPracticeSeconds, weeklyChartHTML, exportBackup, importBackup
  };
})();
