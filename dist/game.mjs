import {ladders,cell,routeAt,newRace,raceRoll,pathFor,finishRaceMove,racePawns} from './race.mjs';
import {jungleBoard} from './jungle.mjs';
import {coords, colors, mascots, newMatch, roll, resolve, legal, choose, goalCount} from './rules.mjs';
import {drawBoard,camera,paint,star,roundedPolygon} from './board.mjs';
import {renderPawn,drawDie} from './models.mjs';

const $=s=>document.getElementById(s), ctx=$('pieces').getContext('2d');
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const defaults=()=>mascots.map((name,p)=>({name:p?name:'You',type:p?'bot':'human'}));
const keys={ludo:'ludoSkies.1',snakes:'boardParty.snakes.1'};
function read(key){
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
}
function write(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));}catch{}
}
function validSeats(seats){
  return Array.isArray(seats)&&seats.length===4&&seats.some(s=>s?.type==='human')&&
    seats.every(s=>s&&['human','bot','off'].includes(s.type)&&typeof s.name==='string')&&seats.filter(s=>s.type!=='off').length>1;
}
const stored=read('boardParty.players');
let roster=validSeats(stored)?stored:defaults();
const prefs={sound:true,fast:false,overhead:false,smart:true,...read(keys.ludo)?.prefs,...read('boardParty.options')};
const matches={};
for(const [mode,key] of Object.entries(keys)){
  const game=read(key)?.game;
  if(validSeats(game?.seats)&&game.seats[game.turn]&&game.seats[game.turn].type!=='off'&&
    (mode==='ludo'?game.pieces?.length===4:game.squares?.length===4))matches[mode]=game;
}
let mode='',race=false,g=null;
function save(){
  write('boardParty.options',prefs);
  if(g){
    matches[mode]=g;
    write(keys[mode],{game:g,prefs});
  }
}
function hasMatch(game){return game?.rolls>0&&game.winner===-1;}
function createMatch(seats){return (race?newRace:newMatch)(seats.map(a=>({...a})));}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const human=()=>g.seats[g.turn].type==='human';
const who=p=>g.seats[p].name;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
let soundCtx;
function enableAudio(){
  if(!prefs.sound)return;
  try{soundCtx ||= new AudioContext();if(soundCtx.state==='suspended')soundCtx.resume();}catch{}
}
document.addEventListener('pointerdown',enableAudio);
function chime(freq,duration=.1,delay=0,volume=.07,end=freq*1.15,type='sine'){
  if(!soundCtx || !prefs.sound || $('modal').open)return;
  const t=soundCtx.currentTime+delay,o=soundCtx.createOscillator(),v=soundCtx.createGain();
  o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
  o.type=type;
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(volume,t+.007);
  v.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(v);v.connect(soundCtx.destination);o.start(t);o.stop(t+duration+.02);
}
const melody=(notes,length=.11)=>notes.forEach((n,i)=>chime(n,.36,length*i,.088,n));
function soundButton(){
  $('sound').innerHTML=icon(prefs.sound?'volume':'silent');
  $('sound').title=prefs.sound?'Mute sound':'Enable sound';
  $('sound').setAttribute('aria-label',$('sound').title);
}
$('sound').onclick=()=>{prefs.sound=!prefs.sound;enableAudio();chime(550);soundButton();save()};
soundButton();

