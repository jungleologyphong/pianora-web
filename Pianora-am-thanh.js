'use strict';
// Multi-model piano sound engine combining:
// 1. Real open-source downloadable & IndexedDB-cached banks:
//    - Yamaha C5 (Salamander Grand Piano V3, CC-BY 3.0, Alexander Holm)
//    - Kawai Upright KW (FreePats, CC0 1.0 Public Domain)
//    - Kawai Grand (Versilian Community Sample Library VCSL, CC0 1.0 Public Domain)
// 2. Instant offline acoustic voicing + physical-modeling DSP (soundboard body resonance,
//    lid filter, sympathetic string shimmer, room convolver, stereo spread, damper release).
// 3. Built-in TimGM6mb offline samples, custom user samples, and USB MIDI hardware output.

const pianoVoices=[
 ['CFX Grand',108,0,1],['Bösendorfer Imperial',108,6,1],['Mellow Grand',108,1,1],
 ['Warm Grand',108,7,1],['Bright Grand',108,0,2],['Pop Grand',108,1,2],
 ['Jazz Grand',108,6,2],['Rock Grand',108,0,3]
];

const OSS_BANKS = {
 salamander: {
  id:'salamander',
  name:'Yamaha C5 · Salamander Grand V3',
  brand:'Yamaha',
  license:'CC-BY 3.0 · Alexander Holm',
  sizeLabel:'1,9 MB · 30 mẫu MP3',
  base:'https://tonejs.github.io/audio/salamander/',
  files:[
   [21,'A0.mp3'],[24,'C1.mp3'],[27,'Ds1.mp3'],[30,'Fs1.mp3'],[33,'A1.mp3'],
   [36,'C2.mp3'],[39,'Ds2.mp3'],[42,'Fs2.mp3'],[45,'A2.mp3'],
   [48,'C3.mp3'],[51,'Ds3.mp3'],[54,'Fs3.mp3'],[57,'A3.mp3'],
   [60,'C4.mp3'],[63,'Ds4.mp3'],[66,'Fs4.mp3'],[69,'A4.mp3'],
   [72,'C5.mp3'],[75,'Ds5.mp3'],[78,'Fs5.mp3'],[81,'A5.mp3'],
   [84,'C6.mp3'],[87,'Ds6.mp3'],[90,'Fs6.mp3'],[93,'A6.mp3'],
   [96,'C7.mp3'],[99,'Ds7.mp3'],[102,'Fs7.mp3'],[105,'A7.mp3'],[108,'C8.mp3']
  ]
 },
 'kawai-kw': {
  id:'kawai-kw',
  name:'Kawai Upright KW · FreePats (2 lớp lực)',
  brand:'Kawai',
  license:'CC0 1.0 Public Domain · FreePats',
  sizeLabel:'~12 MB · 31 mẫu FLAC (vL + vH)',
  base:'https://cdn.jsdelivr.net/gh/freepats/upright-piano-KW@main/samples/',
  files:[
   // Soft velocity layer (vL)
   [21,'A0vL.flac','L'],[24,'C1vL.flac','L'],[30,'F%231vL.flac','L'],[36,'C2vL.flac','L'],
   [42,'F%232vL.flac','L'],[48,'C3vL.flac','L'],[54,'F%233vL.flac','L'],[60,'C4vL.flac','L'],
   [63,'D%234vL.flac','L'],[66,'F%234vL.flac','L'],[72,'C5vL.flac','L'],[78,'F%235vL.flac','L'],
   [84,'C6vL.flac','L'],[90,'F%236vL.flac','L'],[96,'C7vL.flac','L'],[108,'C8vL.flac','L'],
   // Loud velocity layer (vH)
   [21,'A0vH.flac','H'],[24,'C1vH.flac','H'],[30,'F%231vH.flac','H'],[36,'C2vH.flac','H'],
   [42,'F%232vH.flac','H'],[48,'C3vH.flac','H'],[54,'F%233vH.flac','H'],
   [63,'D%234vH.flac','H'],[66,'F%234vH.flac','H'],[72,'C5vH.flac','H'],[78,'F%235vH.flac','H'],
   [84,'C6vH.flac','H'],[90,'F%236vH.flac','H'],[96,'C7vH.flac','H'],[108,'C8vH.flac','H']
  ]
 },
 'kawai-vcsl': {
  id:'kawai-vcsl',
  name:'Kawai Grand · VCSL (Player POV)',
  brand:'Kawai',
  license:'CC0 1.0 Public Domain · Versilian Studios',
  sizeLabel:'~28 MB · 11 mẫu WAV',
  base:'https://cdn.jsdelivr.net/gh/sgossner/VCSL@master/Chordophones/Zithers/Grand%20Piano,%20Kawai/Sustains/',
  // VCSL uses C3=MIDI 60 numbering (offset +12 from filename octave)
  files:[
   [36,'GPiano_sus_C1_v3_rr1_Player.wav'],
   [48,'GPiano_sus_C2_v3_rr1_Player.wav'],
   [54,'GPiano_sus_F%232_v3_rr1_Player.wav'],
   [60,'GPiano_sus_C3_v3_rr1_Player.wav'],
   [64,'GPiano_sus_E3_v3_rr1_Player.wav'],
   [68,'GPiano_sus_G%233_v3_rr1_Player.wav'],
   [72,'GPiano_sus_C4_v3_rr1_Player.wav'],
   [78,'GPiano_sus_F%234_v3_rr1_Player.wav'],
   [84,'GPiano_sus_C5_v3_rr1_Player.wav'],
   [96,'GPiano_sus_C6_v3_rr1_Player.wav'],
   [108,'GPiano_sus_C7_v3_rr1_Player.wav']
  ]
 }
};

