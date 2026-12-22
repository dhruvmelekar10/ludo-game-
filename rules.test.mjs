import {strict as assert} from 'node:assert';
import {roll,resolve,legal,newMatch,choose,track,coords,square,goalCount,safe} from './dist/rules.mjs';
import {drawDie} from './dist/models.mjs';

const match=(count=4)=>newMatch(Array.from({length:4},(_,i)=>({name:'Seat'+i,type:i===0?'human':i<count?'bot':'off'})));
assert.equal(new Set(track.map(a=>a.join(','))).size,52);
for(let p=0;p<4;p++) {
  for(let i=1;i<=56;i++) {
    const [a,b]=coords(p,i-1),[u,v]=coords(p,i);
    assert(Math.max(Math.abs(a-u),Math.abs(b-v))===1);
  }
}
{
  let g=match();
  assert.equal(roll(g,3).length,0);
  resolve(g,null);assert.equal(g.turn,1);
  let m=roll(g,6);assert.equal(m.length,4);
  assert.equal(resolve(g,m[1]),true);assert.equal(g.pieces[1][1],0);
  m=roll(g,6);assert.equal(resolve(g,m[1]),true);
  assert.equal(roll(g,6).length,0);resolve(g,null);
  assert.equal(g.turn,2);assert.equal(g.sixes,0);assert.equal(g.pieces[1][1],6);
}
for(let p=0;p<4;p++){
  let g=match(),other=(p+1)%4;g.turn=p;g.pieces[p][0]=0;g.pieces[other][0]=41;
  assert.equal(square(p,2),square(other,41));
  const move=roll(g,2)[0];assert.deepEqual(move.hit,[other,0]);
  assert(resolve(g,move));assert.equal(g.turn,p);assert.equal(g.pieces[other][0],-1);
  g.pieces[other][0]=42;g.pieces[other][1]=42;
  assert.equal(roll(g,1).length,0);
  g.dice=0;g.pieces[other][0]=47;g.pieces[other][1]=47;
  assert.equal(roll(g,6)[0].hit,null);
  g.pieces[p]=[56,56,56,55];g.dice=2;assert.equal(legal(g).length,0);
  g.dice=1;resolve(g,legal(g)[0]);assert.equal(g.winner,p);
}
// Verify the front-facing value by counting the rendered pips within the face.
for(let n=1;n<=6;n++){
  let pixels;
  const fake={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),putImageData:img=>pixels=img.data})};
  drawDie(fake,n);
  const points=new Set();
  for(let y=72;y<=181;y++)for(let x=42;x<=150;x++){
    let j=224*y+x;
    if(pixels[j*4+1]<110&&pixels[j*4+3]===255)points.add(j);
  }
  let count=0;
  while(points.size){
    const search=[points.values().next().value];count++;
    while(search.length){
      let i=search.pop();if(!points.delete(i))continue;
      search.push(i+224,i-224,i+1,i-1);
    }
  }
  assert.equal(count,n,'die face '+n);
}
let seed=59393;
const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const originalRandom=Math.random; Math.random=random;
let turns=0,captures=0,total=0;
for(let players=2;players<=4;players++){
  for(let trial=0;trial<250;trial++){
    let g=match(players);
    while(g.winner===-1){
      const team=g.turn;assert(g.turn>=0&&g.turn<players);
      const moves=roll(g,1+Math.floor(random()*6));
      assert.deepEqual(legal(JSON.parse(JSON.stringify(g))),moves);
      const m=moves.length?choose(g,moves,trial%2):null;
      if(m){
        assert(m.to>=0&&m.to<=56);
        if(m.from===-1)assert(m.to===0&&g.dice===6);
        else assert.equal(m.to-m.from,g.dice);
        if(m.hit){assert(!safe(square(team,m.to)));captures++;}
      }
      const bonus=resolve(g,m);
      if(bonus)assert.equal(g.turn,team);
      if(m?.hit)assert.equal(g.pieces[m.hit[0]][m.hit[1]],-1);
      assert(g.rolls<3500);turns++;
    }
    assert.equal(goalCount(g,g.winner),4);total++;
  }
}
Math.random=originalRandom;
console.log('Passed die faces, track, sixes, capture, safety, exact finish, reloads and '+total+' simulated 2–4 player games with '+turns+' rolls and '+captures+' captures.');
