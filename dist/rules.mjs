// Coordinates count clockwise starting at red's entrance. The home run
// branches off on step 51 and the four finishing triangles are step 56.
export const colors = ['Red','Green','Yellow','Blue'];
export const mascots = ['Foxy','Panda','Leo','Pip'];
export const rotate = ([x,y], n) => {
  for(let i=0;i<n;i++) [x,y]=[14-y,x];
  return [x,y];
};
const arm = [[6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6]];
export const track = [0,1,2,3].flatMap(p=>arm.map(xy=>rotate(xy,p)));
export const safe = i => i%13===0 || i%13===8;
export const square = (p,step) => (p*13+step)%52;
export function coords(p,step,i=0) {
  if (step === -1) return rotate([1.26+i%2*2.48,10.26+(i>>1)*2.48],p);
  if (step > 50) return rotate([7,64-step],p);
  return track[square(p,step)];
}
export function newMatch(seats) {
  return {seats, pieces:seats.map(()=>[-1,-1,-1,-1]),turn:seats.findIndex(s=>s.type==='human'),
    sixes:0, dice:0, winner:-1, rolls:0};
}
export const goalCount = (g,p) => g.pieces[p].filter(s=>s===56).length;
export function occupants(g,location,except=-1) {
  const list=[];
  g.pieces.forEach((team,p)=>{
    if(p===except || g.seats[p].type==='off')return;
    team.forEach((v,i)=>{if(v>=0&&v<=50&&square(p,v)===location) list.push([p,i]);});
  });
  return list;
}
export function legal(g) {
  const {turn:p,dice:d}=g;
  if (!d || g.sixes>=3 || g.winner>=0)return [];
  let moves=[];
  g.pieces[p].forEach((v,i)=>{
    if(v===-1 && d!==6)return;
    const to=v===-1 ? 0 : v+d;
    if(to>56)return;
    const loc=square(p,to), protectedSpace=to>50 || safe(loc);
    const targets=protectedSpace?[]:occupants(g,loc,p);
    if(targets.length>1)return;
    moves.push({i,from:v,to,hit:targets[0]||null,secure:protectedSpace});
  });
  return moves;
}
export function roll(g,d) {
  if(g.winner!==-1||g.dice)throw Error('Finish turn before rolling again');
  g.dice=d;
  g.rolls++;
  g.sixes=d===6?g.sixes+1:0;
  return legal(g);
}
export function resolve(g,move) {
  const p = g.turn;
  if(move) {
    g.pieces[p][move.i]=move.to;
    if(move.hit)g.pieces[move.hit[0]][move.hit[1]]=-1;
    if(goalCount(g,p)===4)g.winner=p;
  }
  const bonus = g.winner<0 && g.sixes<3 && (g.dice===6 || !!move?.hit || move?.to===56);
  if(!bonus && g.winner<0) {
    do {g.turn=(g.turn+1)%4;} while(g.seats[g.turn].type==='off');
    g.sixes=0;
  }
  g.dice=0;
  return bonus;
}
export function choose(g,moves,smart) {
  if(!smart)return moves[Math.floor(Math.random()*moves.length)];
  let best, highest=-Infinity;
  const p=g.turn;
  for(const m of moves) {
    let score=Math.random()*6 + m.to*.18;
    const end=square(p,m.to);
    const pair=g.pieces[p].includes(m.to) && m.to<=50;
    if(m.hit)score+=76+g.pieces[m.hit[0]][m.hit[1]]*.85;
    if(m.to===56)score+=65;
    if(m.from===-1)score+=26;
    if(m.secure||pair)score+=13;
    if(m.from>=0 && m.from<51 && safe(square(p,m.from)))score-=8;
    if(!m.secure&&!pair){
      for(let i=1;i<=6;i++)if(occupants(g,(end-i+52)%52,p).length)score-=6;
    }
    if(score>highest){highest=score;best=m;}
  }
  return best;
}