// 12 selectable piano models across Yamaha, Kawai, and classics
const PIANO_MODELS = [
 // Yamaha
 {id:'yamaha-cfx', brand:'Yamaha', name:'Yamaha CFX Concert', short:'CFX Concert', detail:'Sáng rực, dải động rộng kiểu đại dương cầm hòa nhạc', preferBank:'salamander',
  shelf:3.4, midHz:2600, midGain:1.4, bodyHz:145, bodyGain:2.2, cut:1.22, attack:.0011, tail:1.06, trim:.96, lidHz:17500, reverb:.20, roomSec:1.85, damp:3.8, symp:.045, stereo:1.12, inharm:.95, bright:1.16, decay:1.05, hammer:1.05},
 {id:'yamaha-c5', brand:'Yamaha', name:'Yamaha C5 · Salamander', short:'Yamaha C5', detail:'Cân bằng tự nhiên, hỗ trợ bộ mẫu gốc CC-BY (1,9 MB)', preferBank:'salamander', requireBank:'salamander',
  shelf:0.6, midHz:1800, midGain:0.4, bodyHz:165, bodyGain:1.4, cut:1.05, attack:.0016, tail:1.08, trim:1.0, lidHz:15500, reverb:.17, roomSec:1.65, damp:4.0, symp:.038, stereo:1.05, inharm:1.0, bright:1.04, decay:1.08, hammer:.95},
 {id:'yamaha-c7', brand:'Yamaha', name:'Yamaha C7 Studio', short:'Yamaha C7', detail:'Trung âm nổi rõ, đanh gọn cho Pop, Jazz & Đệm hát', preferBank:'salamander',
  shelf:2.6, midHz:1450, midGain:2.6, bodyHz:195, bodyGain:1.2, cut:1.18, attack:.0009, tail:.88, trim:.95, lidHz:16200, reverb:.11, roomSec:1.05, damp:5.0, symp:.028, stereo:1.0, inharm:1.08, bright:1.14, decay:.9, hammer:1.18},
 {id:'yamaha-u1', brand:'Yamaha', name:'Yamaha U1 Upright', short:'Yamaha U1', detail:'Ấm gần gũi kiểu upright phòng tập, độ mở stereo gọn', preferBank:'salamander',
  shelf:-1.4, midHz:950, midGain:1.9, bodyHz:230, bodyGain:2.5, cut:.88, attack:.0024, tail:.92, trim:1.02, lidHz:9800, reverb:.09, roomSec:.82, damp:5.4, symp:.022, stereo:.72, inharm:1.24, bright:.86, decay:.92, hammer:.85},
 // Kawai
 {id:'kawai-skex', brand:'Kawai', name:'Kawai Shigeru SK-EX', short:'Shigeru SK-EX', detail:'Ngân sâu, ấm ngọt giàu chất thơ kiểu Shigeru Kawai', preferBank:'kawai-vcsl',
  shelf:-2.1, midHz:520, midGain:2.5, bodyHz:130, bodyGain:3.0, cut:.86, attack:.0026, tail:1.26, trim:1.04, lidHz:12800, reverb:.22, roomSec:2.05, damp:3.5, symp:.055, stereo:1.08, inharm:.88, bright:.86, decay:1.26, hammer:.78},
 {id:'kawai-grand', brand:'Kawai', name:'Kawai Grand · VCSL HD', short:'Kawai Grand', detail:'Mẫu thu thật góc nhìn người chơi (CC0 · 28 MB)', preferBank:'kawai-vcsl', requireBank:'kawai-vcsl',
  shelf:-0.8, midHz:640, midGain:1.4, bodyHz:140, bodyGain:2.0, cut:.96, attack:.0021, tail:1.18, trim:1.02, lidHz:14200, reverb:.18, roomSec:1.75, damp:3.9, symp:.046, stereo:1.06, inharm:.92, bright:.94, decay:1.18, hammer:.86},
 {id:'kawai-gx3', brand:'Kawai', name:'Kawai GX-3 Salon', short:'Kawai GX-3', detail:'Êm mượt, búa mềm tròn tiếng cho nhạc cổ điển & ballad', preferBank:'kawai-kw',
  shelf:-3.2, midHz:420, midGain:2.0, bodyHz:155, bodyGain:2.4, cut:.78, attack:.0032, tail:1.22, trim:1.05, lidHz:10800, reverb:.16, roomSec:1.55, damp:4.2, symp:.042, stereo:.96, inharm:.96, bright:.78, decay:1.2, hammer:.72},
 {id:'kawai-kw', brand:'Kawai', name:'Kawai Upright KW · HD', short:'Kawai KW', detail:'Mẫu thu thật Kawai upright 2 lớp lực vL/vH (CC0 · ~12 MB)', preferBank:'kawai-kw', requireBank:'kawai-kw',
  shelf:-1.0, midHz:780, midGain:1.2, bodyHz:210, bodyGain:2.0, cut:.92, attack:.0022, tail:1.0, trim:1.04, lidHz:11200, reverb:.11, roomSec:.95, damp:4.9, symp:.028, stereo:.76, inharm:1.18, bright:.88, decay:1.0, hammer:.82},
 {id:'kawai-felt', brand:'Kawai', name:'Kawai Felt (Nỉ êm)', short:'Kawai Felt', detail:'Mộc dịu tối giản như đàn gắn vải nỉ luyện ban đêm', preferBank:'kawai-kw',
  shelf:-6.5, midHz:380, midGain:2.8, bodyHz:180, bodyGain:3.0, cut:.46, attack:.0065, tail:.95, trim:1.15, lidHz:3600, reverb:.13, roomSec:1.05, damp:5.1, symp:.025, stereo:.65, inharm:1.05, bright:.48, decay:.9, hammer:.45},
 // Others
 {id:'steinway-d', brand:'Cổ điển', name:'Steinway Model D', short:'Steinway D', detail:'Âm vàng đầy đặn, hòa âm cân đối giữa sáng và ấm', preferBank:'salamander',
  shelf:-0.4, midHz:1100, midGain:1.2, bodyHz:138, bodyGain:2.6, cut:1.02, attack:.0018, tail:1.18, trim:1.0, lidHz:14800, reverb:.21, roomSec:1.95, damp:3.6, symp:.05, stereo:1.1, inharm:.9, bright:.98, decay:1.16, hammer:.92},
 {id:'timgm', brand:'Cổ điển', name:'Grand Piano ngoại tuyến', short:'Grand Piano', detail:'Bộ 16 mẫu TimGM6mb tích hợp sẵn, chạy ngay không cần tải', preferBank:'builtin',
  shelf:0, midHz:1200, midGain:0, bodyHz:165, bodyGain:0, cut:1.0, attack:.0018, tail:1.0, trim:1.0, lidHz:16000, reverb:.14, roomSec:1.45, damp:4.2, symp:.03, stereo:1.0, inharm:1.0, bright:1.0, decay:1.0, hammer:1.0},
 {id:'phys', brand:'Cổ điển', name:'Physical Model (DSP)', short:'DSP Thuần', detail:'Tổng hợp vật lý dây đàn & búa Web Audio (không cần mẫu)', preferBank:'phys',
  shelf:0.5, midHz:900, midGain:.8, bodyHz:150, bodyGain:2.2, cut:1.08, attack:.0014, tail:1.1, trim:1.0, lidHz:15000, reverb:.17, roomSec:1.6, damp:4.0, symp:.048, stereo:1.0, inharm:1.0, bright:1.04, decay:1.12, hammer:1.0}
];

