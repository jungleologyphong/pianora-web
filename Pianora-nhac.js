'use strict';
// Pitch letters are relative to middle C (right) or the C below it (left).
// Lowercase = next octave. Comma = octave below. Each digit is a finger.
// Durations in beats: / eighth, ^ sixteenth, . dotted quarter, - half, ~ dotted half, = whole.
const durations = {'z':.125,'v':.75,'/':.5,'^':.25,'.':1.5,'-':2,'~':3,'=':4};
const pitchClass = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const library=[], lessons=[], exercises=[], byId={};
const levels=['Cơ bản','Trung cấp','Nâng cao'];
const author='Pianora';
const Cmajor='Đô trưởng', Aminor='La thứ', Gmajor='Sol trưởng', Dmajor='Rê trưởng',
 Fmajor='Fa trưởng', Dminor='Rê thứ', Eminor='Mi thứ', Bbmajor='Si♭ trưởng',
 Amajor='La trưởng', Emajor='Mi trưởng', Ebmajor='Mi♭ trưởng', CsharpMinor='Đô♯ thứ',
 Cminor='Đô thứ', Gminor='Sol thứ', FsharpMinor='Fa♯ thứ', Bminor='Si thứ',
 Abmajor='La♭ trưởng', Bmajor='Si trưởng', Dbmajor='Rê♭ trưởng';
const KEY_INFO={
 [Cmajor]:{fifths:0,mode:'major',label:'Đô trưởng (C)'},
 [Aminor]:{fifths:0,mode:'minor',label:'La thứ (Am)'},
 [Gmajor]:{fifths:1,mode:'major',label:'Sol trưởng (G)'},
 [Eminor]:{fifths:1,mode:'minor',label:'Mi thứ (Em)'},
 [Dmajor]:{fifths:2,mode:'major',label:'Rê trưởng (D)'},
 [Bminor]:{fifths:2,mode:'minor',label:'Si thứ (Bm)'},
 [Amajor]:{fifths:3,mode:'major',label:'La trưởng (A)'},
 [FsharpMinor]:{fifths:3,mode:'minor',label:'Fa♯ thứ (F♯m)'},
 [Emajor]:{fifths:4,mode:'major',label:'Mi trưởng (E)'},
 [CsharpMinor]:{fifths:4,mode:'minor',label:'Đô♯ thứ (C♯m)'},
 [Bmajor]:{fifths:5,mode:'major',label:'Si trưởng (B)'},
 [Fmajor]:{fifths:-1,mode:'major',label:'Fa trưởng (F)'},
 [Dminor]:{fifths:-1,mode:'minor',label:'Rê thứ (Dm)'},
 [Bbmajor]:{fifths:-2,mode:'major',label:'Si♭ trưởng (B♭)'},
 [Gminor]:{fifths:-2,mode:'minor',label:'Sol thứ (Gm)'},
 [Ebmajor]:{fifths:-3,mode:'major',label:'Mi♭ trưởng (E♭)'},
 [Cminor]:{fifths:-3,mode:'minor',label:'Đô thứ (Cm)'},
 [Abmajor]:{fifths:-4,mode:'major',label:'La♭ trưởng (A♭)'},
 [Dbmajor]:{fifths:-5,mode:'major',label:'Rê♭ trưởng (D♭)'}
};
function keyFifths(k){
 if(typeof k==='number')return Math.max(-7,Math.min(7,Math.round(k)));
 return KEY_INFO[k]?.fifths??0;
}
function keyMode(k){return KEY_INFO[k]?.mode||'major'}
function keyNameFromFifths(fifths,mode='major'){
 const maj={'-5':Dbmajor,'-4':Abmajor,'-3':Ebmajor,'-2':Bbmajor,'-1':Fmajor,'0':Cmajor,'1':Gmajor,'2':Dmajor,'3':Amajor,'4':Emajor,'5':Bmajor,'6':'Fa♯ trưởng','7':'Đô♯ trưởng'};
 const min={'-4':'Fa thứ','-3':Cminor,'-2':Gminor,'-1':Dminor,'0':Aminor,'1':Eminor,'2':Bminor,'3':FsharpMinor,'4':CsharpMinor,'5':'Sol♯ thứ','6':'Rê♯ thứ'};
 return (mode==='minor'?min[fifths]:maj[fifths])||maj[fifths]||'Dấu hóa tại nốt';
}
const repeatBars=(s,n=2)=>Array(n).fill(s).join('|');
const LH={
 C:['C5','E3','G1'],G:['G,5','B,3','D1'],F:['F,5','A,3','C1'],A:['A,5','C3','E1'],
 D:['D5','F3','A1'],E:['E,5','G,3','B,1'],B:['B,5','D3','F#1'],H:['C5','F2','A1'],I:['C5','E3','A1'],
 J:['B,5','D3','G1'],K:['A,5','D2','F1'],L:['B,5','E2','G1'],M:['D5','F#3','A1'],
 N:['C5','F3','A1'],O:['B,5','E3','G#1'],P:['A,5','C#3','E1'],Q:['B,5','D#3','F#1'],
 R:['Bb,5','D3','F1'],S:['G,5','Bb,3','D1'],T:['C5','Eb3','G1'],U:['Eb5','G3','Bb1'],
 V:['G,5','B,3','F1'],W:['F,5','A,3','D1'],X:['C#5','E3','A1'],Y:['D5','G3','B1']
};
const patterns={
 root:'0=', open:'0- 2-', wave:'0- 1 2', broken:'0 2 1 2', bass:'0 1 2 1',
 alberti:'0/ 2/ 1/ 2/ 0/ 2/ 1/ 2/', slow:'0~', waltz:'0 1+2 1+2', sail:'0 2 1',
 pulse:'0 1+2 0 1+2', triad:'0+1+2=', swift:'0/ 1/ 2/ 1/ 0/ 1/ 2/ 1/',
 two:'0 2', twoHold:'0-', ripples:'0/ 2/ 1/ 2/ 0/ 2/', dance:'0/ 1/ 2/ 1/ 2/ 1/',
 end:'0+2=', end3:'0+2~', pop8:'0/ 2/ 0/ 2/ 0/ 1/ 2/ 1/', arp8:'0/ 1/ 2/ 1/ 2/ 1/ 0/ 2/',
 ballad:'0/ 2/ 1/ 2/ 0- 1+2'
};
function bass(chords,style){
 const styles=style.split(' ');
 return [...chords].map((ch,i)=>patterns[styles[i%styles.length]].replace(/[012]/g,d=>LH[ch][+d])).join('|');
}
function readNote(s,hand) {
 const match=/^([a-gA-G])(##|x|bb|b|#|♯|♭|n)?([,']*)([1-5])$/.exec(s);
 if(!match) throw Error('Nốt không hợp lệ '+s);
 const [,p,acc='',mod='',f]=match, letter=p.toUpperCase();
 let alter=0;
 if(acc==='#'||acc==='♯')alter=1;
 else if(acc==='##'||acc==='x')alter=2;
 else if(acc==='b'||acc==='♭')alter=-1;
 else if(acc==='bb')alter=-2;
 let oct=(hand==='R'?4:3)+(p===letter?0:1);
 for(const ch of mod){if(ch===',')oct--;else if(ch==="'")oct++}
 return {m:12*(oct+1)+pitchClass[letter]+alter,f:+f,natural:acc==='n',spellAlter:alter};
}
function expandTuplets(measure){
 // Supports e.g. 3(C1/ D2/ E3/) scaling durations by 2/3, 5(...) by 4/5, 6(...) by 4/6=2/3
 return measure.replace(/([3567])\(([^)]+)\)/g,(_,num,inner)=>{
  const n=+num,factor=n===3?2/3:n===5?4/5:n===6?2/3:4/7;
  return inner.trim().split(/\s+/).map(tok=>'__TUP'+n+'__'+factor+'__'+tok).join(' ');
 });
}
function makePiece(spec,right,left){
 const bars=right.split('|').length, meter=spec.meter||4, total=meter*bars;
 const fifths=spec.fifths!==undefined?spec.fifths:keyFifths(spec.key||Cmajor);
 const p={composer:author,key:Cmajor,fifths,genre:'Tiểu phẩm',...spec,meter,bars,total,notes:[],groups:[],steps:[],chords:spec.chords||[],pedals:spec.pedals||[]};
 for(const [hand,score] of [['R',right],['L',left]]){
  const arr=score?score.split('|'):Array(bars).fill(meter===4?'r=':meter===3?'r~':meter===2?'r-':'r'.repeat(1));
  if(arr.length!==bars)throw Error(p.id+' • Số ô nhịp chưa khớp '+arr.length+'/'+bars);
  arr.forEach((rawMeasure,i)=>{
   let t=i*meter;
   const measure=expandTuplets(rawMeasure.trim());
   measure.split(/\s+/).filter(Boolean).forEach(rawItem=>{
    let item=rawItem,tupN=0,tupFactor=1;
    if(item.startsWith('__TUP')){
     const m=/^__TUP(\d+)__([\d.]+)__(.+)$/.exec(item);
     tupN=+m[1];tupFactor=+m[2];item=m[3];
    }
    // Optional inline chord symbol [C] [Am7]
    while(item.startsWith('[')){
     const endIdx=item.indexOf(']');
     if(endIdx>1){
      p.chords.push({t:Math.round(t*1e5)/1e5,bar:i,label:item.slice(1,endIdx)});
      item=item.slice(endIdx+1);
     }else break;
    }
    if(!item)return;
    // Optional staccato (!) or accent (^) prefix, tie (_) suffix
    let stacc=false,accent=false,tie=false,dyn=null;
    if(item.startsWith('!')){stacc=true;item=item.slice(1)}
    if(item.endsWith('_')){tie=true;item=item.slice(0,-1)}
    const baseD=durations[item.slice(-1)]||1;
    if(baseD!==1)item=item.slice(0,-1);
    const d=Math.round(baseD*tupFactor*1e5)/1e5;
    const tFixed=Math.round(t*1e5)/1e5;
    const notes=item==='r'?[]:item.split('+').map(token=>{
     const info=readNote(token,hand);
     const obj={m:info.m,f:info.f,t:tFixed,d,hand,id:p.notes.length+':'+token};
     if(info.natural)obj.natural=true;
     if(info.spellAlter<0)obj.preferFlat=true;
     if(stacc)obj.stacc=true;
     if(accent)obj.accent=true;
     if(tie)obj.tie=true;
     if(tupN)obj.tuplet=tupN;
     return obj;
    });
    const grp={hand,t:tFixed,d,bar:i,notes};
    if(tupN)grp.tuplet=tupN;
    if(stacc)grp.stacc=true;
    if(tie)grp.tie=true;
    if(dyn)grp.dyn=dyn;
    p.groups.push(grp);p.notes.push(...notes);t+=d;
   });
   if(Math.abs(t-(i+1)*meter)>0.015)throw Error(p.id+' '+hand+' ô '+(i+1)+': '+rawMeasure+' có '+(Math.round((t-i*meter)*1000)/1000)+' phách (cần '+meter+').');
  });
 }
 p.notes.sort((a,b)=>a.t-b.t||a.m-b.m);
 p.groups.sort((a,b)=>a.t-b.t);
 p.steps=[...new Set(p.notes.map(n=>n.t))];
 p.chords.sort((a,b)=>a.t-b.t);
 byId[p.id]=p;
 return p;
}
function piece(id,title,cover,level,bpm,meter,right,left,key=Cmajor,genre='Tiểu phẩm',composer=author,source='',extra={}){
 const obj=makePiece({id,title,cover,level,bpm,meter,key,genre,composer,source,...extra},right,left);
 library.push(obj);
 return obj;
}
// Public-domain themes only. Our own piano accompaniments and practice fingerings.
const joyStart='E3 E3 F4 G5|G5 F4 E3 D2|C1 C1 D2 E3';
const joyEnd='D2. C1/ C1-';
const joyA=joyStart+'|E3. D2/ D2-|'+joyStart+'|'+joyEnd;
const joyB='D2 D2 E3 C1|D2 E3/ F4/ E3 C1|D2 E3/ F4/ E3 D2|C1 D2 G,1-';
piece('joy','Ode to Joy',0,0,88,4,joyA+'|'+joyB+'|'+joyStart+'|'+joyEnd,
 'C5- D4 E3|B,5- D3-|C5- D4 E3|G,5- D1-|C5- D4 E3|B,5- D3-|C5- D4 E3|C5='+'|'+bass('GCGG','open wave broken open')+'|C5- D4 E3|B,5- D3-|C5- D4 E3|C5=',Cmajor,'Cổ điển','Ludwig van Beethoven',
 'Chủ đề chương IV, Giao hưởng số 9, Op. 125. Theo ấn bản Breitkopf & Härtel, Leipzig, 1864, bản khắc B.9. Chuyển sang Đô trưởng với phần đệm giản lược của Pianora.');