let cam=camera(prefs.overhead),scale,bw,bh,compact;
let phase='idle',moves=[],motion=null,burst=null,hover=null,positions=[],lastDraw=0,flourish=[];
let clock=0,lastTime=0,job=null;
const reducedDuration=ms=>reduced.matches?Math.min(ms,135):ms;
function wait(ms,animate=null){
  return new Promise(done=>job={duration:(animate?reducedDuration(ms):ms)*(prefs.fast?.54:1),start:clock,animate,done});
}
function frame(t){
  if(!$('modal').open&&!document.hidden)clock+=Math.min(75,t-lastTime);
  lastTime=t;
  let repaint=false;
  if(job){
    let progress=Math.min(1,(clock-job.start)/job.duration);
    if(job.animate){job.animate(progress);repaint=!!motion||!!burst;}
    if(progress>=1){let done=job.done;job=null;done();}
  }
  if(phase==='choose'&&clock-lastDraw>32&&!reduced.matches)repaint=true;
  if(repaint)draw();
  if(flourish.length)confettiFrame();
  requestAnimationFrame(frame);
}
function layout(){
  if(!g)return;
  const W=$('game').clientWidth,H=$('game').clientHeight;
  if(!W||!H)return;
  compact=W/H<1.19;
  $('game').classList.toggle('compact',compact);
  cam=camera(prefs.overhead);
  let rollSize,centerY,top,cardSize,dx,upper,lower;
  if(compact) {
    const head=clamp(Math.min(W,H)*.145,58,95), available=H-head;
    cardSize=Math.min(20,W/23.2,available/40);
    const gap=cardSize*6.3;
    rollSize=Math.min(34,W*.073,available*.041);
    const bottom=rollSize*3.55;
    bw=Math.min(W*.995,(available-2*gap-bottom)*cam.w/cam.h);
    bh=bw*cam.h/cam.w;
    const space=(available-2*gap-bottom-bh)/3;
    top=head+gap+space*1.62;
    centerY=H-bottom*.53-space*.70;
    dx=Math.min(W*.247,bw*.31);
    upper=-gap*.52;lower=bh+gap*.55;
  }else{
    rollSize=Math.min(42,H*.043+clamp((560-H)*.021,0,5));
    cardSize=Math.min(26,Math.max(14,H*.027),W*.0154);
    const foot=rollSize*3.62;
    bw=Math.min(W-26.4*cardSize,(H-foot-H*.032)*cam.w/cam.h);
    bh=bw*cam.h/cam.w;
    top=H*.034+Math.max(0,(H-bh-foot-H*.034)*.50);
    centerY=H-(foot*.48+Math.max(0,H-top-bh-foot)*.49);
    dx=bw/2+cardSize*5.35+Math.min((W-bw-22*cardSize)*.15,cardSize*4.3);
    upper=bh*.235;lower=bh*.737;
  }
  const px=v=>v+'px';
  Object.assign($('stage').style,{width:px(bw),height:px(bh),top:px(top)});
  Object.assign($('action').style,{top:px(centerY),height:'0px',fontSize:px(rollSize)});

  for(let p=0;p<4;p++) {
    const el=$('player'+p);
    if(!el)continue;
    const xshift=compact?0:(p===1||p===2?-.024*bw:.006*bw);
    Object.assign(el.style,{fontSize:px(cardSize),left:px(bw/2+(p<2?-1:1)*(dx+xshift)),top:px(p===1||p===2?upper:lower)});
  }
  const dpr=Math.min(3,Math.max(1.6,devicePixelRatio||1));
  scale=Math.max(48,Math.min(156,bw*dpr/cam.w));
  drawBoard($('table'),cam,Math.max(scale,78),race?jungleBoard:null);
  $('pieces').width=cam.w*scale;$('pieces').height=cam.h*scale;
  $('effects').width=W;$('effects').height=H;
  buildTargets();draw();
}
let resizeId;
window.addEventListener('resize',()=>{cancelAnimationFrame(resizeId);resizeId=requestAnimationFrame(layout)});
for(let i=0;i<51;i++){
  const dot=document.createElement('i'),size=i%6?Math.random()*2+1:Math.random()*9+7;
  if(i%6===0)dot.className='large';
  Object.assign(dot.style,{top:Math.random()*98+'%',left:Math.random()*100+'%',width:size+'px',height:size+'px',animationDelay:-Math.random()*4+'s',animationDuration:(Math.random()*3+2)+'s'});
  $('stars').appendChild(dot);
}
function renderPlayers(){
  $('players').replaceChildren();
  g.seats.forEach((seat,p)=>{
    if(seat.type==='off')return;
    const el=document.createElement('div');
    el.id='player'+p;
    el.innerHTML='<div class="avatar"></div><div class="identity"><div class="name"><span></span>'+(seat.type==='bot'?icon('robot'):'')+'</div><div class="pins"></div></div><div class="badge"></div>';
    const name=el.querySelector('.name');
    name.firstChild.textContent=seat.name;
    if(seat.name.length>5)name.style.fontSize=(seat.name.length>7?.76:.91)+'em';
    $('players').appendChild(el);
  });
  updatePlayers();
}
function updatePlayers(){
  g.seats.forEach((seat,p)=>{
    const el=$('player'+p);if(!el)return;
    const count=race?g.squares[p]:goalCount(g,p);
    const current=g.turn===p;
    el.className='player p'+p+(p>=2?' right':'')+(current?' active':'');
    const standing=race?'square '+count:count+' of 4 home';
    el.setAttribute('aria-label',colors[p]+', '+seat.name+(seat.type==='bot'?', computer':'')+', '+standing+(current?', current player':''));
    if(race)el.querySelector('.pins').innerHTML=icon('pawn')+'<span class="number">'+count+' / 100</span>';
    else
    el.querySelector('.pins').innerHTML=Array.from({length:4},(_,i)=>i<count?icon('star').replace('<svg','<svg class="home"'):icon('pawn')).join('');
    el.querySelector('.badge').textContent=g.winner>=0?'WINNER':seat.name==='You'?'YOUR TURN':seat.type==='human'?'TO PLAY':'PLAYING';
  });
}
// In a shared square, fan the pieces out into concentric rings.
function displayPieces() {
  if(race)return racePawns(g,motion);
  const groups=new Map(),list=[];
  g.pieces.forEach((pieces,p)=>{
    if(g.seats[p].type==='off')return;
    pieces.forEach((v,i)=>{
      if(motion?.p===p&&motion.i===i)return;
      let [x,y]=coords(p,v,i);
      const key=x+','+y;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push({p,i,v,x,y,size:v===-1?1.49:.91,alt:v===-1?.234:.196});
    });
  });
  for(const group of groups.values()){
    const N=group.length,done=group[0].v===56;
    group.forEach((a,j)=>{
      if(done){
        const offset=(j-(N-1)/2)*.39;
        const delta=[[offset,.065],[-.065,offset],[-offset,-.065],[.065,-offset]][a.p];
        a.x+=delta[0];a.y+=delta[1];a.size=.46;a.alt=.26;
      }else if(N>1){
        const side=Math.ceil(Math.sqrt(N)),rows=Math.ceil(N/side);
        const count=Math.min(side,N-Math.floor(j/side)*side);
        a.x+=(j%side-(count-1)/2)*.93/side;
        a.y+=(Math.floor(j/side)-(rows-1)/2)*.92/rows;
        a.size=.96/side;
      }
      list.push(a);
    });
  }
  if(motion)list.push(motion);
  return list;
}
function place(a){
  const [x,y,k]=cam.at(a.x,a.y,a.alt);
  return {x,y,k,r:k*a.size};
}
function ellipse(x,y,w,h,color,stroke,lw){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
  if(color){ctx.fillStyle=color;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}
}
function shadow(x,y,r,alpha){
  ctx.save();ctx.translate(x,y);ctx.scale(r,r*cam.c);
  const grad=ctx.createRadialGradient(0,0,0,0,0,.8);
  grad.addColorStop(0,'rgba(31,7,56,'+alpha+')');
  grad.addColorStop(.5,'rgba(38,13,61,'+alpha*.71+')');
  grad.addColorStop(1,'rgba(29,7,60,0)');
  ellipse(0,0,.81,.81,grad);ctx.restore();
}
function draw(){
  lastDraw=clock;
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,cam.w+.3,cam.h+.3);
  const pulse=reduced.matches?.5:.5+.5*Math.sin(clock/210);
  const list=displayPieces().sort((a,b)=>a===motion?1:b===motion?-1:a.y-b.y);
  positions=list;
  let movable=phase==='choose'?moves:[];
  let marks=[];
  if(hover!==null&&movable.length) {
    let m=movable.find(m=>m.i===hover);
    if(m){
      const [x,y,k]=cam.at(...coords(g.turn,m.to),.24);
      ellipse(x,y,.47*k,.38*k,'#ffef78','#ff9226',.06);
      ellipse(x,y,.32*k,.26*k,paint[g.turn][1],'white',.04);
    }
  }
  for(const a of list){
    const {x,y,r}=place(a);
    const [sx,sy]=cam.at(a.x,a.y,.22);
    const lift=Math.max(0,a.alt-.22);
    shadow(sx+r*.13+lift*.17,sy+r*.084,r,.53/(1+lift*2));
    if(lift<.12)ellipse(x,y+r*.01,r*.483,r*.47*cam.c,'#1e0a416b');
    if(race&&a.p===g.turn&&!motion){
      ellipse(x,y,r*.56,r*.56*cam.c,'#fff18988','#d87612',.089);
      ellipse(x,y,r*.56,r*.56*cam.c,null,'#fffc99',.052);
    }
    if(a.p===g.turn&&movable.some(m=>m.i===a.i)){
      const h=hover===a.i;
      const d=r*(h?.70:.608+.04*pulse);
      ctx.save();
      ctx.shadowColor='#ffcf28';ctx.shadowBlur=scale*.14;
      ellipse(x,y,d,d*cam.c,'#ffef8288','#ffb317',r*.135);
      ellipse(x,y,d,d*cam.c,null,'#ffffbc',r*.073);
      ctx.restore();
      if(!marks.some(m=>m.v===a.v&&a.v!==-1))marks.push({x,y,r,v:a.v});
      a.bob=(.07+.13*pulse+(h?.13:0))*r;
    }
  }
  for(const a of list) {
    const {x,y,r}=place(a);
    renderPawn(ctx,a.p,x,y-(a.bob||0),r,cam.s);
  }
  for(const {x,y,r} of marks){
    const top=Math.max(.265,y-(cam.s+.47)*r-.38-pulse*.18);
    const size=clamp(.245*r,.24,.34);
    roundedPolygon(ctx,[[x-size,top-.21],[x+size,top-.21],[x,top+.12]],.05);
    ctx.lineWidth=.106;ctx.strokeStyle='#773519';ctx.stroke();
    ctx.lineWidth=.056;ctx.strokeStyle='#fff9bb';ctx.stroke();
    ctx.fillStyle='#ffcf1b';ctx.fill();
  }
  if(burst) {
    let [x,y]=cam.at(burst.x,burst.y,.62);
    for(let i=0;i<13;i++){
      const a=i*2.4,t=burst.t,r=(.35+(i%4)*.12)*(1+1.25*t);
      roundedPolygon(ctx,star(x+Math.cos(a)*r,y+Math.sin(a)*r+.65*t*t,.15*(1-t)),0);
      ctx.fillStyle=i%2?'#fff481':'#ffae11';ctx.fill();
    }
  }
}
function buildTargets(){
  $('choices').replaceChildren();hover=null;
  if(phase!=='choose')return;
  const done=new Set(),list=displayPieces();
  for(const m of moves){
    if(m.from!==-1&&done.has(m.from))continue;
    done.add(m.from);
    const a=list.find(a=>a.p===g.turn&&a.i===m.i);
    const {x,y,r,k}=place(a);
    const btn=document.createElement('button');
    const description='Piece '+(m.i+1)+(m.from===-1?' · Enter the board':m.to===56?' · Finish':m.hit?' · Capture '+who(m.hit[0]):' · Move '+g.dice+' spaces');
    btn.setAttribute('aria-label',description);
    const side=Math.max(a.v===-1?1.86:1.05,Math.min(1.27,30*cam.w/bw));
    const shift=Math.min(y-.15,(cam.s*.65+.14)*r);
    Object.assign(btn.style,{left:x/cam.w*100+'%',top:(y-shift)/cam.h*100+'%',width:k*side/cam.w*100+'%',height:k*side*1.12/cam.h*100+'%'});
    btn.onpointerenter=btn.onfocus=()=>{hover=m.i;draw()};
    btn.onpointerleave=btn.onblur=()=>{hover=null;draw()};
    btn.onclick=()=>playMove(m);
    $('choices').append(btn);
  }
}
function announce(message){$('reader').textContent=message}
function ui(next,label,enabled=false){
  phase=next;
  $('prompt').textContent=label;
  $('roll').disabled=!enabled;
  $('roll').classList.toggle('waiting',!enabled);
  $('roll').setAttribute('aria-label',label+(g.dice?', rolled '+g.dice:''));
  buildTargets();draw();
}
function randomDie(){
  let x=new Uint8Array(1);
  do{crypto.getRandomValues(x);}while(x[0]>=252);
  return 1+x[0]%6;
}
function showChoice(){
  ui('choose','Pick a piece',false);
  announce('Rolled '+g.dice+'. Pick a highlighted '+colors[g.turn]+' piece.');
}
async function nextTurn(bonus=false){
  updatePlayers();moves=[];
  if(g.winner!==-1){ui('ended','Play again',true);winnerDialog();return;}
  if(g.dice){
    drawDie($('die'),g.dice);moves=race?[]:legal(g);return afterRoll();
  }
  if(human()){
    ui('idle',bonus?'Roll again':'Roll Dice',true);
    announce(who(g.turn)+', '+colors[g.turn]+'. '+(bonus?'Roll again':'Roll dice'));
  }else{
    ui('bot',who(g.turn)+"’s turn");
    await wait(270);await doRoll();
  }
}
async function doRoll(){
  if(race)raceRoll(g,randomDie());
  else moves=roll(g,randomDie());
  save();ui('rolling','Rolling…');
  const bot=!human(),cube=$('cube');
  let tick=-1;
  await wait(bot?430:710,t=>{
    if(!reduced.matches){
      const q=t<.69?t/.69:(t-.69)/.31;
      const lift=4*q*(1-q)*(t<.69?1:.205);
      cube.style.transform='translate('+Math.sin(t*Math.PI)*2.6+'em,'+(-lift*3.12)+'em) scale('+(1+lift*.46)+')';
    }
    drawDie($('die'),g.dice,t);
    if((t*6|0)!==tick){tick=t*6|0;chime(260+tick*23,.066,0,.062,90,'triangle');}
  });
  cube.style.transform='';
  chime(235,.11,0,.10,100,'triangle');
  if(g.dice===6&&(race||g.sixes<3))melody([660,880]);
  await afterRoll();
}
async function moveRacer(){
  const p=g.turn, {from,land,to,skip}=pathFor(g);
  if(skip){
    const needed=100-from;
    ui('pass','Need a '+needed);
    announce(who(p)+' rolled '+g.dice+'. Need a '+needed+' to win.');
    await wait(1050);
  }else{
    const bot=!human();
    motion=displayPieces().find(a=>a.p===p);
    ui('moving','Move '+g.dice);
    announce(who(p)+' rolled '+g.dice+', moving to '+land+'.');
    await wait(180);
    for(let n=from+1;n<=land;n++){
      const [x,y]=cell(n);
      await jump([x+.22,y+.14],1.02,bot?134:180,.64);
      chime(420+40*(n-from),.106,0,.068,610+40*(n-from));
    }
    if(land!==to){
      const up=!!ladders[land];
      ui('ride',(up?'Climb to ':'Slide to ')+to);
      announce((up?'Ladder up to ':'Snake down to ')+to);
      await wait(220);
      const length=Math.hypot(cell(land)[0]-cell(to)[0],cell(land)[1]-cell(to)[1]);
      const duration=580+length*92;
      if(!up)chime(760,duration*.001*(prefs.fast?.54:1),0,.087,112,'triangle');
      let last=-1;
      await wait(duration,t=>{
        const f=t*t*(3-2*t);
        const [x,y]=routeAt(land,f);
        const step=Math.floor(f*7);
        motion.x=x+.22;motion.y=y+.14;
        motion.alt=.25+(up?.17*Math.abs(Math.sin(7*Math.PI*f)):.08*Math.sin(Math.PI*f));
        if(up&&step!==last){chime(390*2**(step/7),.19);last=step;}
      });
      await sparkle(...cell(to));
    }
    await wait(135);
    motion=null;
  }
  const bonus=finishRaceMove(g);
  save();draw();
  if(g.winner!==-1)celebrate();
  return nextTurn(bonus);
}
async function afterRoll(){
  if(race)return moveRacer();
  if(!moves.length){
    const reason=g.sixes>=3?'Three sixes!':g.pieces[g.turn].every(v=>v===-1)?'Need a six':'No moves';
    ui('pass',reason);
    announce(who(g.turn)+' rolled '+g.dice+'. '+reason);
    await wait(human()?950:445);
    let extra=resolve(g,null);save();return nextTurn(extra);
  }
  if(human()){showChoice();return;}
  const chosen=choose(g,moves,prefs.smart);
  ui('auto',chosen.from<0?'Entering':chosen.hit?'Capturing':'Moving');
  await wait(240);await playMove(chosen);
}
function mix(a,b,t){return a+(b-a)*t}
async function jump(to,size,duration,height){
  const start={...motion};
  await wait(duration,t=>{
    const f=t*t*(3-2*t);
    motion.x=mix(start.x,to[0],f);motion.y=mix(start.y,to[1],f);
    motion.size=mix(start.size,size,f);
    motion.alt=mix(start.alt,.22,f)+(reduced.matches?0:4*height*t*(1-t));
  });
}
async function sparkle(x,y){
  burst={x,y,t:0};
  await wait(345,t=>burst.t=t);
  burst=null;
}
async function playMove(m){
  if(!['choose','auto'].includes(phase))return;
  const p=g.turn,bot=!human();
  motion=displayPieces().find(a=>a.p===p&&a.i===m.i);
  ui('moving',m.hit?'Capturing':'Moving');
  for(let j=m.from+1;j<=m.to;j++){
    const entering=j===0;
    await jump(coords(p,j),j===56?.62:.91,entering?390:bot?115:154,entering?1.55:.52);
    chime(420+40*(j-m.from),.105,0,.068,610+40*(j-m.from));
  }
  const end=coords(p,m.to);
  motion=null;
  let captured;
  if(m.hit)captured=displayPieces().find(a=>a.p===m.hit[0]&&a.i===m.hit[1]);
  const extra=resolve(g,m);save();moves=[];
  if(captured){
    motion=captured;melody([523,415,330,262],.074);$('event').textContent='Captured!';
    await jump(coords(captured.p,-1,captured.i),1.49,550,2.9);
    motion=null;$('event').textContent='';
  }else if(m.to===56){
    melody([523,659,784,1047]);$('event').textContent='Home!';
    updatePlayers();await sparkle(...end);await wait(370);$('event').textContent='';
  }else if(m.secure||m.from===-1){
    await sparkle(...end);
  }
  draw();
  if(g.winner!==-1)celebrate();
  await nextTurn(extra);
}
function rollAction(){
  if(phase==='ended'){start(g.seats);return;}
  if(phase==='idle'&&human())doRoll();
}
$('roll').onclick=rollAction;
document.addEventListener('keydown',e=>{
  if(!g||$('modal').open||e.repeat)return;
  if(e.code==='Space'&&phase==='idle'&&(!e.target.closest('button')||e.target===$('roll'))){e.preventDefault();enableAudio();rollAction();}
  if(phase==='choose'&&['1','2','3','4'].includes(e.key)){
    const m=moves.find(m=>m.i===Number(e.key)-1);if(m)playMove(m);
  }
});
function start(seats){
  job=motion=burst=null;
  $('event').textContent='';$('cube').style.transform='';
  g=createMatch(seats);save();phase='idle';moves=[];
  $('modal').close();renderPlayers();layout();drawDie($('die'),5,1,true);
  melody([392,523,659]);nextTurn();
}

