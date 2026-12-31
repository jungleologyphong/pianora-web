import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Load the same classic scripts as the offline app, without a browser or GPU.
const context = vm.createContext({});
for (const file of ['Pianora-nhac.js','Pianora-luyen-ngon.js','Pianora-dan.js','Pianora-hand3d.js']) {
  vm.runInContext(readFileSync(new URL('../'+file,import.meta.url),'utf8'),context,{filename:file});
}
const {byId,poseFrames,poseAt,solveHands} = vm.runInContext(
  '({byId,poseFrames,poseAt,solveHands:PianoraHand3D.solveHands})',context);
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const lengths = ({mcp,pip,dip,tip}) => [distance(mcp,pip),distance(pip,dip),distance(dip,tip)];
const frame = (hand,notes) => poseFrames({groups:[{hand,notes,t:0,d:1}]},hand,29)[0];
const pose = f => poseAt([f],0,1,true);

const octave = frame('R',[{f:1,m:61},{f:5,m:73}]);
assert.equal(octave.cues.length,0);
const alternating = poseFrames({groups:[1,5,1,5].map((f,i)=>({
  hand:'R',t:i/4,d:.25,notes:[{f,m:f===1?60:72}]
}))},'R',29);
assert.ok(alternating.every(f=>f.center===alternating[0].center));
const reference = solveHands(null,pose(octave))[1].fingers.map(lengths);
const impossible = frame('R',[{f:1,m:60},{f:5,m:84}]);
assert.equal(impossible.cues.length,1);
const reversed = frame('L',[{f:1,m:60},{f:3,m:64}]);
assert.equal(reversed.cues.length,1);
const unison = solveHands(...['L','R'].map(h=>pose(frame(h,[{f:1,m:60}]))));
assert.ok(distance(unison[0].fingers[0].tip,unison[1].fingers[0].tip)>.75);

function check(hand,label) {
  assert.equal(hand.fingers.length,5);
  hand.fingers.forEach((digit,i)=>{
    const {mcp,pip,dip,tip} = digit;
    const target=hand.pose.fingers[i];
    const where=label+' '+hand.pose.hand+(i+1);
    lengths(digit).forEach((n,j)=>{
      assert.ok(Math.abs(n-reference[i][j])<1e-8,'Bone length '+where);
    });
    assert.ok(tip[2]<mcp[2] && tip[1]<dip[1],'Curl direction '+where);
    if (i) {
      const prev=hand.fingers[i-1];
      assert.ok((tip[0]-prev.tip[0])*hand.side>.49,'Finger order '+where);
      assert.ok(distance(pip,prev.pip)>.6,'Knuckle separation '+where);
    }
    if (target.active) {
      assert.ok(Math.abs(target.x-tip[0])<.001,'Key alignment '+where);
      if (target.black) assert.ok(tip[2]-.16*tip[1]+.24<6.15*.58,'Black key depth '+where);
    }
  });
}

let samples=0;
for (const piece of Object.values(byId)) {
  const parts=['L','R'].map(h=>poseFrames(piece,h,29));
  const sample=(t,still)=>solveHands(...parts.map(frames=>poseAt(frames,t,1.6,still)));
  for (const f of parts.flat()) {
    const label=piece.id+' @ '+f.start;
    const before=sample(f.start-.0002,false);
    const onset=sample(f.start,false);
    onset.forEach((hand,j)=>hand?.fingers.forEach(({tip},i)=>{
      assert.ok(distance(before[j].fingers[i].tip,tip)<.02,'Jump at '+label);
    }));
    for (const fraction of [0,.5,.8,.92]) {
      const t=f.start+(f.end-f.start)*fraction;
      const hands=sample(t,fraction===0);
      for (const hand of hands) if (hand) check(hand,label);
      if (hands[0] && hands[1]) {
        assert.ok(distance(hands[0].fingers[0].tip,hands[1].fingers[0].tip)>.60,'Thumb spacing '+label);
      }
      samples++;
    }
  }
}
console.log('Validated '+samples+' hand poses across '+Object.keys(byId).length+' pieces.');
