'use strict';
// Ergonomic DP piano fingering solver, chord detector, key estimator,
// and automatic Sheet-to-Guided-Lesson converter (100% local, zero network).

const PianoraCoach = (() => {
  const PC_NAMES_SHARP = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  const PC_NAMES_FLAT  = ['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];

  // Max comfortable span (semitones) and ideal span between finger pairs (f1 < f2, 1-indexed)
  const SPAN = {
    '1-2': [1, 3, 6], '1-3': [2, 5, 9], '1-4': [3, 7, 11], '1-5': [4, 9, 13],
    '2-3': [1, 2, 4], '2-4': [2, 4, 7], '2-5': [3, 6, 9],
    '3-4': [1, 2, 4], '3-5': [2, 4, 6], '4-5': [1, 2, 3]
  };

  // Krumhansl-Schmuckler tonal profiles
  const MAJ_PROF = [6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];
  const MIN_PROF = [6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];

  function corr(a, b) {
    const ma = a.reduce((s, x) => s + x, 0) / 12;
    const mb = b.reduce((s, x) => s + x, 0) / 12;
    let num = 0, da = 0, db = 0;
    for (let i = 0; i < 12; i++) {
      const xa = a[i] - ma, xb = b[i] - mb;
      num += xa * xb; da += xa * xa; db += xb * xb;
    }
    return da && db ? num / Math.sqrt(da * db) : 0;
  }

  function estimateKey(notes) {
    if (!notes?.length) return { fifths: 0, mode: 'major', name: Cmajor, pc: 0 };
    const hist = new Array(12).fill(0);
    for (const n of notes) hist[n.m % 12] += Math.max(0.25, n.d || 0.5);
    const majFifths = [0,-5,2,-3,4,-1,6,1,-4,3,-2,5];
    const minFifths = [-3,4,-1,6,1,-4,3,-2,5,0,-5,2];
    let best = { score: -99, fifths: 0, mode: 'major', pc: 0 };
    for (let pc = 0; pc < 12; pc++) {
      const rot = Array.from({ length: 12 }, (_, i) => hist[(pc + i) % 12]);
      const scM = corr(rot, MAJ_PROF);
      if (scM > best.score) best = { score: scM, fifths: majFifths[pc], mode: 'major', pc };
      const scm = corr(rot, MIN_PROF);
      if (scm > best.score) best = { score: scm, fifths: minFifths[pc], mode: 'minor', pc };
    }
    return {
      fifths: best.fifths,
      mode: best.mode,
      pc: best.pc,
      name: typeof keyNameFromFifths === 'function' ? keyNameFromFifths(best.fifths, best.mode) : Cmajor
    };
  }

  // Ergonomic chord fingering enumeration (sorted ascending by pitch)
  function chordCandidates(sorted, hand, fixed) {
    const k = sorted.length;
    if (!k) return [[]];
    if (k > 5) {
      return [sorted.map((_, i) => {
        const f = clamp(1 + Math.round(i * 4 / (k - 1)), 1, 5);
        return hand === 'R' ? f : 6 - f;
      })];
    }
    const out = [];
    const cur = new Array(k);
    function dfs(idx, lastPos) {
      if (idx === k) { out.push(cur.slice()); return; }
      const lo = lastPos + 1, hi = 5 - (k - 1 - idx);
      for (let pos = lo; pos <= hi; pos++) {
        // pos 1..5 corresponds to finger 1..5 (R) or 5..1 (L)
        const f = hand === 'R' ? pos : 6 - pos;
        if (fixed[idx] && fixed[idx] !== f) continue;
        cur[idx] = f;
        dfs(idx + 1, pos);
      }
    }
    dfs(0, 0);
    if (!out.length) {
      return [sorted.map((n, i) => fixed[i] || (hand === 'R' ? clamp(i + 1, 1, 5) : clamp(5 - i, 1, 5)))];
    }
    return out;
  }

  function chordInternalCost(sorted, fingers, hand) {
    let cost = 0;
    for (let i = 0; i < sorted.length; i++) {
      const m = sorted[i].m, f = fingers[i];
      if (isBlack(m) && f === 1) cost += sorted.length > 2 ? 4.5 : 8;
      if (isBlack(m) && f === 5 && sorted.length <= 2) cost += 2.5;
      for (let j = i + 1; j < sorted.length; j++) {
        const a = Math.min(f, fingers[j]), b = Math.max(f, fingers[j]);
        const span = Math.abs(sorted[j].m - sorted[i].m);
        const [minS, idealS, maxS] = SPAN[a + '-' + b] || [1, 3, 12];
        if (span > maxS) cost += 20 + (span - maxS) * 10;
        else if (span < minS) cost += (minS - span) * 3;
        else cost += Math.abs(span - idealS) * 0.45;
      }
    }
    // Slight preference for thumb/index/middle on inner notes
    if (sorted.length === 3) {
      const sig = (hand === 'R' ? fingers : fingers.slice().reverse()).join('');
      const dist = sorted[2].m - sorted[0].m;
      if (dist <= 9 && sig === '135') cost -= 1.2;
      if (dist >= 8 && sig === '125') cost -= 0.8;
    }
    return cost;
  }

  function transCost(prevSorted, prevF, curSorted, curF, hand, dt) {
    // Representative anchor pair: lowest or melody/outer note depending on hand
    let cost = 0;
    const pN = prevSorted.length, cN = curSorted.length;
    const fast = dt < 0.6 ? 1.35 : 1.0;

    if (pN === 1 && cN === 1) {
      const m1 = prevSorted[0].m, m2 = curSorted[0].m;
      const f1 = prevF[0], f2 = curF[0];
      const diff = (m2 - m1) * (hand === 'R' ? 1 : -1); // + = outward (toward pinky)
      const fdiff = f2 - f1;
      const absSemis = Math.abs(m2 - m1);

      if (m1 === m2) {
        cost += (f1 === f2 ? 0.2 : 1.1 * (dt < 0.35 ? 0.4 : 1));
      } else if (f1 === f2) {
        // Same finger on different pitch — penalize heavily in legato/fast passages
        cost += absSemis > 10 ? 4.5 : (9.5 * fast);
      } else if (diff > 0 && fdiff > 0) {
        // Natural outward step (e.g. R ascending 1->2->3)
        const a = Math.min(f1, f2), b = Math.max(f1, f2);
        const [minS, idealS, maxS] = SPAN[a + '-' + b];
        if (absSemis > maxS) cost += 7 + (absSemis - maxS) * 2.2;
        else if (absSemis < minS) cost += 3;
        else cost += Math.abs(absSemis - idealS) * 0.65;
      } else if (diff < 0 && fdiff < 0) {
        // Natural inward step (e.g. R descending 3->2->1)
        const a = Math.min(f1, f2), b = Math.max(f1, f2);
        const [minS, idealS, maxS] = SPAN[a + '-' + b];
        if (absSemis > maxS) cost += 7 + (absSemis - maxS) * 2.2;
        else if (absSemis < minS) cost += 3;
        else cost += Math.abs(absSemis - idealS) * 0.65;
      } else if (diff > 0 && fdiff < 0) {
        // Thumb-under (R ascending 3->1, 4->1, 2->1)
        if (f2 === 1 && (f1 === 3 || f1 === 4 || f1 === 2) && absSemis <= 3 && !isBlack(m2)) {
          cost += f1 === 3 ? (absSemis <= 2 ? 0.9 : 3.2) : f1 === 4 ? (absSemis <= 2 ? 1.85 : 3.8) : 3.5;
          if (isBlack(m1)) cost -= 0.7; // crossing from black key to white thumb is very comfy!
        } else if (f2 === 1 && isBlack(m2)) {
          cost += 12;
        } else {
          cost += 8.5 + absSemis * 1.1; // awkward non-thumb finger crossing
        }
      } else if (diff < 0 && fdiff > 0) {
        // Finger-over thumb (R descending 1->3, 1->4)
        if (f1 === 1 && (f2 === 3 || f2 === 4 || f2 === 2) && absSemis <= 5 && !isBlack(m1)) {
          cost += f2 === 3 ? 1.6 : f2 === 4 ? 2.0 : 2.9;
          if (isBlack(m2)) cost -= 0.7;
        } else if (f1 === 1 && isBlack(m1)) {
          cost += 12;
        } else {
          cost += 8.5 + absSemis * 1.1;
        }
      }

      // Discourage 4-5 alternation when 1-2-3 available for fast runs
      if (dt < 0.55 && ((f1 === 4 && f2 === 5) || (f1 === 5 && f2 === 4))) cost += 0.9;
      if (absSemis <= 2 && f1 === 5 && f2 === 1) cost += 6;
    } else {
      // Chord-to-note or chord-to-chord: reward minimal hand center shift & common-tone same finger
      const pc = prevSorted.reduce((s, n) => s + n.m, 0) / pN;
      const cc = curSorted.reduce((s, n) => s + n.m, 0) / cN;
      cost += Math.abs(cc - pc) * 0.28;
      // Same pitch prefers same finger
      for (let i = 0; i < cN; i++) {
        const pi = prevSorted.findIndex(x => x.m === curSorted[i].m);
        if (pi >= 0) cost += (prevF[pi] === curF[i] ? -1.4 : 0.8);
      }
      // Track outer edge continuity
      const pTop = prevSorted[pN - 1], cTop = curSorted[cN - 1];
      if (Math.abs(cTop.m - pTop.m) === 0 && prevF[pN - 1] === curF[cN - 1]) cost -= 0.9;
    }
    return cost;
  }

  function solveFingering(groups, hand) {
    const seq = groups
      .filter(g => g.hand === hand && g.notes?.length)
      .sort((a, b) => a.t - b.t);
    if (!seq.length) return false;
    let estimated = false;

    // Limit DP complexity on gigantic MIDIs by solving in overlapping windows
    const layers = seq.map(g => {
      const sorted = g.notes.slice().sort((a, b) => a.m - b.m);
      const fixed = sorted.map(n => (n.f >= 1 && n.f <= 5) ? n.f : 0);
      if (fixed.some(f => f === 0)) estimated = true;
      const cands = chordCandidates(sorted, hand, fixed);
      return {
        t: g.t, sorted, cands,
        emit: cands.map(f => chordInternalCost(sorted, f, hand))
      };
    });

    const N = layers.length;
    const dp = new Array(N);
    const back = new Array(N);
    dp[0] = layers[0].emit.slice();
    // Textbook starting preference: thumb (1) on ascending white-key start, avoid thumb/pinky on black keys
    if (layers[0].sorted.length === 1) {
      const m0 = layers[0].sorted[0].m;
      layers[0].cands.forEach((f, ci) => {
        if (isBlack(m0) && (f[0] === 1 || f[0] === 5)) dp[0][ci] += 3.5;
        else if (!isBlack(m0) && N > 2 && layers[1].sorted[0].m > m0) {
          dp[0][ci] += hand === 'R' ? (f[0] === 1 ? -1.4 : f[0] * 0.4) : (f[0] === 5 ? -1.2 : (6 - f[0]) * 0.3);
        }
      });
    }
    for (let i = 1; i < N; i++) {
      const prev = layers[i - 1], cur = layers[i];
      const dt = Math.max(0.05, cur.t - prev.t);
      const M = cur.cands.length, PM = prev.cands.length;
      dp[i] = new Float64Array(M);
      back[i] = new Int16Array(M);
      for (let c = 0; c < M; c++) {
        let bestV = Infinity, bestP = 0;
        for (let pr = 0; pr < PM; pr++) {
          const val = dp[i - 1][pr] + (dt > 3.5 ? 0 : transCost(prev.sorted, prev.cands[pr], cur.sorted, cur.cands[c], hand, dt));
          if (val < bestV) { bestV = val; bestP = pr; }
        }
        dp[i][c] = bestV + cur.emit[c];
        back[i][c] = bestP;
      }
    }
    // Slight landing preference for pinky (5 in R) on top peak of ascending phrase
    if (N > 1 && layers[N - 1].sorted.length === 1 && layers[N - 1].sorted[0].m > layers[N - 2].sorted[0].m && !isBlack(layers[N - 1].sorted[0].m)) {
      layers[N - 1].cands.forEach((f, ci) => {
        if (hand === 'R' && f[0] === 5) dp[N - 1][ci] -= 1.2;
        if (hand === 'R' && f[0] === 1) dp[N - 1][ci] += 3.0;
        if (hand === 'L' && f[0] === 1) dp[N - 1][ci] -= 1.0;
      });
    }
    let lastBest = 0;
    for (let c = 1; c < dp[N - 1].length; c++) {
      if (dp[N - 1][c] < dp[N - 1][lastBest]) lastBest = c;
    }
    for (let i = N - 1; i >= 0; i--) {
      const chosen = layers[i].cands[lastBest];
      layers[i].sorted.forEach((n, idx) => { n.f = chosen[idx]; });
      if (i > 0) lastBest = back[i][lastBest];
    }
    return estimated;
  }

  // Automatic chord recognition for live lead-sheet symbols
  const CHORD_TEMPLATES = [
    ['', [0,4,7]], ['m', [0,3,7]], ['dim', [0,3,6]], ['aug', [0,4,8]],
    ['maj7', [0,4,7,11]], ['m7', [0,3,7,10]], ['7', [0,4,7,10]], ['m7b5', [0,3,6,10]],
    ['dim7', [0,3,6,9]], ['sus4', [0,5,7]], ['sus2', [0,2,7]], ['6', [0,4,7,9]],
    ['m6', [0,3,7,9]], ['add9', [0,2,4,7]]
  ];

  function detectChords(notes, bars, meter, fifths = 0) {
    if (!notes?.length || !bars) return [];
    const names = fifths < 0 ? PC_NAMES_FLAT : PC_NAMES_SHARP;
    const out = [];
    const step = meter >= 4 ? meter / 2 : meter;
    for (let bar = 0; bar < bars; bar++) {
      for (let off = 0; off < meter - 0.01; off += step) {
        const s = bar * meter + off, e = s + step;
        const active = notes.filter(n => n.t < e - 0.01 && n.t + n.d > s + 0.01);
        if (active.length < 3) continue;
        const weights = new Array(12).fill(0);
        let lowest = 127;
        for (const n of active) {
          const ov = Math.min(e, n.t + n.d) - Math.max(s, n.t);
          weights[n.m % 12] += Math.max(0.1, ov) * (n.hand === 'L' ? 1.45 : 1.0);
          if (n.m < lowest) lowest = n.m;
        }
        const bassPC = lowest % 12;
        let best = { score: 0, label: '' };
        for (let root = 0; root < 12; root++) {
          for (const [suf, ivs] of CHORD_TEMPLATES) {
            let match = 0, miss = 0, extra = 0;
            const set = new Set(ivs.map(v => (root + v) % 12));
            for (let pc = 0; pc < 12; pc++) {
              if (set.has(pc)) { if (weights[pc] > 0.05) match += weights[pc]; else miss += 1.2; }
              else if (weights[pc] > 0.15) extra += weights[pc] * 0.85;
            }
            const totalW = match + extra || 1;
            let score = (match - extra * 0.65) / totalW - miss * 0.12;
            if (root === bassPC) score += 0.22;
            if (ivs.length === 3) score += 0.08;
            if (score > best.score && match > 0.5 && miss < 1.3) {
              best = { score, label: names[root] + suf };
            }
          }
        }
        if (best.score >= 0.65 && (!out.length || out.at(-1).label !== best.label)) {
          out.push({ t: Math.round(s * 1e5) / 1e5, bar, label: best.label });
        }
      }
    }
    return out;
  }

  // Analyze difficulty per measure and build a personalized guided practice plan
  function analyzePiece(q) {
    if (!q || !q.notes?.length) return null;
    const meter = q.meter || 4, bars = q.bars || 1;
    const barStats = [];
    for (let b = 0; b < bars; b++) {
      const s = b * meter, e = s + meter;
      const bn = q.notes.filter(n => n.t >= s - 0.001 && n.t < e - 0.001);
      const rNotes = bn.filter(n => n.hand === 'R').sort((a, b) => a.t - b.t);
      const lNotes = bn.filter(n => n.hand === 'L').sort((a, b) => a.t - b.t);
      const density = bn.length / meter;
      let maxLeap = 0, blacks = 0, fastCount = 0, crossings = 0, bigChord = 0;
      const byStamp = new Map();
      for (const n of bn) {
        if (isBlack(n.m)) blacks++;
        if (n.d <= 0.34) fastCount++;
        const k = n.hand + '@' + n.t;
        byStamp.set(k, (byStamp.get(k) || 0) + 1);
      }
      for (const c of byStamp.values()) if (c > bigChord) bigChord = c;
      for (const arr of [rNotes, lNotes]) {
        for (let i = 1; i < arr.length; i++) {
          if (arr[i].t === arr[i - 1].t) continue;
          const leap = Math.abs(arr[i].m - arr[i - 1].m);
          if (leap > maxLeap) maxLeap = leap;
          const dir = (arr[i].m - arr[i - 1].m) * (arr[i].hand === 'R' ? 1 : -1);
          const fdiff = (arr[i].f || 0) - (arr[i - 1].f || 0);
          if (dir * fdiff < 0 && leap <= 5) crossings++;
        }
      }
      const score = Math.round(clamp(
        density * 9.5 +
        Math.min(18, fastCount * 2.1) +
        Math.max(0, maxLeap - 5) * 3.1 +
        (bn.length ? (blacks / bn.length) * 16 : 0) +
        crossings * 4.5 +
        Math.max(0, bigChord - 2) * 8,
        0, 100
      ));
      const tags = [];
      if (fastCount >= 3) tags.push('chạy nhanh');
      if (maxLeap >= 9) tags.push('nhảy quãng rộng');
      if (crossings >= 1) tags.push('luồn/bắt ngón');
      if (bigChord >= 3) tags.push('hợp âm dày');
      if (bn.length >= 4 && blacks / bn.length >= 0.4) tags.push('nhiều phím đen');
      barStats.push({ bar: b + 1, score, density, maxLeap, fastCount, crossings, bigChord, blacks, count: bn.length, tags });
    }

    const avg = barStats.reduce((s, x) => s + x.score, 0) / bars;
    const peak = Math.max(...barStats.map(x => x.score));
    const estLevel = (avg >= 48 || peak >= 78) ? 2 : (avg >= 24 || peak >= 48) ? 1 : 0;
    const keyInfo = (q.key && q.key !== 'Piano' && q.key !== 'Dấu hóa tại nốt')
      ? { name: q.key, fifths: keyFifths(q.key), mode: keyMode(q.key) }
      : estimateKey(q.notes);

    // Pick top 3 distinct hotspot ranges (sorted by bar difficulty)
    const hotspots = [];
    const sortedBars = barStats.slice().filter(x => x.count > 0).sort((a, b) => b.score - a.score);
    for (const bs of sortedBars) {
      if (hotspots.length >= 3 || bs.score < 22) break;
      const from = Math.max(1, bs.bar - (bars > 6 ? 0 : 0));
      const to = Math.min(bars, bs.bar + (bars > 3 && bs.bar < bars ? 1 : 0));
      if (hotspots.some(h => !(to < h.from || from > h.to))) continue;
      hotspots.push({
        from, to, score: bs.score,
        reason: bs.tags.length ? bs.tags.join(', ') : 'mật độ nốt cao'
      });
    }
    hotspots.sort((a, b) => a.from - b.from);

    const hasR = q.notes.some(n => n.hand === 'R');
    const hasL = q.notes.some(n => n.hand === 'L');
    const hasBlack = q.notes.some(n => isBlack(n.m));
    const hasTuplet = q.notes.some(n => n.tuplet);
    const hasWide = barStats.some(x => x.maxLeap >= 10);
    const bpm = Math.round(q.bpm || 80);

    // Build structured actionable practice drills
    const drills = [
      { id: 'listen', title: 'Nghe mẫu & đọc tổng thể', desc: 'Cả hai tay ở tốc độ gốc ' + bpm + ' BPM', from: 1, to: bars, hand: 'both', rate: 1, mode: 'listen' }
    ];
    if (hasR) {
      drills.push({ id: 'rh', title: 'Tập riêng tay phải (giai điệu)', desc: 'Ô 1–' + Math.min(bars, 16) + ' · ' + Math.round(bpm * 0.75) + ' BPM', from: 1, to: Math.min(bars, 16), hand: 'R', rate: 0.75, mode: 'practice' });
    }
    if (hasL) {
      drills.push({ id: 'lh', title: 'Tập riêng tay trái (nền đệm)', desc: 'Ô 1–' + Math.min(bars, 16) + ' · ' + Math.round(bpm * 0.75) + ' BPM', from: 1, to: Math.min(bars, 16), hand: 'L', rate: 0.75, mode: 'practice' });
    }
    hotspots.forEach((h, i) => {
      drills.push({
        id: 'hot-' + (i + 1),
        title: 'Lặp đoạn khó ' + (i + 1) + ' (Ô ' + h.from + (h.to > h.from ? '–' + h.to : '') + ')',
        desc: h.reason + ' · Luyện chậm ' + Math.round(bpm * 0.6) + ' BPM',
        from: h.from, to: h.to, hand: 'both', rate: 0.6, mode: 'loop'
      });
    });
    if (bars > 8) {
      const mid = Math.ceil(bars / 2);
      drills.push({ id: 'sec-1', title: 'Ghép nửa đầu (Ô 1–' + mid + ')', desc: 'Tốc độ 75% · ' + Math.round(bpm * 0.75) + ' BPM', from: 1, to: mid, hand: 'both', rate: 0.75, mode: 'loop' });
      drills.push({ id: 'sec-2', title: 'Ghép nửa sau (Ô ' + (mid + 1) + '–' + bars + ')', desc: 'Tốc độ 75% · ' + Math.round(bpm * 0.75) + ' BPM', from: mid + 1, to: bars, hand: 'both', rate: 0.75, mode: 'loop' });
    }
    drills.push({ id: 'slow', title: 'Ghép cả hai tay chậm', desc: 'Toàn bài ở 75% (' + Math.round(bpm * 0.75) + ' BPM)', from: 1, to: bars, hand: 'both', rate: 0.75, mode: 'practice' });
    drills.push({ id: 'full', title: 'Chơi hoàn chỉnh tốc độ gốc', desc: 'Toàn bài ở 100% (' + bpm + ' BPM)', from: 1, to: bars, hand: 'both', rate: 1, mode: 'practice' });

    // Generate concise tailored Vietnamese guide
    const guide = [
      'Bản nhạc được nhận diện ở giọng ' + keyInfo.name + ', nhịp ' + meter + '/' + (q.den || 4) + ', tốc độ ' + bpm + ' BPM (' + bars + ' ô nhịp, ' + q.notes.length + ' nốt).'
    ];
    if (hasR && hasL) guide.push('Luyện tách từng tay ở 75% tốc độ trước khi ghép. Bấm tên “Tay trái” hoặc “Tay phải” trên đàn để tắt tạm bè còn lại.');
    if (hotspots.length) {
      guide.push('Điểm cần chú ý nhất: ' + hotspots.map(h => 'ô ' + h.from + (h.to > h.from ? '–' + h.to : '') + ' (' + h.reason + ')').join('; ') + '. Dùng nút lặp nhanh ở bảng kế hoạch tập để gỡ từng chỗ.');
    }
    if (hasBlack) guide.push('Bài có phím đen — đặt bàn tay hơi sâu vào phía trong phím trắng để ngón 3–4 chạm phím đen thoải mái mà không vặn cổ tay.');
    if (hasWide) guide.push('Có bước nhảy quãng rộng — tập nhìn trước nốt đích bằng mắt thay vì dò từng ngón, và xoay nhẹ cẳng tay.');
    if (hasTuplet) guide.push('Bài có âm hình liên ba (triplet) — đếm đều “1-tắc-ta” trong mỗi phách đen.');

    const uniqueChords = [...new Set((q.chords || []).map(c => c.label))].slice(0, 8);
    if (uniqueChords.length) {
      guide.push('Vòng hợp âm chính gợi ý: ' + uniqueChords.join(' → ') + '.');
    }

    const minutes = clamp(Math.round(bars * (estLevel + 1) * 0.65 + 4), 5, 45);
    const goal = 'Làm chủ “' + q.title + '” (' + keyInfo.name + ', ' + levels[estLevel] + ') qua ' + drills.length + ' bước tập có cấu trúc.';
    const test = 'Chơi liền mạch toàn bài ở tốc độ ' + Math.round(bpm * 0.9) + '–' + bpm + ' BPM, đặc biệt mượt ở các ô ' + (hotspots.length ? hotspots.map(h => h.from).join(', ') : 'chuyển đoạn') + '.';

    return {
      barStats, avgScore: Math.round(avg), peakScore: peak, estLevel,
      keyInfo, hotspots, drills, minutes, goal, guide, test, chords: q.chords || []
    };
  }

  function convertToLesson(piece) {
    if (!piece) return piece;
    // Ensure chords are detected for richer learning experience
    if (!piece.chords || !piece.chords.length) {
      const f = piece.fifths !== undefined ? piece.fifths : estimateKey(piece.notes).fifths;
      piece.chords = detectChords(piece.notes, piece.bars, piece.meter, f);
    }
    const plan = analyzePiece(piece);
    if (!plan) return piece;
    piece.plan = plan;
    if (piece.local && !piece.userEditedKey && (!piece.key || piece.key === 'Piano' || piece.key === 'Dấu hóa tại nốt')) {
      piece.key = plan.keyInfo.name;
      piece.fifths = plan.keyInfo.fifths;
    }
    if (piece.local) {
      piece.level = plan.estLevel;
      piece.minutes = plan.minutes;
      piece.goal = plan.goal;
      piece.guide = plan.guide;
      piece.test = plan.test;
      piece.convertedLesson = true;
    }
    return piece;
  }

  return { solveFingering, detectChords, estimateKey, analyzePiece, convertToLesson };
})();
