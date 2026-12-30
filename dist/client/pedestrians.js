import {can,lasagna} from './specials.js';
// The three groups of visitors share the same artwork as the cinema.
// Coordinates are in the window's local space, times in seconds.
const facing={
  ComfyCat:0,ComfyDog:0,ComfyFerret:1,OhNo:0,peepoHug:1,pepeSmug:1,
  wcat:-1,PEEKSTINY:-1,YeeSmug:-1,nathanPEPE:1,ComfyBuddy:0,KEK:1,
  FeelsBirthdayMan:1,YEE:-1,nathanYee:-1,LUPUS:1,pepoComfy:1
};
const far=-11.77,near=-12.09,road=-12.21;
const red='red_open',blue='blue_open',gold='yellow_open';
const wave=x=>Math.sin(Math.PI*x);
const smooth=x=>x*x*(3-2*x);

export function addPedestrians(T,city,redraw){
  const guests=[];
  // Stops are [arrival time, x, z, elevation, facing while stopped].
  function guest(name,prop,height,offset,stops){
    guests.push({name,prop,height,offset,stops,seed:guests.length*1.763});
  }
  function converse(name,prop,h,x,y,z,dir,drift=.22){
    const beat=3.6+guests.length%4*.63;
    guest(name,prop,h,guests.length*2.84,[
      [0,x,z,y,dir],[beat,x,z,y,dir],[beat+.78,x+drift*dir,z,y,dir],
      [beat*2,x+drift*dir,z,y,dir],[beat*2+.78,x,z,y,dir]
    ]);
  }
  // The pair pause at shop windows and turn to one another before moving on.
  function pair(a,b,p,q,left,right,y,z,duration,offset){
    for(const i of [0,1]){
      const dir=i?-1:1,x=left+i*1.23,r=right-(1-i)*1.23,s=z-i*.16;
      const wait=2.85+i*.065,t=wait+duration;
      guest(i?b:a,i?q:p,i?.84:.96,offset,[
        [0,x,s,y,dir],[wait,x,s,y,dir],[t,r,s,y,dir],
        [t+4.3-i*.07,r,s,y,dir],[t+4.3+duration,x,s,y,dir]
      ]);
    }
  }
  // At the side street the companions wait for the cab to pass. The one
  // nearest the shop leads on the way back. Both use the marked crossing.
  for(const i of [0,1]){
    const z=-15.82-i*.07,grade=-12.204+.374*smooth((-z-14.78)/2.17);
    const left=-6.57-i*1.16,right=.18-i*1.16;
    const out=4.12+i*.82,back=11.34+(1-i)*.82;
    guest(i?'ComfyDog':'pepeSmug',i?'soda':blue,i?.84:.96,0,[
      [0,left,z,far,1],[out-.8-i*.82,left,z,far,1],[out,-5.86,z,far,1],
      [out+.54,-5.15,z,grade,1],[out+2.79,-2.30,z,grade,1],
      [out+3.34,-1.37,z,far,1],[out+4.16-i*.64,right,z,far,-1],
      [back-1.01+i*.77,right,z,far,-1],[back,-1.37,z,far,-1],
      [back+.54,-2.30,z,grade,-1],[back+2.68,-5.15,z,grade,-1],
      [back+3.16,-5.86,z,far,-1],[16,left,z,far,1]
    ]);
  }
  pair('YeeSmug','ComfyFerret','ticket',red,1.66,9.03,far,-16.17,8.15,12);
  converse('ComfyBuddy',gold,.97,-18.77,far,-15.51,1);
  converse('YEE','soda',.88,-17.18,far,-15.48,-1);
  converse('OhNo','popcorn',.86,-11.25,far,-16.23,-1,.28);
  converse('nathanPEPE',blue,.91,11.49,far,-15.5,1);
  converse('wcat','ticket',.91,13.03,far,-15.29,-1);
  converse('PEEKSTINY','soda',.86,1.45,far,-15.31,-1,.20);

  // On each green light one group heads towards the cinema and the
  // other away. The traffic signal clears both lanes at t % 32 = 24..32.
  function crossing(side,name,friend,canopy){
    const x=8.4*side,back=-15.36,front=-7.98;
    for(const i of [0,1]){
      const u=x-.51+i*1.02,home=x-5.56+i*1.33;
      const b=x+(side>0?-5.13:3.83)+i*1.3;
      const wait=i?1.15:0,dir=i?-1:1;
      guest(i?friend:name,i?'soda':canopy,i?.81:.97,side>0?32:0,[
        [0,u,back,far,dir],[1,u,back,far,dir],
        [7.5,home,back,far,dir],[15.6,home,back,far,dir],
        [22,u,back,far,dir],[24.04+wait,u,back,far,dir],
        [24.65+wait,u,-14.64,road,dir],[29.9+wait,u,-8.37,road,dir],
        [30.56+wait,u,front,near,dir],[32,u,front,near,dir],
        [38,b,front,near,dir],[47,b,front,near,dir],
        [54,u,front,near,dir],[56.04+wait,u,front,near,dir],
        [56.67+wait,u,-8.37,road,dir],[61.9+wait,u,-14.64,road,dir],
        [62.56+wait,u,back,far,dir],[64,u,back,far,dir]
      ]);
    }
  }
  crossing(-1,'peepoHug','nathanYee',red);
  crossing(1,'FeelsBirthdayMan','KEK',gold);

  pair('ComfyCat','YEE',gold,'ticket',-9.42,-.58,near,-6.77,9.15,2.1);
  pair('pepoComfy','LUPUS','popcorn',blue,.73,9.06,near,-6.54,8.68,10);
  guest('wcat',blue,.91,1,[
    [0,-10.79,-7.49,near,1],[6.8,-10.79,-2.17,near,1],
    [10,-10.79,-2.17,near,1],[17,-10.79,-7.49,near,1],[18,-10.79,-7.49,near,1]
  ]);
  // A trip to the corner counter. Each guest leaves with their order.
  for(const [name,prop,z,home,offset] of [['ComfyBuddy','diet',-7.36,5.52,1],['CHEERSTINY','slice',-5.85,7.63,8]]){
    guest(name,prop,.91,offset,[
      [0,home,z,near,1],[4.5,10.38,z,near,1],[6.6,10.38,z,near,-1],
      [11.1,home,z,near,-1],[15.5,home,z,near,1]
    ]);
  }
  // Neighbours watching the street from the two roof terraces.
  converse('KEK','soda',.93,-19.46,-4.44,-17.51,1);
  converse('pepoComfy',red,.89,-17.97,-4.44,-17.58,-1);
  converse('wcat','popcorn',.84,-16.52,-4.44,-17.33,-1);
  converse('ComfyDog','soda',.95,10.79,-4.92,-16.72,1);
  converse('YeeSmug',gold,.88,12.41,-4.92,-16.91,-1);
  converse('peepoHug','popcorn',.85,13.93,-4.92,-16.66,-1);

  // One texture upload, also used for the soft contact shadows. Leave
  // enough room between cells for mipmaps at the back of the apartment.
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d'),atlas={};
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const names=[...new Set(guests.flatMap(g=>[g.name,g.prop]))];
  const cell=(x,y,w,h)=>({l:x/1024,b:1-(y+h)/1024,r:(x+w)/1024,t:1-y/1024,ratio:w/h});
  const radial=c.createRadialGradient(100,100,0,100,100,80);
  radial.addColorStop(0,'rgba(8,3,18,.92)');
  radial.addColorStop(.54,'rgba(8,3,18,.52)');
  radial.addColorStop(1,'rgba(8,3,18,0)');
  c.fillStyle=radial;c.fillRect(20,20,160,160);
  const shade=cell(20,20,160,160);
  const loader=new T.ImageLoader();
  let pending=names.length;
  function loaded(){
    if(--pending===0){map.needsUpdate=true;redraw();}
  }
  names.forEach((name,i)=>{
    const cx=100+(i+1)%5*204,cy=85+Math.floor((i+1)/5)*170;
    if(name==='diet'||name==='slice'){
      const w=name==='diet'?82:164,h=name==='diet'?148:110;
      const x=cx-w/2,y=cy-h/2;
      (name==='diet'?can:lasagna)(c,x,y,w,h);atlas[name]=cell(x,y,w,h);loaded();return;
    }
    loader.load(new URL('./hoppers/'+name+'.png',import.meta.url).href,img=>{
      const w=img.width,h=img.height;
      const x=cx-w/2,y=cy-h/2;
      c.drawImage(img,x,y);
      atlas[name]=cell(x,y,w,h);loaded();
    },undefined,loaded);
  });

  // Each vertex holds a world anchor and an offset in camera space.
  // Shadow quads have zero offset so they follow the pavement instead.
  const geo=new T.BufferGeometry(),count=guests.length*3;
  function attribute(name,n){
    const data=new T.BufferAttribute(new Float32Array(count*4*n),n);
    data.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,data);
    return data.array;
  }
  const pos=attribute('position',3),uv=attribute('uv',2),corner=attribute('corner',2);
  const idx=[];
  for(let i=0;i<count*4;i+=4)idx.push(i,i+1,i+2,i,i+2,i+3);
  geo.setIndex(idx);
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.015,toneMapped:false});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 corner;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
      mvPosition.xy+=corner;
      gl_Position=projectionMatrix*mvPosition;
    `);
  };
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Evening pedestrians';mesh.frustumCulled=false;mesh.visible=false;
  mesh.renderOrder=1;city.add(mesh);
  let vertices=0;
  function quad(tex,x,y,z,w,h,tilt,flip,onFloor=false){
    const c=Math.cos(tilt),s=Math.sin(tilt);
    for(let i=0;i<4;i++,vertices++){
      const right=i===1||i===2,top=i>=2;
      const dx=(right?.5:-.5)*w,dy=(top?1:0)*h;
      const j=vertices*3,k=vertices*2;
      pos[j]=x+(onFloor?dx:0);pos[j+1]=y;pos[j+2]=z+(onFloor?h*.5-dy:0);
      corner[k]=onFloor?0:c*dx-s*dy;
      corner[k+1]=onFloor?0:s*dx+c*dy;
      uv[k]=right!==flip?tex.r:tex.l;uv[k+1]=top?tex.t:tex.b;
    }
  }

  function walk(g,seconds){
    const p=g.stops,t=(seconds+g.offset)%p[p.length-1][0];
    g.order=g.prop==='diet'||g.prop==='slice'?smooth(Math.max(0,Math.min(1,(t-5.5)*3,(15.4-t)*3))):1;
    let i=1;
    while(t>p[i][0])i++;
    const a=p[i-1],b=p[i],duration=b[0]-a[0],age=t-a[0];
    const moving=b[1]!==a[1]||b[2]!==a[2];
    const hops=Math.max(1,Math.round(duration/.75));
    const step=age/duration*hops,phase=step%1;
    // Each hop lands before the next one starts. Idling guests only
    // bounce occasionally, on their own rhythm.
    const air=moving?Math.min(1,phase/.71):Math.min(1,(seconds+g.seed)%5.41/.49);
    const k=(Math.floor(step)+smooth(air))/hops;
    g.x=a[1]+(b[1]-a[1])*k;g.z=a[2]+(b[2]-a[2])*k;
    g.y=a[3]+(b[3]-a[3])*k+.023;
    g.dir=Math.sign(b[1]-a[1])||a[4];
    g.lift=wave(air)*(moving?.258:.146);
    g.tilt=-g.dir*g.lift*.27+.018*Math.sin(seconds*2.45+g.seed);
    g.squash=moving&&phase>.71?1-.074*wave((phase-.71)/.29):1;
  }
  return seconds=>{
    if(pending)return;
    vertices=0;
    for(const g of guests){
      walk(g,seconds);
      const radius=(1-.84*g.lift)*g.height;
      quad(shade,g.x,g.y,g.z,1.55*radius,.71*radius,0,false,true);
    }
    guests.sort((a,b)=>a.z-b.z);
    for(const g of guests){
      const {x,z,dir,height:h,lift,tilt,squash,name,prop}=g;
      const head=atlas[name],item=atlas[prop],y=g.y+h*lift;
      if(!head)continue;
      const w=h*head.ratio*(2-squash);
      quad(head,x,y,z,w,h*squash,tilt,facing[name]===-dir);
      if(!item||!g.order)continue;
      const open=prop.endsWith('_open'),sip=prop==='soda'||prop==='diet'?Math.max(0,Math.sin(seconds*1.2+g.seed))**12:0;
      const size=h*g.order*(open?1.43:prop==='popcorn'?.53:prop==='ticket'?.26:prop==='slice'?.38:.48);
      const dx=dir*(open?.16*h:w*(.46-.21*sip)),dy=h*(open?.57*squash:prop==='ticket'?.18:.04+.15*sip);
      quad(item,x+dx-tilt*dy,y+dy+tilt*dx,z,size*item.ratio,size,tilt+dir*(.38*sip+(prop==='ticket'?.19:0)),false);
    }
    geo.setDrawRange(0,vertices*1.5);
    for(const attr of Object.values(geo.attributes))attr.needsUpdate=true;
    mesh.visible=true;
  };
}
