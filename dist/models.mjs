// Software 3D renderer. Revolved pawn geometry is depth-tested and shaded
// in camera space. Cache views to keep the board inexpensive on mobile.
const cache = new Map();
const ramps=[
 [[94,0,28],[169,1,34],[232,7,29],[255,35,37],[255,107,79]],
 [[0,63,47],[0,123,65],[0,187,89],[14,227,113],[112,255,157]],
 [[149,53,0],[217,105,0],[255,166,1],[255,212,10],[255,243,92]],
 [[9,16,100],[9,42,170],[7,91,236],[19,153,255],[94,221,255]]
];
const clamp=(t)=>t<0?0:t>1?1:t;
function makePawn(team,s){
  const width=160,height=266,unit=146, ox=width/2, oy=height-66;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d'), image=ctx.createImageData(width,height);
  const zbuffer=new Float32Array(width*height).fill(-10);
  const c=Math.sqrt(1-s*s), colors=ramps[team];
  function shade(i,x,y,z,occlusion) {
    const h=1/Math.sqrt(x*x+y*y+z*z);
    x*=h;y*=h;z*=h;
    // Wraparound key light, a cool fill, underside bounce, and gloss lobes.
    const dot=-.53*x-.78*y+.34*z;
    const diffuse=clamp((.51+.52*dot+.13*Math.pow(Math.max(.7*x-.4*y+.6*z,0),4))*occlusion);
    const edge=1-clamp(z);
    const shine=Math.max(0,-.425*x-.59*y+.686*z);
    const tiny=Math.max(0,-.20*x-.71*y+.676*z);
    const side=Math.max(0,.833*x-.18*y+.523*z);
    const rim=Math.pow(edge,3)*(.54-.24*y);
    let spec=Math.pow(shine,26)*.26+Math.pow(shine,125)*1.02+Math.pow(tiny,430)*.72
      +Math.pow(side,38)*.45+rim+.11*Math.pow(Math.max(0,y*.82+z*.57),18);
    spec=clamp(spec*occlusion);
    const t=3.999*diffuse,a=t|0,b=t-a;
    for(let j=0;j<3;j++){
      let col=colors[a][j]*(1-b)+colors[a+1][j]*b;
      image.data[i*4+j]=col*(1-spec)+spec*255;
    }
    image.data[i*4+3]=255;
  }
  function tri(a,b,d) {
    let minx=Math.max(0,Math.ceil(Math.min(a[0],b[0],d[0]))),maxx=Math.min(width-1,Math.max(a[0],b[0],d[0]));
    let miny=Math.max(0,Math.ceil(Math.min(a[1],b[1],d[1]))),maxy=Math.min(height-1,Math.max(a[1],b[1],d[1]));
    let ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1],det=ux*vy-uy*vx;
    if(Math.abs(det)<1e-7)return;
    for(let y=miny;y<=maxy;y++)for(let x=minx;x<=maxx;x++){
      const v=((x-a[0])*vy-(y-a[1])*vx)/det,w=((y-a[1])*ux-(x-a[0])*uy)/det,u=1-v-w;
      if(u<-.00001||v<-.00001||w<-.00001)continue;
      const i=y*width+x,z=u*a[2]+v*b[2]+w*d[2];
      if(z<zbuffer[i])continue;
      zbuffer[i]=z;
      shade(i,u*a[3]+v*b[3]+w*d[3],u*a[4]+v*b[4]+w*d[4],u*a[5]+v*b[5]+w*d[5],u*a[6]+v*b[6]+w*d[6]);
    }
  }
  // radius, height, ambient occlusion. The bulb and the base are separate solids.
  function lathe(profile){
    let prev;
    profile.forEach(([r,z,ao],i)=>{
      const last=profile[Math.max(0,i-1)], next=profile[Math.min(i+1,profile.length-1)];
      const dz=next[1]-last[1],dr=next[0]-last[0], len=Math.hypot(dr,dz),nz=-dr/len;
      const row=[];
      for(let j=0;j<=80;j++) {
        const angle=j*Math.PI/40, a=Math.sin(angle),b=Math.cos(angle),ny=dz*b/len;
        row.push([ox+unit*r*a,oy+unit*(r*b*c-z*s),r*b*s+z*c,dz*a/len,ny*c-nz*s,ny*s+nz*c,ao]);
        if(prev&&j){tri(row[j-1],row[j],prev[j]);tri(row[j-1],prev[j],prev[j-1]);}
      }
      prev=row;
    });
  }
  lathe([[0,0,.3],[.39,0,.43],[.445,.013,.57],[.47,.045,.79],[.477,.085,.95],[.475,.116,1],[.461,.15,1],[.435,.169,1],[.406,.18,.83],[.402,.187,.57],[.4,.196,.68],[.409,.21,.93],[.412,.233,1],[.391,.275,.99],[.32,.342,.95],[.268,.41,.85],[.229,.49,.76],[.202,.59,.55],[.194,.70,.43],[.21,.79,.49],[0,.84,.4]]);
  lathe(Array.from({length:43},(_,i)=>{
    let a=(i/42-.5)*Math.PI;
    return [.366*Math.cos(a),1.005+.37*Math.sin(a),Math.min(1,.59+i*.04)];
  }));
  ctx.putImageData(image,0,0);
  return {canvas,unit,ox,oy};
}
export function renderPawn(ctx,p,x,y,scale,s) {
  const key=p+':'+s;
  if(!cache.has(key))cache.set(key,makePawn(p,s));
  const {canvas,unit,ox,oy}=cache.get(key),a=scale/unit;
  ctx.drawImage(canvas,x-ox*a,y-oy*a,canvas.width*a,canvas.height*a);
}