const modal=$('modal'),body=$('body');
function show(title,html){
  $('title').textContent=title;body.innerHTML=html;
  if(!modal.open){chime(430,.1,0,.04,650);modal.showModal();}
  modal.scrollTop=0;
}
$('close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
$('rules').onclick=()=>{
  const rules=race?[
    '<b>Reach square 100 first.</b> Everyone starts on 1. Tap Roll Dice or press Space. Your pawn moves automatically.',
    '<b>Climb a ladder</b> when you land at its foot. Land on a snake’s head and slide down to its tail.',
    '<b>Share a square</b> with any other player. You can pass a snake or ladder without taking it.',
    '<b>Roll a six</b> for another turn after moving. You need an exact roll to win. An overshoot skips your turn.',
    '<b>New Game</b> lets you play with friends on this device or add bots.'
  ]:[
    '<b>Bring all four pieces home.</b> Race clockwise to your colored lane, then reach the center with an exact roll.',
    '<b>Roll a six</b> to bring a piece out. Tap a glowing piece to move it. You can also roll with Space.',
    '<b>Capture</b> a lone rival by landing on it. They go back to base. All stars are safe, including the four starting squares.',
    '<b>Two or more teammates</b> on a square are protected. Rivals can pass them but can only share a starred square.',
    '<b>Roll again</b> after a six, a capture or reaching home. A third consecutive six ends your turn.',
    '<b>Play together</b> with New Game. Choose between two and four players sharing this device, including bots.'
  ];
  show('How to play','<ul>'+rules.map(t=>'<li>'+icon('star')+'<span>'+t+'</span></li>').join('')+'</ul><button class="gold" id="got">Got it</button>');
  $('got').onclick=()=>modal.close();
};
$('settings').onclick=()=>{
  const options=[['sound','Sound effects'],['fast','Fast play'],['overhead','Overhead view'],['smart','Smart bots']];
  if(race)options.pop();
  show('Settings',options.map(([id,label])=>'<button class="option" role="switch" id="set-'+id+'"><span>'+label+'</span><span class="toggle"></span></button>').join('')+'<button class="gold" id="done">Done</button>');
  for(const [id] of options){
    const btn=$('set-'+id);
    const update=()=>{btn.setAttribute('aria-checked',prefs[id]);btn.lastChild.classList.toggle('on',prefs[id])};
    btn.onclick=()=>{prefs[id]=!prefs[id];update();save();if(id==='sound'){enableAudio();soundButton();}if(id==='overhead')layout();};
    update();
  }
  $('done').onclick=()=>modal.close();
};
function newDialog(){
  const seats=(g?g.seats:roster).map(a=>({...a}));
  const typed=seats.map(a=>a.type==='human'?a.name:'');
  const intro=g?'Play solo or pass the device between turns.':'Choose players for new games. Saved matches keep their current players.';
  show(g?'New game':'Players','<p>'+intro+'</p><div id="seats"></div><p class="warn" id="warn"></p><button class="gold" id="play">'+(g?'Start game':'Save players')+'</button>');
  function render(){
    $('seats').replaceChildren();
    seats.forEach((seat,p)=>{
      let row=document.createElement('div');row.className='seat p'+p;
      row.innerHTML='<div class="avatar" role="img" aria-label="'+colors[p]+'"></div><div class="who"></div><div class="choices" role="group" aria-label="'+colors[p]+' player"></div>';
      if(seat.type==='human'){
        const input=document.createElement('input');input.maxLength=9;input.autocomplete='off';input.spellcheck=false;
        input.value=typed[p];input.setAttribute('aria-label',colors[p]+' name');input.placeholder=colors[p];
        input.oninput=()=>typed[p]=input.value;
        row.children[1].append(input);
      }else row.children[1].textContent=seat.type==='bot'?mascots[p]:colors[p];
      for(let type of ['human','bot','off']){
        const button=document.createElement('button');
        button.textContent=type==='human'?'Player':type==='bot'?'Bot':'Off';
        button.setAttribute('aria-pressed',seat.type===type);
        button.onclick=()=>{
          seat.type=type;
          if(type==='human'&&!typed[p])typed[p]=seats.filter(s=>s.type==='human').length===1?'You':colors[p];
          render();
        };
        row.lastChild.append(button);
      }
      $('seats').append(row);
    });
    const err=seats.every(s=>s.type!=='human')?'Choose at least one human player.':seats.filter(s=>s.type!=='off').length<2?'Choose at least two players.':'';
    $('warn').textContent=err||(hasMatch(g)?'Starting a new game replaces this match.':'');
    $('play').disabled=!!err;$('play').style.opacity=err?.5:1;
  }
  render();
  $('play').onclick=()=>{
    seats.forEach((s,p)=>s.name=s.type==='human'?typed[p].trim()||colors[p]:mascots[p]);
    if(g)start(seats);
    else{
      roster=seats;write('boardParty.players',roster);
      refreshLobby();modal.close();
    }
  };
}
$('new').onclick=newDialog;
function celebrate(){
  melody([392,494,587,784,659,784,988,1175],.12);
  const w=$('effects').width,h=$('effects').height;
  flourish=Array.from({length:125},(_,i)=>({x:Math.random()*w,y:-Math.random()*h-.1*h,size:Math.random()*7+5,v:Math.random()*2+2,dx:Math.sin(i)*1.5,rot:Math.random()*Math.PI,i}));
  if(reduced.matches)flourish=[];
}
function confettiFrame(){
  const c=$('effects'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
  for(const a of flourish){
    a.x+=a.dx;a.y+=a.v;a.rot+=.061;
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.rot);ctx.fillStyle=paint[a.i%4][0];ctx.fillRect(-a.size/2,-3,a.size,6*Math.cos(a.rot*2));ctx.restore();
  }
  flourish=flourish.filter(a=>a.y<c.height+30);
}
function winnerDialog(){
  show('Victory!', '<div class="avatar champ p'+g.winner+'"></div><p id="win"></p><button id="again" class="gold">Play again</button><button class="textbutton" id="change">Change players</button>');
  $('win').textContent=(who(g.winner)==='You'?'You win!':who(g.winner)+' wins!')+(race?' First to square 100.':' All four '+colors[g.winner].toLowerCase()+' pieces made it home.');
  $('again').onclick=()=>start(g.seats);$('change').onclick=newDialog;
}
function refreshLobby(){
  const humans=roster.filter(s=>s.type==='human').length;
  const bots=roster.filter(s=>s.type==='bot').length;
  $('seating').innerHTML=humans+' Player'+(humans>1?'s':'')+(bots?'<span></span>'+bots+' Bot'+(bots>1?'s':''):'');
  $('lineup').setAttribute('aria-label','Change players, '+humans+' human players and '+bots+' bots');
  $('faces').replaceChildren();
  roster.forEach((s,p)=>{
    if(s.type==='off')return;
    const face=document.createElement('i');
    face.className='avatar p'+p;$('faces').prepend(face);
  });
  for(const [game,id,title] of [['ludo','openLudo','Ludo'],['snakes','openSnakes','Snakes and Ladders']]){
    const action=hasMatch(matches[game])?'Resume':'Play';
    $(id).querySelector('.launch span').textContent=action;
    $(id).setAttribute('aria-label',action+' '+title);
  }
}
function enterPage(){
  if(modal.open)modal.close();
  // A pending roll is persisted before animation starts. Cancelling the
  // animation here leaves that exact roll available when the game reopens.
  job=motion=burst=hover=null;
  moves=[];phase='lobby';flourish=[];
  $('effects').width=0;$('event').textContent='';$('cube').style.transform='';
  $('choices').replaceChildren();$('reader').textContent='';
  const route=location.hash.slice(1);
  mode=Object.hasOwn(keys,route)?route:'';
  race=mode==='snakes';
  $('game').classList.remove('compact');
  $('game').classList.toggle('lobby',!mode);
  $('game').classList.toggle('race',race);
  const gameTitle=race?'Snakes & Ladders':'Ludo';
  $('game').setAttribute('aria-label',mode?gameTitle:'Board Party');
  document.title=mode?gameTitle+' · Board Party':'Board Party · Ludo & Snakes and Ladders';
  if(!mode){g=null;refreshLobby();return;}
  g=hasMatch(matches[mode])?matches[mode]:createMatch(roster);
  $('pieces').setAttribute('aria-label','3D '+gameTitle+' board');
  renderPlayers();layout();drawDie($('die'),5,1,true);
  nextTurn();
}
$('backHome').onclick=()=>{location.hash='home';};
$('lineup').onclick=newDialog;
window.addEventListener('hashchange',enterPage);
document.fonts.load('900 22px Round').then(()=>{if(race)layout()});
enterPage();
requestAnimationFrame(frame);