const starA='C1 C1|G4 G4|A5 A5|G4-|F4 F4|E3 E3|D2 D2|C1-';
const starB='G5 G5|F4 F4|E3 E3|D2-';
piece('star','Ah, vous dirai-je, maman',1,0,84,2,starA+'|'+repeatBars(starB)+'|'+starA,
 bass('CCHCHCGCCHCGCHCGCCHCHCGC','twoHold two two twoHold'),Cmajor,'Cổ điển','Wolfgang Amadeus Mozart',
 'Giai điệu dân ca Pháp quen thuộc với tên “Twinkle, Twinkle, Little Star”. Theo chủ đề K. 265, Mozarts Werke, bộ XXI, số 6, Breitkopf & Härtel, Leipzig, 1878. Bản luyện tập giản lược của Pianora.');
piece('field','Đồng vàng tháng sáu',2,0,78,4,
 'C1 E3 G5- |F4 E3 D2- |C1 D2 E3 G5|E3~ r|F4 D2 F4- |E3 C1 E3- |D2 F4 E3 D2|C1=',
 bass('CJCAHCGC','root open open root'));
piece('sakura','Cánh hoa đầu mùa',4,0,90,3,
 'E3 D2 C1|G5- E3|F4 E3 D2|C1~|C1 E3 G5|F4- D2|E3 D2 D2|C1~',
 bass('CCGCCHGC','slow sail slow slow'),Cmajor,'Valse');
piece('windmill','Cối xay gió',10,0,92,4,
 'G5 G5 E3 C1|D2 F4 D2- |E3 E3 C1 E3|G5- r- |F4 F4 D2 F4|E3 G5 E3- |D2 D2 G5 D2|C1=',
 bass('CGCCHCGC','open open wave root'));
