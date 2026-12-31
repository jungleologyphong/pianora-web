'use strict';
// Standard MIDI Files with smart musical transcription:
// - Adaptive duplet + triplet + 32nd-note quantization
// - Automatic key estimation & voice-leading enharmonic spelling (D#->E, Bb->A)
// - Measure-boundary note splitting with ties (keeps playback seamless!)
// - Exact standard rest decomposition + full-measure rests
// - CC64 sustain pedal -> calligraphic Ped. ___| spans
// - Dynamic two-hand separation & DP ergonomic fingering

function readSMF(input){
 const data=input instanceof Uint8Array?input:new Uint8Array(input);
 const dv=new DataView(data.buffer,data.byteOffset,data.byteLength);
 let at=0,end=data.length;
 const fail=text=>{throw Error(text)};
 const check=n=>{if(!Number.isSafeInteger(n)||n<0||at+n>end)fail('Tệp MIDI bị thiếu dữ liệu hoặc bị cắt giữa chừng.')};
 const byte=()=>{check(1);return data[at++]};
 const u16=()=>{check(2);const n=dv.getUint16(at);at+=2;return n};
 const u32=()=>{check(4);const n=dv.getUint32(at);at+=4;return n};
 const tag=()=>String.fromCharCode(byte(),byte(),byte(),byte());
 function vlq(){
  let n=0;
  for(let j=0;j<4;j++){const b=byte();n=n*128+(b&127);if(b<128)return n}
  return fail('Dữ liệu thời gian MIDI không hợp lệ.');
 }
 if(data.length<14||tag()!=='MThd')fail('Không có phần đầu MThd. Hãy chọn đúng tệp MIDI (.mid, .midi).');
 const len=u32();check(len);if(len<6)fail('Phần đầu tệp MIDI không hợp lệ.');
 const format=u16(),nTracks=u16(),ppq=u16();
 if(format>1||!nTracks||nTracks>256)fail('Pianora hỗ trợ tệp MIDI chuẩn loại 0 hoặc 1, tối đa 256 rãnh.');
 if(!ppq||ppq&0x8000)fail('Tệp dùng đồng bộ SMPTE. Hãy xuất MIDI dùng số xung mỗi nốt đen (PPQ).');
 at=8+len;
 const tempos=[],times=[],keySigs=[],pedalsRaw=[],instruments=new Map(),notes=[];let title='',unknown=0,percussion=0,outOfRange=0;
 for(let tr=0;tr<nTracks;tr++){
  end=data.length;
  while(at+4<=data.length&&tag()!=='MTrk'){const skip=u32();check(skip);at+=skip}
  if(at+4>data.length)break;
  const size=u32();check(size);end=at+size;
  let tick=0,last=0,name='';
  const open=new Map();
  const close=(obj,off)=>{
   if(!obj)return;
   obj.end=Math.max(obj.start+1,off);
   if(notes.length>=24000)fail('Tệp có hơn 24.000 nốt. Hãy xuất riêng đoạn piano cần tập.');
   notes.push(obj);
  };
  while(at<end){
   tick+=vlq();
   let ev=byte();
   if(ev<128){if(!last)fail('MIDI bị mất thông tin kênh.');at--;ev=last}
   if(ev===255){
    last=0;
    const meta=byte(),length=vlq();check(length);
    if(meta===3&&length){
     const str=new TextDecoder().decode(data.subarray(at,at+Math.min(250,length)));
     name=plainText(str,'');if(!title)title=name;
    }
    if(meta===81&&length===3){
     const us=data[at]*65536+data[at+1]*256+data[at+2];
     if(us>0)tempos.push({tick,us});
    }
    if(meta===88&&length>=2){const n=data[at],d=2**data[at+1];times.push({tick,n,d})}
    if(meta===89&&length===2){const sf=data[at]>127?data[at]-256:data[at],mi=data[at+1];keySigs.push({tick,sf,mi})}
    at+=length;
    if(meta===47)break;
    continue;
   }
   if(ev===240||ev===247){last=0;const size=vlq();check(size);at+=size;continue}
   if(ev>=240)fail('Sự kiện MIDI hệ thống chưa được hỗ trợ.');
   last=ev;
   const type=ev>>4,ch=ev&15,key=byte(),vel=(type===12||type===13)?0:byte();
   if(key>127||vel>127)fail('Giá trị nốt MIDI không hợp lệ.');
   if(type===11&&key===64&&ch!==9){pedalsRaw.push({tick,on:vel>=64});continue}
   if(type!==8&&type!==9)continue;
   const noteOn=type===9&&vel>0;
   if(ch===9){if(noteOn)percussion++;continue}
   if(key<21||key>108){if(noteOn)outOfRange++;continue}
   const id=tr+'-'+ch,token=ch*128+key;
   if(!instruments.has(id))instruments.set(id,{id,tr,ch,name,count:0,sum:0});
   const part=instruments.get(id);
   if(noteOn){
    part.count++;part.sum+=key;
    if(!open.has(token))open.set(token,[]);
    open.get(token).push({start:tick,m:key,v:vel,id});
    if(open.get(token).length>512)fail('Có quá nhiều phím giữ cùng lúc.');
   }else{const q=open.get(token);if(q?.length)close(q.shift(),tick)}
  }
  for(const q of open.values())for(const obj of q){close(obj,Math.max(tick,obj.start+ppq/2));unknown++}
  for(const inst of instruments.values())if(inst.tr===tr)inst.name=name||('Rãnh '+(tr+1));
  at=end;
 }
 if(!notes.length)fail('Không có nốt thuộc 88 phím đàn. Kênh 10 dành cho trống nên được bỏ qua.');
 notes.sort((a,b)=>a.start-b.start||a.m-b.m);times.sort((a,b)=>a.tick-b.tick);tempos.sort((a,b)=>a.tick-b.tick);
 const parts=[...instruments.values()].filter(x=>x.count>0).map(x=>({...x,mean:x.sum/x.count}));
 const sig=times.find(x=>x.tick===0)||times[0]||{n:4,d:4};
 if(![2,4,8,16].includes(sig.d)||sig.n<1||sig.n>24)fail('Số chỉ nhịp đầu bản MIDI chưa được hỗ trợ.');
 const den=sig.d,meter=sig.n;
 const zeroTempo=tempos.filter(t=>t.tick===0).at(-1)?.us||500000;
 const bpm=60e6/zeroTempo*den/4;
 const change=times.some(s=>s.n!==meter||s.d!==den);
 return {title,format,ppq,den,meter,notes,parts,tempos,keySigs,pedalsRaw,bpm,change,unknown,percussion,outOfRange};
}

