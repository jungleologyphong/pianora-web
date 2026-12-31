'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const main=$('#main'),modal=$('#modal'),overlay=$('#overlay');
const paths={
 download:'<path d="M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
 add:'<path d="M12 5v14M5 12h14"/>',
 piano:'<rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="M8.7 5v15m6.6-15v15"/><path stroke-width="4" d="M8.7 5v7m6.6-7v7"/>',
 book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
 library:'<path d="M3 4v16M8 4v16M12 7v13M15.5 4l5 16"/>',
 heart:'<path d="M20.8 5.8a5.5 5.5 0 0 0-7.8 0l-1 1-1-1A5.5 5.5 0 0 0 3.2 13.5L12 22l8.8-8.5a5.5 5.5 0 0 0 0-7.7Z"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.6 2.5Q12 12.4 12 14m0 3h.01"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 up:'<path d="m6 15 6-6 6 6"/>',
 sheet:'<path d="M14 2.5H6A2 2 0 0 0 4 4.5v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.5ZM14 3v6h6"/><path d="M13 16v-5l3 1"/><ellipse cx="11" cy="16.6" rx="2.1" ry="1.6"/>',
 target:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.7"/><circle fill="currentColor" cx="12" cy="12" r="1.4"/>',
 prev:'<path fill="currentColor" d="M18 5.5 8 12l10 6.5Z"/><path stroke-width="2.6" d="M5.4 5v14"/>',
 next:'<path fill="currentColor" d="m6 5.5 10 6.5-10 6.5Z"/><path stroke-width="2.6" d="M18.6 5v14"/>',
 play:'<path fill="currentColor" d="M6.6 4.8q0-1.7 1.6-.8l12 7.1q1.35.9 0 1.8l-12 7.1q-1.6.9-1.6-.8Z"/>',
 pause:'<rect x="6" y="4" width="3.8" height="16" rx="1" fill="currentColor"/><rect x="14.2" y="4" width="3.8" height="16" rx="1" fill="currentColor"/>',
 loop:'<path d="M17 2.8 20.5 6 17 9.2m3.5-3.2H7a4 4 0 0 0-4 4v1M7 21.2 3.5 18 7 14.8M3.5 18H17a4 4 0 0 0 4-4v-1"/>',
 speed:'<path d="M3.5 18a9.5 9.5 0 1 1 17 0M12 14l5-6M6 12h.1M9 8l.1.1"/><circle cx="12" cy="14" r="1.5"/>',
 metro:'<path d="M4 21h16L15 3H9L4 21Zm2-5h12M11 16l8-12m-2 1 3 2" />',
 volume:'<path d="M3 9v6h4l5 4V5L7 9H3zM16 9a4.5 4.5 0 0 1 0 6M19 6a8.5 8.5 0 0 1 0 12"/>',
 mute:'<path d="M3 9v6h4l5 4V5L7 9H3zM16 10l5 5m0-5-5 5"/>',
 full:'<path d="M3.5 9V4h5M15 4h5.5v5M3.5 15v5h5M15 20h5.5v-5"/>',
 exit:'<path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6"/>',
 settings:'<path d="M3 6h3m4 0h11M3 12h12m4 0h2M3 18h5m4 0h9"/><circle cx="8" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
 hand:'<path d="M7 12V5a1.6 1.6 0 0 1 3.2 0v5-7a1.6 1.6 0 0 1 3.2 0v7-5.5a1.6 1.6 0 0 1 3.2 0v6.8-3a1.6 1.6 0 0 1 3.2 0V15c0 9-10 9-13 4l-4-6c-1.4-2.5 1.2-4 2.7-2.1L7 13Z"/>',
 keys:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
 music:'<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="18" cy="15.5" rx="3" ry="2.5"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m4 12 5 5L20 6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
 print:'<path d="M6 9V3h12v6m0 8h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h2m0-3h12v7H6zM18 11.5h.1"/>',
 reset:'<path d="M3 5v6h6m-5.8-.5a9 9 0 1 1 1.5 7"/>',
 award:'<circle cx="12" cy="8" r="6"/><path d="M8 12 6 22l6-3 6 3-2-10"/>',
 edit:'<path d="m15 5 4 4M4 16 17 3a2.8 2.8 0 0 1 4 4L8 20l-5 1Z"/>',
 bar:'<path d="M4 4v16m16-16v16M4 8h16M4 16h16"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9h.1"/>',
 sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"/>',
 moon:'<path d="M20.5 14.3A8.5 8.5 0 1 1 9.7 3.5a7 7 0 0 0 10.8 10.8Z"/>',
 left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>'
};
const icon=(id,size=20,fill=false)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+paths[id]+'</svg>';
const btn=(id,label,size=21,cls='',act=id,extra='')=>'<button type="button" class="icon '+cls+'" title="'+label+'" aria-label="'+label+'" data-act="'+act+'" '+extra+'>'+icon(id,size)+'</button>';
const cover=(i,cls='')=>'<div class="cover '+(i>=16?'encore ':'')+cls+'" style="background-position:'+(i%4*100/3)+'% '+Math.floor((i%16)/4)*100/3+'%" aria-hidden="true"></div>';
const badge=l=>'<span class="level l'+l+'"><i><b></b><b></b><b></b></i>'+levels[l]+'</span>';
const timeStr=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const escapeHtml=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaultState={saved:[],done:[],drills:{},last:'joy',name:'Người học piano',secs:0,labels:'vn',noteLabels:'off',scrollSheet:false,countIn:false,fall:true,hands:true,handStyle:'3d',cameraAngle:'artist',handAlpha:.96,noteScale:1.6,fingers:true,volume:.78,rate:1,showC:true,scoreZoom:1,hotspots:true,theme:'',practiceMode:'wait',speedTrainer:false,dailyGoalMin:15,streak:0,lastDay:'',history:{},heat:{},scores:{}};
let state={...defaultState};
try{state={...state,...JSON.parse(localStorage.getItem('pianora-v1')||'{}')}}catch{}
function applyTheme(){
 const t=state.theme||(window.matchMedia?.('(prefers-color-scheme:dark)').matches?'dark':'light');
 document.documentElement.dataset.theme=t;
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',t==='dark'?'#121322':'#f7f7fc');
 return t;
}
applyTheme();
function save(){try{localStorage.setItem('pianora-v1',JSON.stringify(state))}catch{}}
const heart=(p,cls='')=>'<button class="icon heart '+cls+(state.saved.includes(p.id)?' saved':'')+'" title="'+(state.saved.includes(p.id)?'Bỏ yêu thích':'Thêm vào yêu thích')+'" aria-label="Yêu thích '+p.title+'" aria-pressed="'+state.saved.includes(p.id)+'" data-act="save" data-id="'+p.id+'">'+icon('heart',22,state.saved.includes(p.id))+'</button>';
const sw=on=>'<i class="switch '+(on?'on':'')+'"></i>';
const empty=()=>{};
let toastTimer;
function toast(str){const el=$('#toast');el.textContent=str;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2400)}
function toggleSaved(id){
 const p=byId[id],was=state.saved.includes(id);
 state.saved=was?state.saved.filter(q=>q!==id):[id,...state.saved];save();
 $$('button.heart[data-id="'+id+'"]').forEach(el=>{el.classList.toggle('saved',!was);el.setAttribute('aria-pressed',!was);el.title=was?'Thêm vào yêu thích':'Bỏ yêu thích';el.innerHTML=icon('heart',22,!was)});
 if(view==='yeu-thich')listCards();toast(was?'Đã bỏ khỏi mục yêu thích':'Đã thêm vào mục yêu thích');
}
const routes=[['phong-tap','piano','Phòng tập'],['bai-hoc','book','Bài học'],['thu-vien','library','Thư viện'],['luyen-tap','music','Luyện tập'],['yeu-thich','heart','Yêu thích']];
let view='',p=byId[state.last]||library[0],practice=null,beat=0,playing=false,full=false,metronome=false,editMode=false,loopAnchorBar=null;
let hoverNote=null,rollDrag=null,rollPillTimer=null;
let activeHands={L:true,R:true},loop=null,anchor=0,fromBeat=0,nextScheduled=0,timer=0,raf=0,layout,selectedLevel=-1,search='',genre='all',lessonLevel=0,lessonTab='curriculum',exerciseCat='all';
const held=new Map();
let stage=null,scoreDOM=null,resizeObserver,autoplay=false;
audio.setLevel(state.volume);
function nav(){
 $('#header').innerHTML='<div class="wrap top"><a href="#phong-tap" class="brand"><img src="data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgNDQgNDQiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJhIiB4Mj0iLjgyIiB5Mj0iMSI+PHN0b3Agc3RvcC1jb2xvcj0iIzliNzJmZiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzYzMzZkYiIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IGZpbGw9InVybCgjYSkiIHdpZHRoPSI0NCIgaGVpZ2h0PSI0NCIgcng9IjEzIi8+PGcgZmlsbD0iI2ZmZiI+PHBhdGggZD0iTTggMTdxMC0yLjIgMi0zbDUtMS45VjMycTAgMi0yIDJoLTNxLTIgMC0yLTJaIi8+PHBhdGggZD0iTTE4LjUgMTEgMjUuNSA4LjVWMzJxMCAyLTIgMmgtM3EtMiAwLTItMloiLz48cGF0aCBkPSJNMjkgNy41IDMyIDYuNXE0LTEuMyA0IDN2MjIuNXEwIDItMiAyaC0zcS0yIDAtMi0yWiIvPjwvZz48ZyBmaWxsPSIjNzg0OWViIj48cmVjdCB4PSIxMy4xIiB5PSI5IiB3aWR0aD0iNy4xIiBoZWlnaHQ9IjE1LjUiIHJ4PSIxLjYiLz48cmVjdCB4PSIyMy44IiB5PSI2LjMiIHdpZHRoPSI3IiBoZWlnaHQ9IjE1LjUiIHJ4PSIxLjYiLz48L2c+PHBhdGggZD0iTTcgMTUuNCAzNyA0LjkiIHN0cm9rZT0iIzg3NTlmMSIgc3Ryb2tlLXdpZHRoPSIyIi8+PC9zdmc+Cg==" width="39" height="39" alt="">Pianora</a><nav>'+
 routes.map(([r,ic,title])=>'<a '+(r===view?'aria-current="page"':'')+' href="#'+r+'">'+icon(ic,20)+'<span>'+title+'</span></a>').join('')+
 '</nav><div class="top-right">'+(window.pianoraPackage?'<button class="saveLocal btn" data-act="install" title="Lưu dự án vào máy" aria-label="Lưu dự án vào máy">'+icon('download',17)+'<span>Lưu dự án</span></button>':'')+btn(document.documentElement.dataset.theme==='dark'?'sun':'moon',document.documentElement.dataset.theme==='dark'?'Chế độ sáng':'Chế độ tối',20,'themeToggle','toggleTheme')+btn('help','Hướng dẫn sử dụng',23)+'<span class="sep"></span><button data-act="profile" class="profile" aria-label="Hồ sơ học tập"><img src="data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgODAgODAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiByeD0iNDAiIGZpbGw9IiNlMGQ5ZmYiLz48Y2lyY2xlIGN4PSI0NSIgY3k9IjE2IiByPSIxNCIgZmlsbD0iIzM4MjU0NyIvPjxwYXRoIGQ9Ik0xNCA1MEM4IDcgNjEgMCA2NSAzNmMxIDEwIDUgMTggNyAyOEwxNyA2OFoiIGZpbGw9IiMzODI1NDciLz48cGF0aCBkPSJNOSA4M3E1LTIxIDI2LTIzaDEzcTIyIDIgMjQgMjMiIGZpbGw9IiM3YzViZWQiLz48cGF0aCBkPSJNMzQgNTB2MTNxNiA5IDEzIDBWNTAiIGZpbGw9IiNkYjgxNWMiLz48cGF0aCBkPSJNMjEgMzZxMC0xOCAxOC0xOHQyMCAyMHY3Yy0yIDIzLTMzIDIzLTM3IDJaIiBmaWxsPSIjZmZjYTk2Ii8+PHBhdGggZD0iTTE5IDQzcTUtMTMgMTUtMTQgNy0xIDktNmMxIDggMTMgOSAxNyAxOGwxLTEwLTUtMTEtMTEtNUgzMkwxOSAyNVoiIGZpbGw9IiMzODI1NDciLz48ZyBzdHJva2U9IiMzMzI1M2QiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLXdpZHRoPSIzIj48cGF0aCBkPSJNMzEgNDF2Mm0xNy0ydjIiLz48L2c+PHBhdGggZD0iTTM2IDUxcTQgNCA4IDAiIHN0cm9rZT0iIzlhNDk0MiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2Utd2lkdGg9IjIiLz48ZyBmaWxsPSIjZmY5YTdjIj48ZWxsaXBzZSBjeD0iMjgiIGN5PSI0OCIgcng9IjQiIHJ5PSIyLjUiLz48ZWxsaXBzZSBjeD0iNTIiIGN5PSI0OCIgcng9IjQiIHJ5PSIyLjUiLz48L2c+PHBhdGggZD0iTTE0IDQwQzEzIDIgNjYgMiA2NiA0MCIgc3Ryb2tlPSIjYWU4NWZmIiBzdHJva2Utd2lkdGg9IjQiLz48ZyBmaWxsPSIjODM1OWRkIiBzdHJva2U9IiNlZWUzZmYiIHN0cm9rZS13aWR0aD0iMi4yIj48cmVjdCB4PSIxMCIgeT0iMzQiIHdpZHRoPSIxMiIgaGVpZ2h0PSIyMCIgcng9IjYiLz48cmVjdCB4PSI1OCIgeT0iMzQiIHdpZHRoPSIxMiIgaGVpZ2h0PSIyMCIgcng9IjYiLz48L2c+PC9zdmc+Cg==" alt="" width="38" height="38">'+icon('down',15)+'</button></div></div>';
}
function closePop(){overlay.innerHTML=''}
function go(r){if(location.hash==='#'+r)route();else location.hash=r}
function openPiece(id,playNow=false){
 if(!byId[id])return;
 autoplay=playNow&&ensureAudio();p=byId[id];state.last=id;save();
 if(modal.open)modal.close();go('phong-tap/'+id);
}
function route(){
 stop();if(practice)exitTraining();endManual();closePop();if(modal.open)modal.close();resizeObserver?.disconnect();
 if(full)toggleFull(false);
 const [page,id]=location.hash.slice(1).split('/');
 view=routes.some(r=>r[0]===page)?page:'phong-tap';
 if(view==='phong-tap'&&byId[id])p=byId[id];
 if(view==='phong-tap'){state.last=p.id;save()}
 nav();window.scrollTo(0,0);main.className='wrap '+(view==='phong-tap'?'room':'section');
 document.title=routes.find(r=>r[0]===view)[2]+' · Pianora';
 if(view==='phong-tap')room();else if(view==='bai-hoc')lessonList();else if(view==='luyen-tap')PianoraLab.render();else{selectedLevel=-1;genre='all';search='';catalogue()}
}
function room(){
 beat=0;practice=null;loop=null;playing=false;layout=null;editMode=false;
 if(typeof PianoraTools!=='undefined')PianoraTools.applyEdits(p);
 if(typeof PianoraCoach!=='undefined'&&!p.plan){
  if(!p.chords?.length){const f=p.fifths!==undefined?p.fifths:keyFifths(p.key);p.chords=PianoraCoach.detectChords(p.notes,p.bars,p.meter,f)}
  p.plan=PianoraCoach.analyzePiece(p);
 }
 activeHands={R:p.notes.some(n=>n.hand==='R'),L:p.notes.some(n=>n.hand==='L')};
 const composer=p.lesson?'Bài học '+p.lesson:p.exercise?('Luyện ngón · '+(p.category||'Kỹ thuật')):p.convertedLesson?(p.composer+' · Đã chuyển bài tập'):p.composer;
 main.innerHTML=`<div class="now-playing">
 <div class="track">${cover(p.cover)}<div class="track-name"><div class="track-title"><h1>${escapeHtml(p.title)}</h1>${heart(p)}</div>
 <div class="meta"><span>${escapeHtml(composer)}</span><i></i>${badge(p.level)}${p.key&&p.key!=='Piano'?'<span class="keyPill">'+escapeHtml(p.key)+'</span>':''}</div></div></div>
 <div class="room-actions">${p.lesson||p.exercise?'<button class="btn lessonBtn" data-act="guide" data-id="'+p.id+'">'+icon('book',19)+'Hướng dẫn</button>':''}
 ${p.midi?'<button class="btn" data-act="reconfigMidi" title="Phân tay lại & đổi lượng tử hóa MIDI">'+icon('settings',17)+'Cấu hình MIDI</button>':''}
 <button class="btn ${p.transpose?'active':''}" data-act="transpose" title="Dịch giọng & chế độ dễ tập">♭♯ Dịch giọng</button>
 <button class="btn editToggle" data-act="toggleEdit" title="Bấm vào nốt trên khuông để sửa số ngón, tay, staccato, pedal, ghi chú">${icon('edit',17)}Sửa nốt</button>
 <button class="btn planBtn" data-act="plan" data-id="${p.id}">${icon('bar',18)}Kế hoạch tập</button>
 <button class="btn" data-act="sheet" data-id="${p.id}">${icon('sheet',19)}Bản nhạc</button>
 <button class="btn accent" data-act="practice">${icon('target',19)}Tự luyện</button></div>
 </div>
 <div id="player">
 <div class="toolbar">
 <div class="transport">${btn('prev','Ô nhịp trước',21)}<button type="button" id="play" data-act="play" title="Phát (Space)" aria-label="Phát">${icon('play',22)}</button>${btn('next','Ô nhịp tiếp theo',21)}</div>
 <div class="timeline"><span id="current">0:00</span><input type="range" min="0" max="${p.total}" step=".01" value="0" id="timeline" aria-label="Vị trí phát"><span id="duration">${timeStr(secondsAt(p,p.total))}</span></div>
 <div class="tools">
 ${btn('loop','Lặp đoạn',21)}
 <span class="sep"></span>
 <button class="tool speed" data-act="speed" title="Tốc độ phát" aria-label="Tốc độ phát">${icon('speed',20)}<b id="speedVal">${state.rate}×</b>${icon('down',14)}</button>
 <button class="tool tempo" data-act="metro" title="Bật hoặc tắt máy đếm nhịp" aria-label="Máy đếm nhịp" aria-pressed="${metronome}">${icon('metro',21)}<b id="bpm">${Math.round(findTempo(p,beat).bpm*state.rate)} <small>BPM</small></b></button>
 <span class="sep"></span>
 ${btn(state.volume?'volume':'mute','Âm lượng',22,'','volume')}${btn('settings','Cài đặt hiển thị',21)}${btn('full','Toàn màn hình',21)}
 </div></div>
 <div id="training" hidden></div>
 <div id="score" aria-label="Bản nhạc tương tác"></div>
 <div class="stage">
 <div id="roll" title="Cuộn chuột hoặc kéo dọc để xem nốt tiếp theo · Bấm vào nốt rơi để nhảy tới đúng vị trí trên bản nhạc"><canvas id="falling"></canvas>
 <div id="rollScroll" title="Kéo thanh cuộn để nhảy nhanh đến bất kỳ ô nhịp nào"><i id="rollThumb"></i></div>
 <div id="rollScrubPill" hidden></div>
 <div class="hands-select"><button class="glass left" data-act="L" aria-pressed="${activeHands.L}" ${activeHands.L?'':'disabled'}><i></i>Tay trái</button><button class="glass right" data-act="R" aria-pressed="${activeHands.R}" ${activeHands.R?'':'disabled'}><i></i>Tay phải</button></div>
 <div class="stage-right"><button class="glass recToggle ${typeof PianoraLab!=='undefined'&&PianoraLab.isRecording()?'recActive':''}" data-act="recToggle" title="Ghi lại buổi tập"><i class="recDot"></i>${typeof PianoraLab!=='undefined'&&PianoraLab.isRecording()?'Đang ghi':'Ghi'}</button><button class="glass pedal-toggle ${pianoOutput.getSustain?.()?'on':''}" data-act="pedal" aria-pressed="${!!pianoOutput.getSustain?.()}" title="Giữ pedal ngân (Sustain)">Ped</button><button class="glass hand-toggle" data-act="hands" aria-pressed="${state.hands}">${icon('hand',17)}<span>Bàn tay</span>${sw(state.hands)}</button></div>
 </div>
 <div id="keyboard"><div id="keys" role="group" aria-label="Phím đàn piano"></div><canvas id="handLayer"></canvas></div>
 </div>
 </div>
 <div class="caption"><span id="count"></span><span id="chordNow"></span><span id="pitch"></span><button type="button" class="link midiInBtn" data-act="midiInPanel" title="Kết nối đàn piano USB (MIDI IN)">${icon('keys',16)}<b class="midiLbl">MIDI IN</b></button><button type="button" class="link openVoice voiceBtn" data-act="soundPanel" aria-label="Tiếng đàn">${icon('piano',17)}<b>Tiếng đàn</b><span data-piano-label>${escapeHtml(pianoOutput.label())}</span></button><button class="link" data-act="shortcuts">${icon('keys',19)}Phím tắt</button></div>
 ${p.lesson||p.exercise?'<div class="lesson-footer"><button class="btn" data-act="lessons">'+icon('book')+(p.exercise?'Danh sách luyện ngón':'Lộ trình học')+'</button><button class="btn primary" data-act="finish" data-id="'+p.id+'">'+icon('check')+(state.done.includes(p.id)?'Đã hoàn thành':(p.exercise?'Hoàn thành bài tập':'Hoàn thành bài học'))+'</button></div>':''}`;
 stage=null;buildStage();renderSheet();paint();syncControls();if(typeof PianoraLearn!=='undefined')PianoraLearn.updateMidiBadge();if(autoplay){autoplay=false;start()}
 resizeObserver=new ResizeObserver(()=>{
  if(view!=='phong-tap')return;
  if(!stage||stage.w!==$('#keys').clientWidth||stage.keyH!==$('#keys').clientHeight||stage.rollH!==$('#roll').clientHeight||stage.h!==$('#keyboard').clientHeight){
   buildStage();renderSheet();paint();
  }
 });
 resizeObserver.observe($('#player'));resizeObserver.observe($('#keys'));resizeObserver.observe($('#roll'));
 $('#timeline').oninput=e=>seek(+e.target.value,false);
 $('#timeline').onchange=()=>{if(!playing&&!practice)previewBeat()};
 $('#keys').onpointerdown=e=>{
  const key=e.target.closest('[data-key]');if(!key)return;
  e.preventDefault();key.setPointerCapture(e.pointerId);manualPress('p'+e.pointerId,+key.dataset.key);
 };
 $('#keys').onpointermove=e=>{
  const id='p'+e.pointerId;
  if(!held.has(id))return;
  const k=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-key]');
  if(k&&+k.dataset.key!==held.get(id).m){manualOff(id);manualPress(id,+k.dataset.key)}
 };
 $('#keys').onlostpointercapture=e=>manualOff('p'+e.pointerId);
 bindRollInteractions();
}
function showRollPill(){
 const pill=$('#rollScrubPill');if(!pill)return;
 const bar=clamp(Math.floor(beat/p.meter)+1,1,p.bars);
 pill.textContent='Ô '+bar+'/'+p.bars+' · '+timeStr(secondsAt(p,beat));
 pill.hidden=false;
 clearTimeout(rollPillTimer);
 rollPillTimer=setTimeout(()=>{if($('#rollScrubPill'))$('#rollScrubPill').hidden=true},700);
}
function syncGhostNeedle(){
 if(!scoreDOM)return;
 const hn=hoverNote;
 if(scoreDOM.scroll){
  for(const r of scoreDOM.rows){
   const gn=r.el.querySelector('#ghostNeedle');
   if(!gn)continue;
   if(hn&&hn.t>=r.first*p.meter&&hn.t<r.end*p.meter){
    gn.setAttribute('opacity','.92');
    gn.setAttribute('transform','translate('+Math.min(r.lay.x(hn.t)-11,r.lay.barX(r.end)-1)+' 0)');
   }else gn.setAttribute('opacity','0');
  }
 }else{
  const gn=$('#ghostNeedle');
  if(!gn)return;
  if(hn&&hn.t>=layout.first*p.meter&&hn.t<layout.end*p.meter){
   gn.setAttribute('opacity','.92');
   gn.setAttribute('transform','translate('+Math.min(layout.x(hn.t)-11,layout.barX(layout.end)-1)+' 0)');
  }else gn.setAttribute('opacity','0');
 }
}
function bindRollInteractions(){
 const roll=$('#roll'), barTrack=$('#rollScroll');
 if(!roll)return;
 const relXY=e=>{const r=roll.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,rect:r}};
 roll.addEventListener('wheel',e=>{
  if(!stage||view!=='phong-tap')return;
  e.preventDefault();
  if(playing)stop();
  const {step}=rollMetrics(stage.w,stage.rollH,state);
  const deltaBeats=(e.deltaY/Math.max(18,step))*0.85;
  const next=clamp(beat+deltaBeats,0,p.total);
  if(loop&&(next<startBeat()||next>=endBeat())){loop=null;syncControls()}
  beat=next;hoverNote=null;
  if(practice)resetTraining();
  paint();showRollPill();
 },{passive:false});
 roll.onpointerdown=e=>{
  if(!stage||e.target.closest('.glass,#rollScroll'))return;
  const pt=relXY(e);
  const hit=hitRollNote(pt.x,pt.y,stage.w,stage.rollH,p,beat,stage.unit,stage.lo,activeHands,state);
  rollDrag={id:e.pointerId,startY:e.clientY,startBeat:beat,moved:false,hit};
  roll.setPointerCapture(e.pointerId);
 };
 roll.onpointermove=e=>{
  if(!stage||view!=='phong-tap')return;
  const pt=relXY(e);
  if(rollDrag&&rollDrag.id===e.pointerId){
   const dy=e.clientY-rollDrag.startY;
   if(!rollDrag.moved&&Math.abs(dy)>4){
    rollDrag.moved=true;
    roll.classList.add('scrubbing');
    if(playing)stop();
   }
   if(rollDrag.moved){
    const {step}=rollMetrics(stage.w,stage.rollH,state);
    const next=clamp(rollDrag.startBeat+dy/Math.max(18,step),0,p.total);
    if(loop&&(next<startBeat()||next>=endBeat())){loop=null;syncControls()}
    beat=next;hoverNote=null;
    if(practice)resetTraining();
    paint();showRollPill();
   }
   return;
  }
  const hit=hitRollNote(pt.x,pt.y,stage.w,stage.rollH,p,beat,stage.unit,stage.lo,activeHands,state);
  const prevId=hoverNote?.id||null, nextId=hit?.id||null;
  if(prevId!==nextId){
   hoverNote=hit;
   roll.style.cursor=hit?'pointer':'grab';
   const rc=fitCanvas($('#falling'),stage.w,stage.rollH);
   paintRoll(rc,stage.w,stage.rollH,p,beat,stage.unit,stage.lo,activeHands,{...state,hoverNoteId:nextId});
   syncGhostNeedle();
  }
 };
 const endDrag=e=>{
  if(!rollDrag||rollDrag.id!==e.pointerId)return;
  const d=rollDrag;rollDrag=null;
  roll.classList.remove('scrubbing');
  if(!d.moved&&d.hit){hoverNote=null;seek(d.hit.t,true);showRollPill()}
  else if(d.moved){syncGhostNeedle()}
 };
 roll.onpointerup=endDrag;
 roll.onpointercancel=endDrag;
 roll.onpointerleave=()=>{
  if(rollDrag||!hoverNote)return;
  hoverNote=null;roll.style.cursor='grab';
  if(stage&&$('#falling')){
   const rc=fitCanvas($('#falling'),stage.w,stage.rollH);
   paintRoll(rc,stage.w,stage.rollH,p,beat,stage.unit,stage.lo,activeHands,state);
  }
  syncGhostNeedle();
 };
 if(barTrack){
  const scrubTrack=ev=>{
   const r=barTrack.getBoundingClientRect();
   const frac=clamp(1-(ev.clientY-r.top)/Math.max(1,r.height),0,1);
   if(playing)stop();
   const next=frac*p.total;
   if(loop&&(next<startBeat()||next>=endBeat())){loop=null;syncControls()}
   beat=next;hoverNote=null;
   if(practice)resetTraining();
   paint();showRollPill();
  };
  let trackDown=false;
  barTrack.onpointerdown=e=>{e.stopPropagation();trackDown=true;barTrack.setPointerCapture(e.pointerId);scrubTrack(e)};
  barTrack.onpointermove=e=>{if(trackDown)scrubTrack(e)};
  barTrack.onpointerup=()=>{trackDown=false};
  barTrack.onpointercancel=()=>{trackDown=false};
 }
}
function buildStage(){
 const keys=$('#keys'),w=keys.clientWidth,keyH=keys.clientHeight,rollH=$('#roll').clientHeight,h=$('#keyboard').clientHeight;
 const pitches=p.notes.map(n=>n.m),min=Math.min(...pitches),max=Math.max(...pitches);
 let lo=29,hi=88;
 if(w<940){lo=36;hi=84}
 if(w<660){lo=Math.min(43,min);hi=Math.max(72,max)}
 if(w<455){lo=Math.min(48,min);hi=Math.max(69,max)}
 lo=Math.min(lo,min);hi=Math.max(hi,max);while(isBlack(lo))lo--;while(isBlack(hi))hi++;
 const count=whiteIndex(hi)-whiteIndex(lo)+1,unit=w/count;
 stage={lo,hi,w,unit,h,keyH,rollH,frames:{R:poseFrames(p,'R',lo),L:poseFrames(p,'L',lo)},buttons:new Map()};
 let html='';
 for(let m=lo;m<=hi;m++){
  const black=isBlack(m),center=keyPos(m,lo),name=noteName(m,true);
  html+='<button tabindex="-1" aria-label="'+name+'" data-key="'+m+'" class="key '+(black?'black':'white')+'" style="left:'+((center-(black?.3:.5))*100/count)+'%;width:'+((black?.60:1)*100/count)+'%">'+(state.showC&&m%12===0?'<span>C'+(m/12-1)+'</span>':'')+'</button>';
 }
 keys.innerHTML=html;
 keys.querySelectorAll('button').forEach(b=>stage.buttons.set(+b.dataset.key,b));
}
function renderSheet(){
 const el=$('#score'),w=el.clientWidth-parseFloat(getComputedStyle(el).paddingLeft)*2;
 const zoom=clamp(state.scoreZoom||1,.75,1.45);
 const width=Math.max(375,(w/zoom)*Math.max(.94,234/Math.max(155,el.clientHeight-14))),n=measuresPerRow(p,width),first=Math.floor(Math.min(p.total-.001,beat)/p.meter/n)*n;
 const hs=state.hotspots&&p.plan?.hotspots?p.plan.hotspots:[];
 const errorHeat=state.hotspots&&typeof PianoraTools!=='undefined'?PianoraTools.getHeatmapHotspots(p):[];
 const opts={hands:activeHands,fingers:state.fingers,hotspots:hs,errorHeat,noteLabels:state.noteLabels||'off'};
 if(state.scrollSheet&&typeof fullSheetMarkup==='function'){
  el.classList.add('isScroll');
  el.innerHTML=fullSheetMarkup(p,width,opts);
  const rows=$$('#score .scrollRow').map(r=>{
   const f=+r.dataset.first, e=+r.dataset.end;
   return {el:r,first:f,end:e,bar:r.querySelector('#activeBar'),needle:r.querySelector('#needle'),lay:renderSystem(p,f,e-f,width,opts)};
  });
  layout=rows.find(r=>Math.floor(beat/p.meter)>=r.first&&Math.floor(beat/p.meter)<r.end)?.lay||rows[0]?.lay;
  scoreDOM={scroll:true,rows,activeRow:null,notes:$$('#score .printed-note')};
 }else{
  el.classList.remove('isScroll');
  layout=renderSystem(p,first,n,width,opts);
  el.innerHTML=layout.svg;
  scoreDOM={bar:$('#activeBar'),needle:$('#needle'),notes:$$('#score .printed-note')};
 }
 el.classList.toggle('editMode',editMode);
}
function nowNotes(t=beat){return p.notes.filter(n=>activeHands[n.hand]&&n.t<=t+.00001&&n.t+(n.realD??n.d)>t+.00001)}
function currentChordAt(t=beat){
 if(!p.chords?.length)return null;
 let cur=null;
 for(const c of p.chords){if(c.t<=t+.02)cur=c;else break}
 return cur&&Math.abs(t-cur.t)<=p.meter*1.5?cur:null;
}
function paint(){
 if(!stage||view!=='phong-tap')return;
 const t=Math.min(beat,p.total), bar=clamp(Math.floor(t/p.meter),0,p.bars-1);
 if(scoreDOM.scroll){
  const curRow=scoreDOM.rows.find(r=>bar>=r.first&&bar<r.end)||scoreDOM.rows[0];
  if(curRow){
   scoreDOM.rows.forEach(r=>{if(r.bar)r.bar.style.opacity=r===curRow?'.68':'0';if(r.needle)r.needle.style.opacity=r===curRow?'1':'0'});
   if(curRow.bar)curRow.bar.setAttribute('x',curRow.lay.barX(bar));
   if(curRow.needle)curRow.needle.setAttribute('transform','translate('+Math.min(curRow.lay.x(t)-11,curRow.lay.barX(curRow.end)-1)+' 0)');
   if(scoreDOM.activeRow!==curRow){scoreDOM.activeRow=curRow;curRow.el.scrollIntoView({block:'nearest',behavior:'smooth'})}
  }
 }else{
  if(bar<layout.first||bar>=layout.end)renderSheet();
  scoreDOM.bar.setAttribute('x',layout.barX(bar));
  const cx=layout.x(t),edge=layout.barX(layout.end);
  scoreDOM.needle.setAttribute('transform','translate('+Math.min(cx-11,edge-1)+' 0)');
 }
 const current=nowNotes(),stamp=current.map(n=>n.id).join(',')+'-'+bar;
 if(scoreDOM.stamp!==stamp){
  scoreDOM.stamp=stamp;
  for(const g of scoreDOM.notes){
   const n=g.dataset;
   g.style.color=activeHands[n.arm]&&+n.stamp<=t&&+n.until>t?color[n.arm]:'';
  }
  $('#count').innerHTML=icon('bar',17)+' Ô nhịp <b>'+(bar+1)+' / '+p.bars+'</b>';
  const ch=currentChordAt(t);
  const chordEl=$('#chordNow');
  if(chordEl)chordEl.innerHTML=ch?'<span class="chordBadge">'+escapeHtml(ch.label)+'</span>':'';
  $('#pitch').innerHTML=['L','R'].map(hand=>{
   const ns=current.filter(n=>n.hand===hand); if(!ns.length)return '';
   return '<span class="pit '+hand+'"><i></i>'+ns.map(n=>noteName(n.m,true,state.labels==='en'?'en':'vn',n.preferFlat||((p.fifths||0)<0))).join(' + ')+' <span>· '+displayBeats(ns[0].realD??ns[0].d)+' phách</span></span>';
  }).join('');
 }
 const el=$('#timeline');el.value=String(t);el.style.setProperty('--progress',(100*t/p.total)+'%');
 $('#current').textContent=timeStr(secondsAt(p,t));
 if(p.changes){const val=String(Math.round(findTempo(p,t).bpm*state.rate));if($('#bpm').firstChild.nodeValue.trim()!==val)$('#bpm').innerHTML=val+' <small>BPM</small>'}
 const {w,h,keyH,rollH,unit,lo,frames,buttons}=stage;
 const on=new Map();current.forEach(n=>on.set(n.m,n.hand));for(const x of held.values())on.set(x.m,x.wrong?'wrong':x.match?'match':'free');
 for(const [m,el] of buttons){let a=on.get(m)||'';if(el.dataset.on!==a)el.dataset.on=a}
 const rc=fitCanvas($('#falling'),w,rollH);
 paintRoll(rc,w,rollH,p,t,unit,lo,activeHands,{...state,hoverNoteId:hoverNote?.id||null});
 const thumb=$('#rollThumb');
 if(thumb&&p.total>0){
  const pct=clamp(t/p.total,0,1);
  thumb.style.bottom='calc('+(pct*100).toFixed(2)+'% - '+(pct*28).toFixed(1)+'px)';
 }
 syncGhostNeedle();
 const hc=fitCanvas($('#handLayer'),w,h);
 if(state.hands){
  const pL=activeHands.L?poseAt(frames.L,t,bps(),!playing):null;
  const pR=activeHands.R?poseAt(frames.R,t,bps(),!playing):null;
  const hs=state.handStyle==='natural'?'3d':(state.handStyle||'3d');
  if(typeof PianoraHand3D!=='undefined')PianoraHand3D.render($('#handLayer'),stage,pL,pR,activeHands,state.fingers,{handStyle:hs,cameraAngle:state.cameraAngle||'artist',handAlpha:state.handAlpha??.96,still:!playing});
  else{
   if(pL)drawHand(hc,pL,unit,keyH,h,state.fingers,{handStyle:hs,handAlpha:state.handAlpha??.96});
   if(pR)drawHand(hc,pR,unit,keyH,h,state.fingers,{handStyle:hs,handAlpha:state.handAlpha??.96});
  }
 }else if(typeof PianoraHand3D!=='undefined'){
  PianoraHand3D.hide();
 }
}
function syncControls(){
 if(view!=='phong-tap')return;
 const play=$('#play');play.innerHTML=icon(playing?'pause':'play',22);
 play.title=playing?'Tạm dừng (Space)':practice?'Nghe nốt mẫu':'Phát (Space)';play.setAttribute('aria-label',play.title.split(' (')[0]);
 $('#speedVal').textContent=+state.rate.toFixed(2)+'×';
 $('#bpm').innerHTML=Math.round(findTempo(p,beat).bpm*state.rate)+' <small>BPM</small>';
 $('.tempo').setAttribute('aria-pressed',metronome);
 $('.tools [data-act="loop"]').classList.toggle('active',!!loop);
 $('[data-act="hands"]').setAttribute('aria-pressed',state.hands);
 $('[data-act="hands"] .switch').classList.toggle('on',state.hands);
 for(const h of ['L','R'])$('[data-act="'+h+'"]').setAttribute('aria-pressed',activeHands[h]);
 const ex=$('[data-act="full"]');ex.innerHTML=icon(full?'exit':'full',21);ex.title=full?'Thoát toàn màn hình':'Toàn màn hình';ex.setAttribute('aria-label',ex.title);
 $('[data-act="volume"]').innerHTML=icon(state.volume?'volume':'mute',22);
 const ped=$('[data-act="pedal"]');
 if(ped){const son=!!pianoOutput.getSustain?.();ped.classList.toggle('on',son);ped.setAttribute('aria-pressed',son)}
}