const pianoOutput=(()=>{
 const baseStrike=audio.strike.bind(audio),baseRelease=audio.release.bind(audio),
 baseSilence=audio.silence.bind(audio),baseBuffer=audio.buffer.bind(audio),setLevel=audio.setLevel.bind(audio);
 let mode='bank',port=null,access=null,voice=0,prepared=0,custom=[],built=[],busy=false;
 const ossDecoded={salamander:[], 'kawai-kw':[], 'kawai-vcsl':[]};
 const ossStatus={salamander:'idle', 'kawai-kw':'idle', 'kawai-vcsl':'idle'}; // idle | loading | ready | error
 const ossProgress={salamander:0, 'kawai-kw':0, 'kawai-vcsl':0};
 let decoder,active=new Set(),customName='Mẫu âm riêng',bankDone=false;

 function settings(key,value){
  try{if(value===undefined)return localStorage.getItem('pianora-audio-'+key);localStorage.setItem('pianora-audio-'+key,value)}catch{}
 }
 const savedModelId=settings('model')||'yamaha-cfx';
 let modelId=PIANO_MODELS.some(m=>m.id===savedModelId)?savedModelId:'yamaha-cfx';
 let headphones=settings('monitor')==='phones';
 let reverbScale=settings('reverb')!==null?clamp(+settings('reverb'),0,1.6):1;
 let lidScale=settings('lid')!==null?clamp(+settings('lid'),.25,1.5):1;
 const last=Number(settings('voice'));
 if(pianoVoices[last])voice=last;

 const curModel=()=>PIANO_MODELS.find(m=>m.id===modelId)||PIANO_MODELS[0];
 function activeBankFor(model){
  if(model.preferBank==='phys')return 'phys';
  if(model.preferBank==='builtin')return 'builtin';
  if(model.preferBank&&ossDecoded[model.preferBank]?.length)return model.preferBank;
  // Fall back across downloaded HD banks of same brand before built-in
  if(model.brand==='Kawai'){
   if(ossDecoded['kawai-vcsl'].length)return 'kawai-vcsl';
   if(ossDecoded['kawai-kw'].length)return 'kawai-kw';
  }
  if(model.brand==='Yamaha'&&ossDecoded['salamander'].length)return 'salamander';
  return 'builtin';
 }
 function applyModelDSP(){
  const m=curModel();
  audio.configureModel({
   key:m.id,
   bodyHz:m.bodyHz,bodyGain:m.bodyGain,
   lidHz:clamp(m.lidHz*lidScale,1400,20000),
   reverb:clamp(m.reverb*reverbScale,0,.65),
   roomSec:m.roomSec,damp:m.damp,
   symp:m.symp*(audio.sustain?1.9:1),
   stereo:headphones?.62:m.stereo,
   inharm:m.inharm,bright:m.bright*lidScale,decay:m.decay,hammer:m.hammer,attack:m.attack?(.0016/m.attack):1
  });
 }
 applyModelDSP();

 const label=()=>{
  if(mode==='hardware')return 'CLP-545 · '+pianoVoices[voice][0];
  if(mode==='custom')return customName;
  const m=curModel();
  return m.short+(activeBankFor(m)!=='builtin'&&activeBankFor(m)!=='phys'?' HD':'');
 };
 function updateLabel(){
  document.querySelectorAll('[data-piano-label]').forEach(el=>{el.textContent=label();el.title=kindName()});
 }
 const getDecoder=()=>{
  if(!decoder){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;decoder=O?new O(2,128,44100):audio.init()}
  return decoder;
 };
 async function decode(array,key,velLayer=''){
  const frame=await getDecoder().decodeAudioData(array.slice(0));
  if(frame.duration<.05||frame.duration>45)throw Error('Mẫu phải dài từ 0,05 đến 45 giây.');
  const data=frame.getChannelData(0);
  let first=0,peak=0;
  for(let i=0;i<data.length;i++){const a=Math.abs(data[i]);if(a>peak)peak=a}
  if(peak<.00001)throw Error('Mẫu không có âm thanh.');
  const threshold=peak*.011;
  while(first<data.length&&Math.abs(data[first])<threshold)first++;
  return {key,velLayer,frame,offset:Math.max(0,first/frame.sampleRate-.003),gain:Math.min(3,.72/peak)};
 }
 function prepareBank(){
  if(typeof pianoraBank==='undefined')return;
  const targets=Object.keys(pianoraBank).map(Number).sort((a,b)=>Math.abs(a-61)-Math.abs(b-61));
  return Promise.all(targets.map(async key=>{
   try{
    const bytes=Uint8Array.from(atob(pianoraBank[key]),c=>c.charCodeAt(0));
    built.push(await decode(bytes.buffer,key));prepared++;
   }catch{}
  }));
 }
 // IndexedDB storage for custom kit + downloaded open-source banks
 const dbName='pianora-soundset';
 function idbOp(storeName,task,key,payload){
  return new Promise((resolve,reject)=>{
   let req;
   try{req=indexedDB.open(dbName,2)}catch(e){reject(e);return}
   req.onupgradeneeded=e=>{
    const db=e.target.result;
    if(!db.objectStoreNames.contains('kit'))db.createObjectStore('kit');
    if(!db.objectStoreNames.contains('oss'))db.createObjectStore('oss');
   };
   req.onerror=()=>reject(req.error);
   req.onblocked=()=>reject(Error('Bộ nhớ đang bận.'));
   req.onsuccess=()=>{
    const db=req.result;
    try{
     const tx=db.transaction(storeName,task==='get'?'readonly':'readwrite'),st=tx.objectStore(storeName);
     const op=task==='get'?st.get(key):task==='delete'?st.delete(key):st.put(payload,key);
     tx.oncomplete=()=>{db.close();resolve(op.result)};
     tx.onabort=tx.onerror=()=>{db.close();reject(tx.error)};
    }catch(e){db.close();reject(e)}
   };
  });
 }
 const saveSounds=(task,payload)=>idbOp('kit',task,'last',payload);
 const ossDb=(task,id,payload)=>idbOp('oss',task,id,payload);

 async function decodeKit(data){
  const list=[];
  for(const part of data){
   try{list.push(await decode(part.bytes,part.key,part.velLayer||''))}catch{}
  }
  return list;
 }
 async function restoreOSSBanks(){
  for(const id of Object.keys(OSS_BANKS)){
   try{
    const saved=await ossDb('get',id);
    if(saved?.notes?.length){
     const kit=await decodeKit(saved.notes);
     if(kit.length){ossDecoded[id]=kit;ossStatus[id]='ready';ossProgress[id]=100}
    }
   }catch{}
  }
  updateLabel();renderOSSCards();
 }
 async function downloadOSSBank(id){
  const spec=OSS_BANKS[id];
  if(!spec||ossStatus[id]==='loading')return;
  ossStatus[id]='loading';ossProgress[id]=0;
  renderOSSCards();
  notifySound('Đang tải bộ mẫu mở '+spec.name+' ('+spec.sizeLabel+')…');
  try{
   const data=[];let done=0;
   const total=spec.files.length;
   const concurrency=4;
   let idx=0;
   async function worker(){
    while(idx<total){
     const [key,file,velLayer='']=spec.files[idx++];
     const res=await fetch(spec.base+file);
     if(!res.ok)throw Error('HTTP '+res.status+' khi tải '+file);
     const buf=await res.arrayBuffer();
     data.push({key,velLayer,bytes:buf});
     done++;ossProgress[id]=Math.round(done*100/total);
     renderOSSCards();
    }
   }
   await Promise.all(Array.from({length:Math.min(concurrency,total)},worker));
   notifySound('Đang giải mã '+data.length+' mẫu âm trên thiết bị…');
   const kit=await decodeKit(data);
   if(!kit.length)throw Error('Trình duyệt không giải mã được định dạng âm thanh này.');
   ossDecoded[id]=kit;ossStatus[id]='ready';ossProgress[id]=100;
   let saved=true;
   try{await ossDb('put',id,{notes:data,updated:Date.now()})}catch{saved=false}
   // Automatically switch to matching model if user just downloaded its bank
   if(id==='salamander'&&!['yamaha-cfx','yamaha-c7','yamaha-u1','steinway-d'].includes(modelId))modelId='yamaha-c5';
   if(id==='kawai-vcsl')modelId='kawai-grand';
   if(id==='kawai-kw'&&!['kawai-skex','kawai-gx3','kawai-felt'].includes(modelId))modelId='kawai-kw';
   settings('model',modelId);mode='bank';settings('mode','bank');applyModelDSP();
   updateLabel();renderOSSCards();
   const sel=document.getElementById('pianoModelSel');if(sel)sel.value=modelId;
   notifySound('Đã nạp '+kit.length+' mẫu '+spec.name+'. '+(saved?'Đã lưu ngoại tuyến trong trình duyệt!':'Chỉ dùng trong phiên này (bộ nhớ đầy).'));
   audition();
  }catch(e){
   ossStatus[id]='error';renderOSSCards();
   notifySound('Chưa tải được '+spec.name+': '+e.message+'. Bạn vẫn dùng được bản mô phỏng ngoại tuyến.');
  }
 }
 async function removeOSSBank(id){
  try{await ossDb('delete',id)}catch{}
  ossDecoded[id]=[];ossStatus[id]='idle';ossProgress[id]=0;
  updateLabel();renderOSSCards();
  notifySound('Đã xóa bộ đệm mẫu '+OSS_BANKS[id].name+'.');
 }
 function parseKey(name){
  const stem=name.replace(/\.[a-z0-9]+$/i,'').trim();
  if(/^\d{2,3}$/.test(stem)){const n=Number(stem);return n>=21&&n<=108?n:null}
  const k=/(?:^|[^a-z0-9])([a-g])([#b♯♭]?)([0-8])(?:$|[^0-9])/i.exec(stem);
  if(!k)return null;
  const note=12*(Number(k[3])+1)+pitchClass[k[1].toUpperCase()]+(k[2]?(k[2]==='b'||k[2]==='♭'?-1:1):0);
  return note>=21&&note<=108?note:null;
 }
 async function loadKit(){
  try{
   const obj=await saveSounds('get');
   if(!obj?.notes?.length)return;
   const kit=await decodeKit(obj.notes);
   if(custom.length)return;
   custom=kit;customName=obj.name||customName;
   if(settings('mode')==='custom'&&!port&&!busy)mode='custom';
   updateLabel();
  }catch{}
 }
 function kindName(){
  if(mode==='hardware')return 'Yamaha CLP-545 · '+pianoVoices[voice][0];
  if(mode==='custom')return customName;
  const m=curModel(),src=activeBankFor(m);
  const srcLabel=src==='phys'?'Mô phỏng vật lý DSP':src==='salamander'?'Mẫu thật Yamaha C5 (CC-BY)':src==='kawai-vcsl'?'Mẫu thật Kawai Grand (CC0)':src==='kawai-kw'?'Mẫu thật Kawai Upright (CC0)':'Mô phỏng trên TimGM6mb';
  return m.name+' · '+srcLabel+' · '+(headphones?'Tai nghe':'Loa');
 }
 function send(bytes,when){
  if(!port||port.state==='disconnected')return false;
  try{if(when==null)port.send(bytes);else port.send(bytes,when);return true}catch{return false}
 }
 function cleanHardware(){
  if(!port)return;
  try{port.clear?.()}catch{}
  for(const item of active){clearTimeout(item.remove);send([128,item.m,0])}
  active.clear();
 }
 function disconnect(){
  cleanHardware();const old=port;port=null;
  if(old)try{old.close().catch(()=>{})}catch{}
  mode='bank';updateLabel();
 }
 function selectBank(i){
  const [,msb,lsb,program]=pianoVoices[i];
  if(!send([176,0,msb])||!send([176,32,lsb])||!send([192,program-1]))throw Error('Đàn chưa nhận được lệnh chọn tiếng.');
  voice=i;settings('voice',String(i));updateLabel();
 }
 function noteToPort(m,at,dur,vel,manual){
  if(audio.level===0)return {external:true};
  const start=performance.now()+Math.max(0,at-audio.time())*1000;
  const end=start+Math.max(25,dur*1000);
  const strength=clamp(Math.round((23+vel*72)*Math.sqrt(audio.level)),1,122);
  if(!send([144,m,strength],start))return null;
  const item={external:true,m,manual};active.add(item);
  if(!manual){
   if(!send([128,m,0],end)){send([128,m,0]);active.delete(item);return null}
   item.remove=setTimeout(()=>active.delete(item),Math.max(0,end-performance.now())+50);
  }
  return item;
 }
 function sampleNear(m,vel=0.85){
  if(mode==='custom'&&custom.length){
   let closest=null;
   for(const n of custom)if(!closest||Math.abs(n.key-m)<Math.abs(closest.key-m)||(Math.abs(n.key-m)===Math.abs(closest.key-m)&&n.key<closest.key))closest=n;
   return closest;
  }
  const src=activeBankFor(curModel());
  if(src==='phys')return null;
  let bank=ossDecoded[src]?.length?ossDecoded[src]:built;
  // Multi-velocity layer selection when bank contains both 'L' (soft) and 'H' (loud) layers
  if(bank.some(n=>n.velLayer==='L')&&bank.some(n=>n.velLayer==='H')){
   const want=vel<0.62?'L':'H';
   const layered=bank.filter(n=>n.velLayer===want);
   if(layered.length)bank=layered;
  }
  let closest=null;
  for(const n of bank)if(!closest||Math.abs(n.key-m)<Math.abs(closest.key-m)||(Math.abs(n.key-m)===Math.abs(closest.key-m)&&n.key<closest.key))closest=n;
  return closest;
 }
 audio.buffer=m=>mode==='hardware'?null:(sampleNear(m)?.frame||baseBuffer(m));
 audio.strike=(m,at,dur=6,vel=1,manual=false)=>{
  const ctx=audio.init();
  if(mode==='hardware'){
   const item=noteToPort(m,at,dur,vel,manual);
   if(item)return item;
   disconnect();toast('Đã mất kết nối với đàn. Đang dùng '+curModel().short+' trên máy.');
  }
  const note=sampleNear(m,vel);
  if(!note)return baseStrike(m,at,dur,vel,manual);
  const source=ctx.createBufferSource(),v=ctx.createGain(),lp=ctx.createBiquadFilter(),mid=ctx.createBiquadFilter(),color=ctx.createBiquadFilter();
  const profile=mode==='bank'?curModel():PIANO_MODELS[10];
  const t=Math.max(ctx.currentTime,at);
  const effDur=Math.max(.025,dur)*(audio.sustain?1.9:1);
  const end=t+effDur;
  source.buffer=note.frame;
  const ratio=Math.pow(2,(m-note.key)/12);
  source.playbackRate.setValueAtTime(ratio,t);
  const maximum=Math.min(18500,ctx.sampleRate*.47);
  const cutoff=clamp((2400+vel*vel*9600+(m-56)*46)*profile.cut*lidScale,Math.max(1450,4800*ratio*Math.pow(2,(note.key-108)/12)),maximum);
  lp.type='lowpass';lp.Q.value=-3.0;lp.frequency.setValueAtTime(cutoff,t);
  lp.frequency.setTargetAtTime(cutoff*.76,t+.04,.18);
  mid.type='peaking';mid.frequency.value=profile.midHz||1200;mid.Q.value=1.0;mid.gain.value=profile.midGain||0;
  color.type='highshelf';color.frequency.value=2200;
  color.gain.value=(profile.shelf||0)+clamp((vel-.9)*3,-2.5,1.2);
  const pan=ctx.createStereoPanner?.();
  source.connect(lp);lp.connect(mid);mid.connect(color);color.connect(v);
  if(pan){
   const width=(headphones?.24:.40)*(profile.stereo||1);
   pan.pan.value=clamp((m-60)*width/36,-width,width);
   v.connect(pan);pan.connect(audio.out);
  }else v.connect(audio.out);
  const release=(m>80?.13:m<47?.092:.062)*(profile.tail||1)*(audio.sustain?2.4:1);
  const voice={source,v,manual,release};audio.voices.add(voice);
  const level=Math.min(.86,.57*note.gain*Math.pow(clamp(vel,.1,1.32),1.15))*(profile.trim||1);
  v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(level,t+(profile.attack||.0018));
  v.gain.setTargetAtTime(.00001,end,release);
  const naturalStop=t+(note.frame.duration-note.offset)/ratio;
  if(naturalStop<end+.32){
   const fade=Math.max(t+.005,naturalStop-Math.min(.19,(naturalStop-t)*.3));
   if(fade<end)v.gain.setTargetAtTime(.00001,fade,.038);
  }
  source.onended=()=>{audio.voices.delete(voice);source.disconnect();lp.disconnect();mid.disconnect();color.disconnect();v.disconnect();pan?.disconnect()};
  source.start(t,note.offset);source.stop(end+Math.min(1.8,release*6));return voice;
 };
 audio.release=(x,fast=false)=>{
  if(x?.external){if(active.delete(x)){clearTimeout(x.remove);send([128,x.m,0])}return}
  if(x?.release&&!fast&&audio.voices.has(x)){
   const now=audio.time(),g=x.v.gain,rel=audio.sustain?Math.max(x.release,.35):x.release;
   if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else g.cancelScheduledValues(now);
   g.setTargetAtTime(0,now,rel);
   try{x.source.stop(now+rel*5.5)}catch{}
   return;
  }
  baseRelease(x,fast);
 };
 audio.silence=()=>{baseSilence();cleanHardware()};
 audio.setLevel=amount=>{setLevel(amount);if(!amount)cleanHardware()};
 function setSustain(on){
  audio.sustain=!!on;applyModelDSP();
  if(port)send([176,64,on?127:0]);
  updateLabel();
 }
 window.addEventListener('pagehide',cleanHardware);
 window.addEventListener('blur',cleanHardware);

 function ports(){return access?[...access.outputs.values()].filter(x=>x.state==='connected'):[]}
 function refreshPorts(){
  const sel=document.getElementById('clpPort');if(!sel)return;
  const chosen=sel.value||port?.id;sel.replaceChildren();
  const all=ports();
  const match=all.find(x=>x.id===chosen)||all.find(x=>/clp.?545|yamaha|kawai|digital piano|clavinova/i.test(x.name));
  for(const x of all){const opt=document.createElement('option');opt.value=x.id;opt.textContent=x.name||'MIDI OUT';opt.selected=x.id===match?.id;sel.append(opt)}
  if(!all.length){const opt=document.createElement('option');opt.value='';opt.textContent='Chưa có cổng MIDI';sel.append(opt)}
  const apply=document.getElementById('clpApply');if(apply)apply.disabled=!all.length;
 }
 async function scan(){
  if(!navigator.requestMIDIAccess){notifySound('Trình duyệt chưa hỗ trợ Web MIDI. Hãy mở Pianora.html bằng Chrome hoặc Edge.');return}
  try{
   const midi=await navigator.requestMIDIAccess({sysex:false});access=midi;
   access.onstatechange=e=>{
    const lost=port&&port.id===e.port.id&&e.port.state==='disconnected';
    if(lost){disconnect();toast('Đã rút đàn. Pianora chuyển sang loa máy tính.')}
    refreshPorts();
   };
   refreshPorts();notifySound(ports().length?'Chọn đúng cổng đàn rồi chọn Dùng đàn thật.':'Chưa thấy cổng ra MIDI. Kiểm tra cáp USB TO HOST.');
  }catch{notifySound('Không mở được MIDI. Kiểm tra quyền MIDI của trình duyệt.')}
 }
 async function usePort(){
  const out=access?.outputs.get(document.getElementById('clpPort')?.value);
  if(!out){notifySound('Chọn cổng ra MIDI trước.');return}
  const selected=+document.getElementById('clpVoice').value;
  try{
   audio.silence();if(port&&port!==out)disconnect();await out.open();
   port=out;mode='hardware';selectBank(selected);settings('mode','bank');
   notifySound('Đã chọn '+out.name+' · '+label()+'. Nghe qua loa/tai nghe trên đàn.');
  }catch{disconnect();notifySound('Chưa thể kết nối với cổng MIDI này.')}
 }
 async function readUserAudio(files){
  if(!files.length||busy)return;busy=true;
  try{
   const usable=new Map();let total=0;
   for(const f of files){
    const key=parseKey(f.name);if(key==null)continue;
    total+=f.size;if(total>130*1024*1024)throw Error('Bộ âm lớn hơn 130 MB.');
    usable.set(key,f);
   }
   if(!usable.size)throw Error('Đặt tên từng tệp theo nốt: C4.wav, F#4.wav hoặc 60.wav.');
   const name=document.getElementById('customName')?.value.trim().slice(0,45)||'Mẫu âm riêng';
   notifySound('Đang chuẩn bị '+usable.size+' mẫu âm trên máy…');
   const data=[];for(const [key,f] of usable)data.push({key,bytes:await f.arrayBuffer()});
   const kit=await decodeKit(data);audio.silence();disconnect();custom=kit;customName=name;mode='custom';
   let saved=true;try{await saveSounds('put',{notes:data,name});settings('mode','custom')}catch{saved=false}
   updateLabel();notifySound('Đã dùng '+kit.length+' mẫu âm. '+(saved?'Đã lưu trong trình duyệt.':'Chỉ hiệu lực trong phiên này.'));
  }catch(e){notifySound('Không thể đọc bộ mẫu. '+e.message)}finally{busy=false}
 }
 function useComputer(which){
  if(which==='custom'&&!custom.length){notifySound('Hãy chọn các tệp mẫu âm trước.');return}
  audio.silence();disconnect();mode=which;settings('mode',which);applyModelDSP();updateLabel();notifySound('Đang dùng '+kindName()+'.');
 }
 function notifySound(text){
  const el=document.getElementById('voiceStatus');if(el&&text!==undefined)el.textContent=text;
  const current=document.getElementById('voiceCurrent');if(current)current.textContent=kindName();
 }
 function audition(){
  if(!ensureAudio())return;
  if(!audio.level){notifySound('Âm lượng đang ở 0. Hãy mở tiếng trước.');return}
  audio.silence();
  // Warm C major arpeggio audition so Yamaha vs Kawai character is unmistakably clear!
  const t=audio.time()+.02;
  [[48,.58,1.5],[55,.64,1.45],[60,.82,1.4],[64,.76,1.35],[67,.85,1.3]].forEach(([m,v,d],i)=>{
   audio.strike(m,t+i*.095,d,v);
  });
 }
 function renderOSSCards(){
  const box=document.getElementById('ossBankList');if(!box)return;
  box.innerHTML=Object.values(OSS_BANKS).map(b=>{
   const st=ossStatus[b.id],prog=ossProgress[b.id];
   return '<div class="ossCard '+st+'"><div><b>'+b.name+'</b><small>'+b.license+' · '+b.sizeLabel+'</small></div>'+
    (st==='ready'?'<div class="ossActions"><span class="ossOk">✓ Đã lưu offline</span><button class="btn tiny" data-audio="del-'+b.id+'">Xóa</button></div>':
     st==='loading'?'<div class="ossProg"><i style="width:'+prog+'%"></i><span>'+prog+'%</span></div>':
     '<button class="btn tiny primary" data-audio="dl-'+b.id+'">Tải & lưu offline</button>')+'</div>';
  }).join('');
 }
 function open(name=mode){
  const hardware=name==='hardware',personal=name==='custom',oss=name==='oss';
  const b=(id,text,primary=false)=>'<button class="btn '+(primary?'primary':'')+'" data-audio="'+id+'">'+text+'</button>';
  const tabs=[['bank','Yamaha / Kawai'],['oss','Bộ mẫu mở HD'],['custom','Mẫu riêng'],['hardware','Đàn USB MIDI']].map(([id,t])=>'<button class="chip '+(id===name?'selected':'')+'" data-audio="tab-'+id+'">'+t+'</button>').join('');
  let html='<div class="audioPane"><p>Đang dùng <b id="voiceCurrent"></b></p><div class="audioTabs">'+tabs+'</div>';
  if(hardware){
   html+='<p>Nối cổng <b>USB TO HOST</b> của đàn Yamaha CLP-545 / Kawai / piano điện với máy tính. Tiếng phát trực tiếp từ đàn.</p>'+
    '<label>Đầu ra MIDI<select id="clpPort"></select></label><label>Tiếng piano (CLP-545)<select id="clpVoice">'+pianoVoices.map((x,i)=>'<option value="'+i+'" '+(i===voice?'selected':'')+'>'+x[0]+'</option>').join('')+'</select></label>'+
    '<div class="audioRow">'+b('scan','Tìm đàn')+'<button class="btn primary" data-audio="port" id="clpApply">Dùng đàn thật</button></div><p class="source">Gửi nốt và Bank/Program Change trên kênh MIDI 1.</p>';
  }else if(personal){
   html+='<p>Nạp bản thu từng phím (<b>C4.wav</b>, <b>F#4.mp3</b> hoặc <b>60.flac</b>). Tối đa 45 giây/mẫu, các nốt thiếu tự nội suy từ mẫu gần nhất.</p>'+
   '<label>Tên bộ âm<input id="customName" maxlength="45" placeholder="Ví dụ Yamaha C5 của tôi"></label><input type="file" multiple hidden id="userPiano" accept=".wav,.mp3,.ogg,.m4a,.flac,audio/*">'+
   '<div class="audioRow">'+b('files','Chọn mẫu âm',true)+(custom.length?b('custom','Dùng bộ đã lưu'):'')+'</div><p class="source">Lưu cục bộ trong trình duyệt, không gửi tệp ra ngoài.</p>';
  }else if(oss){
   html+='<p>Tải <b>bộ mẫu piano mã nguồn mở thật</b> (CC0 / CC-BY) và lưu thẳng vào bộ nhớ trình duyệt (IndexedDB). Sau khi tải một lần, bạn dùng <b>100% ngoại tuyến</b>!</p><div id="ossBankList"></div>'+
   '<p class="source">Lưu ý: Nếu chọn Yamaha CFX/C7/U1 sau khi tải Salamander, hệ thống sẽ phối màu âm sắc trên chính mẫu Yamaha C5 thật. Tương tự với nhóm Kawai (VCSL / FreePats KW).</p>';
  }else{
   const brands=['Yamaha','Kawai','Cổ điển'];
   const brandGroups=brands.map(br=>'<optgroup label="── '+br+' ──">'+PIANO_MODELS.filter(m=>m.brand===br).map(m=>{
    const hasHD=m.preferBank&&m.preferBank!=='builtin'&&m.preferBank!=='phys'&&ossDecoded[m.preferBank]?.length;
    return '<option value="'+m.id+'" '+(m.id===modelId?'selected':'')+'>'+m.name+(hasHD?' (HD thật)':'')+'</option>';
   }).join('')+'</optgroup>').join('');
   html+='<div class="brandPills">'+PIANO_MODELS.map(m=>'<button class="chip mini '+(m.id===modelId?'selected':'')+'" data-audio="model-'+m.id+'" title="'+escapeHtml(m.detail)+'">'+m.short+'</button>').join('')+'</div>'+
    '<label>Mô hình piano<select id="pianoModelSel">'+brandGroups+'</select></label>'+
    '<p class="modelDetail" id="modelDetail">'+curModel().detail+'</p>'+
    '<label>Nghe bằng<select id="grandMonitor"><option value="speakers">Loa máy tính</option><option value="phones">Tai nghe</option></select></label>'+
    '<label>Độ sáng / nắp đàn<input type="range" id="lidRange" min="40" max="140" value="'+Math.round(lidScale*100)+'"></label>'+
    '<label>Độ vang phòng<input type="range" id="reverbRange" min="0" max="150" value="'+Math.round(reverbScale*100)+'"></label>'+
    '<label class="snap"><input type="checkbox" id="sustainChk" '+(audio.sustain?'checked':'')+'> Giữ Pedal ngân (Sustain · cộng hưởng dây đàn)</label>'+
    (mode==='bank'?'':'<div class="audioRow">'+b('bank','Dùng mô hình này',true)+'</div>')+
    '<p class="source" id="bankInfo"></p>';
  }
  dialog('Tiếng đàn · Yamaha, Kawai & Open Source',html+'<p class="source" role="status" id="voiceStatus"></p></div>',b('test','Nghe thử hợp âm')+action('close','Xong'),'guide');
  if(hardware)refreshPorts();
  if(oss)renderOSSCards();
  if(!hardware&&!personal&&!oss){
   const sel=document.getElementById('pianoModelSel'),mon=document.getElementById('grandMonitor');
   const lid=document.getElementById('lidRange'),rev=document.getElementById('reverbRange'),sus=document.getElementById('sustainChk');
   sel.value=modelId;mon.value=headphones?'phones':'speakers';
   const onChange=(playNow=false)=>{
    modelId=sel.value;headphones=mon.value==='phones';lidScale=Number(lid.value)/100;reverbScale=Number(rev.value)/100;
    settings('model',modelId);settings('monitor',mon.value);settings('lid',String(lidScale));settings('reverb',String(reverbScale));
    document.getElementById('modelDetail').textContent=curModel().detail;
    document.querySelectorAll('.brandPills .chip').forEach(c=>c.classList.toggle('selected',c.dataset.audio==='model-'+modelId));
    useComputer('bank');updateBankInfo();if(playNow)audition();
   };
   sel.onchange=()=>onChange(true);mon.onchange=()=>onChange(true);
   lid.oninput=rev.oninput=()=>onChange(false);
   sus.onchange=()=>setSustain(sus.checked);
   updateBankInfo();
  }
  if(personal){
   if(custom.length)document.getElementById('customName').value=customName;
   document.getElementById('userPiano').onchange=e=>readUserAudio([...e.target.files]);
  }
  notifySound('');
 }
 document.addEventListener('click',e=>{
  const key=e.target.closest('[data-audio]')?.dataset.audio;if(!key)return;
  if(key.startsWith('tab-')){open(key.slice(4));return}
  if(key.startsWith('dl-')){downloadOSSBank(key.slice(3));return}
  if(key.startsWith('del-')){removeOSSBank(key.slice(4));return}
  if(key.startsWith('model-')){
   modelId=key.slice(6);settings('model',modelId);
   const sel=document.getElementById('pianoModelSel');if(sel)sel.value=modelId;
   document.querySelectorAll('.brandPills .chip').forEach(c=>c.classList.toggle('selected',c.dataset.audio===key));
   const det=document.getElementById('modelDetail');if(det)det.textContent=curModel().detail;
   useComputer('bank');updateBankInfo();audition();return;
  }
  if(key==='test'){if(document.getElementById('pianoModelSel')&&mode!=='bank')useComputer('bank');audition()}
  if(key==='scan')scan();
  if(key==='port')usePort();
  if(key==='bank'||key==='custom')useComputer(key);
  if(key==='files')document.getElementById('userPiano').click();
 });
 const style=document.createElement('style');
 style.textContent='.audioTabs,.audioRow{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.audioTabs .chip{font-size:.84rem;padding:7px 11px}.brandPills{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 12px}.brandPills .chip.mini{font-size:.76rem;padding:5px 9px}.modelDetail{font-size:.84rem;color:#555075;background:#f7f5ff;padding:8px 11px;border-radius:8px;margin:-4px 0 10px}.audioPane label{display:grid;grid-template-columns:150px minmax(0,1fr);align-items:center;font-size:.9rem;gap:10px;margin:11px 0}.audioPane label.snap{display:flex;gap:9px;margin:12px 0}.audioPane select,.audioPane input:not([hidden]):not([type=checkbox]):not([type=range]){max-width:100%;padding:8px 28px 8px 10px;border-radius:9px;border:1px solid #e3e0ef}.audioPane input[type=range]{accent-color:#7146ed;width:100%}.audioPane p{font-size:.9rem}.audioPane .source{font-size:.82rem}.ossCard{display:flex;justify-content:space-between;align-items:center;gap:10px;border:1px solid #e5e2f2;border-radius:12px;padding:11px 13px;margin:9px 0;background:#fbfaff}.ossCard b{display:block;font-size:.9rem;color:#272448}.ossCard small{display:block;font-size:.76rem;color:#737690}.ossCard.ready{border-color:#bfe8d5;background:#f3fcf7}.ossOk{font-size:.78rem;color:#128055;font-weight:600;white-space:nowrap}.ossActions{display:flex;align-items:center;gap:7px}.btn.tiny{height:32px;padding:0 11px;font-size:.79rem}.ossProg{position:relative;width:112px;height:24px;background:#ece8fb;border-radius:8px;overflow:hidden;flex:none}.ossProg i{display:block;height:100%;background:#7146ed;transition:width .18s}.ossProg span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:.73rem;font-weight:700;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35)}#voiceCurrent,#voiceStatus{color:#6b41db;overflow-wrap:anywhere}#voiceStatus:not(:empty){margin-top:12px;background:#f5f2ff;padding:9px 12px;border-radius:10px;font-size:.84rem}.openVoice{white-space:nowrap;color:#6840d0;justify-content:flex-start;min-width:0}.openVoice [data-piano-label]{display:block;max-width:155px;text-overflow:ellipsis;overflow:hidden}.volVoice{width:100%;border-top:1px solid #eaeaf2;padding:12px 4px 3px;margin-top:9px;font-size:.9rem}.caption .voiceBtn{gap:6px}.caption .voiceBtn b{color:inherit;font-weight:500}@media(max-width:850px){.caption .voiceBtn [data-piano-label]{display:none}}@media(max-width:590px){.audioTabs .chip{font-size:.77rem;padding:6px 8px}.audioPane label{grid-template-columns:1fr;gap:4px}.ossCard{flex-direction:column;align-items:flex-start}.caption .voiceBtn{font-size:.75rem;width:auto}.caption .voiceBtn svg{display:none}.caption{flex-wrap:wrap}.caption .voiceBtn b{font-weight:600}.audioRow .btn{padding:0 10px}}';
 document.head.append(style);
 function updateBankInfo(){
  const info=document.getElementById('bankInfo');
  if(!info)return;
  const src=activeBankFor(curModel());
  if(!bankDone){info.textContent='Đang nạp mẫu âm ngoại tuyến…';return}
  if(src==='phys')info.textContent='Đang dùng mô hình vật lý Web Audio DSP (tính toán sóng dây đàn, cộng hưởng hộp đàn & búa gõ thời gian thực).';
  else if(src==='salamander')info.textContent='Đang chạy trên bộ mẫu thật Yamaha C5 Salamander V3 (CC-BY 3.0) đã lưu offline trên máy.';
  else if(src==='kawai-vcsl')info.textContent='Đang chạy trên bộ mẫu thật Kawai Grand VCSL (CC0) đã lưu offline trên máy.';
  else if(src==='kawai-kw')info.textContent='Đang chạy trên bộ mẫu thật Kawai Upright KW (CC0) đã lưu offline trên máy.';
  else info.textContent='Đang phối màu âm sắc '+curModel().name+' trên '+prepared+' mẫu TimGM6mb ngoại tuyến. Vào tab “Bộ mẫu mở HD” để tải mẫu thật Yamaha C5 (1,9 MB) & Kawai (CC0) dùng offline vĩnh viễn.';
  const current=document.getElementById('voiceCurrent');if(current)current.textContent=kindName();
 }
 Promise.resolve(prepareBank()).then(()=>{bankDone=true;updateLabel();updateBankInfo()});
 // Support lazy-loaded Pianora-piano.js in web build (fires pianora-bank-ready once decoded)
 window.addEventListener('pianora-bank-ready',()=>{
  if(built.length)return;
  bankDone=false;
  Promise.resolve(prepareBank()).then(()=>{bankDone=true;updateLabel();updateBankInfo()});
 });
 loadKit();
 restoreOSSBanks();
 return {open,label,updateLabel,setSustain,getSustain:()=>audio.sustain,audition};
})();