function defaultAssignments(mid){
 const parts=mid.parts,mode={};
 for(const part of parts){
  const label=part.name.toLowerCase();
  if(/\bleft\b|\blh\b|tay trái|bass/.test(label))mode[part.id]='L';
  else if(/\bright\b|\brh\b|tay phải|melody/.test(label))mode[part.id]='R';
  else if(parts.length===2&&Math.abs(parts[0].mean-parts[1].mean)>4)mode[part.id]=part.mean<parts.find(x=>x!==part).mean?'L':'R';
  else mode[part.id]='split';
 }
 return mode;
}

// Smart voice-leading enharmonic pitch spelling given key signature fifths
function spellMIDIPitch(m,fifths,nextM){
 const pc=m%12, oct=Math.floor(m/12)-1;
 const SHARP_PC=[['C',0],['C',1],['D',0],['D',1],['E',0],['F',0],['F',1],['G',0],['G',1],['A',0],['A',1],['B',0]];
 const FLAT_PC =[['C',0],['D',-1],['D',0],['E',-1],['E',0],['F',0],['G',-1],['G',0],['A',-1],['A',0],['B',-1],['B',0]];
 // Check key signature preference first
 const ksMap=typeof keySigMap==='function'?keySigMap(fifths):new Map();
 const stepLetters=['C','D','E','F','G','A','B'];
 const pcBase=[0,2,4,5,7,9,11];
 for(let d=0;d<7;d++){
  const alt=ksMap.get(d)||0;
  if(((pcBase[d]+alt)%12+12)%12===pc){
   return {stepLetter:stepLetters[d],stepOct:oct-(d===6&&alt===1&&pc===0?1:0)+(d===0&&alt===-1&&pc===11?1:0),stepAlter:alt,preferFlat:alt<0};
  }
 }
 // Chromatic accidental: use local voice-leading direction (step UP = sharp, step DOWN = flat!)
 let useFlat=fifths<0;
 if(nextM!==undefined){
  const diff=nextM-m;
  if(diff===1||diff===2)useFlat=false; // D# -> E, G# -> A!
  else if(diff===-1||diff===-2)useFlat=true; // Bb -> A!
 }
 const [stepLetter,stepAlter]=useFlat?FLAT_PC[pc]:SHARP_PC[pc];
 return {stepLetter,stepOct:oct,stepAlter,preferFlat:stepAlter<0};
}