piece('winter','Chiều tuyết rơi',6,0,68,3,
 'A3- G2|F1 G2 A3|c5- B4|A3~|G2- F1|E1 F2 G3|F2 E1 G2|A3~|c5 B4 A3|G2- E1|G2 E1 G2|A3~',
 bass('AFHAELFAHAEA','slow slow sail slow'),Aminor);
piece('rain','Mưa trên phố nhỏ',3,1,76,4,
 'E1/ A3/ c5- B4|A3 G2/ E1/ G2- |F2/ A4/ c5- A4|B5. A4/ G3- |E1/ A3/ c5- B4|A3 G2/ E1/ G2- |F2 E1 G2 B4|A3~ r|c5 B4/ A3/ G2 E1|F2/ A4/ G3/ F2/ E1- |B5 G3 E1 G2|A3=',
 bass('AEFGAEFAHFLA','broken bass broken open'),Aminor);
piece('sea','Cánh buồm xanh',5,1,96,4,
 'G1 B3 d5- |c4 B3 A2/ G1/ A2|B3/ c4/ d5 B3 G1|A2 F#1 G2- |D1 F#3 A5/ G4/ F#3|E2 G4 B5- |A4/ G3/ F#2 E1 F#2|G3=',
 bass('GCGGMLMG','broken open bass open'),Gmajor);
piece('rose','Valse hoa hồng',7,1,104,3,
 'C1 E3/ F4/ G5|A5- G4|E2 G4/ A5/ G4|D1~|F2 A4/ B5/ A4|G4- E2|D1 E2 F3|E2~|G1 B3/ c4/ d5|c4- G1|F3 E2 D1|C1~',
 bass('CHCGHCGCGCGC','waltz waltz sail waltz'),Cmajor,'Valse');
piece('window','Khung cửa nắng',8,1,86,4,
 'C1+E3 G5/ F4/ C1+E3 G5|D1+F3 A5/ G4/ D1+F3 A5|E1+G3 B5/ A4/ E1+G3 B5|F1+A3- E1+G3- |E1+G3 G3/ A4/ B5 G3|D1+F3 F3/ G4/ A5 F3|D2+G5 F4 E3 D2|C1+E3+G5=',
 bass('CDEHLDGC','open wave open root'));
piece('summit','Trên đỉnh mây',9,1,112,3,
 'A1/ B2/ c3 e5|d4 c3/ B2/ A1|G1/ A2/ B3 d5|e5~|c5/ B4/ A3 G2|F1 A3/ B4/ c5|B5 G3 E1|A3~|E1/ G2/ A3/ B4/ c5|B4/ A3/ G2/ F1/ E1|G2 B4 G2|A3~',
 bass('AAGCHEEAHAEA','sail waltz sail slow'),Aminor,'Valse');
piece('dance','Vũ khúc ban mai',11,2,124,3,
 'C1/ D2/ E3/ G5/ F4/ E3/|D1/ E2/ F3/ A5/ G4/ F3/|E1/ F2/ G3/ B5/ A4/ G3/|c5 G2 E1|F1/ G2/ A3/ c5/ B4/ A3/|G1/ A2/ B3/ d5/ c4/ B3/|A3 F1 D1|G4~|E1/ G2/ c5/ B4/ A3/ G2/|F1/ A3/ c5/ B4/ A3/ F1/|E3 G5 D2|C1+E3+G5~',
 bass('CDECHGDGCHGC','waltz waltz dance slow'),Cmajor,'Valse');
piece('autumn','Dòng suối mùa thu',12,2,108,4,
 'A1/ c3/ e5/ d4/ c3/ B2/ A1/ E1/|F2/ A4/ c5/ A4/ G3/ F2/ E1/ F2/|G1/ B3/ d5/ c4/ B3/ A2/ G1/ D1/|E2/ G4/ c5- G3|A1/ B2/ c3/ d4/ e5/ c3/ A1/ c3/|d5/ c4/ B3/ A2/ G1/ B3/ d5/ B3/|c5/ B4/ A3/ G2/ E1 G2|A3=',
 bass('AFGCAGLA','alberti swift alberti open'),Aminor);
piece('tower','Chuông tháp cổ',13,2,100,4,
 'G1+B3+d5- d5/ c4/ B3/ A2/|G1+B3 G1/ A2/ B3/ c4/ d5|A1+c3+e5- e5/ d4/ c3/ B2/|F#1+A3+d5- F#1/ A2/ d5|B3/ c4/ d5 B3 G1|E1+G3+B5- A4/ G3/ F#2/ E1/|D1+F#3+A5 A5/ G4/ F#3 E2|D1+G3+B5=',
 bass('GCIMGLMG','pulse alberti pulse open'),Gmajor);
piece('bridge','Cầu qua hồ sen',14,2,108,3,
 'E1/ G2/ A3/ c5/ A3/ G2/|F1/ A3/ c5/ A3/ G2/ F1/|G1/ B3/ d5/ B3/ A2/ G1/|E1+G2+c5~|c1/ d2/ e3/ g5/ f4/ e3/|d4/ c3/ B2/ A1/ B2/ c3/|B3/ A2/ G1/ F3/ E2/ D1/|C1+E3+G5~|F1/ G2/ A3/ c5/ B4/ A3/|G1/ A2/ B3/ d5/ c4/ B3/|A3 F1 D1|C1+E3+G5~',
 bass('CHGCCDGCHGGC','dance ripples waltz slow'),Cmajor,'Valse');
piece('aurora','Vệt sáng phương Bắc',15,2,92,4,
 'A1^ B2^ c3^ d4^ e5/ c3/ A1/ c3/ e5/ c3/|G1^ A2^ B3^ c4^ d5/ B3/ G1/ B3/ d5/ B3/|F1^ G2^ A3^ B4^ c5/ A3/ F1/ A3/ c5/ A3/|E1+G3+B5- G3 E1|F1^ G2^ A3^ B4^ c5/ A3/ F1/ A3/ c5/ A3/|G1^ A2^ B3^ c4^ d5/ B3/ G1/ B3/ d5/ B3/|e5/ d4/ c3/ B2/ A1/ B2/ c3/ G2/|E1+A3+c5=',
 bass('AGHEHGIA','broken alberti swift open'),Aminor);


// Each lesson pairs a short explanation and a practical test with its own playable score.
function lesson(title,minutes,cover,goal,guide,test,bpm,meter,right,left,key=Cmajor,explicitLevel,extra={}){
 const i=lessons.length, level=explicitLevel!==undefined?explicitLevel:Math.floor(i/5);
 const p=makePiece({id:'bai-'+(i+1),title,level,cover,bpm,meter,key,genre:'Bài học',lesson:i+1,minutes,goal,guide,test,...extra},right,left);
 lessons.push(p);
 return p;
}
function exercise(id,title,category,level,minutes,cover,goal,guide,test,bpm,meter,right,left,key=Cmajor,genre='Luyện ngón'){
 const p=makePiece({id,title,category,level,cover,bpm,meter,key,genre,exercise:true,exerciseNo:exercises.length+1,minutes,goal,guide,test,composer:'Kỹ thuật Pianora',source:'Bài tập luyện kỹ thuật '+category+' biên soạn bởi Pianora.'},right,left);
 exercises.push(p);
 library.push(p);
 return p;
}
lesson('Đô giữa và ba phím đầu tiên',5,8,'Nhận ra nốt Đô giữa (C4) và chơi Đô, Rê, Mi bằng tay phải.',
 ['Ngồi giữa đàn, thả lỏng vai, giữ cổ tay thẳng và hơi khum các ngón như đang ôm một quả bóng nhỏ.',
 'Tìm nhóm hai phím đen gần giữa đàn. Phím trắng sát bên trái nhóm đó là Đô giữa. Đặt ngón cái tay phải lên Đô, ngón trỏ lên Rê và ngón giữa lên Mi.',
 'Ở cả hai tay, ngón cái là 1, ngón trỏ là 2, ngón giữa là 3, ngón áp út là 4 và ngón út là 5. Phát mẫu một lần rồi bấm lần lượt A, S, D trên bàn phím máy tính hoặc chạm các phím đàn.'],
 'Tìm lại C4 và chơi bốn ô nhịp hai lần liền mà không nhìn số ngón.',60,4,'C1 D2 E3- |E3 D2 C1- |C1 E3 D2 E3|C1=');
