'use strict';
// Local sheet importer/exporter: supports uncompressed MusicXML (.musicxml/.xml),
// compressed MusicXML (.mxl) via pure-JS ZIP + DecompressionStream,
// ABC Notation (.abc or pasted text), grace notes, hairpins, slurs, lyrics,
// repeat/volta markers, nav marks, mid-piece key changes, and IndexedDB storage.
// Nothing leaves the user's computer.

const localScoresKey='pianora-sheets-v1';
const sheetIdbName='pianora-sheets-db';
function sheetIdb(task,value){
 return new Promise((resolve,reject)=>{
  let req;
  try{req=indexedDB.open(sheetIdbName,1)}catch(e){reject(e);return}
  req.onupgradeneeded=()=>req.result.createObjectStore('sheets',{keyPath:'id'});
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Bộ nhớ đang bận.'));
  req.onsuccess=()=>{
   const db=req.result;
   try{
    const tx=db.transaction('sheets',task==='getAll'?'readonly':'readwrite');
    const st=tx.objectStore('sheets');
    const op=task==='getAll'?st.getAll():st[task](value);
    tx.oncomplete=()=>{db.close();resolve(op.result)};
    tx.onabort=tx.onerror=()=>{db.close();reject(tx.error)};
   }catch(e){db.close();reject(e)}
  };
 });
}
async function persistSheetRecord(rec){
 try{await sheetIdb('put',rec);return true}catch{}
 try{
  const list=[...getStoredSheets().filter(x=>x.id!==rec.id),rec];
  localStorage.setItem(localScoresKey,JSON.stringify(list));return true;
 }catch{return false}
}
async function removeSheetRecord(id){
 try{await sheetIdb('delete',id)}catch{}
 try{localStorage.setItem(localScoresKey,JSON.stringify(getStoredSheets().filter(r=>r.id!==id)))}catch{}
}
function plainText(t,def){
 return (t||'').replace(/[<>"'&\u0000-\u001F]/g,' ').replace(/\s+/g,' ').trim().slice(0,95)||def;
}
function escapeXML(v){return String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}

function makeMusicXML(q){
 const div=480,den=q.den||4,unit=4/den;
 const ticks=d=>Math.max(1,Math.round(div*d*unit));
 const type=d=>d>=4?'whole':d>=2?'half':d>=1?'quarter':d>=.5?'eighth':d>=.25?'16th':'32nd';
 const fifths=q.fifths!==undefined?q.fifths:(typeof keyFifths==='function'?keyFifths(q.key):0);
 const mode=typeof keyMode==='function'?keyMode(q.key):'major';
 const stepLetters=['C','D','E','F','G','A','B'];
 let xml='<?xml version="1.0" encoding="UTF-8"?>\n<score-partwise version="4.0"><work><work-title>'+escapeXML(q.title)+'</work-title></work><identification><creator type="composer">'+escapeXML(q.composer)+'</creator><rights>'+escapeXML(q.source||'Pianora')+'</rights></identification><part-list><score-part id="P1"><part-name>Piano</part-name><score-instrument id="P1-I1"><instrument-name>Piano</instrument-name></score-instrument><midi-instrument id="P1-I1"><midi-channel>1</midi-channel><midi-program>1</midi-program></midi-instrument></score-part></part-list><part id="P1">\n';
 for(let bar=0;bar<q.bars;bar++){
  xml+='<measure number="'+(bar+1)+'">';
  if(!bar)xml+='<attributes><divisions>480</divisions><key><fifths>'+fifths+'</fifths><mode>'+mode+'</mode></key><time><beats>'+q.meter+'</beats><beat-type>'+den+'</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes><direction placement="above"><direction-type><metronome><beat-unit>'+(den===8?'eighth':'quarter')+'</beat-unit><per-minute>'+Math.round(q.bpm)+'</per-minute></metronome></direction-type><sound tempo="'+(Math.round(q.bpm)*unit)+'"/></direction>';
  for(const hand of ['R','L']){
   const staff=hand==='R'?1:2;let time=bar*q.meter;
   if(hand==='L')xml+='<backup><duration>'+ticks(q.meter)+'</duration></backup>';
   for(const g of q.groups.filter(g=>g.bar===bar&&g.hand===hand).sort((a,b)=>a.t-b.t)){
    if(g.t>time+.0005)xml+='<forward><duration>'+ticks(g.t-time)+'</duration></forward>';
    if(g.t<time-.0005)xml+='<backup><duration>'+ticks(time-g.t)+'</duration></backup>';
    const a=g.notes.length?g.notes:[null];
    a.forEach((n,i)=>{
     const dur=g.d*unit;
     xml+='<note>'+(i?'<chord/>':'');
     if(n){
      const sp=typeof spelledStep==='function'?spelledStep(n,fifths):{w:whiteIndex(n.m),alter:isBlack(n.m)?1:0};
      const step=stepLetters[((sp.w%7)+7)%7];
      const oct=Math.floor(sp.w/7)-1;
      xml+='<pitch><step>'+step+'</step>'+(sp.alter?'<alter>'+sp.alter+'</alter>':'')+'<octave>'+oct+'</octave></pitch>';
     }else xml+='<rest/>';
     xml+='<duration>'+ticks(g.d)+'</duration><voice>'+(g.voice||staff)+'</voice><type>'+type(dur)+'</type>'+([3,1.5,.75,.375].includes(Math.round(dur*1000)/1000)?'<dot/>':'')+'<staff>'+staff+'</staff>';
     if(g.tuplet)xml+='<time-modification><actual-notes>'+g.tuplet+'</actual-notes><normal-notes>'+(g.tuplet===3?2:g.tuplet===6?4:4)+'</normal-notes></time-modification>';
     if(n){
      xml+='<notations>';
      if(n.f)xml+='<technical><fingering>'+n.f+'</fingering></technical>';
      if(n.stacc)xml+='<articulations><staccato/></articulations>';
      if(n.accent)xml+='<articulations><accent/></articulations>';
      xml+='</notations>';
      if(n.lyric)xml+='<lyric><text>'+escapeXML(n.lyric)+'</text></lyric>';
     }
     xml+='</note>';
    });
    time=g.t+g.d;
   }
   if(time<(bar+1)*q.meter-.0005)xml+='<forward><duration>'+ticks((bar+1)*q.meter-time)+'</duration></forward>';
  }
  xml+='</measure>\n';
 }
 return xml+'</part></score-partwise>';
}

function downloadLocal(data,name,type){
 const a=document.createElement('a'),link=URL.createObjectURL(new Blob([data],{type}));
 a.href=link;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(link),30000);
}

function getStoredSheets(){
 try{return JSON.parse(localStorage.getItem(localScoresKey)||'[]').filter(x=>x&&typeof (x.xml||x.abc)==='string'&&/^local-[0-9]+$/.test(x.id))}catch{return []}
}

// =========================================================================
// Pure-JS .MXL (Compressed MusicXML ZIP) Extractor using DecompressionStream
// =========================================================================
async function inflateRaw(bytes){
 if(typeof DecompressionStream==='undefined')throw Error('Trình duyệt này chưa hỗ trợ giải nén .mxl. Hãy xuất tệp .musicxml chưa nén.');
 const ds=new DecompressionStream('deflate-raw');
 const writer=ds.writable.getWriter();
 writer.write(bytes);writer.close();
 const out=await new Response(ds.readable).arrayBuffer();
 return new Uint8Array(out);
}
async function readZipEntries(buffer){
 const u8=new Uint8Array(buffer), dv=new DataView(buffer);
 // Locate End of Central Directory (PK\x05\x06)
 let eocd=-1;
 for(let i=u8.length-22;i>=Math.max(0,u8.length-65558);i--){
  if(dv.getUint32(i,true)===0x06054b50){eocd=i;break}
 }
 if(eocd<0)throw Error('Tệp .mxl không phải định dạng ZIP hợp lệ.');
 const total=dv.getUint16(eocd+10,true);
 let off=dv.getUint32(eocd+16,true);
 const entries=new Map();
 const dec=new TextDecoder();
 for(let i=0;i<total;i++){
  if(dv.getUint32(off,true)!==0x02014b50)break;
  const method=dv.getUint16(off+10,true);
  const compSize=dv.getUint32(off+20,true);
  const nameLen=dv.getUint16(off+28,true);
  const extraLen=dv.getUint16(off+30,true);
  const commentLen=dv.getUint16(off+32,true);
  const localOff=dv.getUint32(off+42,true);
  const name=dec.decode(u8.subarray(off+46,off+46+nameLen));
  off+=46+nameLen+extraLen+commentLen;
  if(dv.getUint32(localOff,true)!==0x04034b50)continue;
  const lName=dv.getUint16(localOff+26,true), lExtra=dv.getUint16(localOff+28,true);
  const dataStart=localOff+30+lName+lExtra;
  const raw=u8.subarray(dataStart,dataStart+compSize);
  let bytes;
  if(method===0)bytes=raw;
  else if(method===8)bytes=await inflateRaw(raw);
  else continue;
  entries.set(name,bytes);
 }
 return entries;
}
async function extractMXL(buffer){
 const entries=await readZipEntries(buffer);
 const dec=new TextDecoder('utf-8');
 let target=null;
 const container=entries.get('META-INF/container.xml');
 if(container){
  const cXml=new DOMParser().parseFromString(dec.decode(container),'application/xml');
  const rf=cXml.querySelector('rootfile')?.getAttribute('full-path');
  if(rf&&entries.has(rf))target=rf;
 }
 if(!target){
  target=[...entries.keys()].find(k=>/\.(musicxml|xml)$/i.test(k)&&!k.startsWith('META-INF/'));
 }
 if(!target)throw Error('Không tìm thấy tệp nhạc MusicXML bên trong tệp .mxl.');
 return dec.decode(entries.get(target));
}

// =========================================================================
// Full-featured MusicXML Parser (ties, tuplets, repeats, dynamics, pedals,
// chord symbols, multi-voice, flats/double-accidentals, mid-piece changes)
// =========================================================================
function parseMusicXML(text,id,opts={}){
 if(text.length>8000000)throw Error('Tệp quá lớn. Hãy chọn bản nhạc dưới 8 MB.');
 if(/<!ENTITY/i.test(text))throw Error('Không thể đọc khai báo thực thể của tệp này.');
 const xml=new DOMParser().parseFromString(text,'application/xml');
 const get=(root,path)=>root?.querySelector(path)?.textContent?.trim()||'';
 if(xml.querySelector('parsererror'))throw Error('Tệp XML bị lỗi cú pháp.');
 if(xml.documentElement.localName==='score-timewise')throw Error('Chưa hỗ trợ score-timewise. Trong MuseScore, hãy xuất lại MusicXML chuẩn (score-partwise).');
 if(xml.documentElement.localName!=='score-partwise')throw Error('Cần tệp MusicXML dạng score-partwise (.musicxml, .xml hoặc .mxl).');

 const allParts=[...xml.documentElement.children].filter(el=>el.localName==='part');
 if(!allParts.length)throw Error('Không tìm thấy bè nhạc (part) nào trong tệp.');
 // Prefer piano part(s) if >2 parts exist
 const partListMeta=[...xml.querySelectorAll('part-list > score-part')].map((sp,idx)=>({
  idx, id:sp.getAttribute('id'), name:(get(sp,'part-name')+' '+get(sp,'instrument-name')).toLowerCase()
 }));
 let chosenParts=allParts;
 if(allParts.length>2){
  const pianoIdx=partListMeta.filter(m=>/piano|keys|keyboard|grand|clav/.test(m.name)).map(m=>m.idx);
  if(pianoIdx.length>=1)chosenParts=pianoIdx.slice(0,2).map(i=>allParts[i]);
  else chosenParts=allParts.slice(0,2);
 }

 const firstSig=xml.querySelector('attributes time');
 const meter=clamp(parseInt(get(firstSig,'beats'),10)||4,1,24);
 const den=[2,4,8,16].includes(parseInt(get(firstSig,'beat-type'),10))?parseInt(get(firstSig,'beat-type'),10):4;
 const rawBars=Math.max(...chosenParts.map(e=>e.querySelectorAll('measure').length));
 if(rawBars<1||rawBars>800)throw Error('Hỗ trợ bản nhạc từ 1 đến 800 ô nhịp (hiện có '+rawBars+').');

 // Optionally unroll repeats OR preserve repeat barlines + 1st/2nd volta brackets visually!
 const primaryMeasures=[...chosenParts[0].querySelectorAll('measure')];
 const order=[];
 const unroll=opts.unrollRepeats!==undefined?opts.unrollRepeats:(rawBars<=120);
 if(unroll && rawBars<=220){
  let repeatStart=0, skipEnding1=false, pass=0;
  for(let i=0;i<primaryMeasures.length;i++){
   const m=primaryMeasures[i];
   const barlines=[...m.querySelectorAll('barline')];
   if(barlines.some(b=>b.querySelector('repeat[direction="forward"]'))){repeatStart=i;pass=0}
   const endingEl=barlines.map(b=>b.querySelector('ending')).find(Boolean);
   const endNum=endingEl?.getAttribute('number')||'';
   if(pass>0&&endNum==='1'&&endingEl?.getAttribute('type')==='start'){skipEnding1=true}
   if(!skipEnding1)order.push(i);
   if(endNum==='1'&&endingEl?.getAttribute('type')==='stop')skipEnding1=false;
   if(barlines.some(b=>b.querySelector('repeat[direction="backward"]'))&&pass===0){
    pass=1;i=repeatStart-1;
    if(order.length>480)break;
   }
  }
 }else{
  for(let i=0;i<rawBars;i++)order.push(i);
 }
 const bars=order.length;
 const barMeta={}, endings=[];
 if(!unroll){
  order.forEach((srcIdx,bar)=>{
   const m=primaryMeasures[srcIdx];if(!m)return;
   const bls=[...m.querySelectorAll('barline')];
   if(bls.some(b=>b.querySelector('repeat[direction="forward"]')))barMeta[bar]={...(barMeta[bar]||{}),repeatStart:true};
   if(bls.some(b=>b.querySelector('repeat[direction="backward"]')))barMeta[bar]={...(barMeta[bar]||{}),repeatEnd:true};
   const endEl=bls.map(b=>b.querySelector('ending')).find(Boolean);
   if(endEl&&endEl.getAttribute('type')==='start'){
    endings.push({bar,len:1,num:(endEl.getAttribute('number')||'1')+'.'});
   }
  });
 }
 const title=plainText(get(xml,'work-title')||get(xml,'movement-title'),'Bản nhạc của tôi');
 const composer=plainText(get(xml,'creator[type="composer"]'),'Bản nhạc cá nhân');
 const initSoundTempo=+xml.querySelector('sound[tempo]')?.getAttribute('tempo')||0;
 const bpm=clamp(Math.round((initSoundTempo||88)*den/4),24,320);
 const fifths=parseInt(get(xml,'attributes key fifths'),10)||0;
 const mode=get(xml,'attributes key mode')==='minor'?'minor':'major';
 const key=keyNameFromFifths(fifths,mode);

 const notes=[], groups=[], groupMap=new Map(), chords=[], dynamics=[], pedals=[], hairpins=[], slurs=[], navMarks=[];
 const keyChanges=[];
 const changes=[{t:0,bpm,seconds:0}];
 let lastTempoBpm=bpm, poly=false, pedalDown=null, openWedge=null, tempoText='';
 const openSlurs=new Map(); // hand+number -> startT
 const pendingGrace=new Map(); // hand -> MIDI pitch
 const fixed=n=>Math.round(n*100000)/100000;
 const openTies=new Map(); // hand+pitch -> active note object

 chosenParts.forEach((part,partIndex)=>{
  const partMeasures=[...part.querySelectorAll('measure')];
  let div=1, curMeter=meter, curDen=den;
  let lastMeasureEnd=0;
  order.forEach((srcIdx,bar)=>{
   const measure=partMeasures[srcIdx];
   if(!measure)return;
   let cursor=0, last=0;
   for(const el of measure.children){
    if(el.localName==='attributes'){
     const num=+get(el,'divisions');if(num>0)div=num;
     const mt=el.querySelector('time');
     if(mt){
      const b=+get(mt,'beats'), d=+get(mt,'beat-type');
      if(b>0&&d>0){curMeter=b;curDen=d}
     }
     const kf=el.querySelector('key fifths');
     if(kf&&partIndex===0&&bar>0){
      const nf=parseInt(kf.textContent,10);
      if(Number.isFinite(nf))keyChanges.push({bar,fifths:nf});
     }
     continue;
    }
    if(el.localName==='direction'){
     const sTempo=+el.querySelector('sound[tempo]')?.getAttribute('tempo');
     if(sTempo>0&&partIndex===0){
      const nb=clamp(Math.round(sTempo*den/4),24,320);
      const tPos=fixed(bar*meter+Math.min(cursor,meter));
      if(nb!==lastTempoBpm){
       const prev=changes.at(-1);
       changes.push({t:tPos,bpm:nb,seconds:prev.seconds+(tPos-prev.t)*60/prev.bpm});
       lastTempoBpm=nb;
      }
     }
     const wordsEl=el.querySelector('words');
     if(wordsEl&&partIndex===0){
      const wt=wordsEl.textContent.trim();
      if(wt){
       if(/^(D\.C\.|D\.S\.|Fine|Coda|To Coda)/i.test(wt))navMarks.push({bar,mark:wt.slice(0,22)});
       else if(!tempoText&&bar===0)tempoText=wt.slice(0,32);
      }
     }
     const wedgeEl=el.querySelector('wedge');
     if(wedgeEl&&partIndex===0){
      const wType=wedgeEl.getAttribute('type'), tPos=fixed(bar*meter+cursor);
      if(wType==='crescendo'||wType==='diminuendo'){
       openWedge={t:tPos,type:wType==='crescendo'?'cresc':'dim'};
      }else if(wType==='stop'&&openWedge){
       if(tPos>openWedge.t+0.2)hairpins.push({t:openWedge.t,end:tPos,type:openWedge.type});
       openWedge=null;
      }
     }
     const dynEl=el.querySelector('dynamics > *');
     if(dynEl&&partIndex===0){
      dynamics.push({t:fixed(bar*meter+cursor),bar,mark:dynEl.localName});
     }
     const pedEl=el.querySelector('pedal');
     if(pedEl){
      const pt=pedEl.getAttribute('type'), tPos=fixed(bar*meter+cursor);
      if(pt==='start'||pt==='change'){
       if(pedalDown!==null)pedals.push({t:pedalDown,end:tPos});
       pedalDown=tPos;
      }else if(pt==='stop'&&pedalDown!==null){
       pedals.push({t:pedalDown,end:tPos});pedalDown=null;
      }
     }
     continue;
    }
    if(el.localName==='harmony'&&partIndex===0){
     const rootStep=get(el,'root root-step');
     const rootAlt=+get(el,'root root-alter')||0;
     const kind=get(el,'kind');
     if(rootStep){
      const altTxt=rootAlt===1?'♯':rootAlt===-1?'♭':rootAlt===2?'𝄪':rootAlt===-2?'𝄫':'';
      const kindMap={major:'',minor:'m',dominant:'7','major-seventh':'maj7','minor-seventh':'m7',diminished:'dim','diminished-seventh':'dim7',augmented:'aug','suspended-fourth':'sus4','suspended-second':'sus2','major-sixth':'6','minor-sixth':'m6','half-diminished':'m7b5','major-ninth':'maj9','minor-ninth':'m9','dominant-ninth':'9'};
      const suf=kindMap[kind]!==undefined?kindMap[kind]:(kind.includes('minor')?'m':kind.includes('7')?'7':'');
      chords.push({t:fixed(bar*meter+cursor),bar,label:rootStep+altTxt+suf});
     }
     continue;
    }
    const rawD=+get(el,'duration');
    const d=(Number.isFinite(rawD)&&rawD>0)?fixed(rawD/div*den/4):0;
    if(el.localName==='backup'){cursor=Math.max(0,cursor-d);continue}
    if(el.localName==='forward'){cursor+=d;continue}
    if(el.localName!=='note')continue;
    if(el.querySelector('grace')){
     // Capture acciaccatura / appoggiatura pitch to attach onto the next principal note!
     const gStep=get(el,'pitch step'), gOct=+get(el,'pitch octave'), gAlt=+get(el,'pitch alter')||0;
     if(gStep in pitchClass){
      const gm=12*(gOct+1)+pitchClass[gStep]+gAlt;
      const gHand=(chosenParts.length===2?partIndex===1:get(el,'staff')==='2')?'L':'R';
      if(gm>=21&&gm<=108)pendingGrace.set(gHand,gm);
     }
     continue;
    }
    if(d<=0)continue;
    const isChord=!!el.querySelector('chord');
    const offset=isChord?last:cursor;
    if(!isChord){last=cursor;cursor+=d}
    // Gracefully handle pickup/overflowing measures instead of rejecting the file
    const scaledOff=curMeter!==meter?offset*meter/curMeter:offset;
    const scaledD=curMeter!==meter?d*meter/curMeter:d;
    const clampedOff=Math.min(Math.max(0,scaledOff),meter-0.02);
    const effD=Math.max(0.05,Math.min(scaledD,meter-clampedOff+0.02));
    const t=fixed(bar*meter+clampedOff);
    const hand=(chosenParts.length===2?partIndex===1:get(el,'staff')==='2')?'L':'R';
    const voice=parseInt(get(el,'voice'),10)||(hand==='R'?1:2);
    const uid=hand+'_'+voice+'_'+t+'_'+effD;
    // Detect tuplet
    const tm=el.querySelector('time-modification');
    const tuplet=tm?parseInt(get(tm,'actual-notes'),10)||0:0;
    if(!groupMap.has(uid)){
     const g={t,d:effD,hand,voice,bar,notes:[]};
     if(tuplet)g.tuplet=tuplet;
     groupMap.set(uid,g);groups.push(g);
    }
    if(!el.querySelector('pitch'))continue;
    const step=get(el,'pitch step'), oct=+get(el,'pitch octave'), alter=+get(el,'pitch alter')||0;
    if(!(step in pitchClass))continue;
    const m=12*(oct+1)+pitchClass[step]+alter;
    if(!Number.isInteger(m)||m<21||m>108)continue;

    // Articulations, lyrics & slurs
    const stacc=!!el.querySelector('notations articulations staccato');
    const accent=!!el.querySelector('notations articulations accent');
    const fermata=!!el.querySelector('notations fermata');
    const lyricTxt=get(el,'lyric text').slice(0,22);
    const slurEl=el.querySelector('notations slur');
    if(slurEl){
     const sKey=hand+':'+(slurEl.getAttribute('number')||'1');
     const sType=slurEl.getAttribute('type');
     if(sType==='start')openSlurs.set(sKey,t);
     else if(sType==='stop'&&openSlurs.has(sKey)){
      const sFrom=openSlurs.get(sKey);openSlurs.delete(sKey);
      if(t>sFrom+0.25&&slurs.length<400)slurs.push({fromT:sFrom,toT:t,hand});
     }
    }
    const tieEls=[...el.querySelectorAll('tie')];
    const tieStart=tieEls.some(te=>te.getAttribute('type')==='start');
    const tieStop=tieEls.some(te=>te.getAttribute('type')==='stop');
    const fRaw=parseInt(get(el,'technical fingering'),10);
    const f=(fRaw>=1&&fRaw<=5)?fRaw:0;

    // If this is a tie continuation, extend the previous note's playable duration!
    const tieKey=hand+':'+m;
    const prevTied=tieStop?openTies.get(tieKey):null;
    if(prevTied){
     prevTied.realD=(prevTied.realD??prevTied.d)+effD;
     if(!tieStart)openTies.delete(tieKey);
    }
    const item={
     m,f,t,d:effD,hand,voice,id:'u'+notes.length,
     stepLetter:step,stepOct:oct,stepAlter:alter,preferFlat:alter<0
    };
    if(pendingGrace.has(hand)){item.gracePitch=pendingGrace.get(hand);pendingGrace.delete(hand)}
    if(lyricTxt&&!isChord)item.lyric=lyricTxt;
    if(stacc)item.stacc=true;
    if(accent)item.accent=true;
    if(fermata)item.fermata=true;
    if(tuplet)item.tuplet=tuplet;
    if(tieStart){item.tie=true;openTies.set(tieKey,item)}
    if(tieStop&&prevTied)item.isTieCont=true;
    groupMap.get(uid).notes.push(item);
    // Do not re-strike tied continuation notes in playback!
    if(!item.isTieCont)notes.push(item);
    if(notes.length>24000)throw Error('Bản nhạc vượt 24.000 nốt. Hãy cắt ngắn đoạn cần tập.');
   }
   lastMeasureEnd=bar*meter+meter;
  });
 });
 if(pedalDown!==null)pedals.push({t:pedalDown,end:bars*meter});
 if(!notes.length)throw Error('Không tìm thấy nốt có cao độ hợp lệ trong tệp.');

 notes.sort((a,b)=>a.t-b.t||a.m-b.m);
 groups.sort((a,b)=>a.t-b.t);
 for(const hand of ['L','R']){
  let until=0;
  for(const g of groups.filter(g=>g.hand===hand&&g.notes.length)){
   if(g.t<until-.001)poly=true;
   until=Math.max(until,g.t+g.d);
  }
 }
 // Use ergonomic DP fingering solver (keeps existing MusicXML fingerings!)
 const estimated=typeof PianoraCoach!=='undefined'
  ?(PianoraCoach.solveFingering(groups,'R')|PianoraCoach.solveFingering(groups,'L'))
  :false;
 // Clean duplicate chord symbols at same beat
 chords.sort((a,b)=>a.t-b.t);
 const dedupChords=[];
 for(const c of chords)if(!dedupChords.length||dedupChords.at(-1).label!==c.label||Math.abs(dedupChords.at(-1).t-c.t)>.1)dedupChords.push(c);

 const source='Bản nhạc cá nhân (MusicXML/MXL) · đã tự chuyển thành bài luyện tập. '
  +(estimated?'Số ngón còn thiếu được giải bằng thuật toán công thái học (DP). ':'')
  +(poly?'Có nhiều bè đồng thời, đã tách thân nốt theo voice. ':'')
  +(order.length>rawBars?'Đã tự mở dấu lặp thành '+order.length+' ô tuyến tính. ':'')
  +(allParts.length>2?'Đã chọn bè piano chính từ tệp nhiều nhạc cụ. ':'');

 const obj={
  id,title,composer,level:0,genre:'Của tôi',local:true,key,fifths,bars,total:bars*meter,
  meter,den,notes,groups,steps:[...new Set(notes.map(n=>n.t))],
  chords:dedupChords,dynamics,pedals,hairpins,slurs,navMarks,barMeta,endings,
  tempoText:tempoText||undefined,keyChanges:keyChanges.length?keyChanges:undefined,
  source,cover:8,bpm,
  changes:changes.length>1?changes:undefined,raw:text
 };
 if(typeof PianoraCoach!=='undefined')PianoraCoach.convertToLesson(obj);
 return obj;
}

// =========================================================================
// ABC Notation Parser (paste or upload .abc files — popular free format!)
// =========================================================================
function parseABC(text,id='local-'+Date.now()){
 const lines=text.replace(/\r/g,'').split('\n').map(l=>l.trim()).filter(Boolean);
 let title='Bản nhạc ABC', composer='ABC cá nhân', meter=4, den=4, unitLen=1/8, bpm=100, fifths=0, mode='major', keyStr='C';
 const body=[];
 const keyToFifths={C:0,G:1,D:2,A:3,E:4,B:5,'F#':6,'C#':7,F:-1,Bb:-2,Eb:-3,Ab:-4,Db:-5,Gb:-6,Cb:-7};
 for(const line of lines){
  if(line.startsWith('%'))continue;
  if(/^[A-Za-z]:/.test(line)){
   const k=line[0].toUpperCase(), v=line.slice(2).trim();
   if(k==='T'&&title==='Bản nhạc ABC')title=plainText(v,'Bản nhạc ABC');
   else if(k==='C')composer=plainText(v,'ABC cá nhân');
   else if(k==='M'){
    if(v==='C'){meter=4;den=4}else if(v==='C|'){meter=2;den=2}
    else{const m=/(\d+)\s*\/\s*(\d+)/.exec(v);if(m){meter=+m[1];den=+m[2]}}
   }else if(k==='L'){const m=/(\d+)\s*\/\s*(\d+)/.exec(v);if(m)unitLen=+m[1]/+m[2]}
   else if(k==='Q'){const m=/(\d+)\s*\/\s*(\d+)\s*=\s*(\d+)/.exec(v);if(m)bpm=Math.round(+m[3]*(+m[1]/+m[2])*(den/4));else{const n=parseInt(v,10);if(n>20)bpm=n}}
   else if(k==='K'){
    keyStr=v.split(/\s+/)[0];
    const m=/^([A-Ga-g][#b]?)(m|min|maj|dor|mix)?/i.exec(keyStr);
    if(m){
     const root=m[1][0].toUpperCase()+(m[1][1]||'');
     mode=/^(m|min)$/i.test(m[2]||'')?'minor':'major';
     const baseF=keyToFifths[root]??0;
     fifths=mode==='minor'?baseF-3:baseF;
    }
   }
  }else body.push(line);
 }
 const raw=body.join(' ').replace(/\|:/g,'|').replace(/:\|/g,'|').replace(/\|\|/g,'|').replace(/\|\]/g,'|').replace(/\[\|/g,'|');
 const ksMap=keySigMap(fifths);
 const pcMap={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
 const beatScale=unitLen*(den); // how many measure beats (of size 1/den) each L unit equals
 const measures=raw.split('|').map(m=>m.trim()).filter(Boolean);
 if(!measures.length)throw Error('Không tìm thấy nốt nhạc hợp lệ trong đoạn ABC.');
 const notes=[], groups=[], chords=[];
 const fixed=n=>Math.round(n*100000)/100000;

 measures.forEach((mStr,bar)=>{
  let t=0, tupLeft=0, tupScale=1;
  const barAcc=new Map();
  let i=0;
  while(i<mStr.length){
   const ch=mStr[i];
   if(/\s/.test(ch)){i++;continue}
   // Chord symbol "Cmaj7"
   if(ch==='"'){
    const e=mStr.indexOf('"',i+1);
    if(e>i+1){chords.push({t:fixed(bar*meter+t),bar,label:mStr.slice(i+1,e).slice(0,12)});i=e+1;continue}
   }
   // Tuplet (3
   if(ch==='('&&/[2-7]/.test(mStr[i+1]||'')){
    const n=+mStr[i+1];tupLeft=n;tupScale=n===3?2/3:n===2?1.5:n===6?2/3:4/n;i+=2;continue;
   }
   // Bracket chord [CEG]
   let chordTokens=null;
   if(ch==='['){
    const e=mStr.indexOf(']',i+1);
    if(e>i+1){chordTokens=mStr.slice(i+1,e);i=e+1}
   }
   const parseOne=(str,pos)=>{
    let acc=null;
    if(str[pos]==='^'){acc=str[pos+1]==='^'?2:1;pos+=acc}
    else if(str[pos]==='_'){acc=str[pos+1]==='_'?-2:-1;pos+=Math.abs(acc)}
    else if(str[pos]==='='){acc=0;pos++}
    const letter=str[pos];
    if(!letter||!/[A-Ga-gzZ]/.test(letter))return null;
    pos++;
    let oct=(letter===letter.toLowerCase())?5:4;
    while(str[pos]===","){oct--;pos++}
    while(str[pos]==="'"){oct++;pos++}
    let mul=1;
    const dm=/^(\d+)?(\/(\d+)?)?/.exec(str.slice(pos));
    if(dm&&dm[0]){
     const num=dm[1]?+dm[1]:1;
     const div=dm[2]?(dm[3]?+dm[3]:2):1;
     mul=num/div;pos+=dm[0].length;
    }
    const isTie=str[pos]==='-';if(isTie)pos++;
    return {letter,acc,oct,mul,isTie,next:pos};
   };
   let items=[];
   if(chordTokens){
    let p=0;
    while(p<chordTokens.length){
     if(/\s/.test(chordTokens[p])){p++;continue}
     const parsed=parseOne(chordTokens,p);
     if(!parsed)break;
     items.push(parsed);p=parsed.next;
    }
    // Duration modifier right after ]
    const dm=/^(\d+)?(\/(\d+)?)?/.exec(mStr.slice(i));
    if(dm&&dm[0]){
     const num=dm[1]?+dm[1]:1, div=dm[2]?(dm[3]?+dm[3]:2):1;
     items.forEach(it=>it.mul*=num/div);i+=dm[0].length;
    }
   }else{
    const parsed=parseOne(mStr,i);
    if(!parsed){i++;continue}
    items=[parsed];i=parsed.next;
   }
   const rawD=items[0].mul*beatScale*(tupLeft>0?tupScale:1);
   if(tupLeft>0)tupLeft--;
   const d=fixed(Math.max(.0625,rawD));
   const tAbs=fixed(bar*meter+Math.min(t,meter-.01));
   const isRest=/[zZ]/.test(items[0].letter);
   const g={hand:'R',bar,t:tAbs,d,notes:[]};
   if(tupScale!==1&&tupLeft>=0&&rawD!==items[0].mul*beatScale)g.tuplet=3;
   if(!isRest){
    for(const it of items){
     const up=it.letter.toUpperCase();
     const degIdx={C:0,D:1,E:2,F:3,G:4,A:5,B:6}[up];
     const ak=it.oct+'-'+up;
     const alter=it.acc!==null?it.acc:(barAcc.has(ak)?barAcc.get(ak):(ksMap.get(degIdx)||0));
     if(it.acc!==null)barAcc.set(ak,it.acc);
     const m=clamp(12*(it.oct+1)+pcMap[up]+alter,21,108);
     const hand=m<60?'L':'R';
     const note={m,f:0,t:tAbs,d,hand,id:'abc'+notes.length,stepLetter:up,stepOct:it.oct,stepAlter:alter,preferFlat:alter<0};
     if(it.isTie)note.tie=true;
     notes.push(note);
     // Place in matching hand group
     let hg=groups.find(x=>x.hand===hand&&x.t===tAbs&&x.bar===bar);
     if(!hg){hg={hand,bar,t:tAbs,d,notes:[]};if(g.tuplet)hg.tuplet=g.tuplet;groups.push(hg)}
     hg.notes.push(note);
    }
   }else groups.push(g);
   t+=d;
  }
 });
 if(!notes.length)throw Error('Không tìm thấy nốt nhạc hợp lệ trong chuỗi ABC.');
 const bars=measures.length;
 if(typeof PianoraCoach!=='undefined'){
  PianoraCoach.solveFingering(groups,'R');
  PianoraCoach.solveFingering(groups,'L');
 }
 const obj={
  id,title,composer,level:0,genre:'Của tôi',local:true,abc:true,
  key:keyNameFromFifths(fifths,mode),fifths,bars,total:bars*meter,meter,den,
  notes:notes.sort((a,b)=>a.t-b.t||a.m-b.m),
  groups:groups.sort((a,b)=>a.t-b.t),
  steps:[...new Set(notes.map(n=>n.t))],
  chords,bpm:clamp(bpm,30,260),cover:8,raw:text,
  source:'Bản nhạc nhập từ ABC Notation · đã tự phân tay, gợi ý ngón tay (DP) và chuyển thành bài luyện tập.'
 };
 if(typeof PianoraCoach!=='undefined')PianoraCoach.convertToLesson(obj);
 return obj;
}

async function loadMyScores(){
 // Load from localStorage first (instant fallback), then IndexedDB (unlimited large MXL/MusicXML storage!)
 const seen=new Set();
 for(const saved of getStoredSheets()){
  try{
   if(byId[saved.id]||seen.has(saved.id))continue;
   const obj=saved.abc?parseABC(saved.abc,saved.id):parseMusicXML(saved.xml,saved.id);
   byId[saved.id]=obj;library.push(obj);seen.add(saved.id);
  }catch{}
 }
 try{
  const idbList=await sheetIdb('getAll');
  for(const saved of (idbList||[])){
   try{
    if(!saved?.id||byId[saved.id]||seen.has(saved.id))continue;
    const obj=saved.abc?parseABC(saved.abc,saved.id):parseMusicXML(saved.xml,saved.id);
    byId[saved.id]=obj;library.push(obj);seen.add(saved.id);
   }catch{}
  }
 }catch{}
}

async function importSheet(file){
 if(!file)return;
 const name=file.name.toLowerCase();
 try{
  if(name.endsWith('.pdf')||/\.(png|jpe?g|webp)$/i.test(name)){
   openReferenceSheetModal(file);return;
  }
  if(name.endsWith('.mid')||name.endsWith('.midi')){
   if(typeof chooseMidi==='function')chooseMidi(file);return;
  }
  if(name.endsWith('.abc')){
   const abc=await file.text(), id='local-'+Date.now();
   const obj=parseABC(abc,id);
   byId[id]=obj;library.push(obj);
   const retained=await persistSheetRecord({id,abc});
   openPiece(id);
   toast(retained?'Đã chuyển ABC thành bài luyện tập trong Của tôi!':'Đã mở tạm thời (bộ nhớ đầy).');
   return;
  }
  if(file.size>8000000)throw Error('Tệp quá lớn. Hãy chọn tệp dưới 8 MB.');
  const xml=name.endsWith('.mxl')?await extractMXL(await file.arrayBuffer()):await file.text();
  const id='local-'+Date.now();
  const existing=library.find(z=>z.raw===xml);
  if(existing){openPiece(existing.id);toast('Đã mở lại bản nhạc có trong thư viện.');return}
  const obj=parseMusicXML(xml,id);byId[id]=obj;library.push(obj);
  const retained=await persistSheetRecord({id,xml});
  openPiece(id);
  toast(retained?'Đã thêm & tự chuyển “'+obj.title+'” thành bài luyện tập (lưu ngoại tuyến)!':'Đã mở tạm thời. Bộ nhớ trình duyệt đã đầy.');
 }catch(e){dialog('Chưa mở được bản nhạc','<p>'+escapeHtml(e.message)+'</p>',action('close','Đã hiểu'))}
}

async function importABCString(text){
 try{
  const id='local-'+Date.now();
  const obj=parseABC(text,id);
  byId[id]=obj;library.push(obj);
  const retained=await persistSheetRecord({id,abc:text});
  openPiece(id);
  toast(retained?'Đã chuyển bản ABC thành bài luyện tập!':'Đã mở tạm thời (bộ nhớ đầy).');
 }catch(e){
  const el=document.getElementById('abcError');
  if(el)el.textContent=e.message;
  else dialog('Chưa đọc được ABC','<p>'+escapeHtml(e.message)+'</p>',action('close','Đã hiểu'));
 }
}

// Honest, helpful preview & conversion flow for PDF / Sheet Images (no fake pixel scanner!)
let refSheetURL=null;
function openReferenceSheetModal(file){
 if(refSheetURL)URL.revokeObjectURL(refSheetURL);
 refSheetURL=URL.createObjectURL(file);
 const isPDF=file.name.toLowerCase().endsWith('.pdf');
 dialog('Xem bản nhạc PDF / Ảnh',
  '<p>Đã mở <b>'+escapeHtml(file.name)+'</b>. Vì Pianora chạy 100% cục bộ trên trình duyệt (không gửi dữ liệu lên máy chủ), để chuyển PDF/ảnh quét thành nốt tương tác chính xác hai tay, bạn có thể:</p>'+
  '<ol class="refSteps"><li>Dùng <b>MuseScore</b> (miễn phí, File → Import PDF) hoặc <b>Audiveris</b> (mã nguồn mở) để xuất sang <b>.mxl / .musicxml</b>.</li><li>Kéo thả tệp <b>.mxl / .musicxml / .mid</b> đó vào Pianora — hệ thống sẽ <b>tự phân ngón tay, nhận diện hợp âm, đánh dấu ô khó và tạo bài luyện tập</b> ngay lập tức!</li></ol>'+
  '<div class="refPreview">'+(isPDF?'<iframe src="'+refSheetURL+'" title="Xem PDF"></iframe>':'<img src="'+refSheetURL+'" alt="Ảnh sheet nhạc">')+'</div>',
  action('import','Chọn tệp MusicXML / MXL / MIDI','add','')+action('close','Đóng'),'sheet-dialog');
}

async function removeSheet(obj){
 if(!obj.local)return;
 await removeSheetRecord(obj.id);
 state.saved=state.saved.filter(id=>id!==obj.id);
 if(state.last===obj.id)state.last='joy';
 if(p===obj)p=byId.joy;
 library.splice(library.indexOf(obj),1);delete byId[obj.id];save();modal.close();
 if(view==='phong-tap')go('thu-vien');else listCards();
}

loadMyScores();