// Adaptive quantization: tests duplet grid (1/32) vs triplet grid (1/12 of quarter)
function smartSnapBeat(v,den){
 const dGrid=den/32; // e.g., 4/32=0.125 (32nd in 4/4), 8/32=0.25 (32nd in 3/8)
 const tGrid=den/12; // triplet 8th/16th!
 const sd=Math.round(v/dGrid)*dGrid, ed=Math.abs(v-sd);
 const st=Math.round(v/tGrid)*tGrid, et=Math.abs(v-st);
 // Prefer clean duplet grid unless triplet is noticeably closer!
 return (et+0.008<ed&&ed>0.03)?Math.round(st*1e5)/1e5:Math.round(sd*1e5)/1e5;
}

function midiPiece(mid,config,id,raw){
 const {ppq,meter,den}=mid, unit=den/(ppq*4);
 // Support 'auto' (smart 1/32 + triplet), '16th', '8th', or 'raw'
 const qMode=config.quantMode||(config.snap?'16th':'auto');
 const quant16=den/16, quant8=den/8;
 const quantFn=v=>{
  if(qMode==='8th')return Math.round(v/quant8)*quant8;
  if(qMode==='16th')return Math.round(v/quant16)*quant16;
  if(qMode==='auto')return smartSnapBeat(v,den);
  return Math.round(v*1e5)/1e5;
 };
 const minD=qMode==='raw'?.01:(qMode==='8th'?quant8:qMode==='16th'?quant16:den/32);
 const splitLine=config.split??60;
 const useDynamicSplit=config.splitMode==='dynamic'||(config.splitMode!=='fixed'&&Object.values(config.modes||{}).includes('split'));
 // Precompute dynamic contour split threshold per onset (sliding-window median + large-gap contour!)
 const dynHand=new Map();
 if(useDynamicSplit){
  const splitNotes=mid.notes.filter(n=>config.modes[n.id]==='split');
  const byTime=new Map();
  for(const n of splitNotes){
   const k=Math.round(n.start*unit*4);
   if(!byTime.has(k))byTime.set(k,[]);
   byTime.get(k).push(n);
  }
  const winBeats=meter*2;
  let lastSplit=60;
  for(const n of splitNotes){
   const tBeat=n.start*unit;
   const sim=byTime.get(Math.round(tBeat*4))||[n];
   if(sim.length>=2){
    const sorted=sim.map(x=>x.m).sort((a,b)=>a-b);
    let maxGap=0,gapCut=lastSplit;
    for(let i=1;i<sorted.length;i++){
     const g=sorted[i]-sorted[i-1];
     if(g>maxGap){maxGap=g;gapCut=(sorted[i]+sorted[i-1])/2}
    }
    if(maxGap>=10)lastSplit=clamp(gapCut,48,72);
   }else{
    const win=splitNotes.filter(x=>Math.abs(x.start*unit-tBeat)<=winBeats).map(x=>x.m).sort((a,b)=>a-b);
    const med=win[Math.floor(win.length/2)]??60;
    lastSplit=clamp(lastSplit*.55+med*.45,50,70);
   }
   dynHand.set(n,n.m<lastSplit?'L':'R');
  }
 }
 const handOf=n=>config.modes[n.id]==='split'?(dynHand.get(n)||(n.m<splitLine?'L':'R')):config.modes[n.id];
 const enabled=mid.notes.filter(n=>['L','R'].includes(handOf(n)));
 if(!enabled.length)throw Error('Hãy giữ lại ít nhất một rãnh để tập.');

 // Detect key signature BEFORE spelling notes (use FF 59 meta or Krumhansl estimate!)
 let fifths=0, keyLabel='Piano', mode='major';
 if(mid.keySigs?.length){
  fifths=mid.keySigs[0].sf; mode=mid.keySigs[0].mi?'minor':'major';
  keyLabel=typeof keyNameFromFifths==='function'?keyNameFromFifths(fifths,mode):'Piano';
 }else if(typeof PianoraCoach!=='undefined'){
  const est=PianoraCoach.estimateKey(enabled.map(n=>({m:n.m,d:Math.max(.1,(n.end-n.start)*unit)})));
  fifths=est.fifths; mode=est.mode; keyLabel=est.name;
 }

 // Smart pickup/anacrusis preservation: align start to bar boundary unless very short pickup!
 const firstBeat=enabled[0].start*unit;
 const barOffset=Math.floor(firstBeat/meter)*meter;

 const notes=[], unique=new Map();
 const chordTol=qMode==='raw'?0.03:0.005;
 const minGlitchBeats=0.025;
 for(let idx=0;idx<enabled.length;idx++){
  const n=enabled[idx];
  const rawD=(n.end-n.start)*unit;
  if(qMode!=='raw'&&rawD<minGlitchBeats&&enabled.length>20)continue; // strip stray MIDI micro-glitches
  const rawT=n.start*unit-barOffset, rawEnd=n.end*unit-barOffset;
  let t=quantFn(rawT), end=quantFn(rawEnd);
  if(end<=t)end=t+minD;
  const d=Math.max(minD,Math.round((end-t)*1e5)/1e5);
  const hand=handOf(n);
  // Prevent duplicate identical notes starting at same quantized slot
  const key=hand+'-'+Math.round(t/0.01)+'-'+n.m;
  if(unique.has(key)){
   const ex=unique.get(key);ex.d=Math.max(ex.d,d);ex.v=Math.max(ex.v,n.v);continue;
  }
  // Voice-leading spelling using next note in same hand
  let nextM;
  for(let k=idx+1;k<Math.min(enabled.length,idx+8);k++){
   if(handOf(enabled[k])===hand&&enabled[k].m!==n.m&&Math.abs(enabled[k].start-n.start)>ppq/16){nextM=enabled[k].m;break}
  }
  const spell=spellMIDIPitch(n.m,fifths,nextM);
  const obj={m:n.m,t,d,v:n.v,hand,id:'mid'+notes.length,...spell};
  unique.set(key,obj);notes.push(obj);
 }
 notes.sort((a,b)=>a.t-b.t||a.m-b.m);

 // Clip overlapping re-struck identical keys in same hand
 const lastSame=new Map();
 for(const n of notes){
  const key=n.hand+'-'+n.m, prior=lastSame.get(key);
  if(prior&&prior.t+prior.d>n.t)prior.d=Math.max(minD/2,Math.round((n.t-prior.t)*1e5)/1e5);
  lastSame.set(key,n);
 }

 // Group simultaneous notes cleanly (tolerance for human-played chords)
 const rawGroups=[], groupMap=new Map();
 let maxT=0;
 for(const n of notes){
  maxT=Math.max(maxT,n.t+n.d);
  // Snap close chord onsets together inside same hand
  let matchG=null;
  const bar=Math.floor((n.t+.0001)/meter);
  const slotKey=n.hand+'-'+Math.round(n.t/(chordTol||.005));
  if(groupMap.has(slotKey))matchG=groupMap.get(slotKey);
  if(!matchG){
   matchG={hand:n.hand,t:n.t,bar,d:n.d,notes:[]};
   groupMap.set(slotKey,matchG);rawGroups.push(matchG);
  }else{
   n.t=matchG.t;
  }
  matchG.notes.push(n);
 }
 const bars=Math.max(1,Math.ceil((maxT-.0001)/meter));
 if(bars>1500)throw Error('Bản nhạc vượt 1.500 ô nhịp. Hãy cắt ngắn tệp MIDI trước khi thêm.');

 // Standard note/rest duration ladder (includes 32nd, 16th, dotted, 8th, quarter, half, whole!)
 const cuts=[4,3,2,1.5,1,.75,.5,.375,.25,.1875,.125].map(x=>Math.round(x*den/4*1e5)/1e5);
 const snapCut=val=>cuts.reduce((a,b)=>Math.abs(a-val)<Math.abs(b-val)?a:b);

 // Run ergonomic DP fingering solver on logical playback groups BEFORE splitting ties!
 const wide=rawGroups.some(g=>g.notes.length>5);
 if(typeof PianoraCoach!=='undefined'){
  PianoraCoach.solveFingering(rawGroups,'R');
  PianoraCoach.solveFingering(rawGroups,'L');
 }

 // Split notes cleanly across barlines with tie arcs & fill exact rests per bar!
 const written=[];
 for(const arm of ['R','L']){
  const armGroups=rawGroups.filter(g=>g.hand===arm).sort((a,b)=>a.t-b.t);
  // Expand any event that crosses a bar boundary into tied fragments strictly inside each measure
  const barFragments=Array.from({length:bars},()=>[]);
  for(const g of armGroups){
   const mainD=Math.max(den/32,Math.min(...g.notes.map(n=>n.d)));
   let curT=g.t, rem=Math.max(den/32,mainD);
   // Preserve real continuous playback length on the first note object
   g.notes.forEach(n=>{if(n.d>mainD+.05)n.realD=n.d});
   let firstPart=true;
   while(rem>0.02){
    const b=Math.floor((curT+.0001)/meter);
    if(b>=bars)break;
    const room=(b+1)*meter-curT;
    const chunk=Math.min(rem,room);
    const snapD=Math.min(room,snapCut(chunk));
    const effD=Math.max(den/32,Math.round(snapD*1e5)/1e5);
    const fragNotes=g.notes.map(n=>firstPart?n:{...n,t:curT,d:effD,isTieCont:true,tie:rem-effD>0.02,f:0});
    if(firstPart&&rem-effD>0.02)fragNotes.forEach(n=>{n.tie=true;n.realD=n.realD??g.notes[0].d});
    const frag={hand:arm,bar:b,t:Math.round(curT*1e5)/1e5,d:effD,notes:fragNotes,voice:1};
    // Detect triplet duration precisely
    const normD=effD*(4/den);
    if([0.33333,0.66667,0.16667].some(x=>Math.abs(normD-x)<0.02))frag.tuplet=3;
    barFragments[b].push(frag);
    curT+=effD;rem-=effD;firstPart=false;
   }
  }

  for(let b=0;b<bars;b++){
   const frags=barFragments[b].sort((a,b)=>a.t-b.t);
   if(!frags.length)continue; // Empty bar -> renderSystem draws authentic centered full-measure rest!
   let t=b*meter;
   const bEnd=(b+1)*meter;
   const addRests=to=>{
    while(to-t>den/32-0.005){
     const span=Math.min(to,bEnd)-t;
     const d=cuts.find(c=>c<=span+.008)||span;
     written.push({hand:arm,bar:b,t:Math.round(t*1e5)/1e5,d,notes:[]});
     t+=d;
    }
   };
   for(const fg of frags){
    addRests(fg.t);
    written.push(fg);
    t=Math.max(t,fg.t+fg.d);
   }
   addRests(bEnd);
  }
 }

 // Polyphonic voice separation (voice 1 vs voice 2 when overlapping notes in same hand differ strongly in duration)
 for(const arm of ['R','L']){
  for(let b=0;b<bars;b++){
   const bGroups=written.filter(g=>g.hand===arm&&g.bar===b&&g.notes.length).sort((a,b)=>a.t-b.t);
   if(bGroups.length<2)continue;
   for(let i=0;i<bGroups.length-1;i++){
    const cur=bGroups[i], nxt=bGroups[i+1];
    const curEnd=cur.t+cur.d;
    if(curEnd>nxt.t+0.12&&Math.abs(cur.d-nxt.d)>=den/8){
     const curAvg=cur.notes.reduce((s,n)=>s+n.m,0)/cur.notes.length;
     const nxtAvg=nxt.notes.reduce((s,n)=>s+n.m,0)/nxt.notes.length;
     if(curAvg<nxtAvg){cur.voice=2;nxt.voice=1}
     else{cur.voice=1;nxt.voice=2}
    }
   }
  }
 }

 // Build pedal spans from CC64 events, OR suggest automatic harmonic pedal spans when CC64 is absent!
 const pedals=[];let pStart=null, autoPedal=false;
 const sortedPed=(mid.pedalsRaw||[]).slice().sort((a,b)=>a.tick-b.tick);
 for(const ev of sortedPed){
  const t=Math.max(0,ev.tick*unit-barOffset);
  if(ev.on){if(pStart!==null&&t>pStart+.08)pedals.push({t:pStart,end:t});pStart=t}
  else if(pStart!==null){if(t>pStart+.08)pedals.push({t:pStart,end:t});pStart=null}
 }
 if(pStart!==null)pedals.push({t:pStart,end:bars*meter});
 if(!pedals.length&&notes.some(n=>n.hand==='L')){
  autoPedal=true;
  for(let b=0;b<bars;b++){
   const bassInBar=notes.filter(n=>n.hand==='L'&&n.t>=b*meter&&n.t<(b+1)*meter);
   if(bassInBar.length)pedals.push({t:b*meter,end:(b+1)*meter-0.2});
  }
 }

 const changes=[{t:0,bpm:mid.bpm,seconds:0}];
 for(const tempo of mid.tempos){
  const t=Math.max(0,tempo.tick*unit-barOffset),bpm=60e6/tempo.us*den/4;
  const prev=changes.at(-1);
  if(t===prev.t){prev.bpm=bpm;continue}
  if(bpm===prev.bpm)continue;
  changes.push({t,bpm,seconds:prev.seconds+(t-prev.t)*60/prev.bpm});
 }

 const title=plainText(config.title,'MIDI của tôi');
 const tempoSym=den===8?'♪':'♩';
 const tempoText=tempoSym+' = '+Math.round(changes[0].bpm);
 const source='Tệp MIDI cá nhân · đã tự chuyển thành bài luyện tập & khắc nốt chuẩn. '
  +(useDynamicSplit?'Tách 2 tay thông minh theo đường giai điệu động. ':'Cắt tay cố định tại '+noteName(splitLine,true)+'. ')
  +(qMode==='auto'?'Lượng tử hóa thông minh (1/32 + liên ba). ':qMode==='8th'?'Làm tròn móc đơn (1/8) dễ đọc. ':qMode==='16th'?'Làm tròn móc kép (1/16). ':'Giữ nguyên thời điểm MIDI gốc. ')
  +(autoPedal?'Gợi ý '+pedals.length+' đoạn Pedal theo phách trầm. ':pedals.length?'Đã đọc '+pedals.length+' đoạn Pedal CC64. ':'')
  +(wide?'Có hợp âm > 5 nốt trên một tay. ':'')
  +(mid.change?'Dùng số chỉ nhịp đầu tiên. ':'')
  +(mid.percussion?'Đã bỏ kênh trống 10. ':'')
  +(mid.outOfRange?'Đã bỏ '+mid.outOfRange+' nốt ngoài 88 phím.':'');

 const scoreObj={
  id,title,composer:'MIDI cá nhân',level:0,genre:'MIDI',local:true,midi:true,cover:30,
  bars,meter,den,total:bars*meter,key:keyLabel,fifths,bpm:changes[0].bpm,tempoText,
  changes,pedals,groups:written.sort((a,b)=>a.t-b.t),notes,steps:[...new Set(notes.map(n=>n.t))],
  source,rawMidi:raw,config
 };
 if(typeof PianoraCoach!=='undefined')PianoraCoach.convertToLesson(scoreObj);
 return scoreObj;
}