lesson('Năm ngón tay phải',6,2,'Đọc năm nốt liền bậc và kiểm soát từng ngón.',
 ['Trên khuông khóa Sol, Đô giữa nằm ở dòng kẻ phụ dưới khuông. Rê ở ngay dưới dòng thứ nhất, Mi ở dòng thứ nhất, Fa ở khe thứ nhất, Sol ở dòng thứ hai.',
 'Đặt năm ngón từ Đô đến Sol. Giữ ngón cái thả lỏng, chỉ nhấn phím bằng ngón được đánh số trên bản nhạc.',
 'Nối hai nốt liền nhau bằng cách thả phím trước ngay khi nhấn phím sau. Tập riêng đoạn Fa – Sol – Fa nếu ngón áp út còn yếu.'],
 'Chơi liền tiếng cả chiều đi lên lẫn đi xuống ở 66 phách/phút.',66,4,'C1 D2 E3 F4|G5 F4 E3 D2|C1 E3 G5 E3|C1=');
lesson('Đếm phách và giữ nốt',7,10,'Phân biệt nốt đen, trắng, tròn và dấu lặng trong nhịp 4/4.',
 ['Bật máy đếm nhịp. Đếm đều “một, hai, ba, bốn” rồi bắt đầu lại ở vạch nhịp tiếp theo.',
 'Nốt đen kéo dài một phách, nốt trắng hai phách, nốt tròn bốn phách. Giữ phím đến khi thanh màu của nốt đi hết, không nhấn lại ở mỗi tiếng đếm.',
 'Ở ô thứ ba, nhấc tay trong một phách tại mỗi dấu lặng đen. Miệng vẫn đếm để vào nốt tiếp theo đúng lúc.'],
 'Giữ nốt Đô cuối trong đủ bốn tiếng đếm và nghỉ đúng hai lần ở ô thứ ba.',64,4,'C1 D2 E3- |G5- E3- |D2 r D2 r|C1=');
lesson('Đọc khóa Fa bằng tay trái',8,6,'Đặt ngón tay trái trên năm nốt từ Đô 3 đến Sol 3.',
 ['Tìm Đô 3 (C3) ở bên trái Đô giữa một quãng tám. Đặt ngón út tay trái lên đó và ngón cái lên Sol 3.',
 'Hai chấm của khóa Fa kẹp lấy dòng Fa 3. Từ Fa đi xuống lần lượt là Mi, Rê, Đô. Khi âm thanh đi lên, số ngón tay trái giảm dần.',
 'Chọn tay trái để tập riêng. Chơi thật chậm và giữ âm lượng của ngón cái bằng với các ngón còn lại.'],
 'Đọc và chơi đúng chuỗi 5 – 4 – 3 – 2 – 1 mà vẫn giữ cổ tay mềm.',66,4,'r=|r=|r=|r=','C5 D4 E3 F2|G1 F2 E3 D4|C5 E3 G1 E3|C5=');
lesson('Ghép hai tay lần đầu',10,4,'Giữ đều nốt trầm trong khi tay phải đổi phím.',
 ['Tay trái đặt ngón 5 ở C3, tay phải đặt ngón 1 ở C4. Hai tay cùng bắt đầu ở phách một.',
 'Tập tay trái riêng, mỗi nốt trắng kéo dài hai phách. Thêm tay phải sau khi có thể đếm đều mà không cần nhìn tay trái.',
 'Giảm tốc độ còn 75% và lặp ô 1 đến ô 2. Nghe xem nốt trầm có bị ngắt sớm khi tay phải đổi ngón hay không.'],
 'Ghép cả bốn ô nhịp, sau đó thử áp dụng vào “Đồng vàng tháng sáu”.',72,4,'C1 D2 E3 G5|F4 E3 D2- |E3 G5 F4 D2|C1=','C5- E3- |D4- G1- |E3- G1- |C5=');
lesson('Luồn ngón trong gam Đô trưởng',10,5,'Chơi gam một quãng tám liền tiếng bằng tay phải.',
 ['Khi đi lên, bấm Đô – Rê – Mi bằng 1 – 2 – 3. Trong lúc ngón 3 giữ Mi, đưa ngón cái nhẹ nhàng xuống dưới để chuẩn bị Fa.',
 'Bấm Fa – Sol – La – Si – Đô bằng 1 – 2 – 3 – 4 – 5. Dịch cẳng tay theo chiều đi, giữ khuỷu tay thư giãn.',
 'Khi đi xuống, sau khi ngón cái chơi Fa, đưa ngón 3 qua để đánh Mi. Lặp riêng hai ô cuối để nghe chỗ chuyển ngón.'],
 'Tiếng đàn ở Mi và Fa nối đều, không nhấn mạnh nốt sau khi luồn ngón.',80,4,'C1 D2 E3 F1|G2 A3 B4 c5|c5 B4 A3 G2|F1 E3 D2 C1');
lesson('Nhịp 3/4 và đệm valse',10,7,'Cảm nhận phách mạnh đầu ô và hai phách nhẹ.',
 ['Đếm “một, hai, ba” và nhấn nhẹ phách đầu. Ở tay trái, dùng ngón út đánh nốt trầm, sau đó chơi hai nốt cùng lúc ở mỗi phách còn lại.',
 'Tập một mình phần đệm, giữ cổ tay mềm. Nghe cho hai phách sau nhẹ hơn phách đầu.',
 'Ghép tay phải. Khi gặp nốt trắng chấm dôi, giữ suốt ba phách dù tay trái vẫn chuyển động.'],
 'Duy trì nhịp đệm ổn định trong bốn ô mà không lấn giai điệu.',88,3,'E3 G5 E3|F4~|D2 F4 D2|C1~',bass('CHGC','waltz'));
lesson('Nốt móc đơn và chấm dôi',9,3,'Chia mỗi phách thành hai phần bằng nhau.',
 ['Đếm “một và hai và ba và bốn và”. Mỗi tiếng tương ứng một nốt móc đơn, tức nửa phách trong nhịp 4/4.',
 'Ở ô thứ hai, nốt Sol đen chấm dôi chiếm một phách rưỡi. Nhấn Fa vào tiếng “và” sau phách hai.',
 'Gõ tiết tấu trên bàn rồi chơi tay phải. Thêm nốt trầm khi có thể giữ đúng nhịp ở cả đoạn đều và đoạn chấm dôi.'],
 'Phân biệt rõ nốt kéo dài một phách rưỡi với nốt chỉ dài nửa phách.',76,4,'C1/ D2/ E3/ F4/ G5 E3|G5. F4/ E3- |F4. E3/ D2/ E3/ F4/ D2/|C1=',bass('CCGC','open root'));
