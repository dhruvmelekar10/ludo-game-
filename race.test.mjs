import {strict as assert} from 'node:assert';
import {ladders,snakes,links,cell,routeAt,newRace,pathFor,finishRaceMove,raceRoll,racePawns} from './dist/race.mjs';
import {drawBoard,camera} from './dist/board.mjs';
import {jungleBoard} from './dist/jungle.mjs';
const seats=['human','off','bot','off'].map(type=>({type}));
assert.equal(new Set(Array.from({length:100},(_,i)=>cell(i+1).join())).size,100);
for(let i=2;i<=100;i++){
  const [a,b]=cell(i),[x,y]=cell(i-1);
  assert.equal(Math.abs(a-x)+Math.abs(b-y),1.5);
}
for(const n of Object.keys(links).map(Number)){
  const to=links[n];
  assert(to>=1&&to<=100);
  assert.equal(links[to],undefined);
  assert.deepEqual(routeAt(n,0),cell(n));
  assert.deepEqual(routeAt(n,1),cell(to));
  assert.equal(to>n,!!ladders[n]);
  assert.equal(to<n,!!snakes[n]);
  const g=newRace(seats);
  g.squares[0]=n-1;
  assert.equal(raceRoll(g,1).to,to);
  assert(!finishRaceMove(g));
  assert.equal(g.squares[0],to);
  assert.equal(g.turn,2);
}
const single=newRace(seats);
assert.equal(racePawns(single).length,2);
assert.equal(raceRoll(single,6).land,7);
assert(finishRaceMove(single));assert.equal(single.turn,0);
single.squares[0]=98;
assert(raceRoll(single,4).skip);finishRaceMove(single);assert.equal(single.squares[0],98);
assert.equal(single.turn,2);
single.squares[2]=96;raceRoll(single,4);finishRaceMove(single);assert.equal(single.winner,2);
assert.throws(()=>raceRoll(single,1));
for(const overhead of [true,false]){
  const labels=[];
  const ctx=new Proxy({fillText:n=>labels.push(n),createLinearGradient:()=>({addColorStop(){}})},{
    get:(obj,k)=>k in obj?obj[k]:(...args)=>assert(!args.some(a=>typeof a==='number'&&!Number.isFinite(a)))
  });
  drawBoard({getContext:()=>ctx},camera(overhead),78,jungleBoard);
  assert.deepEqual(labels,Array.from({length:100},(_,i)=>i+1));
}
let seed=17,rolls=0,climbs=0,slides=0;
for(let n=2;n<=4;n++){
  for(let trial=0;trial<250;trial++){
    const g=newRace(Array.from({length:4},(_,i)=>({type:i===0?'human':i<n?'bot':'off'})));
    while(g.winner<0){
      const p=g.turn;
      const d=1+Math.floor(6*((seed=seed*16807%2147483647)/2147483647));
      const move=raceRoll(g,d);
      assert.deepEqual(pathFor(JSON.parse(JSON.stringify(g))),move);
      if(move.to>move.land)climbs++;
      if(move.to<move.land)slides++;
      finishRaceMove(g);
      assert.equal(g.squares[p],move.skip?move.from:move.to);
      assert(g.turn<n);assert(g.rolls<3000);
      rolls++;
    }
    assert.equal(g.squares[g.winner],100);
  }
}
console.log('Snakes & Ladders passed 750 matches, '+rolls+' rolls, '+climbs+' ladders, '+slides+' snakes, saved rolls and both camera views.');