function findTempo(q,x,by='t'){
 if(!q.changes)return {t:0,bpm:q.bpm,seconds:0};
 let lo=0,hi=q.changes.length;
 while(lo+1<hi){const mid=(lo+hi)>>1;if(q.changes[mid][by]<=x)lo=mid;else hi=mid}
 return q.changes[lo];
}
function secondsAt(q,t){const pt=findTempo(q,t);return pt.seconds+(t-pt.t)*60/pt.bpm}
function beatAt(q,s){const pt=findTempo(q,s,'seconds');return pt.t+(s-pt.seconds)*pt.bpm/60}
function displayBeats(d){return String(Math.round(d*100)/100).replace('.',',')}

// Store binary MIDI source and chosen import config locally
const midiStore='pianora-midi-v1';
function midiDb(action,value){
 return new Promise((resolve,reject)=>{
  let req;
  try{req=indexedDB.open(midiStore,1)}catch(e){reject(e);return}
  req.onupgradeneeded=()=>req.result.createObjectStore('files',{keyPath:'id'});
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Dữ liệu đang bận.'));
  req.onsuccess=()=>{
   const db=req.result;
   try{
    const tr=db.transaction('files',action==='getAll'?'readonly':'readwrite');
    const store=tr.objectStore('files'),result=action==='getAll'?store.getAll():store[action](value);
    tr.oncomplete=()=>{db.close();resolve(result.result)};tr.onabort=tr.onerror=()=>{db.close();reject(tr.error)};
   }catch(e){db.close();reject(e)}
  };
 });
}
async function midiStorage(action,value){
 const key=midiStore+'-backup';
 let secondary=[];try{secondary=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
 let dbOK=true,result;
 try{result=await midiDb(action,value)}catch{dbOK=false}
 if(action==='getAll'){
  const entries=dbOK?result:[];
  for(const item of secondary)if(!entries.some(r=>r.id===item.id))entries.push({...item,bytes:Uint8Array.from(atob(item.data),c=>c.charCodeAt(0))});
  return entries;
 }
 if(action==='delete'){
  if(!dbOK&&!secondary.some(s=>s.id===value))throw Error('Không thể xóa bản nhạc.');
  if(secondary.length)localStorage.setItem(key,JSON.stringify(secondary.filter(s=>s.id!==value)));return;
 }
 if(!dbOK){
  let str='';const arr=new Uint8Array(value.bytes);
  for(let j=0;j<arr.length;j+=16384)str+=String.fromCharCode(...arr.subarray(j,j+16384));
  secondary.push({id:value.id,config:value.config,data:btoa(str)});localStorage.setItem(key,JSON.stringify(secondary));
 }
}
async function restoreMIDI(){
 const entries=await midiStorage('getAll');
 for(const item of entries){
  try{
   if(!/^midi-[0-9]+$/.test(item.id)||byId[item.id])continue;
   const score=midiPiece(readSMF(item.bytes),item.config,item.id,item.bytes);
   byId[item.id]=score;library.push(score);
  }catch{}
 }
}
let pendingMidi=null, editingMidiId=null;
function trackRangeLabel(mid,partId){
 const ns=mid.notes.filter(n=>n.id===partId);
 if(!ns.length)return '';
 const lo=Math.min(...ns.map(n=>n.m)), hi=Math.max(...ns.map(n=>n.m));
 return noteName(lo,true,'en')+'–'+noteName(hi,true,'en');
}
function openMidiConfigDialog(mid,bytes,initConfig,existingId=null){
 editingMidiId=existingId;
 pendingMidi={mid,bytes};
 const modes=initConfig.modes||defaultAssignments(mid);
 const splitMode=initConfig.splitMode||'dynamic';
 const splitVal=initConfig.split??60;
 const qMode=initConfig.quantMode||'auto';
 const opts=[['split','Chia 2 tay'],['L','Tay trái'],['R','Tay phải'],['off','Bỏ qua']];
 dialog(existingId?'Cấu hình lại MIDI · '+escapeHtml(initConfig.title):'Thêm MIDI vào thư viện',
  '<div class="mid-meta">MIDI '+mid.format+' · '+mid.notes.length.toLocaleString('vi-VN')+' nốt · '+mid.meter+'/'+mid.den+' · '+Math.round(mid.bpm)+' BPM'+(mid.pedalsRaw?.length?' · Pedal CC64':'')+'</div>'+
  '<label class="field">Tên bản nhạc<input id="midiTitle" maxlength="95" value="'+escapeHtml(initConfig.title||'Bản MIDI')+'"></label>'+
  '<h3 class="track-h">Chọn rãnh và phân tay</h3>'+
  '<div class="mid-tracks">'+mid.parts.map((part,i)=>'<label><span>'+escapeHtml(part.name)+'<small>Kênh '+(part.ch+1)+' · '+part.count+' nốt · '+trackRangeLabel(mid,part.id)+'</small></span><select aria-label="Phân tay rãnh '+(i+1)+'" data-part="'+part.id+'">'+opts.map(([v,n])=>'<option value="'+v+'" '+(modes[part.id]===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>').join('')+'</div>'+
  '<label class="mid-split">Kiểu tách 2 tay<select id="midiSplitMode"><option value="dynamic" '+(splitMode==='dynamic'?'selected':'')+'>Thông minh theo đường giai điệu động</option><option value="fixed" '+(splitMode==='fixed'?'selected':'')+'>Cắt cố định tại một nốt</option></select></label>'+
  '<label class="mid-split" id="midiSplitRow">Tay phải bắt đầu từ<select id="midiSplit">'+[48,53,55,57,60,62,64,65,67,72].map(m=>'<option value="'+m+'" '+(m===splitVal?'selected':'')+'>'+noteName(m,true)+' ('+noteName(m,true,'en')+')</option>').join('')+'</select></label>'+
  '<label class="mid-split">Độ mịn khắc nốt<select id="midiQuant"><option value="auto" '+(qMode==='auto'?'selected':'')+'>Thông minh (1/32 + liên ba — khuyên dùng)</option><option value="16th" '+(qMode==='16th'?'selected':'')+'>Làm tròn móc kép (1/16)</option><option value="8th" '+(qMode==='8th'?'selected':'')+'>Làm tròn móc đơn (1/8 — dễ đọc)</option><option value="raw" '+(qMode==='raw'?'selected':'')+'>Giữ nguyên thời điểm MIDI gốc</option></select></label>'+
  '<p class="source">Tự nhận diện giọng, tách dấu thăng/giáng theo hướng giai điệu, lọc nốt lỗi siêu ngắn, nối tie qua vạch nhịp, đọc pedal CC64 và gợi ý số ngón công thái học (DP).</p><p id="midiError" role="alert"></p>',
  existingId?action('applyMidiReconfig','Áp dụng thay đổi','check','primary'):(action('addMidi','Thêm vào thư viện','','')+action('practiceMidi','Thêm và tập ngay','piano')),'guide');
 const toggle=()=>{
  const hasSplit=$$('[data-part]').some(el=>el.value==='split');
  $('#midiSplitMode').closest('.mid-split').hidden=!hasSplit;
  $('#midiSplitRow').hidden=!hasSplit||$('#midiSplitMode').value!=='fixed';
 };
 $$('[data-part]').forEach(el=>el.onchange=toggle);
 $('#midiSplitMode').onchange=toggle;
 toggle();
}
function editMidiPiece(q){
 if(!q?.midi||!q.rawMidi)return;
 try{
  const mid=readSMF(q.rawMidi);
  openMidiConfigDialog(mid,q.rawMidi,q.config||{title:q.title,modes:defaultAssignments(mid),split:60,splitMode:'dynamic',quantMode:'auto'},q.id);
 }catch(e){toast('Không đọc lại được dữ liệu MIDI gốc: '+e.message)}
}
async function chooseMidi(file){
 if(!file)return;
 try{
  if(file.size>8000000)throw Error('Vui lòng dùng tệp MIDI dưới 8 MB.');
  const bytes=new Uint8Array(await file.arrayBuffer()),mid=readSMF(bytes);
  const title=plainText(file.name.replace(/\.(mid|midi)$/i,'').replaceAll('_',' '),mid.title||'Bản MIDI');
  openMidiConfigDialog(mid,bytes,{title,modes:defaultAssignments(mid),split:60,splitMode:'dynamic',quantMode:'auto'},null);
 }catch(e){dialog('Không đọc được MIDI','<p>'+escapeHtml(e.message)+'</p>',action('close','Đã hiểu'))}
}
async function addMidi(practiceNow,reconfig=false){
 if(!pendingMidi)return;
 const {mid,bytes}=pendingMidi;
 const quantMode=$('#midiQuant')?.value||'auto';
 const splitMode=$('#midiSplitMode')?.value||'dynamic';
 const config={title:$('#midiTitle').value,modes:Object.fromEntries($$('[data-part]').map(el=>[el.dataset.part,el.value])),split:+$('#midiSplit').value,splitMode,quantMode,snap:quantMode==='16th'};
 const id=(reconfig&&editingMidiId)?editingMidiId:('midi-'+Date.now());
 const buttons=$$('.dialog-bottom button');
 buttons.forEach(el=>el.disabled=true);
 try{
  const duplicate=!reconfig&&library.find(q=>q.midi&&JSON.stringify(q.config)===JSON.stringify(config)&&q.rawMidi.length===bytes.length&&bytes.every((v,i)=>q.rawMidi[i]===v));
  const score=duplicate||midiPiece(mid,config,id,bytes);
  if(!duplicate){
   try{await midiStorage('put',{id,bytes,config})}
   catch{throw Error('Không lưu được MIDI. Hãy kiểm tra dung lượng và quyền lưu dữ liệu của trình duyệt.')}
   if(reconfig&&byId[id]){
    const idx=library.findIndex(x=>x.id===id);
    if(idx>=0)library[idx]=score;
    byId[id]=score;
   }else{byId[id]=score;library.push(score)}
  }
  pendingMidi=null;editingMidiId=null;modal.close();
  if(reconfig||practiceNow)openPiece(score.id);
  else{route();genre='MIDI';$('#genre').value=genre;listCards()}
  toast(reconfig?'Đã khắc lại bản nhạc MIDI theo cấu hình mới!':duplicate?'Bản MIDI này đã có trong thư viện.':'Đã chuyển “'+score.title+'” thành bản nhạc & bài luyện tập!');
 }catch(e){if($('#midiError'))$('#midiError').textContent=e.message}
 finally{buttons.forEach(el=>el.disabled=false)}
}
// Pure-JS Standard MIDI File Type 0 exporter (saves transposed / simplified / edited arrangement!)
function buildSimpleSMF(q){
 const ppq=480, den=q.den||4, unit=4/den;
 const writeVLQ=val=>{
  let v=Math.max(0,Math.floor(val));const out=[v&0x7f];
  while((v>>=7)>0)out.unshift((v&0x7f)|0x80);
  return out;
 };
 const events=[];
 const usPerQ=Math.round(60e6/Math.max(24,(q.bpm||100)*unit));
 events.push({tick:0,data:[0xff,0x51,0x03,(usPerQ>>16)&255,(usPerQ>>8)&255,usPerQ&255]});
 for(const n of q.notes){
  const t0=Math.round(n.t*unit*ppq);
  const t1=Math.max(t0+20,Math.round((n.t+(n.realD??n.d))*unit*ppq));
  const vel=clamp(Math.round((n.v||88)*(n.hand==='L'?0.8:1)),24,120);
  events.push({tick:t0,data:[0x90,n.m,vel]});
  events.push({tick:t1,data:[0x80,n.m,0]});
 }
 events.sort((a,b)=>a.tick-b.tick||(a.data[0]-b.data[0]));
 const track=[];let prevTick=0;
 for(const ev of events){
  track.push(...writeVLQ(ev.tick-prevTick),...ev.data);
  prevTick=ev.tick;
 }
 track.push(0x00,0xff,0x2f,0x00);
 const hdr=[0x4d,0x54,0x68,0x64,0,0,0,6,0,0,0,1,(ppq>>8)&255,ppq&255];
 const len=track.length;
 const mtrk=[0x4d,0x54,0x72,0x6b,(len>>24)&255,(len>>16)&255,(len>>8)&255,len&255,...track];
 return new Uint8Array([...hdr,...mtrk]);
}
async function deleteMidi(q){
 try{
  await midiStorage('delete',q.id);
  state.saved=state.saved.filter(id=>id!==q.id);
  if(state.last===q.id)state.last='joy';
  if(p===q)p=byId.joy;
  library.splice(library.indexOf(q),1);delete byId[q.id];save();modal.close();
  if(view==='phong-tap')go('thu-vien');else listCards();
 }catch{if(modal.open)modal.close();toast('Chưa gỡ được bản MIDI trên trình duyệt.')}
}