lesson('Hợp âm ba và thế đảo',12,14,'Chuyển hợp âm Đô, Fa, Sol với ít chuyển động tay.',
 ['Chơi Đô – Mi – Sol cùng lúc bằng 1 – 3 – 5 tay phải. Kiểm tra để cả ba âm vang cùng thời điểm.',
 'Giữ Đô làm âm chung khi chuyển sang Đô – Fa – La, thế đảo hai của Fa trưởng. Tiếp theo chơi Si – Rê – Sol, thế đảo một của Sol trưởng.',
 'Đệm nốt gốc bằng tay trái và lắng nghe hợp âm cuối trở về Đô trưởng. Tập lần lượt từng ô rồi ghép.'],
 'Chuyển bốn hợp âm đúng phách và không làm rời tiếng của từng nhóm ba nốt.',64,4,'C1+E3+G5=|C1+F3+A5=|B,1+D2+G5=|C1+E3+G5=',bass('CFGC','root'));
lesson('Phím đen trong gam Sol trưởng',10,9,'Nhận biết Fa thăng và phối hợp phím đen với phím trắng.',
 ['Dấu thăng sau khóa nhạc của giọng Sol trưởng nâng tất cả nốt Fa thêm nửa cung. Phím Fa thăng là phím đen đầu tiên trong nhóm ba phím đen.',
 'Tay phải đi lên theo thứ tự Sol – La – Si – Đô – Rê – Mi – Fa thăng – Sol. Luồn ngón cái sau Si.',
 'Dùng ngón 4 chơi Fa thăng. Đặt bàn tay hơi sâu vào phím để chuyển từ Mi lên Fa thăng thuận lợi.'],
 'Chơi cả hai chiều mà không nhầm Fa tự nhiên và Fa thăng.',82,4,'G1 A2 B3 c1|d2 e3 f#4 g5|g5 f#4 e3 d2|c1 B3 A2 G1',bass('GMGG','root'),Gmajor);
lesson('Âm hình đệm Alberti',12,11,'Phân tách giai điệu tay phải với mẫu đệm trầm – cao – giữa – cao.',
 ['Tay trái chơi Đô – Sol – Mi – Sol bằng 5 – 1 – 3 – 1. Chia mỗi nhóm bốn nốt thành hai phách.',
 'Tập nhỏ tiếng, xoay cẳng tay rất nhẹ theo hướng ngón chuẩn bị chơi. Đừng để các nốt Sol bật mạnh hơn phần còn lại.',
 'Giữ giai điệu tay phải nổi rõ. Lặp chậm khi chuyển từ Đô trưởng qua Fa rồi Sol.'],
 'Chơi bốn ô không đổi tốc độ và hát được giai điệu trong lúc đánh phần đệm.',90,4,'G5- E3 G5|A5. G4/ F3- |G4 F3 D1 F3|E2- C1-',bass('CHGC','alberti'));
lesson('Chuyển vị trí khi rải hợp âm',14,12,'Nối các quãng xa bằng chuyển động cẳng tay.',
 ['Tay phải rải Đô – Mi – Sol – Đô cao. Chuẩn bị ngón út trước khi rời ngón 3, để bàn tay dịch ngang tự nhiên.',
 'Khi đổi hợp âm, nhìn trước nốt đầu của nhóm kế tiếp. Chơi một ô mỗi lần rồi nối hai ô liên tiếp.',
 'Tay trái giữ nốt gốc đủ bốn phách. Chơi chậm để mọi nốt móc đơn cách đều nhau, cả ở điểm đổi chiều.'],
 'Chơi liên tục bốn hợp âm ở tốc độ gốc mà không dừng giữa các nhóm.',96,4,'C1/ E2/ G3/ c5/ G3/ E2/ G3/ E2/|F1/ A2/ c3/ f5/ c3/ A2/ c3/ A2/|G1/ B2/ d3/ g5/ d3/ B2/ d3/ B2/|C1/ E2/ G3/ c5/ G3/ E2/ C1',bass('CFGC','root'));
lesson('Đảo phách giữa hai tay',12,13,'Đặt trọng âm giai điệu giữa các phách đều của tay trái.',
 ['Giữ tay trái chơi mỗi phách một nốt. Tay phải nghỉ nửa phách đầu tiên rồi vào ở chữ “và” sau phách một.',
 'Đếm liên tục các nửa phách. Giữ nốt tay phải qua lúc tay trái đổi nốt, tránh vô thức nhấn hai tay cùng lúc.',
 'Tách hai ô đầu để tập ở 60% tốc độ rồi tăng dần. Khi đã chắc nhịp, giảm âm lượng tay trái.'],
 'Bắt đầu đúng sau mỗi dấu lặng móc đơn trong khi tay trái giữ nhịp đều.',90,4,'r/ E3 G5 E3 D2/|r/ F4 A5 F4 E3/|r/ D2 G5 F4 D2/|C1=',bass('CHGC','bass'));
lesson('Móc kép và chuyển ngón nhanh',15,15,'Giữ bốn nốt đều trong một phách ở cả hai chiều.',
 ['Ở tốc độ chậm, chia phách thành bốn tiếng bằng nhau. Đặt ngón gần mặt phím và chỉ nhấc vừa đủ.',
 'Luyện từng nhóm bốn nốt. Dừng ở đầu nhóm kế tiếp để kiểm tra vị trí bàn tay và sự thả lỏng của cổ tay.',
 'Ghép tay trái ở 50% tốc độ rồi tăng mỗi lần một ít. Chỉ tăng khi bốn nốt trong mỗi phách vẫn đều nhau.'],
 'Chơi từng nhóm bốn nốt móc kép nhẹ và đều trên nền nốt trầm.',88,4,'C1^ D2^ E3^ F4^ G5^ F4^ E3^ D2^ C1 E3|F1^ G2^ A3^ B4^ c5^ B4^ A3^ G2^ F1 A3|G1^ A2^ B3^ c4^ d5^ c4^ B3^ A2^ G1 D1|C1+E3+G5=',bass('CHGC','open wave open root'));
lesson('Hoàn thiện một tiểu phẩm',15,1,'Phối hợp kỹ thuật rải hợp âm, giai điệu và sắc thái trong hai câu nhạc.',
 ['Chia bài thành hai câu, mỗi câu bốn ô. Đánh dấu đỉnh giai điệu ở ô thứ ba và thứ sáu, tăng âm lượng từ từ khi đi lên.',
 'Tập riêng tay trái theo nhóm móc đơn. Khi ghép, giữ phần đệm nhẹ hơn tay phải và ngân trọn các nốt dài.',
 'Lặp riêng ô 4 đến ô 5 để nối hai câu. Tắt số ngón, chơi toàn bài một lần và tự nghe độ đều của phần đệm.'],
 'Trình bày cả tám ô, làm rõ hai câu nhạc và kết thúc bằng hợp âm La thứ trọn bốn phách.',92,4,'A1/ c3/ e5- d4|c3 B2 A1- |G1/ B3/ d5/ c4/ B3 G1|A3~ r|F1 A3/ B4/ c5 G2|A1/ c3/ e5. d4/ c3|B4/ A3/ G2 E1 G2|E1+A3+c5=',bass('AAGAHALA','swift alberti broken open swift alberti broken root'),Aminor);