// Schedule from the audio clock. Visuals read this same clock with requestAnimationFrame.
const bps=()=>findTempo(p,beat).bpm*state.rate/60;
const secondsBetween=(a,b)=>(secondsAt(p,b)-secondsAt(p,a))/state.rate;
const startBeat=()=>loop?loop[0]*p.meter:0;
const endBeat=()=>loop?loop[1]*p.meter:p.total;
const clockBeat=()=>beatAt(p,secondsAt(p,fromBeat)+Math.max(0,audio.time()-anchor)*state.rate);
function ensureAudio(){try{audio.init();return true}catch{toast('Không thể khởi động âm thanh. Hãy thử Chrome hoặc Safari.');return false}}
function start(skipCountIn=false){
 if(!ensureAudio())return;
 if(beat>=endBeat()-.001||beat<startBeat())beat=startBeat();
 if(!skipCountIn&&state.countIn&&Math.abs(beat-startBeat())<0.05&&typeof PianoraLearn!=='undefined'){
  PianoraLearn.runWithCountIn(p,()=>start(true));
  return;
 }
 for(const n of p.notes.filter(n=>activeHands[n.hand]&&n.t<=beat+2&&n.t+n.d>beat))audio.buffer(n.m);
 playing=true;fromBeat=beat;anchor=audio.time()+.026;nextScheduled=beat;
 for(const n of nowNotes())if(n.t<beat)audio.strike(n.m,anchor,secondsBetween(beat,Math.min(endBeat(),n.t+(n.realD??n.d))),n.hand==='L'?.67:.92);
 schedule();timer=setInterval(schedule,35);syncControls();
 raf=requestAnimationFrame(frame);
}
function schedule(){
 if(!playing)return;
 const until=Math.min(endBeat(),beatAt(p,secondsAt(p,clockBeat())+.175*state.rate));
 for(const n of p.notes){
  if(!activeHands[n.hand]||n.t<nextScheduled||n.t>=until)continue;
  const durBeats=n.realD??n.d;
  const effDur=secondsBetween(n.t,Math.min(n.t+durBeats,endBeat()))*(n.stacc?.45:.97);
  const velocity=(n.hand==='L'?.66:.95)*(n.t%p.meter===0?1.09:1)*(n.t%1?.93:1)*(n.accent?1.18:1)*(n.v?(.3+.8*n.v/112):1);
  audio.strike(n.m,anchor+secondsBetween(fromBeat,n.t),effDur,velocity);
 }
 if(metronome)for(let b=Math.ceil(nextScheduled);b<until;b++)audio.tick(anchor+secondsBetween(fromBeat,b),b%p.meter===0);
 nextScheduled=until;
}
function frame(){
 if(!playing)return;
 beat=clockBeat();
 if(beat>=endBeat()){
  const tempoRun=practice&&practice.mode==='tempo'?practice:null;
  stop();beat=endBeat();
  if(tempoRun){
   if(loop){beat=startBeat();tempoRun.hitIds.clear();tempoRun.scored=0;tempoRun.sumMs=0;tempoRun.wrong=0;start();return}
   const totalExpected=tempoRun.expectedCount||1;
   const pct=clamp(Math.round(tempoRun.scored/(totalExpected+tempoRun.wrong)*100),0,100);
   const avgMs=tempoRun.offsets.length?Math.round(tempoRun.offsets.reduce((s,v)=>s+Math.abs(v),0)/tempoRun.offsets.length):0;
   exitTraining();paint();completeDialog('tempo',tempoRun.scored,tempoRun.wrong,pct,avgMs);return;
  }
  if(loop){beat=startBeat();start()}else{paint();if(p.lesson)completeDialog(false)}
  return;
 }
 paint();raf=requestAnimationFrame(frame);
}
function stop(){
 if(typeof PianoraLearn!=='undefined')PianoraLearn.cancelCountIn();
 if(playing){
  beat=Math.min(clockBeat(),endBeat());
  const delta=Math.max(0,audio.time()-anchor);
  if(typeof PianoraTools!=='undefined')PianoraTools.addPracticeSeconds(delta);else{state.secs+=delta;save()}
 }
 playing=false;clearInterval(timer);cancelAnimationFrame(raf);audio.silence();
 if($('#play')&&view==='phong-tap')syncControls();
}
function playToggle(){
 if(practice){previewBeat();return}
 if(playing){stop();paint()}else start();
}
function previewBeat(){
 if(!ensureAudio())return;
 audio.silence();
 for(const n of nowNotes())audio.strike(n.m,audio.time(),Math.min(.75,n.d/bps()),n.hand==='L'?.65:.85);
}
function seek(next,preview=true){
 const resume=playing;stop();
 if(loop&&(next<startBeat()||next>=endBeat())){loop=null;syncControls()}
 beat=clamp(next,0,p.total);
 if(practice)resetTraining();
 paint();
 if(resume&&beat<endBeat())start();else if(preview)previewBeat();
}
function nextBar(step){
 const bar=Math.min(p.bars-1,Math.floor(beat/p.meter));
 let b=step<0&&beat-bar*p.meter>.13?bar:bar+step;
 if(b>=p.bars)b=0;
 seek(Math.max(0,b*p.meter));
}
function changeHands(hand){
 if(!activeHands[hand]||activeHands[hand==='L'?'R':'L']){
  const resume=playing;stop();activeHands[hand]=!activeHands[hand];
  if(practice)resetTraining();
  renderSheet();paint();syncControls();if(resume)start();
 }else toast('Cần bật ít nhất một tay để luyện đàn.');
}
function rate(v){
 const resume=playing;stop();state.rate=+v;save();syncControls();paint();
 if(resume)start();
}
function toggleFull(force){
 full=typeof force==='boolean'?force:!full;
 document.body.classList.toggle('focus',full);
 if(full){
  if(document.documentElement.requestFullscreen&&!document.fullscreenElement)document.documentElement.requestFullscreen().catch(empty);
 }else if(document.fullscreenElement)document.exitFullscreen?.().catch(empty);
 closePop();syncControls();
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&full)toggleFull(false)});
const keysMap={z:48,s:62,x:50,c:52,v:53,b:55,n:57,m:59,a:60,d:64,f:65,g:67,h:69,j:71,k:72,l:74,';':76,w:61,e:63,t:66,y:68,u:70,o:73,p:75};
function manualPress(id,m,vel=0.9){
 if(held.has(id)||!ensureAudio())return;
 const item={m,voice:audio.strike(m,audio.time(),5.8,vel,true)};
 held.set(id,item);
 if(typeof PianoraLab!=='undefined')PianoraLab.logNote(m,vel,m<60?'L':'R');
 if(practice&&practice.mode==='tempo'){
  // Play-Along real-time scoring (pitch + millisecond offset against moving clock!)
  const nowB=playing?clockBeat():beat;
  const nowSec=secondsAt(p,nowB)/state.rate;
  let best=null,bestMs=Infinity;
  for(const n of p.notes){
   if(!activeHands[n.hand]||n.m!==m||practice.hitIds.has(n.id))continue;
   if(n.t<startBeat()-.1||n.t>=endBeat()+.1)continue;
   const dtMs=(nowSec-secondsAt(p,n.t)/state.rate)*1000;
   if(Math.abs(dtMs)<=260&&Math.abs(dtMs)<Math.abs(bestMs)){best=n;bestMs=dtMs}
  }
  if(best){
   practice.hitIds.add(best.id);practice.offsets.push(bestMs);item.match=true;
   const absMs=Math.abs(Math.round(bestMs));
   if(absMs<=90){practice.scored+=1;practice.feedback='Hoàn hảo ±'+absMs+'ms';practice.good=true}
   else if(absMs<=190){practice.scored+=0.85;practice.feedback='Tốt ('+(bestMs<0?'Sớm ':'Muộn ')+absMs+'ms)';practice.good=true}
   else{practice.scored+=0.6;practice.feedback=(bestMs<0?'Hơi sớm ':'Hơi muộn ')+absMs+'ms';practice.good=false}
  }else{
   item.wrong=true;practice.wrong++;practice.good=false;practice.feedback='Sai nốt / Chệch nhịp';
   if(typeof PianoraTools!=='undefined')PianoraTools.recordMistake(p.id,nowB);
  }
  updateTraining();
 }else if(practice&&!practice.busy){
  if(practice.need.has(m)){
   item.match=true;practice.seen.add(m);practice.feedback='';
   if(practice.need.size===practice.seen.size){
    practice.busy=true;practice.count++;const ref=practice;
    setTimeout(()=>{
     if(practice!==ref)return;
     const next=nextInput(beat+.0000001);
     if(next!==undefined){beat=next;setupStep();paint()}
     else if(loop){beat=startBeat();resetTraining();paint()}
     else{
      const total=practice.count,wrong=practice.wrong;beat=endBeat();exitTraining();paint();
      const pct=clamp(Math.round(total/(total+wrong)*100),0,100);
      completeDialog(true,total,wrong,pct,0);
     }
    },210);
   }
  }else{
   item.wrong=true;practice.wrong++;practice.feedback='Thử lại';
   if(typeof PianoraTools!=='undefined')PianoraTools.recordMistake(p.id,beat);
  }
  updateTraining();
 }
 paint();
}
function manualOff(id){const v=held.get(id);if(!v)return;audio.release(v.voice);held.delete(id);if(view==='phong-tap'&&$('#keyboard'))paint()}
function endManual(){for(const k of held.keys())manualOff(k)}
const nextInput=t=>p.notes.find(n=>n.t>=t&&n.t<endBeat()&&activeHands[n.hand])?.t;
function resetTraining(mode=state.practiceMode||'wait'){
 const expected=p.notes.filter(n=>activeHands[n.hand]&&n.t>=startBeat()&&n.t<endBeat()).length;
 practice={mode,wrong:0,count:0,scored:0,expectedCount:expected,hitIds:new Set(),offsets:[],good:true,start:Date.now()};
 if(mode==='tempo'){beat=startBeat();practice.feedback='Sẵn sàng — đàn đúng theo nhịp!';updateTraining();return}
 const current=beat>=endBeat()||beat<startBeat()?startBeat():beat;
 const head=p.notes.filter(n=>n.t<=current&&n.t>=startBeat()&&activeHands[n.hand]&&n.t+n.d>current).at(-1);
 beat=head?.t??nextInput(current)??nextInput(startBeat())??0;setupStep();
}
function setupStep(){
 practice.need=new Set(p.notes.filter(n=>n.t===beat&&activeHands[n.hand]).map(n=>n.m));
 practice.seen=new Set();practice.busy=false;practice.feedback='';updateTraining();
}
function updateTraining(){
 if(!practice)return;
 $('#training').hidden=false;
 if(practice.mode==='tempo'){
  const pct=practice.expectedCount?clamp(Math.round(practice.scored/Math.max(1,practice.hitIds.size+practice.wrong)*100),0,100):0;
  $('#training').innerHTML='<span class="train-title">'+icon('target',18)+'Theo nhịp'+(state.speedTrainer?' · +5%':'')+'</span><b class="'+(practice.good?'':'error')+'">'+escapeHtml(practice.feedback||'')+'</b><span class="train-meta">'+practice.hitIds.size+'/'+practice.expectedCount+' nốt · '+pct+'%</span><button class="link" data-act="leaveTraining">'+icon('close',16)+'Thoát</button>';
  return;
 }
 const missing=[...practice.need].filter(m=>!practice.seen.has(m));
 $('#training').innerHTML='<span class="train-title">'+icon('target',18)+'Chờ nốt'+(state.speedTrainer?' · +5%':'')+'</span><b class="'+(practice.feedback?'error':'')+'">'+(practice.busy?'Chính xác!':(practice.feedback?practice.feedback+' · ':'')+'Bấm '+missing.map(m=>noteName(m,true,state.labels==='en'?'en':'vn')).join(' + '))+'</b><span class="train-meta">'+practice.count+' lượt đúng</span><button class="link" data-act="leaveTraining">'+icon('close',16)+'Thoát</button>';
}
function enterTraining(mode=state.practiceMode||'wait'){
 stop();modal.close();resetTraining(mode);
 $('[data-act="practice"]').innerHTML=icon('close',19)+'Dừng tự luyện';
 if(mode==='tempo'){start();toast('Bắt đầu chơi theo nhịp! Hệ thống chấm cao độ + độ lệch ms.')}
 paint();syncControls();
}
function exitTraining(){
 if(practice){
  const secs=(Date.now()-practice.start)/1000;
  if(typeof PianoraTools!=='undefined')PianoraTools.addPracticeSeconds(secs);else{state.secs+=secs;save()}
 }
 if(practice?.mode==='tempo'&&playing)stop();
 practice=null;$('#training').hidden=true;$('[data-act="practice"]').innerHTML=icon('target',19)+'Tự luyện';syncControls();
}
function lessonList(){
 const isEx=lessonTab==='exercises';
 const pool=isEx?exercises:lessons;
 const doneCount=pool.filter(x=>state.done.includes(x.id)).length;
 const cats=isEx?['all',...new Set(exercises.map(x=>x.category))]:[];
 const visible=pool.filter(n=>n.level===lessonLevel&&(!isEx||exerciseCat==='all'||n.category===exerciseCat));
 main.innerHTML=`<div class="section-title"><div><h1>${isEx?'Luyện ngón & Rải hợp âm':'Lộ trình học piano'}</h1><p>${isEx?exercises.length+' bài tập kỹ thuật Hanon, gam, thế đảo, rải hợp âm, jazz voicing & đa nhịp từ cơ bản đến nâng cao.':lessons.length+' bài học bài bản từ làm quen phím đàn đến biểu diễn hai tay nâng cao.'}</p></div>
 <div class="lessonRight">${state.streak>0?`<span class="streakPill">🔥 ${state.streak} ngày liên tiếp</span>`:''}<div class="progress"><b>${doneCount} / ${pool.length} bài</b><div><i style="width:${pool.length?100*doneCount/pool.length:0}%"></i></div></div></div></div>
 <div class="modeSwitch"><button class="modeBtn ${!isEx?'active':''}" data-act="lessonTab" data-id="curriculum">${icon('book',18)}Lộ trình học (${lessons.length})</button><button class="modeBtn ${isEx?'active':''}" data-act="lessonTab" data-id="exercises">${icon('piano',18)}Luyện ngón & Rải hợp âm (${exercises.length})</button></div>
 <div class="tabs">${levels.map((l,i)=>'<button class="chip '+(lessonLevel===i?'selected':'')+'" data-act="lessonLevel" data-id="'+i+'">'+l+' ('+pool.filter(x=>x.level===i).length+')</button>').join('')}</div>
 ${isEx?'<div class="catTabs">'+cats.map(c=>'<button class="chip mini '+(exerciseCat===c?'selected':'')+'" data-act="exerciseCat" data-id="'+escapeHtml(c)+'">'+(c==='all'?'Tất cả kỹ thuật':escapeHtml(c))+'</button>').join('')+'</div>':''}
 <div class="lesson-grid">${visible.map(q=>`<button class="lesson-row" data-act="guide" data-id="${q.id}">${cover(q.cover)}
 <div><span class="lesson-num">${q.exercise?escapeHtml(q.category)+' · Bài '+q.exerciseNo:'Bài '+q.lesson}<span></span>${q.minutes} phút<span></span>${escapeHtml(q.key)}</span><h2>${escapeHtml(q.title)}</h2><p>${escapeHtml(q.goal)}</p></div>
 ${state.done.includes(q.id)?'<span class="done">'+icon('check',17)+' Đã tập</span>':''}<span class="start-icon">${icon(q.exercise?'target':'book',22)}</span></button>`).join('')}</div>`;
}
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
function catalogue(){
 const fav=view==='yeu-thich';
 main.innerHTML=`<div class="section-title"><div><h1>${fav?'Bản nhạc yêu thích':'Thư viện bản nhạc'}</h1><p>${fav?'Những bản nhạc, bài tập và sheet tự nhập bạn đã lưu.':library.length+' bản nhạc, bài luyện ngón & cổ điển. Kéo thả MusicXML, MXL, MIDI hoặc ABC để tự chuyển thành bài luyện tập!'}</p></div>
 <div class="search-actions"><label class="search">${icon('search',20)}<input id="search" type="search" placeholder="Tìm tên bài, tác giả, giọng..." aria-label="Tìm bản nhạc"></label>${fav?'':action('import','Thêm sheet nhạc','add','primary')+action('importMidi','Mở MIDI','sheet','')}</div></div><input type="file" id="midiFile" accept=".mid,.midi,audio/midi,audio/x-midi" hidden>
 <div class="filters"><div class="tabs">${['Tất cả',...levels].map((l,i)=>'<button class="chip '+(i===0?'selected':'')+'" data-act="filter" data-id="'+(i-1)+'">'+l+'</button>').join('')}</div>
 <div class="genre"><select id="genre" aria-label="Thể loại"><option value="all">Mọi thể loại</option><option>Cổ điển</option><option>Nhạc trẻ</option><option>Luyện ngón</option><option>Rải hợp âm</option><option>Hợp âm & Thế đảo</option><option>Đệm cổ điển</option><option>Đệm Pop Ballad</option><option>Kỹ thuật nâng cao</option><option>Hòa âm & Jazz</option><option>Của tôi</option><option>MIDI</option><option>Tiểu phẩm</option><option>Valse</option>${fav?'<option>Bài học</option>':''}</select>${icon('down',16)}</div></div>
 <div id="results"></div><a class="demoDownload" download="Pianora-demo.mid" href="data:audio/midi;base64,TVRoZAAAAAYAAQADAeBNVHJrAAAAKwD/AwxQaWFub3JhIGRlbW8A/1gEBAIYCAD/UQMLcbCeAP9RAwmJaAD/LwBNVHJrAAAAeQD/AwVSaWdodACQPF+DYIA8AACQQF+DYIBAAACQQ1+HQIBDAACQQV+DYIBBAACQQF+DYIBAAACQPl+HQIA+AACQPF+DYIA8AACQPl+DYIA+AACQQF+DYIBAAACQQ1+DYIBDAACQQF+HQIBAAACQPF+HQIA8AAD/LwBNVHJrAAAAQgD/AwRMZWZ0AJEwSo8AgTAAAJEvSodAgS8AAJEySodAgTIAAJEwSodAgTAAAJE0SodAgTQAAJEwSo8AgTAAAP8vAA==">Tải MIDI mẫu để thử nhập</a>`;
 $('#midiFile').onchange=e=>{const file=e.target.files[0];e.target.value='';chooseMidi(file)};
 $('#search').oninput=e=>{search=e.target.value;listCards()};
 $('#genre').onchange=e=>{genre=e.target.value;listCards()};listCards();
 if(!fav){
  main.ondragover=e=>{if(e.dataTransfer?.types?.includes('Files')){e.preventDefault();main.classList.add('dropActive')}};
  main.ondragleave=e=>{if(e.target===main)main.classList.remove('dropActive')};
  main.ondrop=e=>{
   e.preventDefault();main.classList.remove('dropActive');
   const f=e.dataTransfer?.files?.[0];if(f)importSheet(f);
  };
 }
}
function listCards(){
 const fav=view==='yeu-thich';let pool=fav?state.saved.map(id=>byId[id]).filter(Boolean):library;
 if(!fav && genre==='all' && !search.trim() && selectedLevel===-1){
  const featured=['moonlight','joy','tau','elise','hoang-hon','ngon-5','ngon-1','minuet-g','bach','dem-sao','coffee','ngon-21','mozart','neon','canon','greensleeves','chopin','ky-uc','turca','gymno','ngon-19','ngon-28','ngon-35','mai'];
  pool=pool.slice().sort((a,b)=>(a.local?-2:featured.includes(a.id)?featured.indexOf(a.id):a.exercise?50:30)-(b.local?-2:featured.includes(b.id)?featured.indexOf(b.id):b.exercise?50:30));
 }
 const visible=pool.filter(q=>(selectedLevel<0||q.level===selectedLevel)&&(genre==='all'||q.genre===genre||q.category===genre||(genre==='Của tôi'&&q.local))&&normalize([q.title,q.composer,q.genre,q.category||'',q.key,q.source,q.id==='joy'?'Khúc ca niềm vui':''].join(' ')).includes(normalize(search.trim())));
 $('#results').innerHTML=visible.length?`<div class="result-count">${visible.length} bản nhạc</div><div class="grid">${visible.map(q=>`<article class="card">
 <button class="card-art" data-act="sheet" data-id="${q.id}" aria-label="Xem bản nhạc ${escapeHtml(q.title)}">${cover(q.cover)}<div class="sheet-preview">${renderSystem(q,0,2,550,{printed:true,fingers:false,numbers:false}).svg}</div></button>
 <div class="card-body"><div class="card-title"><button data-act="open" data-id="${q.id}"><h2>${escapeHtml(q.title)}</h2></button>${heart(q)}</div>
 <p>${q.lesson?'Bài học '+q.lesson:q.exercise?escapeHtml(q.category):q.convertedLesson?escapeHtml(q.composer)+' · Bài tự chuyển':escapeHtml(q.composer)}</p>
 <div class="card-info">${badge(q.level)}<span>${timeStr(secondsAt(q,q.total))}</span><button class="icon card-play" data-act="playFromLibrary" aria-label="Phát ${escapeHtml(q.title)}" data-id="${q.id}">${icon('play',15)}</button></div></div>
 </article>`).join('')}</div>`:`<div class="empty">${icon(fav&&!pool.length?'heart':'search',39)}<h2>${fav&&!pool.length?'Chưa có bản nhạc yêu thích':'Không tìm thấy bản nhạc'}</h2><p>${fav&&!pool.length?'Nhấn biểu tượng trái tim để lưu bản nhạc tại đây.':'Thử tên bài khác hoặc bỏ bộ lọc.'}</p><button class="btn primary" data-act="clear">${fav&&!pool.length?'Mở thư viện':'Bỏ bộ lọc'}</button></div>`;
}

