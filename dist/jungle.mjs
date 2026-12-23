import {cell,routeAt,ladders,snakes} from './race.mjs';

// The race uses Ludo's raised frame and perspective camera.
export function jungleBoard({cam,scale,ctx,box,disk,poly,ramp,grad}){
  const {at}=cam;
  const cream=['#fffdf4','#fff5d9','#ffecb6'],mint=['#b9ffec','#92efd8','#66ddc9'];
  const start=['#9ce7ff','#54b7ff','#2784fd'],finish=['#fffcbc','#ffe353','#ffb219'];
  box(7,7,15.19,.46,.04,['#167788','#36aea6','#288f99']);
  for(let n=1;n<=100;n++){
    const [x,y]=cell(n);
    const light=(Math.round((x-.25)/1.5)+Math.floor((n-1)/10))%2===0;
    const palette=n===1?start:n===100?finish:light?cream:mint;
    const base=n===100?'#c7800d':n===1?'#385cd7':light?'#d49e52':'#149f9d';
    box(x,y,1.49,.134,.09,base);
    box(x,y,1.48,.13,.14,palette[2]);
    box(x,y,1.461,.132,.197,palette,'#ffffffb8',.026);
  }
  function segment(a,b,width,col){
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);
    ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();
  }
  function circle(x,y,r,fill,edge,width=.016){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=fill;ctx.fill();
    if(edge){ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke();}
  }
  ctx.lineCap='round';
  function ladder(n){
    const a=routeAt(n,0),b=routeAt(n,1);
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    const xy=(f,side)=>at(a[0]+dx*f-dy/len*side,a[1]+dy*f+dx/len*side,.27).slice(0,2);
    const wood=(a,b,w)=>{
      const shift=(p,d)=>[p[0],p[1]+d];
      segment(shift(a,.061),shift(b,.061),w+.044,'#69341951');
      segment(a,b,w+.034,'#84350d');
      segment(a,b,w,'#db6a16');
      segment(shift(a,-.021),shift(b,-.021),w*.69,'#ffb331');
      segment(shift(a,-.039),shift(b,-.039),w*.24,'#fff2a0');
    };
    const steps=Math.max(4,Math.round(len/.54));
    for(let i=0;i<steps;i++){
      const f=(i+.5)/steps;
      wood(xy(f,-.28),xy(f,.28),.096);
    }
    for(const side of [-.29,.29]){
      wood(xy(0,side),xy(1,side),.147);
      for(const f of [.025,.975]){
        const [x,y]=xy(f,side);
        circle(x,y,.046,'#873317');circle(x-.01,y-.013,.023,'#fff397');
      }
    }
  }
  Object.keys(ladders).map(Number).forEach(ladder);
  const palettes=[
    ['#7bd51b','#13822a','#ecff75','#40ad35'],
    ['#9450fd','#5f23a8','#f7a4ff','#6433c1'],
    ['#13bcee','#1a56be','#8bffff','#0076cf'],
    ['#ff585b','#be103f','#ffb884','#da1c59'],
    ['#38ca51','#0c763a','#d7ff55','#0f9e34'],
    ['#ff8618','#bd3e1b','#ffe552','#ea4322'],
    ['#e856ca','#911993','#ffb5f9','#b62097']
  ];
  function snake(n,id){
    const [body,dark,light,spots]=palettes[id];
    const knots=Array.from({length:140},(_,i)=>{
      const t=i/139,[x,y]=routeAt(n,t);
      const [u,v,k]=at(x,y,.31);
      return [u,v,(.197-.182*t**3.3)*k];
    });
    for(let layer=0;layer<4;layer++){
      for(let j=knots.length-1;j>=0;j--){
        const [x,y,r]=knots[j];
        if(layer===0)circle(x+.035,y+.077,r+.027,'#51433245');
        if(layer===1)circle(x,y,r+.016,dark);
        if(layer===2)circle(x-.009,y-.031,r*.91,body);
        if(layer===3)circle(x-.051,y-.081,r*.39,light+'3b');
      }
    }
    const dots=Math.ceil(Math.hypot(knots[0][0]-knots.at(-1)[0],knots[0][1]-knots.at(-1)[1])/.37);
    for(let j=1;j<dots;j++){
      const [x,y,r]=knots[Math.round(j*139/dots)];
      circle(x+.01,y,r*.46,spots);
      circle(x-.045,y-.058,r*.25,light);
    }
    const [x,y]=cell(n),[u,v,k]=at(x,y,.34);
    ctx.save();ctx.translate(u+.17,v+.14);ctx.scale(k*.94,k*.94);
    ctx.rotate(id%2?.20:-.22);
    segment([0,.23],[.02,.43],.056,'#e22050');
    segment([.02,.43],[-.046,.51],.049,'#e22050');
    segment([.02,.43],[.094,.50],.049,'#e22050');
    const head=(x,y,w,h,col,border)=>{
      ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*Math.PI);ctx.fillStyle=col;ctx.fill();
      if(border){ctx.lineWidth=.033;ctx.strokeStyle=border;ctx.stroke();}
    };
    head(.016,.055,.434,.34,'#433b393b');
    head(0,0,.421,.34,ramp([0,-.355],[0,.355],[light,body,body,dark]),dark);
    head(0,.142,.332,.168,'#fff1ac');
    for(const sign of [-1,1]){
      circle(.19*sign,-.112,.154,'#fffee9',dark,.021);
      circle(.168*sign,-.09,.104,'#301e46');
      circle(.168*sign-.03,-.128,.037,'white');
      circle(.078*sign,.09,.023,'#935124');
      head(.302*sign,.072,.055,.033,'#ff8f78');
    }
    ctx.beginPath();ctx.moveTo(-.107,.183);ctx.quadraticCurveTo(0,.28,.107,.183);
    ctx.lineWidth=.026;ctx.strokeStyle='#58253c';ctx.stroke();
    ctx.restore();
  }
  Object.keys(snakes).map(Number).forEach(snake);
  const [fx,fy]=cell(100);
  poly([[-.42,-.21],[-.2,-.045],[0,-.32],[.20,-.045],[.42,-.21],[.31,.245],[-.31,.245]].map(([x,y])=>[fx+x+.08,fy+y+.23]),.033,.235,grad(fx,fy,.86,.25,['#fffbb1','#ffb506','#f37b00']),'#b7640e',.035);
  disk(fx+.08,fy+.30,.083,.26,'#ec3053','#fffaa0',.022);

  for(let n=1;n<=100;n++){
    const [x,y]=cell(n);
    const [u,v,k]=at(x-.655,y-.61,.265);
    ctx.save();ctx.translate(u,v);ctx.scale(k,k);
    const size=n===100?.425:.45;
    ctx.font='900 '+size*scale+'px Round, sans-serif';
    ctx.scale(1/scale,1/scale);ctx.textBaseline='top';ctx.textAlign='left';
    ctx.lineWidth=.073*scale;ctx.strokeStyle='#fffeddde';ctx.strokeText(n,0,0);
    ctx.fillStyle='#18334f';ctx.fillText(n,0,0);
    ctx.restore();
  }
}