'use strict';
// Eight original pop piano studies: verse, refrain, return, and a cadential bar.
const popSong=(id,title,cover,level,bpm,verse,refrain,chords,styles,key=Cmajor)=>{
 const last=key===Aminor?'E1+A3+c5=':'C1+E3+G5=';
 const ending=level===0?key===Aminor?'A3=':'C1=':last;
 const form=verse+'|'+refrain+'|'+refrain.split('|').slice(0,7).join('|')+'|'+ending;
 const left=bass(chords.slice(0,8),styles[0])+'|'+bass(chords.slice(8),styles[1])+'|'+bass(chords.slice(8,15),styles[2])+'|'+bass(key===Aminor?'A':'C','end');
 piece(id,title,cover,level,bpm,4,form,left,key,'Nhạc trẻ','Pianora','Bản pop viết cho Pianora. Tập riêng đoạn đầu ở ô 1–8, sau đó ghép điệp khúc ở ô 9–16. Lượt cuối thay đổi phần đệm và câu kết.');
};
popSong('tau','Chuyến tàu tháng Năm',24,1,84,
 'r/ E1/ G2 A3 G2|E1. G2/ B4- |A3 G2/ E1/ A3 c5|A3- G2/ E1/ D1|F3 A5/ G4/ F3 E2|G4. E2/ D1- |D1 F3/ E2/ D1 G4|G4- D1 r',
 'c5- B4/ A3/ G2|G2. E1/ G2 A3|c5 B4/ A3/ G2 E1|F2- E1/ F2/ G3|A4 c5/ A4/ G3 F2|E1 G2/ B4/ c5 B4|A3. G2/ D1 F3|E3~ r',
 'CGAHCLDGHCAGHEGC',['wave open','broken bass','alberti open']);
popSong('hem','Nắng trong hẻm nhỏ',25,0,94,
 'E3 E3 G5- |D2 E3 D2 C1|A3 G2 E1- |F2- E1 G3|G5 E3 D2 E3|D2- G5 D2|F4 E3 D2- |C1- r-',
 'G5- E3 D2|F4 F4 E3 C1|E3 G5 D2 E3|D2~ r|C1 E3 G5- |A5 G4 F3 E2|D2- D2 F4|C1~ r',
 'CGAHCGDCCFCGCHGC',['root open','wave open','broken open']);
popSong('cassette','Băng cassette màu cam',26,1,116,
 'r/ C1/ E3/ G5/ r/ G5/ E3/ C1/|D2. G5/ r D2|F1/ G2/ A3 F1/ G2/ A3|E1- G2 A3|r/ C1/ E3/ G5/ r/ G5/ E3/ C1/|D2 F4/ D2/ G5- |A5 G4/ E2/ F3 D1|C1- E3 r',
 'G2/ A3/ c5 B4/ G2/ E1|D1. E2/ G4 D1|A3/ B4/ c5 A3 G2|F2. E1/ F2 G3|G2/ A3/ c5 B4/ G2/ E1|F2/ G3/ A4 F2 D1|G4. F3/ D1 G4|E3- r-',
 'CGHACGDCCGAHCDGC',['open bass','pulse broken','broken pulse']);
popSong('bien','Hẹn nhau ở biển',27,0,78,
 'E1- G2 A3|G2- D1- |A3 G2 A3 c5|A3~ r|F2 F2 A4 G3|E1- G3- |F3 E2 D1 F3|G4~ r',
 'A3 A3 G2 E1|G3- E1 G3|A3- c5 B4|G2- r- |F2 A4 G3 F2|E1 E1 G3- |D1 E2 F3 D1|C1~ r',
 'CGAHHCDGHCAGHCGC',['open root','wave open','open wave']);
popSong('neon','Thành phố sau mưa',28,2,108,
 'r/ A1/ c3/ e5/ d4 B2|r/ G1/ B3/ d5/ c4 A2|F1/ A3/ c5- A3|G2 B4/ c5/ B4 G2|A1/ B2/ c3^ B2^ A1/ E1 G2|F2. G3/ c5 A3|B4 G2/ E1/ G2 B4|A3- r E1',
 'E1+A3+c5. B4/ A3 E1|D1+G3+B5. A4/ G3 D1|F1+A3+c5 c5/ A3/ G2 F1|E1+G3+B5- G3 B5|c5/ B4/ A3^ G2^ E1/ G2 A3|F1 A3/ c5/ A3. G2/|B4/ c5/ B4/ G2/ E1 G2|A3~ r',
 'AGHEAHEAAGHEAHEA',['broken pulse','alberti pulse','swift broken'],Aminor);
popSong('hoa','Tai nghe và mùa hoa',29,1,102,
 'G4 E2/ D1/ E2- |r/ F2/ A4 G3 F2|E1 G3/ A4/ B5- |G2- E1 r|C1 D2/ E3/ G5 D2|F3. A5/ G4 F3|E3 G5 D2/ C1/ D2|E3~ r',
 'E1 G2/ A3/ c5 B4|A4. G3/ E1 F2|G2 A3/ B4/ c5 G2|F2- r G3|A4 F2/ E1/ F2 A4|G4- D1 E2|F3 E2/ D1/ G4 F3|E3~ r',
 'CHLACFGCCACFHCGC',['wave open','bass broken','pulse bass']);
popSong('coffee','Cà phê bên cửa sổ',30,1,73,
 'r E1/ G2/ A3 c5|B4- A3/ G2/ E1|F2. E1/ F2 G3|A4- r G3|F2 A4/ G3/ F2- |G2 E1/ G2/ B4- |F3 E2/ D1/ E2 G4|C1~ r',
 'C1+E3 G5/ E3/ D2 E3|D1+F3 A5/ G4/ F3 D1|E1+G3 B5/ A4/ G3 E1|E1+A3 c5 B4 A3|F1+A3 c5/ A3/ F1 G2|E1+G3- E1 G3|D1+F3 G4/ F3/ E2 D1|C1+E3- r-',
 'ALHAHLGCCDEAHCGC',['open wave','open bass','broken open']);
popSong('mai','Hát trên mái nhà',31,2,122,
 'E1/ G2/ A3/ c5/ B4 G2|F1/ A3/ c5/ A3/ G2 F1|G1/ B3/ d5/ B3/ A2 G1|c5. B4/ A3 G2|E1/ G2/ A3/ c5/ B4 G2|F1/ A3/ c5/ A3/ G2 F1|D1 F3/ A5/ G4 D1|G4- r-',
 'C1+E3+G5 G5/ E3/ G5 C1+E3|F1+A3 c5 A3/ G2/ F1|E1+G3+B5 B5/ G3/ E1 G3|E1+A3+c5- B4 A3|F1/ G2/ A3^ B4^ c5/ A3 G2|G1 B3/ d5/ B3. G1/|F2 D1/ F2/ A4 G3|E1+G3+c5~ r',
 'AHGCAHDGCHEAHGGC',['broken pulse','pulse swift','alberti broken']);