function dialog(title,body,footer='',wide=''){
 closePop();if(playing){stop();paint()}
 modal.className=wide;
 modal.innerHTML='<div class="dialog-top"><h2 id="modalTitle">'+title+'</h2>'+btn('close','Đóng',21)+'</div><div class="dialog-body">'+body+'</div>'+(footer?'<div class="dialog-bottom">'+footer+'</div>':'');
 if(!modal.open)modal.showModal();
 modal.querySelector('.dialog-body').scrollTop=0;
}
const action=(act,label,ic='',cls='primary',id='')=>'<button class="btn '+cls+'" data-act="'+act+'" data-id="'+id+'">'+(ic?icon(ic,18):'')+label+'</button>';
function lessonGuide(q){
 const here=view==='phong-tap'&&p.id===q.id;
 const tag=q.exercise?(q.category+' · Bài '+q.exerciseNo):('Bài '+q.lesson);
 dialog(tag+' · '+escapeHtml(q.title),
 '<div class="guide-top">'+badge(q.level)+icon('clock',17)+q.minutes+' phút · '+escapeHtml(q.key)+'</div><p class="goal">'+escapeHtml(q.goal)+'</p><ol>'+q.guide.map(s=>'<li>'+escapeHtml(s)+'</li>').join('')+'</ol><div class="tip"><b>Tự kiểm tra</b><p>'+escapeHtml(q.test)+'</p></div>',
 action('sheet','Xem bản nhạc','sheet','',q.id)+action(here?'close':'open',here?'Về phòng tập':'Vào tập đàn','piano','primary',q.id),'guide');
}
function planDialog(q){
 if(typeof PianoraCoach==='undefined')return;
 if(!q.plan)q.plan=PianoraCoach.analyzePiece(q);
 const pl=q.plan;
 if(!pl){toast('Chưa có đủ dữ liệu nốt để phân tích.');return}
 const doneSet=new Set((state.drills||{})[q.id]||[]);
 const chordsTxt=[...new Set((q.chords||[]).map(c=>c.label))].slice(0,10).join(' · ');
 const body=`<div class="planMeta">
  <div><small>Giọng nhận diện</small><b>${escapeHtml(pl.keyInfo.name)}</b></div>
  <div><small>Độ khó ước tính</small><b>${pl.avgScore}/100 · ${levels[pl.estLevel]}</b></div>
  <div><small>Thời gian tập gợi ý</small><b>~${pl.minutes} phút</b></div>
 </div>
 ${chordsTxt?'<div class="planChords"><b>Hợp âm gợi ý:</b> '+escapeHtml(chordsTxt)+'</div>':''}
 ${typeof PianoraLearn!=='undefined'?PianoraLearn.difficultyChartHTML(q):''}
 <p class="goal" style="font-size:.95rem;margin-top:10px">${escapeHtml(pl.goal)}</p>
 <h3 class="planH">Lộ trình tự tập từng bước (chuyển tự động từ bản nhạc)</h3>
 <div class="drillList">${pl.drills.map((d,i)=>{
  const isDone=doneSet.has(d.id);
  return `<div class="drillRow ${isDone?'done':''}">
   <button class="drillChk" data-act="toggleDrill" data-id="${escapeHtml(q.id+'::'+d.id)}" aria-label="Đánh dấu xong">${isDone?icon('check',15):i+1}</button>
   <div class="drillInfo"><b>${escapeHtml(d.title)}</b><small>${escapeHtml(d.desc)}</small></div>
   <button class="btn tiny ${d.mode==='loop'?'accent':'primary'}" data-act="runDrill" data-id="${escapeHtml(q.id+'::'+d.id)}">${d.mode==='listen'?'Nghe':d.mode==='loop'?'Lặp':'Tập'}</button>
  </div>`;
 }).join('')}</div>
 <p class="source">${pl.hotspots.length?'Các ô khó ('+pl.hotspots.map(h=>'ô '+h.from+(h.to>h.from?'–'+h.to:'')).join(', ')+') được tô nền vàng nhạt trên khuông nhạc để bạn dễ nhận biết.':'Bài có mật độ tương đối đồng đều — bạn có thể luyện từ chậm đến nhanh toàn bài.'}</p>`;
 dialog('Kế hoạch luyện tập · '+escapeHtml(q.title),body,
  action('sheet','Xem bản nhạc','sheet','',q.id)+action('close','Xong','','primary'),'guide');
}
function runDrill(pieceId,drillId){
 const q=byId[pieceId];if(!q)return;
 if(!q.plan&&typeof PianoraCoach!=='undefined')q.plan=PianoraCoach.analyzePiece(q);
 const d=q.plan?.drills?.find(x=>x.id===drillId);if(!d)return;
 if(p.id!==pieceId||view!=='phong-tap'){openPiece(pieceId,false)}
 modal.close();
 stop();if(practice)exitTraining();
 activeHands={
  R:(d.hand==='both'||d.hand==='R')&&q.notes.some(n=>n.hand==='R'),
  L:(d.hand==='both'||d.hand==='L')&&q.notes.some(n=>n.hand==='L')
 };
 if(!activeHands.R&&!activeHands.L)activeHands={R:q.notes.some(n=>n.hand==='R'),L:q.notes.some(n=>n.hand==='L')};
 state.rate=d.rate;save();
 loop=(d.from>1||d.to<q.bars||d.mode==='loop')?[d.from-1,d.to]:null;
 beat=(d.from-1)*q.meter;
 renderSheet();syncControls();paint();
 if(d.mode==='practice'){enterTraining();toast('Đang tập: '+d.title)}
 else{start();toast('Đang chạy: '+d.title)}
}
function openImporterModal(){
 dialog('Thêm sheet nhạc · Tự chuyển thành bài luyện tập',
  `<div class="importDrop" id="dropZone">
    ${icon('sheet',34)}
    <b>Kéo thả tệp sheet nhạc vào đây hoặc bấm để chọn</b>
    <small>Hỗ trợ: <b>.musicxml / .xml</b>, <b>.mxl</b> (MuseScore nén), <b>.mid / .midi</b>, <b>.abc</b>, hoặc xem tham khảo <b>.pdf / .png / .jpg</b></small>
    <div class="importBtns">${action('chooseMusic','Chọn tệp từ máy','add','primary')}<button class="btn" data-act="importSampleABC">Thử ABC mẫu</button></div>
    <input id="musicInput" type="file" accept=".musicxml,.xml,.mxl,.mid,.midi,.abc,.pdf,.png,.jpg,.jpeg,.webp" hidden>
   </div>
   <div class="abcBox">
    <label for="abcInput">Hoặc dán trực tiếp ký âm <b>ABC Notation</b> (hàng nghìn bản cổ điển & pop miễn phí):</label>
    <textarea id="abcInput" rows="5" placeholder="X:1&#10;T:Bai tap mau&#10;M:4/4&#10;L:1/8&#10;Q:1/4=96&#10;K:C&#10;&quot;C&quot;C2E2G2c2|&quot;Am&quot;A2c2e2a2|&quot;F&quot;F2A2c2f2|&quot;G&quot;G2B2d2g2|"></textarea>
    <p id="abcError" role="alert"></p>
    <button class="btn accent" data-act="parseABCBtn">${icon('target',17)}Tự chuyển ABC thành bài luyện tập</button>
   </div>
   <p class="source">Mọi tệp được xử lý <b>100% cục bộ</b> trên máy tính. Pianora tự phân tay, giải ngón tay công thái học (DP), nhận diện hợp âm, đánh dấu ô khó và sinh kế hoạch luyện từng bước.</p>`,
  action('close','Đóng'),'guide');
 const inp=$('#musicInput');
 inp.onchange=e=>importSheet(e.target.files[0]);
 const dz=$('#dropZone');
 dz.ondragover=e=>{e.preventDefault();dz.classList.add('over')};
 dz.ondragleave=()=>dz.classList.remove('over');
 dz.ondrop=e=>{e.preventDefault();dz.classList.remove('over');const f=e.dataTransfer?.files?.[0];if(f)importSheet(f)};
}
function completeDialog(isPractice,count=0,wrong=0,pct=0,avgMs=0){
 let extra='',title='Đã phát hết bài mẫu';
 if(isPractice){
  title=isPractice==='tempo'?'Hoàn thành Chơi theo nhịp!':'Đã tập hết bài';
  const rec=typeof PianoraTools!=='undefined'?PianoraTools.recordBestScore(p.id,pct,avgMs,isPractice==='tempo'?'tempo':'wait'):null;
  const speedUp=typeof PianoraTools!=='undefined'?PianoraTools.checkSpeedTrainer(p.id,pct):null;
  const heat=(typeof PianoraTools!=='undefined'?PianoraTools.getHeatmapHotspots(p):[]).sort((a,b)=>b.count-a.count).slice(0,3);
  extra=`<div class="scoreSummary"><div><small>Độ chính xác</small><b>${pct}%</b></div><div><small>Lỗi / Lượt</small><b>${wrong} / ${count}</b></div><div><small>${isPractice==='tempo'?'Lệch nhịp TB':'Kỷ lục'}</small><b>${isPractice==='tempo'?avgMs+' ms':(rec?.bestPct||pct)+'%'}</b></div></div>`
   +(speedUp?`<div class="speedUpBanner">🚀 Speed Trainer: Đạt ≥95% 2 lần liền — tự tăng tốc lên <b>${Math.round(speedUp*100)}%</b>!</div>`:'')
   +(heat.length?`<div class="heatReport"><b>Ô hay nhầm cần lặp:</b> ${heat.map(h=>`<button class="chip mini" data-act="loopErrorBar" data-id="${h.from}">Ô ${h.from} (${h.count} lỗi)</button>`).join(' ')}</div>`:'');
 }
 dialog(title,'<div class="goal">'+escapeHtml(p.title)+'</div>'+extra+(isPractice?'':'<p>'+escapeHtml(p.test||'Hãy thử tự luyện để kiểm tra lại độ chính xác của bạn.')+'</p>'),
 action('again','Tập lại','reset','')+(p.lesson||p.exercise?action('finish',p.exercise?'Hoàn thành bài tập':'Hoàn thành bài học','check','primary',p.id):action('library','Chọn bản khác','library')));
}
function sheetDialog(q){
 const here=view==='phong-tap'&&p.id===q.id;
 dialog(q.title,`<div class="sheet-info">${q.composer} <span>·</span> ${q.key} <span>·</span> ${q.meter}/${q.den||4} <span>·</span> ${Math.round(q.bpm)} BPM <span>·</span> ${q.bars} ô nhịp</div><div class="paper">${sheetMarkup(q)}</div><p class="source">${q.source||'Biên soạn cho Pianora · '+q.genre+'.'}</p>`,
 (q.local?action('remove','Gỡ khỏi thư viện','','',q.id):'')+(q.midi?action('exportMidi','MIDI gốc','download','',q.id):action('exportArrangedMidi','Tải MIDI','download','',q.id))+action('export','MusicXML','download','',q.id)+action('print','In bản nhạc','print','',q.id)+action(here?'close':'open',here?'Về phòng tập':'Mở phòng tập','piano','primary',q.id),'sheet-dialog');
 if(here)modal.querySelectorAll('[data-beat]').forEach(el=>el.onclick=()=>{modal.close();seek(+el.dataset.beat)});
}
function help(){
 dialog('Cách luyện piano cùng Pianora',`
 <div class="how"><h3>${icon('music')}Đọc bản nhạc</h3><p>Nhấn Phát để nghe bài mẫu. Bấm một nốt trên khuông để chuyển tới đó. Thanh màu chạm phím khi cần nhấn và hết thanh thì nhả phím. Các phím bên phải có cao độ cao hơn.</p></div>
 <div class="how"><h3>${icon('hand')}Theo dõi ngón tay</h3><p><b style="color:#0a8cc9">Xanh dương</b> chỉ tay trái, <b style="color:#7b50de">tím</b> chỉ tay phải. Số 1, 2, 3, 4, 5 lần lượt là ngón cái, trỏ, giữa, áp út và út. Bấm tên tay để tập riêng.</p></div>
 <div class="how"><h3>${icon('loop')}Tập từng đoạn</h3><p>Chọn biểu tượng lặp, đặt ô bắt đầu và ô kết thúc. Dùng nút tốc độ để giảm nhịp. Nhấn biểu tượng máy đếm nhịp để nghe tiếng gõ phách.</p></div>
 <div class="how"><h3>${icon('target')}Chủ động chơi</h3><p>Chọn Tự luyện để bản nhạc chờ bạn bấm đúng nốt trên đàn ảo. Bạn có thể tắt bàn tay để dễ nhìn phím hơn. Tiến độ và bài yêu thích được lưu trên trình duyệt này.</p></div>`,
 action('shortcuts','Phím tắt','keys','')+action('lessons','Xem bài học','book'),'guide');
}
function shortcuts(){
 dialog('Phím tắt',`<div class="shortcuts">${[['Phát hoặc tạm dừng','Space'],['Ô nhịp trước, sau','←  →'],['Bật, tắt máy đếm nhịp','M (khi giữ Shift)'],['Đô 3 đến Si 3','Z X C V B N M'],['Đô 4 đến Mi 5','A S D F G H J K L ;'],['Đô♯, Rê♯, Fa♯, Sol♯, La♯ (quãng 4)','W E T Y U'],['Thoát cửa sổ đang mở','Esc']].map(([txt,k])=>'<div><span>'+txt+'</span><kbd>'+k+'</kbd></div>').join('')}</div><p class="source">Chạm trực tiếp phím đàn để chơi các nốt nằm ngoài phạm vi phím tắt.</p>`,action('close','Đã hiểu'));
}
function popup(el,content,cls=''){
 const which=el.dataset.act;
 if(overlay.firstElementChild?.dataset.for===which){closePop();return}
 overlay.innerHTML='<div class="pop '+cls+'" data-for="'+which+'">'+content+'</div>';
 const box=overlay.firstElementChild,r=el.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight;
 box.style.left=clamp(r.left+r.width/2-w/2,10,innerWidth-w-10)+'px';
 box.style.top=(r.bottom+h+14<innerHeight?r.bottom+9:Math.max(10,r.top-h-9))+'px';
}
function showSettings(el){
 const row=(key,title)=>'<button class="poprow" data-act="option" data-id="'+key+'" aria-pressed="'+state[key]+'">'+title+sw(state[key])+'</button>';
 popup(el,'<h3>Hiển thị & Mô phỏng</h3>'+row('hands','Mô phỏng bàn tay')+row('fingers','Số ngón tay')+row('fall','Nốt rơi')+row('scrollSheet','Cuộn dọc cả bài')+row('countIn','Đếm nhịp vào (1–2–3–4)')+row('showC','Mốc quãng tám')+row('hotspots','Đánh dấu ô khó & bản đồ lỗi')+
  '<label class="poprow">Nhãn nốt trên khuông<select id="noteLblSel">'+[['off','Tắt'],['vn','Đô Rê Mi'],['en','C D E']].map(([k,v])=>'<option value="'+k+'" '+((state.noteLabels||'off')===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
  '<label class="poprow">Kiểu tay<select id="handStyleSel">'+[['3d','3D/4D Chân thực (WebGL)'],['illustrated','Minh họa + tay áo vest'],['ghost','3D Trong suốt (Kính)'],['dots','Chỉ chấm ngón']].map(([k,v])=>'<option value="'+k+'" '+((state.handStyle==='natural'?'3d':(state.handStyle||'3d'))===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
  '<label class="poprow">Góc nhìn 3D<select id="camAngleSel">'+[['artist','Nghệ sĩ (mặc định)'],['top','Từ trên xuống (82°)'],['side','Nghiêng thấp (vòm tay)']].map(([k,v])=>'<option value="'+k+'" '+((state.cameraAngle||'artist')===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
  '<label class="poprow">Chiều dài nốt rơi<select id="noteScaleSel">'+[[1,'Chuẩn (1×)'],[1.6,'Dài rõ (1,6×)'],[2.1,'Rất dài (2,1×)'],[2.6,'Siêu dài (2,6×)']].map(([k,v])=>'<option value="'+k+'" '+((state.noteScale||1.6)===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
  '<label class="poprow">Cỡ khuông nhạc<select id="scoreZoomSel">'+[[0.85,'Nhỏ (nhiều ô)'],[1,'Vừa (100%)'],[1.2,'Lớn (120%)']].map(([k,v])=>'<option value="'+k+'" '+((state.scoreZoom||1)===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
  '<label class="poprow">Tên nốt rơi<select id="labels">'+[['vn','Đô Rê Mi'],['en','C D E'],['off','Ẩn']].map(([k,v])=>'<option value="'+k+'" '+(state.labels===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>');
 if($('#noteLblSel'))$('#noteLblSel').onchange=e=>{state.noteLabels=e.target.value;save();renderSheet();paint()};
 if($('#labels'))$('#labels').onchange=e=>{state.labels=e.target.value;save();paint()};
 if($('#handStyleSel'))$('#handStyleSel').onchange=e=>{state.handStyle=e.target.value;save();paint()};
 if($('#camAngleSel'))$('#camAngleSel').onchange=e=>{state.cameraAngle=e.target.value;save();paint()};
 if($('#noteScaleSel'))$('#noteScaleSel').onchange=e=>{state.noteScale=+e.target.value;save();paint()};
 if($('#scoreZoomSel'))$('#scoreZoomSel').onchange=e=>{state.scoreZoom=+e.target.value;save();renderSheet();paint()};
}
function showLoop(){
 const pick=(from,val)=>'<label>'+(from?'Từ ô nhịp':'Đến hết ô')+'<select id="'+(from?'startBar':'endBar')+'">'+Array.from({length:p.bars},(_,i)=>'<option value="'+(i+1)+'" '+(val===i+1?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label>';
 const a=loop?loop[0]+1:clamp(Math.floor(beat/p.meter)+1,1,p.bars),b=loop?loop[1]:p.bars;
 dialog('Lặp đoạn','<div class="loop-pick">'+pick(true,a)+pick(false,b)+'</div><p id="loopError" role="alert"></p>',(loop?action('noLoop','Tắt lặp','',''):'')+action('setLoop','Lặp đoạn này','loop'));
}
function finish(q){
 if(!state.done.includes(q.id))state.done.push(q.id);save();
 if(q.exercise){
  const idx=exercises.indexOf(q), next=exercises[idx+1];
  dialog('Hoàn thành bài tập '+q.exerciseNo,'<p class="goal">'+escapeHtml(q.title)+'</p><p>'+(next?'Bài luyện ngón tiếp theo: “'+escapeHtml(next.title)+'”.':'Bạn đã hoàn thành toàn bộ kho bài luyện ngón!')+'</p>',
   action('lessons','Danh sách luyện ngón','piano','')+(next?action('guide','Bài tiếp theo','book','primary',next.id):action('library','Thư viện','library')));
  return;
 }
 const next=lessons[q.lesson];
 dialog('Hoàn thành bài '+q.lesson,'<p class="goal">'+escapeHtml(q.title)+'</p><p>'+(next?'Bài tiếp theo là “'+escapeHtml(next.title)+'”.':'Bạn đã đến cuối lộ trình. Hãy chọn một tiểu phẩm trong thư viện để tiếp tục luyện tập.')+'</p>',
 action('lessons','Lộ trình học','book','')+(next?action('guide','Bài tiếp theo','book','primary',next.id):action('library','Thư viện','library')));
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]'),act=el?.dataset.act,id=el?.dataset.id,q=byId[id];
 if(!overlay.contains(e.target)&&!['speed','volume','settings','profile'].includes(act))closePop();
 if(!el){
  if(e.target.matches('#score [data-beat]')){
   const bBeat=+e.target.dataset.beat;
   if(e.shiftKey){
    const barIdx=clamp(Math.floor(bBeat/p.meter),0,p.bars-1);
    if(loopAnchorBar===null){loopAnchorBar=barIdx;toast('Đã chọn mốc lặp từ ô '+(barIdx+1)+' — Shift+bấm ô kết thúc!')}
    else{
     const a=Math.min(loopAnchorBar,barIdx), b=Math.max(loopAnchorBar,barIdx)+1;
     loopAnchorBar=null;loop=[a,b];seek(a*p.meter,false);syncControls();toast('Đã lặp ô '+(a+1)+'–'+b);
    }
   }else if(editMode&&typeof PianoraTools!=='undefined')PianoraTools.openGroupEditor(p,bBeat);
   else seek(bBeat);
  }
  if(e.target===modal&&modal.open){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}
  return;
 }
 switch(act){
  case 'midiInPanel':if(typeof PianoraLearn!=='undefined')PianoraLearn.openMidiInModal();break;
  case 'transpose':if(typeof PianoraLearn!=='undefined')PianoraLearn.openTransposeModal(p);break;
  case 'toggleEasy':if(typeof PianoraLearn!=='undefined')PianoraLearn.toggleEasyMode(p);break;
  case 'reconfigMidi':if(typeof editMidiPiece==='function')editMidiPiece(p);break;
  case 'applyMidiReconfig':addMidi(true,true);break;
  case 'exportArrangedMidi':if(typeof buildSimpleSMF==='function')downloadLocal(buildSimpleSMF(q||p),(q||p).id+(p.transpose?'_t'+p.transpose:'')+'.mid','audio/midi');break;
  case 'jumpBarLoop':{
   const b=+id;loop=[Math.max(0,b-1),Math.min(p.bars,b)];modal.close();seek(startBeat(),false);syncControls();toast('Lặp nhanh ô '+b);if(!practice)start();break;
  }
  case 'loopPhrase':{
   const [a,b]=id.split('-').map(Number);loop=[Math.max(0,a-1),Math.min(p.bars,b)];modal.close();seek(startBeat(),false);syncControls();toast('Lặp câu nhạc ô '+a+'–'+b);if(!practice)start();break;
  }
  case 'toggleTheme':{
   const cur=document.documentElement.dataset.theme||'light';
   state.theme=cur==='dark'?'light':'dark';save();applyTheme();nav();break;
  }
  case 'toggleEdit':editMode=!editMode;el.classList.toggle('active',editMode);$('#score')?.classList.toggle('editMode',editMode);toast(editMode?'Chế độ Sửa nốt: bấm vào ô nhịp bất kỳ trên khuông để chỉnh số ngón, tay, staccato, pedal hoặc ghi chú!':'Đã thoát chế độ Sửa nốt');break;
  case 'resetEdits':if(typeof PianoraTools!=='undefined')PianoraTools.resetPieceEdits(id);break;
  case 'recToggle':if(typeof PianoraLab!=='undefined')PianoraLab.toggleRecord(false);break;
  case 'loopErrorBar':{
   const b=+id;loop=[Math.max(0,b-1),Math.min(p.bars,b)];modal.close();seek(startBeat(),false);syncControls();enterTraining(state.practiceMode||'wait');break;
  }
  case 'exportBackup':if(typeof PianoraTools!=='undefined')PianoraTools.exportBackup();break;
  case 'importBackupBtn':$('#backupFile')?.click();break;
  case 'help':help();break;
  case 'install':window.pianoraPackage.open();break;
  case 'saveFolder':window.pianoraPackage.write();break;
  case 'saveZip':window.pianoraPackage.zip();break;
  case 'importMidi':$('#midiFile').click();break;
  case 'addMidi':case 'practiceMidi':addMidi(act==='practiceMidi');break;
  case 'exportMidi':downloadLocal(q.rawMidi,q.id+'.mid','audio/midi');break;
  case 'import':openImporterModal();break;
  case 'importSampleABC':{
   const ta=$('#abcInput');
   if(ta)ta.value='X:1\nT:Vòng Pop Ballad C-G-Am-F\nC:Pianora Demo\nM:4/4\nL:1/8\nQ:1/4=84\nK:C\n"C"E2G2c2B2|"G"B2d2G4|"Am"A2c2e2d2|"F"c2A2F4|\n"C"G2F2E2G2|"G"B2A2G4|"Am"A2c2B2G2|"F"A4"C"G4|';
   break;
  }
  case 'parseABCBtn':{
   const txt=$('#abcInput')?.value?.trim();
   if(!txt){const er=$('#abcError');if(er)er.textContent='Hãy dán nội dung ký âm ABC trước.';break}
   importABCString(txt);break;
  }
  case 'plan':planDialog(q||p);break;
  case 'runDrill':{const [pid,did]=id.split('::');runDrill(pid,did);break}
  case 'toggleDrill':{
   const [pid,did]=id.split('::');
   state.drills=state.drills||{};
   const arr=state.drills[pid]||[];
   state.drills[pid]=arr.includes(did)?arr.filter(x=>x!==did):[...arr,did];
   save();planDialog(byId[pid]);break;
  }
  case 'pedal':pianoOutput.setSustain(!pianoOutput.getSustain());syncControls();toast(pianoOutput.getSustain()?'Đã giữ Pedal ngân (Sustain)':'Đã thả Pedal ngân');break;
  case 'lessonTab':lessonTab=id;exerciseCat='all';lessonList();break;
  case 'exerciseCat':exerciseCat=id;lessonList();break;
  case 'chooseMusic':$('#musicInput').click();break;
  case 'remove':dialog('Gỡ bản nhạc cá nhân','<p>Gỡ “'+q.title+'” khỏi thư viện của trình duyệt này? Tệp gốc trên máy vẫn được giữ nguyên.</p>',action('close','Hủy','','')+action('removeNow','Gỡ khỏi thư viện','','primary',q.id));break;
  case 'removeNow':if(q.midi)deleteMidi(q);else removeSheet(q);break;
  case 'export':{
   const tq=q||p;
   const dirty=!!(tq.transpose||tq.easyOn||(typeof PianoraTools!=='undefined'&&PianoraTools.getEdits(tq.id)));
   downloadLocal((!dirty&&tq.raw)||makeMusicXML(tq),tq.id+'.musicxml','application/vnd.recordare.musicxml+xml');break;
  }
  case 'profile':dialog('Hồ sơ học tập','<div class="account"><img width="66" height="66" src="data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgODAgODAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiByeD0iNDAiIGZpbGw9IiNlMGQ5ZmYiLz48Y2lyY2xlIGN4PSI0NSIgY3k9IjE2IiByPSIxNCIgZmlsbD0iIzM4MjU0NyIvPjxwYXRoIGQ9Ik0xNCA1MEM4IDcgNjEgMCA2NSAzNmMxIDEwIDUgMTggNyAyOEwxNyA2OFoiIGZpbGw9IiMzODI1NDciLz48cGF0aCBkPSJNOSA4M3E1LTIxIDI2LTIzaDEzcTIyIDIgMjQgMjMiIGZpbGw9IiM3YzViZWQiLz48cGF0aCBkPSJNMzQgNTB2MTNxNiA5IDEzIDBWNTAiIGZpbGw9IiNkYjgxNWMiLz48cGF0aCBkPSJNMjEgMzZxMC0xOCAxOC0xOHQyMCAyMHY3Yy0yIDIzLTMzIDIzLTM3IDJaIiBmaWxsPSIjZmZjYTk2Ii8+PHBhdGggZD0iTTE5IDQzcTUtMTMgMTUtMTQgNy0xIDktNmMxIDggMTMgOSAxNyAxOGwxLTEwLTUtMTEtMTEtNUgzMkwxOSAyNVoiIGZpbGw9IiMzODI1NDciLz48ZyBzdHJva2U9IiMzMzI1M2QiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLXdpZHRoPSIzIj48cGF0aCBkPSJNMzEgNDF2Mm0xNy0ydjIiLz48L2c+PHBhdGggZD0iTTM2IDUxcTQgNCA4IDAiIHN0cm9rZT0iIzlhNDk0MiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2Utd2lkdGg9IjIiLz48ZyBmaWxsPSIjZmY5YTdjIj48ZWxsaXBzZSBjeD0iMjgiIGN5PSI0OCIgcng9IjQiIHJ5PSIyLjUiLz48ZWxsaXBzZSBjeD0iNTIiIGN5PSI0OCIgcng9IjQiIHJ5PSIyLjUiLz48L2c+PHBhdGggZD0iTTE0IDQwQzEzIDIgNjYgMiA2NiA0MCIgc3Ryb2tlPSIjYWU4NWZmIiBzdHJva2Utd2lkdGg9IjQiLz48ZyBmaWxsPSIjODM1OWRkIiBzdHJva2U9IiNlZWUzZmYiIHN0cm9rZS13aWR0aD0iMi4yIj48cmVjdCB4PSIxMCIgeT0iMzQiIHdpZHRoPSIxMiIgaGVpZ2h0PSIyMCIgcng9IjYiLz48cmVjdCB4PSI1OCIgeT0iMzQiIHdpZHRoPSIxMiIgaGVpZ2h0PSIyMCIgcng9IjYiLz48L2c+PC9zdmc+Cg==" alt=""><label>Tên hiển thị<input id="name" maxlength="36" value="'+escapeHtml(state.name)+'"></label></div><div class="stats"><div><b>'+lessons.filter(x=>state.done.includes(x.id)).length+'/'+lessons.length+'</b>Bài học</div><div><b>'+exercises.filter(x=>state.done.includes(x.id)).length+'/'+exercises.length+'</b>Luyện ngón</div><div><b>'+Math.floor(state.secs/60)+'</b>Phút luyện</div></div>'+(typeof PianoraTools!=='undefined'?PianoraTools.weeklyChartHTML():'')+'<div class="backupRow"><button class="btn tiny" data-act="exportBackup">'+icon('download',15)+'Xuất sao lưu .json</button><button class="btn tiny" data-act="importBackupBtn">'+icon('add',15)+'Nhập sao lưu .json</button><input type="file" id="backupFile" accept=".json,application/json" hidden></div><p class="source">Dữ liệu, chỉnh sửa số ngón, bản đồ lỗi và sheet tự nhập được lưu riêng trên trình duyệt này.</p>',action('saveProfile','Lưu thay đổi','check'),'guide');
   if($('#dailyGoalSel'))$('#dailyGoalSel').onchange=e=>{state.dailyGoalMin=+e.target.value;save();toast('Đã đặt mục tiêu '+state.dailyGoalMin+' phút/ngày')};
   if($('#backupFile'))$('#backupFile').onchange=e=>{const f=e.target.files[0];e.target.value='';PianoraTools.importBackup(f)};
   break;
  case 'saveProfile':state.name=$('#name').value.trim()||defaultState.name;save();modal.close();toast('Đã lưu hồ sơ của '+state.name);break;
  case 'save':toggleSaved(id);break;
  case 'open':openPiece(id);break;
  case 'playFromLibrary':openPiece(id,true);break;
  case 'close':modal.close();break;
  case 'shortcuts':shortcuts();break;
  case 'library':go('thu-vien');break;
  case 'lessons':if(p.exercise){lessonTab='exercises';lessonLevel=p.level}else if(p.lesson){lessonTab='curriculum';lessonLevel=p.level}go('bai-hoc');break;
  case 'guide':lessonGuide(q);break;
  case 'finish':finish(q);break;
  case 'again':modal.close();seek(startBeat(),false);break;
  case 'lessonLevel':lessonLevel=+id;lessonList();break;
  case 'sheet':sheetDialog(q);break;
  case 'print':{
   const area=$('#printArea');
   area.innerHTML='<h1>'+q.title+'</h1><p>'+q.composer+' · '+q.key+' · '+q.bpm+' BPM</p>'+sheetMarkup(q,true)+'<p>'+(q.source||'Pianora')+'</p>';
   window.print();break;
  }
  case 'clear':if(view==='yeu-thich'&&!state.saved.length)go('thu-vien');else route();break;
  case 'filter':selectedLevel=+id;$$('.chip').forEach(c=>c.classList.toggle('selected',+c.dataset.id===selectedLevel));listCards();break;
  case 'play':playToggle();break;
  case 'prev':nextBar(-1);break;
  case 'next':nextBar(1);break;
  case 'L':case 'R':changeHands(act);break;
  case 'hands':state.hands=!state.hands;save();syncControls();paint();break;
  case 'option':state[id]=!state[id];save();el.setAttribute('aria-pressed',state[id]);el.querySelector('.switch').classList.toggle('on',state[id]);if(id==='showC')buildStage();renderSheet();paint();syncControls();break;
  case 'full':toggleFull();break;
  case 'speed':popup(el,'<h3>Tốc độ phát</h3>'+[.25,.5,.6,.75,.9,1,1.25,1.5].map(v=>'<button class="poprow '+(state.rate===v?'chosen':'')+'" data-act="rate" data-id="'+v+'">'+v+'× <span>'+Math.round(v*findTempo(p,beat).bpm)+' BPM</span>'+(state.rate===v?icon('check',15):'')+'</button>').join(''),'speedPop');break;
  case 'rate':rate(+id);closePop();break;
  case 'settings':showSettings(el);break;
  case 'soundPanel':pianoOutput.open();break;
  case 'volume':popup(el,'<h3>Âm lượng</h3><div class="vol">'+btn(state.volume?'volume':'mute','Bật, tắt tiếng',20,'','muteAudio')+'<input id="volume" type="range" min="0" max="100" value="'+Math.round(state.volume*100)+'" aria-label="Âm lượng"><output>'+Math.round(state.volume*100)+'%</output></div><button class="openVoice volVoice" data-act="soundPanel">'+icon('piano',18)+'Tiếng đàn · <span data-piano-label>'+escapeHtml(pianoOutput.label())+'</span></button>');
   if($('#volume'))$('#volume').oninput=e=>{state.volume=+e.target.value/100;audio.setLevel(state.volume);save();$('#overlay output').textContent=e.target.value+'%';$('#overlay button').innerHTML=icon(state.volume?'volume':'mute');syncControls()};break;
  case 'muteAudio':$('#volume').value=state.volume?0:75;$('#volume').dispatchEvent(new Event('input'));break;
  case 'metro':metronome=!metronome;syncControls();toast(metronome?'Đã bật máy đếm nhịp':'Đã tắt máy đếm nhịp');break;
  case 'loop':showLoop();break;
  case 'setLoop':{
   const a=+$('#startBar').value,b=+$('#endBar').value;
   if(a>b){$('#loopError').textContent='Ô cuối phải bằng hoặc sau ô bắt đầu.';break}
   loop=[a-1,b];modal.close();seek(startBeat(),false);syncControls();toast('Lặp ô nhịp '+a+' – '+b);if(!practice)start();break;
  }
  case 'noLoop':loop=null;modal.close();syncControls();toast('Đã tắt lặp đoạn');break;
  case 'practice':if(practice)exitTraining();else{
   dialog('Chọn chế độ Tự luyện',
    `<div class="modePick">
      <label class="modeOpt"><input type="radio" name="pMode" value="wait" ${(state.practiceMode||'wait')==='wait'?'checked':''}><div><b>Chờ nốt (Wait Mode)</b><small>Bản nhạc chờ đến khi bạn bấm đúng cao độ. Phù hợp học nốt mới.</small></div></label>
      <label class="modeOpt"><input type="radio" name="pMode" value="tempo" ${state.practiceMode==='tempo'?'checked':''}><div><b>Chơi theo nhịp (Play-Along)</b><small>Nhạc chạy đúng BPM, chấm điểm cao độ + độ lệch thời gian (±ms).</small></div></label>
     </div>
     <label class="snap"><input type="checkbox" id="speedTrainerChk" ${state.speedTrainer?'checked':''}> <b>Speed Trainer:</b> Tự động tăng tốc +5% sau 2 lượt liên tiếp đạt ≥95%</label>
     <p class="source">Các ô bị nhầm nhiều sẽ tự động được tô sắc đỏ nhạt (bản đồ nhiệt lỗi) trên khuông nhạc để bạn dễ tập trung sửa.</p>`,
    action('train','Bắt đầu tập','target'));
  }break;
  case 'train':{
   const m=$('input[name=pMode]:checked')?.value||'wait';
   state.practiceMode=m;state.speedTrainer=!!$('#speedTrainerChk')?.checked;save();
   enterTraining(m);break;
  }
  case 'leaveTraining':exitTraining();break;
 }
});
document.addEventListener('keydown',e=>{
 if(modal.open||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea'))return;
 if(e.key==='Escape'){if(overlay.innerHTML)closePop();else if(full)toggleFull(false);else if(practice)exitTraining();return}
 if(view==='luyen-tap'&&!e.repeat&&keysMap[e.key.toLowerCase()]){if(PianoraLab.onKey(keysMap[e.key.toLowerCase()])){e.preventDefault();return}}
 if(view!=='phong-tap'||e.repeat)return;
 if(e.code==='Space'){e.preventDefault();playToggle()}
 else if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();nextBar(e.code==='ArrowRight'?1:-1)}
 else if(e.shiftKey&&e.code==='KeyM')$('.tempo').click();
 else if(keysMap[e.key.toLowerCase()]){e.preventDefault();manualPress(e.code,keysMap[e.key.toLowerCase()])}
});
document.addEventListener('keyup',e=>manualOff(e.code));
window.addEventListener('blur',endManual);
window.addEventListener('resize',closePop);
window.addEventListener('scroll',closePop,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='phong-tap'){stop();endManual();paint()}});
async function launch(){
 try{await loadMyScores()}catch{}
 try{await restoreMIDI()}catch{}
 if(byId[state.last])p=byId[state.last];
 if(typeof PianoraTools!=='undefined')PianoraTools.applyEdits(p);
 window.addEventListener('hashchange',route);
 route();
}
launch();

