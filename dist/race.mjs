// The same coordinates drive both the drawing and the animated ride.
export const ladders = {2:40, 5:25, 10:29, 27:48, 42:80, 56:84, 68:93};
export const snakes = {17:3, 32:7, 44:19, 67:36, 89:51, 95:75, 99:58};
export const links = {...ladders, ...snakes};
export function cell(n) {
  const row=Math.floor((n-1)/10);
  const col=row%2 ? 9-(n-1)%10 : (n-1)%10;
  return [.25+col*1.5,13.75-row*1.5];
}
export function routeAt(from,t) {
  const [x,y]=cell(from),[u,v]=cell(links[from]);
  const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
  const bends=len>5?4:len>3.4?3:2;
  const wave=snakes[from]?Math.sin(t*bends*Math.PI)*Math.min(.42,len*.11)*Math.sin(t*Math.PI)**.55:0;
  return [x+dx*t+wave*dy/len,y+dy*t-wave*dx/len];
}
export function newRace(seats) {
  return {seats,squares:[1,1,1,1],turn:seats.findIndex(s=>s.type==='human'),
    winner:-1,dice:0,rolls:0};
}
export function pathFor(g) {
  const from=g.squares[g.turn],land=from+g.dice;
  if(land>100)return {from,skip:true};
  return {from,land,to:links[land]||land};
}
export function raceRoll(g,dice) {
  if(g.dice||g.winner>=0)throw Error('Finish the current turn first');
  g.dice=dice;g.rolls++;
  return pathFor(g);
}
export function finishRaceMove(g) {
  const {to,skip}=pathFor(g);
  if(!skip)g.squares[g.turn]=to;
  const again=!skip&&g.dice===6&&to!==100;
  if(to===100)g.winner=g.turn;
  else if(!again){
    do {g.turn=(g.turn+1)%4;} while(g.seats[g.turn].type==='off');
  }
  g.dice=0;
  return again;
}
export function racePawns(g,moving) {
  const groups=new Map();
  g.squares.forEach((n,p)=>{
    if(g.seats[p].type==='off'||moving?.p===p)return;
    if(!groups.has(n))groups.set(n,[]);
    groups.get(n).push(p);
  });
  const pieces=[];
  for(const [n,players] of groups){
    const [x,y]=cell(n), count=players.length;
    players.forEach((p,i)=>{
      const dx=count===1?.22:(count===3&&i===2?0:(i%2-.5)*.68);
      const dy=count<3?.14:i<2?-.13:.49;
      pieces.push({x:x+dx,y:y+dy,p,i:0,v:n,size:count===1?1.02:count===2?.74:.62,alt:.25});
    });
  }
  if(moving)pieces.push(moving);
  return pieces;
}