// Practice arrangements of the indicated historical editions. No recordings are embedded.
function classical(id,title,cover,composer,bpm,meter,right,left,key,source,den=4){
 piece(id,title,cover,2,bpm,meter,right,left,key,'Cổ điển',composer,
 'Bản luyện nâng cao của Pianora, có điều chỉnh bè đệm, thế tay và tốc độ. '+source);
 byId[id].den=den;
}
const beethoven='Ludwig van Beethoven',mozart='Wolfgang Amadeus Mozart';
const eliseR='e5/ d#4/ e5/ B2/ d4/ c3/|A1 r/ C1/ E2/ A4/|B5 r/ E1/ G#2/ B4/|c5 r/ E1/ e5/ d#4/|e5/ d#4/ e5/ B2/ d4/ c3/|A1 r/ C1/ E2/ A4/|B5 r/ E1/ c5/ B4/|';
const eliseR2=
 'e5/ e5/ e\'5/ d#4/ e5/ d#4/|'+          // m.14: high E6 descending figure
 'e5/ d#4/ e5/ d#4/ e5/ d#4/|'+          // m.15: chromatic oscillation
 'e5/ d#4/ e5/ B2/ d4/ c3/|'+            // m.16: return to Theme A
 'A1 r/ C1/ E2/ A4/|'+                   // m.17
 'B5 r/ E1/ G#2/ B4/|'+                  // m.18
 'c5 r/ E1/ e5/ d#4/|'+                  // m.19
 'e5/ d#4/ e5/ B2/ d4/ c3/|'+            // m.20
 'A1 r/ C1/ E2/ A4/|'+                   // m.21
 'B5 r/ E1/ c5/ B4/|'+                   // m.22
 'A3 r/ B1/ c2/ d3/|'+                   // m.23: 1st ending
 'A3 r/ !F1+c5/ !F1+c5/ !F1+c5/|'+       // m.24: 2nd ending staccato repeated chords
 'c4- f5v e5^|'+                         // m.25: F major dolce + dotted 16th/32nd
 'e5 d5 b♭5v a5^|'+                      // m.26: Bb modulation + 32nd
 'a5/ g5/ f5/ e4/ d3/ c2/|'+             // m.27: descending 16th scale
 'Bb2 A1 G1^ A1^ G1^ F#1^|'+             // m.28: acciaccatura + 32nd run
 'A3~';                                  // m.29: Coda cadence / D.C. al Fine
const eliseL1='r~|r~|A,5/ E2/ A1/ r/ r|E,5/ B,2/ E1/ r/ r|A,5/ E2/ A1/ r/ r|r~|A,5/ E2/ A1/ r/ r|E,5/ B,2/ E1/ r/ r|A,5/ E2/ A1/ r/ r|A,5/ E2/ A1/ r/ r|C5/ G2/ c1/ r/ r|G,5/ G2/ B1/ r/ r|A,5/ E2/ A1/ r/ r|E,5/ B,2/ E1/ r/ r|';
const eliseL2=
 'r~|r~|r~|'+                            // m.14-16
 'A,5/ E2/ A1/ r/ r|'+                   // m.17
 'E,5/ B,2/ E1/ r/ r|'+                  // m.18
 'A,5/ E2/ A1/ r/ r|'+                   // m.19
 'r~|'+                                  // m.20
 'A,5/ E2/ A1/ r/ r|'+                   // m.21
 'E,5/ B,2/ E1/ r/ r|'+                  // m.22
 'A,5/ E2/ A1/ r/ r|'+                   // m.23
 'F,5/ C2/ A1/ !Bb,2+C1/ !A,3+C1/ !G,4+C1/|'+ // m.24: staccato bass transition
 'F,5/ C2/ A1/ C2/ A1/ C2/|'+            // m.25: F major alberti
 'F,5/ Bb,2/ D1/ Bb,2/ D1/ Bb,2/|'+      // m.26: Bb broken bass
 'F,5/ C2/ Bb,2+D1/ C2/ Bb,2+E1/ C2/|'+  // m.27: C7 harmony
 'F,5/ C2/ A1/ C2/ A1/ C2/|'+            // m.28
 'A,5+E2+A1~';                           // m.29
classical('elise','Für Elise',16,beethoven,128,3,
 'r- e5/ d#4/|'+eliseR+'A3- e5/ d#4/|A3 r/ B1/ c2/ d3/|e5. G1/ f5/ e5/|d5. F1/ e5/ d5/|c5. E1/ d5/ c5/|B4 r/ E1/ e5/ E1/|'+eliseR2,
 eliseL1+eliseL2,
 Aminor,
 'Chủ đề A, B và đoạn chuyển giọng Fa trưởng (m.1–29, WoO 59), khắc nốt chuẩn 3/8 với beam nghiêng, dấu móc tam (32nd), nốt hoa mỹ (acciaccatura), staccato, hairpin sắc thái, Ped., repeat/volta 1–2 và D.C. al Fine. Theo Breitkopf und Härtel, 1888.',8);
// Attach engraving metadata (tempo, repeat barlines, voltas, Ped. lines, mf dynamics, grace notes, hairpins, slurs, nav marks)
{
 const el=byId['elise'];
 el.tempoText='Poco moto ♪ = 128';
 el.barMeta={1:{repeatStart:true},8:{repeatEnd:true},10:{repeatStart:true},23:{repeatEnd:true}};
 el.endings=[{bar:8,len:1,num:'1.'},{bar:9,len:1,num:'2.'},{bar:23,len:1,num:'1.'},{bar:24,len:1,num:'2.'}];
 el.dynamics=[{t:30,bar:10,mark:'mf'},{t:72,bar:24,mark:'p'},{t:75,bar:25,mark:'dolce'}];
 el.pedals=[2,3,4,6,7,8,9,10,11,12,13,17,18,19,21,22,23,25,26].map(b=>({t:b*3,end:b*3+2.2}));
 // Add grace notes (acciaccatura) on m.25 beat 1 (B4->C5) and m.28 beat 3 (A4->G4)
 const n25=el.notes.find(n=>n.hand==='R'&&Math.abs(n.t-75)<0.05);if(n25)n25.gracePitch=71;
 const n28=el.notes.find(n=>n.hand==='R'&&Math.abs(n.t-86)<0.05);if(n28)n28.gracePitch=69;
 // Add expressive hairpin dynamics (< cresc / > dim)
 el.hairpins=[
  {t:30,end:38,type:'cresc'},
  {t:42,end:50,type:'dim'},
  {t:75,end:80,type:'cresc'},
  {t:81,end:86,type:'dim'}
 ];
 // Add graceful phrasing slurs
 el.slurs=[
  {fromT:3,toT:5.5,hand:'R'},
  {fromT:15,toT:17.5,hand:'R'},
  {fromT:42,toT:47.5,hand:'R'},
  {fromT:75,toT:77.5,hand:'R'}
 ];
 // Add navigation marks
 el.navMarks=[{bar:23,mark:'Fine'},{bar:29,mark:'D.C. al Fine'}];
}
const prelude=[
 ['c5 e1','G1 c2 e5'],['c5 d2','A1 d3 f5'],['B5 d2','G1 d3 f5'],['c5 e1','G1 c2 e5'],
 ['c5 e1','A1 e3 a5'],['c5 d2','F#1 A2 d5'],['B5 d1','G1 d3 g5'],['B5 c2','E1 G2 c5'],
 ['A5 c2','E1 G2 c5'],['D5 A1','D1 F#2 c5'],['G5 B1','D1 G2 B5']
];
function bachBars(hand){return prelude.map(([low,high])=>{
 const [l,k]=low.split(' '),g=high.split(' ').map(s=>s+'^').join(' ');
 const part=hand==='L'?l+'^ '+k+'v r':'r/ '+g+' '+g;
 return part+' '+part;
}).join('|')}
classical('bach','Prélude en do · BWV 846',17,'Johann Sebastian Bach',72,4,bachBars('R'),bachBars('L'),Cmajor,
 '11 ô đầu của Prelude số 1, Das wohltemperierte Klavier I. Bản luyện tách nốt trầm để đọc rõ từng lần vào tay. Theo Bach-Gesellschaft Ausgabe, Breitkopf und Härtel, 1866, B.W. XIV.');
