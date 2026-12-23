import {rotate,track,coords} from './rules.mjs';
export const paint=[
  ['#ff7663','#ff3a41','#ef1538','#be0736','#920c38','#ffb5a4'],
  ['#6df49b','#16db83','#00b464','#008c57','#076542','#bfffc4'],
  ['#ffed63','#ffce17','#ffac00','#ec8005','#c65508','#fffda5'],
  ['#70d9ff','#239fff','#1467f7','#1443d0','#1d2d99','#bff6ff']
];
// All board coordinates are in squares. The board, rims, lettering and
// legal-move hit targets share the same camera, including at narrow sizes.
export function camera(overhead=false) {
  const s=overhead?.29:.575,c=Math.sqrt(1-s*s),d=68;
  const w=17.72, top=-8.34*c*d/(d+8.34*s)-.06;
  const h=(8.19*c+1.03*s)*d/(d-8.19*s+1.03*c)-top+.10;
  function at(x,y,z=0){
    x-=7;y-=7;
    const k=d/(d-s*y-z*c);
    return [w/2+x*k,(c*y-s*z)*k-top,k];
  }
  return {at,h,w,s,c};
}
export function star(cx,cy,r,inner=.52) {
  return Array.from({length:10},(_,i)=>{
    let a=i*Math.PI/5, l=i%2?inner*r:r;
    return [cx+Math.sin(a)*l,cy-Math.cos(a)*l];
  });
}
export function roundedPolygon(ctx,points,r) {
  ctx.beginPath();
  let end=points[points.length-1], first=points[0];
  ctx.moveTo((end[0]+first[0])/2,(end[1]+first[1])/2);
  points.forEach(([x,y],i)=>{
    const [u,v]=points[(i+1)%points.length];
    if(r)ctx.arcTo(x,y,u,v,r);else ctx.lineTo(x,y);
  });
  ctx.closePath();
}
export function drawBoard(canvas,cam,scale,alternate=null) {
  let {at,w,h}=cam;
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);ctx.lineJoin='round';
  function fill(col,stroke,lw) {
    if(col){ctx.fillStyle=col;ctx.fill();}
    if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function ramp(a,b,stops) {
    if(!Array.isArray(stops))return stops;
    const g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);
    stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
    return g;
  }
  const grad=(x,y,size,z,cols,lean=.12)=>ramp(at(x-size*lean,y-size/2,z),at(x+size*lean,y+size/2,z),cols);
  function box(x,y,size,r,z,col,stroke,lw,lean) {
    let l=x-size/2,t=y-size/2,R=x+size/2,b=y+size/2;
    const to=(x,y)=>ctx.lineTo(...at(x,y,z).slice(0,2));
    const corner=(a,b,x,y)=>{let p=at(a,b,z),q=at(x,y,z);ctx.quadraticCurveTo(p[0],p[1],q[0],q[1]);};
    ctx.beginPath();
    let start=at(l+r,t,z);ctx.moveTo(start[0],start[1]);to(R-r,t);corner(R,t,R,t+r);to(R,b-r);corner(R,b,R-r,b);
    to(l+r,b);corner(l,b,l,b-r);to(l,t+r);corner(l,t,l+r,t);ctx.closePath();
    fill(grad(x,y,size,z,col,lean),stroke,lw);
  }
  function disk(x,y,r,z,col,stroke,lw) {
    const [a,b,k]=at(x,y,z);
    ctx.beginPath();ctx.ellipse(a,b,k*r,k*k*cam.c*r,0,0,2*Math.PI);
    fill(grad(x,y,r*2,z,col),stroke,lw);
  }
  function poly(points,r,z,col,stroke,lw) {
    roundedPolygon(ctx,points.map(([x,y])=>at(x,y,z)),r);
    fill(col,stroke,lw);
  }
  const metal=['#9a5113','#ffd258','#fffbad','#ffa514','#ffdf49','#fff6a4','#e28413'];
  const edge=['#262458','#5550b3','#323186','#312b79','#443892','#26205e','#16104c'];
  // Continuous, layered sides and rolled beveled edges.
  for(let i=0;i<20;i++) {
    const z=-1.02+i*.05;
    const col=i<2?'#1e154b':i===2?'#443598':i===3?metal:i<12?edge:i<16?metal:i<18?'#382057':'#ffd34a';
    box(7,7,16.18+(i<5?(i-5)*.042:0),.88,z,ramp(at(-1,7),at(15,7),col));
  }
  box(7,7,16.19,.92,-.08,['#fffab6','#ffec83','#ffbd26','#e6930b'],'#ffd049',.05);
  box(7,7,16.035,.85,-.05,['#fffdf3','#fff6c6','#ffcf4a'],'#ffef97',.045);
  box(7,7,15.86,.79,-.02,['#9e571a','#c97514','#fffaad'],'#c97913',.04);
  box(7,7,15.69,.76,.015,['#fffdf6','#fff','#e1e4fe'],'#fff',.06);
  box(7,7,15.24,.57,.023,['#a5acd8','#909aca','#b7bde4'],'#d0d2f3',.04);
  if(alternate)return alternate({cam,scale,ctx,box,disk,poly,ramp,grad});
  // The four glossy player bases with inset sockets.
  for(let p=0;p<4;p++) {
    const [x,y]=rotate([2.5,11.5],p), C=paint[p];
    box(x,y,5.99,.49,.055,C[4]);
    box(x,y,5.98,.48,.135,[C[0],C[2],C[3]],C[3],.033);
    box(x,y,5.88,.43,.19,[C[5],C[1],C[3]]);
    box(x,y,5.77,.40,.2,[C[0],C[1],C[2]],'#ffffff47',.032,.27);
    box(x,y,5.54,.37,.21,null,'#ffffff48',.029);
    ctx.save();ctx.clip();
    // Soft tone-on-tone star embossing.
    for(let n=0;n<4;n++){
      const offsets=[[0,-2.28,.245],[-.31,-2.02,.083],[.31,-2.34,.073],[0,-.48,.115],[.38,-.10,.073]];
      offsets.forEach(([a,b,r],i)=>{
        if(i>=3&&n%2===1)return;
        const [dx,dy]=rotate([7+a,7+b],n);
        poly(star(x+dx-7,y+dy-7,r),r*.09,.22,'#ffffff23');
      });
    }
    const a=at(x-3,y-3,.21),b=at(x+2,y+2,.21);
    const glow=ctx.createRadialGradient(a[0]+1,a[1]-.8,.1,a[0],a[1],5.1);
    glow.addColorStop(0,'#ffffff4b');glow.addColorStop(1,'#ffffff00');
    ctx.fillStyle=glow;ctx.fillRect(a[0]-.3,a[1]-.5,7,7);
    ctx.restore();
    for(let j=0;j<4;j++) {
      const [u,v]=coords(p,-1,j);
      disk(u,v,1.015,.18,[C[3],C[2],C[5]]);
      disk(u,v,.952,.20,[C[4],C[3],C[1]]);
      disk(u,v,.885,.205,['#dfe0fa','#fff','#fffef8'],'#ffffffde',.034);
      disk(u,v,.745,.21,['#c3c7e5','#f3f6ff','#fff'],C[5],.028);
    }
  }
  function tile(x,y,p=-1) {
    const C=paint[p]||['#ffffff','#fcfcff','#f0f1ff','#c5cae7','#969dcb','#ffffff'];
    box(x,y,.987,.118,.04,C[4]);
    box(x,y,.979,.117,.119,[C[0],C[2],C[3]]);
    box(x,y,.963,.11,.169,[C[5],C[1],C[2]],p<0?'#fafbff':'#ffffff6b',.022);
  }
  for(let i=0;i<52;i++){
    const [x,y]=track[i], p=Math.floor(i/13), C=paint[p];
    tile(x,y,i%13===0?p:-1);
    if(i%13===8 || i%13===0){
      const colored=i%13===0;
      poly(star(x,y+.045,.373),.039,.19,colored?C[3]:'#bfc3db');
      poly(star(x,y,.353),.035,.20,colored?'#fffef5':'#c3c9e6',colored?'#ffffff':'#8993bb',.037);
      if(!colored)poly(star(x,y-.005,.195),.018,.205,'#f7f8ff');
    }
  }
  for(let p=0;p<4;p++) {
    for(let i=51;i<=55;i++)tile(...coords(p,i),p);
    const arrow=[[6.68,14.04],[7,13.63],[7.32,14.04],[7.14,14.04],[7.14,14.32],[6.86,14.32],[6.86,14.04]];
    poly(arrow.map(a=>rotate(a,p)),.038,.20,paint[p][p===2?2:1]);
  }
  // Four finishing wedges meet at a raised, gold star.
  box(7,7,2.98,.14,.11,'#d4cdf4');
  for(let p=0;p<4;p++){
    const tri=[[5.53,8.47],[7,7],[8.47,8.47]].map(a=>rotate(a,p));
    poly(tri,.055,.174,ramp(at(7,7),at(...rotate([7,8.45],p)),[paint[p][3],paint[p][1],paint[p][0]]),'#fff6dd',.037);
  }
  for(let j=0;j<5;j++)poly(star(7,7,.76,.56),.09,.17+.052*j,j===0?'#722a2f80':'#df7610',j===0?'#68284460':'#ba5908',.036);
  poly(star(7,7,.76,.56),.087,.445,grad(7,7,1.35,.45,['#fffdb4','#ffc324','#ffb506']),'#fff7be',.05);
  poly(star(7,7,.55,.56),.047,.45,grad(7,7,1,.43,['#ffed48','#ffb20c']),'#ff9700',.025);
  poly(star(7,7,.33,.56),.032,.458,'#fffeb1');
}