// The die is a rounded cube, ray cast through the inverse rotation into
// object space. Its six faces have inset pips with opposite faces summing to 7.
const faces = [3,4,2,5,1,6]; // +x,-x,+y,-y,+z,-z
const rotations=[null,[0,0],[Math.PI/2,0],[0,-Math.PI/2],[0,Math.PI/2],[-Math.PI/2,0],[Math.PI,0]];
const pipPositions=[[],[0,0],[-1,-1,1,1],[-1,-1,1,1,0,0],[-1,-1,1,1,-1,1,1,-1],[-1,-1,1,1,-1,1,1,-1,0,0],[-1,-1,1,1,-1,1,1,-1,-1,0,1,0]];
const mul=(a,b)=>a.map(row=>row.map((_,i)=>row[0]*b[0][i]+row[1]*b[1][i]+row[2]*b[2][i]));
const rx=a=>[[1,0,0],[0,Math.cos(a),-Math.sin(a)],[0,Math.sin(a),Math.cos(a)]];
const ry=a=>[[Math.cos(a),0,Math.sin(a)],[0,1,0],[-Math.sin(a),0,Math.cos(a)]];
const rz=a=>[[Math.cos(a),-Math.sin(a),0],[Math.sin(a),Math.cos(a),0],[0,0,1]];
const lastPose=new WeakMap();
export function drawDie(canvas,number,t=1,initial=false) {
  const size=t===1?224:120, ctx=canvas.getContext('2d');
  if(canvas.width!==size)canvas.width=canvas.height=size;
  const img=ctx.createImageData(size,size),pixels=img.data;
  const [pitch,yaw]=rotations[number];
  const end=initial?[-.245,-.48,-.52,yaw,pitch]:[-.105,-.22,-.23,yaw,pitch];
  const start=lastPose.get(canvas)||end;
  if(t===1)lastPose.set(canvas,end);
  const spins=[0,2,1,0,0];
  const [rz0,rx0,ry0,ry1,rx1]=end.map((target,i)=>{
    const delta=target-start[i],shortest=delta-Math.round(delta/(2*Math.PI))*2*Math.PI;
    return start[i]+(shortest+spins[i]*Math.PI*2)*(1-(1-t)**1.72);
  });
  const R=mul(mul(mul(rz(rz0),rx(rx0)),ry(ry0)),mul(ry(ry1),rx(rx1)));
  const [[xx,xy,xz],[yx,yy,yz],[zx,zy,zz]]=R;
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const a=(i+.5-size/2)*3.32/size, b=(j+.5-size/2)*3.32/size;
    let u=xx*a+yx*b, v=xy*a+yy*b, w=xz*a+yz*b;
    let depth=1.74,x,y,z,nx,ny,nz,l,hit=false;
    for(let step=0;step<12;step++){
      x=u+zx*depth;y=v+zy*depth;z=w+zz*depth;
      nx=x>.775?x-.775:x<-.775?x+.775:0;
      ny=y>.775?y-.775:y<-.775?y+.775:0;
      nz=z>.775?z-.775:z<-.775?z+.775:0;
      l=Math.sqrt(nx*nx+ny*ny+nz*nz);
      if(l<.2251){hit=true;break;}
      // Intersect the supporting plane of the convex surface.
      const approach=nx*zx+ny*zy+nz*zz;
      if(approach<=0)break;
      depth-=(l-.225)*l/approach;
      if(depth< -1.68)break;
    }
    if(!hit)continue;
    nx/=l;ny/=l;nz/=l;
    const sx=nx*xx+ny*xy+nz*xz,sy=nx*yx+ny*yy+nz*yz,sz=nx*zx+ny*zy+nz*zz;
    const dot=clamp(-.42*sx-.76*sy+.51*sz);
    let brightness=clamp(.12+.77*dot+.2*sz+.34*Math.pow(clamp(-.4*sx-.52*sy+.753*sz),8));
    let r=163+105*brightness,g=160+105*brightness,bl=204+66*brightness;
    let face,px,py;
    if(Math.abs(nx)>.999){face=x>0?0:1;px=z;py=y;}
    else if(Math.abs(ny)>.999){face=y>0?2:3;px=x;py=z;}
    else if(Math.abs(nz)>.999){face=z>0?4:5;px=x;py=y;}
    if(face!==undefined){
      const n=faces[face], pips=pipPositions[n],rad=n===1?.245:n===6?.147:.169;
      for(let p=0;p<pips.length;p+=2){
        const dx=px-pips[p]*.47,dy=py-pips[p+1]*.47,dist=dx*dx+dy*dy;
        if(dist>rad*rad*1.3)continue;
        const f=Math.sqrt(dist)/rad, edge=clamp((f-.92)*9),tone=clamp(.4+dy/rad*.6+dx/rad*.19);
        const shine=clamp((f-.77)*4)*tone;
        r=r*edge+(1-edge)*((n===1?189:22)+tone*20+shine*52);
        g=g*edge+(1-edge)*(14+tone*20+shine*38);
        bl=bl*edge+(1-edge)*((n===1?25:48)+tone*27+shine*49);
        break;
      }
    }
    const k=(j*size+i)*4;pixels[k]=r;pixels[k+1]=g;pixels[k+2]=bl;pixels[k+3]=255;
  }
  ctx.putImageData(img,0,0);
}