const sonataRuns=['A3 B4 c1 d2 e3 d2 c1 B4 A3 G2 F1 E3 D2 E3 F1 G2','G3 A4 B1 c2 d3 c2 B1 A4 G3 F2 E1 D3 C2 D3 E1 F2','F3 G4 A1 B2 c3 B2 A1 G4 F3 E2 D1 C3 B,2 C3 D1 E2','E3 F4 G1 A2 B3 A2 G1 F4 E3 D2 C1 B,3 A,2 B,3 C1 D2'];
const run16=bar=>bar.split(' ').map(s=>s+'^').join(' ');
classical('mozart','Sonata facile · K. 545',18,mozart,92,4,
 'C1- E3 G5|B,1. c3^ d4^ c3- |A2- G1 c5|G1 F3/ E2/ F3- |'+sonataRuns.map(run16).join('|')+'|D1^ E2^ F3^ G1^ A2^ B3^ c4^ d5^ c4^ B3^ A2^ G1^ F3^ E2^ D1^ C2^|B,1 D2 G5-',
 bass('CJIC','alberti')+'|F,5 A,3+C1 F,5 A,3+C1|E,5 G,3+C1 E,5 G,3+C1|D5 F3+A1 D5 F3+A1|C5 E3+G1 C5 E3+G1|D5 F3+A1 D5 F3+A1|G,5+D1=',
 Cmajor,'Chương I, Allegro. Trích chủ đề đầu và đoạn chạy gam, thêm hai ô kết để luyện riêng. Theo Mozarts Werke, Breitkopf & Härtel, 1878, W.A.M. 545.');
const turk='A,5 C3+E1/ r/|F,5 A,3+C1/ r/|E,5 G#,3+B,1/ r/|A,5 C3+E1/ r/|A,5 C3+E1/ r/|A,5 C3+E1/ r/|E,5 G#,3+B,1/ r/|A,5 C3+E1/ r/';
const marchA='B4^ A3^ G#2^ A3^',marchR='c5 '+marchA+'|c5 d3^ c2^ B1^ c2^|e5 d4^ c3^ B2^ A1^|G#2/ E1/ '+marchA+'|c5 '+marchA+'|c5 d3^ c2^ B1^ c2^|e5 d4^ c3^ B2^ A1^|G#2/ A3/ ';
const marchLeft=turk;
classical('turca','Rondo alla turca · K. 331',19,mozart,100,2,
 'r '+marchA+'|'+marchR+marchA+'|'+marchR+'A3','r-|'+repeatBars(marchLeft),Aminor,
 'Chương III, mô phỏng âm hình mở đầu của Hành khúc Thổ Nhĩ Kỳ, có biến đổi phần kết và lặp chủ đề. Theo Mozarts Werke, Breitkopf & Härtel, 1878, W.A.M. 331.');
const spread=['C1 G2 c4 e5','C1 A2 c4 f5','B,1 G2 d4 f5','C1 G2 c4 e5'];
const arpeggios=spread.flatMap((s,i)=>{
 const a=s.split(' '),b=a.map(n=>n[0]===n[0].toUpperCase()?n.includes(',')?n.replace(',',''):n[0].toLowerCase()+n.slice(1):n[0]+"'"+n.slice(1));
 const up=[...a,...b],down=[...up].reverse();
 return [run16([...up,...up].join(' ')),run16([...down,...down].join(' '))];
});
classical('chopin','Étude mô phỏng Op. 10 nº 1',20,'Frédéric Chopin',112,4,
 arpeggios.join('|'),repeatBars('C,5+C1=')+'|'+repeatBars('F,5+F1=')+'|'+repeatBars('G,5+G1=')+'|'+repeatBars('C,5+C1='),
 Cmajor,'Phỏng theo Étude cung Đô trưởng, Maurice Schlesinger, Paris, 1833, M.S. 1399. Bài tập phỏng theo kỹ thuật rải rộng của tác phẩm, thu hẹp âm vực và thay đổi vòng hòa âm.');
const night='G,5 B,5+D3+F#1- |D,5 A,5+C#3+F#1-';
classical('gymno','Gymnopédie nº 1',21,'Erik Satie',68,3,
 'r~|r~|r~|r~|r F#2 A4|G3 F#2 C#1|B,1 C#2 D3|A,1~|A,1~|r~|r~|r F#2 A4|G3 F#2 C#1|B,1 C#2 D3|A,1~|A,1~',
 repeatBars(night,8),'Rê trưởng','Mở đầu và giai điệu đầu được nhắc lại, chuyển quãng để tập tay trái di chuyển từ âm trầm lên hợp âm bảy. Theo ấn bản do Erik Satie xuất bản tại Paris, 1895.');
const canonA='e5- d4-|c3- B2-|A1- G1-|A2- B3-|c4- B3-|A2- G1-|F3- E2-|F3- D1-';
const canonB='G1 F3 G4 E2|D1 G4 D1 B,1|C2 E4 A5 G4|F3 E2 D1 C2|B,1 C2 D3 B,1|C1 E3 G5 F4|E3 C1 E3 D2|C1- r-';
const canonC='E1/ G2/ c5/ B4/ A3/ G2/ F1/ E3/|D2/ B,1/ D2/ G5/ F4/ E3/ D2/ C1/|A,1/ C2/ E4/ A5/ G4/ F3/ E2/ D1/|E2/ G4/ B5/ G4/ E2/ D1/ C2/ B,1/|A,1/ C2/ F4/ A5/ G4/ F3/ E2/ D1/|E1/ G2/ c5/ B4/ A3/ G2/ F1/ E3/|D2/ F4/ A5/ F4/ D2/ E3/ F4/ G5/|D1/ G4/ B5/ G4/ D1/ E2/ F3/ D1/|C1+E3+G5=';
classical('canon','Canon · Biến tấu piano',22,'Johann Pachelbel',86,4,canonA+'|'+canonB+'|'+canonC,
 bass('CGAEHCHG','open')+'|'+bass('CGAEHCHG','broken')+'|'+bass('CGAEHCHG','alberti')+'|C5+E3+G1=',Cmajor,
 'Biến tấu từ bè giai điệu và vòng bass của Canon cung Rê trưởng, chuyển sang Đô trưởng. Theo bản công bố năm 1919 của Gustav Beckmann. Phần phát triển và kết do Pianora biên soạn.');
classical('joy-plus','Ode to Joy · Biến tấu',23,beethoven,116,4,
 joyA+'|'+joyB+'|'+joyStart+'|'+joyEnd,
 bass('CJCGCJCC','alberti swift')+'|'+bass('GCGGCJC','swift alberti')+'|C5+E3+G1=',Cmajor,
 'Biến tấu trên chủ đề chương IV, Giao hưởng số 9, Op. 125. Bè trái dùng móc đơn rải liên tục. Theo Breitkopf & Härtel, Leipzig, 1864, B.9.');

