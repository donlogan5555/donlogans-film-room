import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './aud/meshopt_decoder.module.js';

// Room dimensions and seat positions remain in the original model's metres.
// Only the centre line is translated, leaving the screen facing positive Z.
const centre=8.75, unit=1/Math.sqrt(5400), rear=160*unit;
const left=3.475,right=15.15,eyeHeight=1.78;
const asset=name=>new URL('./aud/'+name,import.meta.url).href;
const clamp=x=>Math.min(1,Math.max(0,x));

function circulation(rows){
  const seats=[],banks=[],blocks=[],waypoints=[],point=(u,z)=>({x:u-centre,z});
  // The front bank is flat. C through I each have two aisle steps. Keep
  // the walking surface continuous where a row joins either staircase.
  function height(x,z){
    const u=x+centre;
    if(u<2.95&&z<9.39){
      return (24-8*clamp((z-5.7)/.4)-8*clamp((z-7.2)/.4))*unit;
    }
    const stair=24+40*clamp((z-4.325)/1.4)+96*clamp((z-5.55)/8.4);
    let tier=24+40*clamp((z-4.88)/.45);
    for(let step=0;step<6;step++)tier+=16*clamp((z-6.44-step*1.4)/.32);
    const distance=Math.min(Math.abs(u-left),Math.abs(u-right));
    const blend=clamp((distance-.29)/.25);
    return (stair+(tier-stair)*blend)*unit;
  }
  for(const {row,v,floor_zpx_world,seat_u,seat_u_by_block} of rows){
    const walk=v-.5;
    for(const bank of Object.values(seat_u_by_block)){
      if(!bank.length)continue;
      // Leave the gap in front of each bank open as a lateral walkway.
      banks.push([bank[0]-.31,bank[bank.length-1]+.31,v-.25,v+.302,floor_zpx_world*unit+.845]);
    }
    for(const [index,u] of seat_u.entries()){
      const near=Math.abs(u-left)<Math.abs(u-right)?left:right;
      seats.push({...point(u,v),y:floor_zpx_world*unit+1.135,row,number:index+1,
        aisle:point(near,walk),foot:point(u,walk)});
    }
  }
  // The short riser separating rows B and C has a carpeted lip.
  // Keep the floor route in the aisles, but allow jumps across the lip.
  banks.push([4,14.612,4.85,5.132,.91],[15.68,17.5,4.85,5.132,.91]);
  blocks.push(
    [0,2.95,8.94,9.348],           // low undercroft beneath F
    [2.87,2.98,4.45,9.348],        // rail between the two levels
    [0,.73,8.28,9.04],             // fixture at the end of the return
    [1.23,3.31,.45,1.32],[15,16.59,.45,1.51]
  );
  // Use the highest part of the velvet backs as a continuous landing
  // surface per bank. The aisle slopes must not change a row's height.
  function top(x,z,r=.225){
    const u=x+centre;
    for(const [a,b,c,d,y] of banks){
      if(z<c-r||z>d+r||u<a-r||u>b+r)continue;
      const dx=Math.max(0,a-u,u-b),dz=Math.max(0,c-z,z-d);
      if(dx*dx+dz*dz<=r*r)return y;
    }
    return null;
  }
  function clear(x,z,r=.22,feet=-Infinity){
    const u=x+centre;
    if(!(u>.193+r&&u<17.34-r&&z>.82+r&&z<17.3-r))return false;
    for(const [a,b,c,d] of blocks){
      if(z<c-r||z>d+r||u<a-r||u>b+r)continue;
      const dx=Math.max(0,a-u,u-b),dz=Math.max(0,c-z,z-d);
      if(dx*dx+dz*dz<=r*r)return false;
    }
    const seat=top(x,z,r);
    return seat===null||feet>=seat-.001;
  }
  const stops=[16.1,14.95,...rows.slice(1).reverse().map(r=>r.v-.5),3.96,2.4,1.98];
  for(const z of stops)waypoints.push(point(left,z));
  for(const z of stops.reverse())waypoints.push(point(right,z));
  waypoints.push(point(1.48,3.96),point(1.48,8.05));
  return {seats,waypoints,clear,height,top};
}

// The original auditorium's albedo, light, specular and emission sheets
// encode square roots of linear values. The two atlas UV sets were identical
// at every vertex, so one normalized UV stream now feeds all four samplers.
async function atlases(T){
  const loader=new T.TextureLoader();
  const compact=(globalThis.navigator?.deviceMemory||8)<=4||
    globalThis.matchMedia?.('(pointer:coarse)').matches;
  const output=Array.from({length:4},()=>({}));
  const jobs=output.flatMap((group,index)=>['base','light','gloss','emit'].map(type=>async()=>{
    const texture=await loader.loadAsync(asset(index+'-'+type+'.webp'));
    // The sixteen sheets together use 160 MiB uncompressed at full size.
    // Keep a 40 MiB copy for small devices sharing the gallery's GPU.
    if(compact){
      const tile=document.createElement('canvas');
      tile.width=texture.image.width/2;tile.height=texture.image.height/2;
      const ctx=tile.getContext('2d',{alpha:false});
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(texture.image,0,0,tile.width,tile.height);
      texture.image=tile;
    }
    texture.flipY=false;
    texture.colorSpace=T.NoColorSpace;
    texture.generateMipmaps=false;
    texture.minFilter=T.LinearFilter;
    group[type+'Map']={value:texture};
  }));
  // Bound the number of simultaneous image decodes, especially on phones.
  await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()()}));
  return output;
}
const vertexShader=`
  varying vec2 chart;
  varying vec3 local;
  void main(){
    chart=uv;
    local=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const fragmentShader=`
  uniform sampler2D baseMap,lightMap,glossMap,emitMap;
  uniform float dim;
  uniform vec3 fabric;
  varying vec2 chart;
  varying vec3 local;
  vec3 unpackLight(sampler2D t){
    vec3 v=texture2D(t,chart).rgb;
    return v*v;
  }
  void main(){
    vec3 p=local;
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float top=max(0.,n.y);
    float angle=.55+.45*max(0.,dot(n,vec3(.34,.82,.45)));
    vec3 dye=unpackLight(baseMap);
    vec3 light=4.*unpackLight(lightMap);
    vec3 shine=4.*unpackLight(glossMap);
    vec3 glow=16.*unpackLight(emitMap);
    vec3 color=dye*(light+.17+vec3(.17,.115,.09)*angle);
    float lane=min(abs(p.x-3.475),abs(p.x-15.15));
    #if defined(VELVET) || defined(CARPET)
      float anchor=p.x<3.5?.8:p.x>15.1?16.1:4.5;
      float dx=abs(mod(p.x-anchor+.4,.8)-.4);
      float rowZ=p.z<4.4?2.9:5.9+1.4*round((p.z-5.9)/1.4);
    #endif
    #ifdef VELVET
      float crest=1.-smoothstep(.12,.298,dx);
      float floorY=(p.z<4.4?24.:64.+16.*round((p.z-5.9)/1.4))/sqrt(5400.);
      float h=p.y-floorY;
      float rim=smoothstep(.63,.856,h);
      float amount=dot(color,vec3(.53,.37,.10));
      // Give the nap a grazing highlight, following each curved shoulder.
      // The baked light still supplies the shadows across the upholstery.
      float grazing=1.-abs(dot(n,normalize(cameraPosition+vec3(8.75,0.,0.)-p)));
      float edge=grazing*grazing*(.2+.8*rim);
      float lit=.78+.22*cos((p.z-1.41)*2.1666);
      color=fabric*(amount*(.4+.35*top)+.017+.078*rim+.028*crest);
      color*=(.62+.38*crest)*(.64+.36*smoothstep(.36,.64,h));
      color+=(fabric+vec3(.35,.23,.14))*lit*(.074*edge+.037*rim*top);
      // Piping already modeled around the arched inset on each seat back.
      float welt=smoothstep(.2903,.2923,p.z-rowZ)*smoothstep(.51,.54,h);
      color+=welt*(fabric+vec3(.21,.13,.07))*.16;
      shine*=.46;
    #endif
    #ifdef CARPET
      color=(vec3(.122,.067,.052)+fabric*.021)*(vec3(.31,.24,.21)+light*.68)*angle;
      // Contact shadows directly under chair banks. Leave the open return clear.
      if(lane>.52&&(p.x>2.95||p.z<4.4||p.z>9.4)){
        vec2 foot=vec2(dx,p.z-rowZ);
        color*=1.-.67*exp(-dot(foot,foot)*9.)*top;
      }
    #endif
    #ifdef CURTAIN
      // Amber footlights graze the real folds of the stage drapery.
      float pleat=smoothstep(.086,.206,p.z);
      float wash=exp(-.86*abs(p.y-.64))+.7*exp(-1.24*abs(6.43-p.y));
      color*=.49+.9*pleat;
      color+=vec3(.32,.054,.012)*wash*(.14+.86*pleat);
    #endif
    #ifdef CLOTH
      color*=vec3(.55,1.17,.73)*angle;
    #endif
    #ifdef SCONCE
      glow=vec3(4.,2.,.72);
    #endif
    if(p.x<.12&&p.y>2.65){
      vec2 at=p.z<3.42?vec2(1.2,5.307):p.z<7.87?vec2(5.65,5.402):
        p.z<11.9?vec2(10.1,5.797):vec2(13.7,5.988);
      vec2 d=p.zy-at;
      color+=vec3(.75,.196,.017)*exp(-dot(d,d)*1.89)*(.16+.84*abs(n.x));
    }
    if(lane<.61&&p.z>=4.5&&p.z<14.29){
      bool first=p.z<5.9;
      float pitch=first?.35:.7;
      float tread=(p.z-(first?4.5:5.9))/pitch;
      float level=(first?34.+10.*floor(tread):72.+8.*floor(tread))/sqrt(5400.);
      float dist=abs(p.y-level);
      float edge=fract(tread)*pitch;
      float pool=exp(-9.*dist-5.*edge-15.*abs(lane-.37)*abs(lane-.37));
      color+=vec3(.15,.055,.012)*pool;
      // Pair the small aisle lamps with two fine woven runner borders.
      float stripe=abs(lane-.393);
      float border=1.-smoothstep(.006,.013,min(stripe,abs(stripe-.042)));
      color+=vec3(.17,.081,.027)*border*top*(1.-smoothstep(.012,.03,dist));
      if(dist<.019&&edge<.038&&lane<.42)
        glow+=vec3(1.75,.69,.144)*(.035+smoothstep(.25,.356,lane));
    }
    float spill=exp(-.29*p.z)*max(0.,-n.z+.34*n.y);
    vec3 reflected=(color+.7*shine)*mix(1.,.143,dim);
    reflected+=dim*vec3(.021,.039,.065)*spill;
    vec3 rgb=reflected+glow*mix(.89,.27,dim);
    gl_FragColor=vec4(rgb/(1.+.58*rgb),1.);
    #include <colorspace_fragment>
  }
`;

function restoreBakes(T,room,maps,controls){
  // The original is a cutaway. Remove the corridor and its seasonal layers,
  // retaining the room architecture, house lights, seating and curtains.
  for(const name of ['RoomCamera','Tree','Glass','Screen','DoorL','DoorR']){
    room.getObjectByName(name)?.removeFromParent();
  }
  const materials=new Map();
  room.traverse(m=>{
    if(!m.isMesh)return;
    const drape=m.parent?.name==='CurtainL'||m.parent?.name==='CurtainR';
    const name=drape?m.material.name.replace('-solid','-curtain'):m.material.name;
    const [,atlas,finish]=name.split('-');
    if(['pine','corridor','ornaments','bulbs','221a0424685a6742'].includes(finish)){
      m.visible=false;return;
    }
    if(!materials.has(name)){
      const defines=finish==='solid'?{}:{[finish.toUpperCase()]:1};
      const material=new T.ShaderMaterial({name,defines,side:T.DoubleSide,toneMapped:false,
        uniforms:{...maps[atlas],...controls},vertexShader,fragmentShader});
      materials.set(name,material);
    }
    m.material=materials.get(name);
  });
}

// Extend the last tier beyond the original cutaway edge. This cross aisle
// gives a standing visitor enough headroom to enter either stair flight.
function enclosure(T,scene,door,rows){
  const ceiling=6.86,pi=Math.PI;
  const groups=new Map(),house=[];
  function material(color,map=null,minimum=.13){
    const m=new T.MeshBasicMaterial({color,map,toneMapped:false});
    if(minimum<1)house.push({m,color:m.color.clone(),minimum});
    return m;
  }
  function canvas(width,height,draw){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;draw(c.getContext('2d'),width,height);
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return tex;
  }
  function panel(m,w,h,x,y,z,yaw=0,pitch=0){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m);
    mesh.position.set(x,y,z);mesh.rotation.set(pitch,yaw,0);
    scene.add(mesh);return mesh;
  }
  function box(m,x,y,z,w,h,d){
    if(!groups.has(m))groups.set(m,[]);
    groups.get(m).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
  }
  const trim=material(0xaf7849),dark=material(0x181215),black=material(0x070709);
  const glass=material(0x343339),opal=material(0xffdfb3,null,.26);
  const bronze=material(0x603a29),brass=material(0xe0a968,null,.18);
  // All the raised banks use the same cast tag, 29.6 cm aft of the
  // seat origin. Row B has accessibility signs in place of these tags.
  // Pack the engraved faces into one small sheet and one indexed mesh.
  function seatTags(){
    const tags=[],xyz=[],uv=[],indices=[];
    for(const row of rows){
      if(row.row==='B')continue;
      row.seat_u.forEach((u,i)=>tags.push({x:u-centre,y:row.floor_zpx_world*unit+.497,
        z:row.v+.297,label:row.row+(i+1)}));
    }
    const cols=12,lines=Math.ceil(tags.length/cols);
    const sheet=canvas(112*cols,56*lines,(ctx,w,h)=>{
      ctx.fillStyle='#44261c';ctx.fillRect(0,0,w,h);
      const gold=ctx.createLinearGradient(0,2,0,54);
      gold.addColorStop(0,'#f1c581');gold.addColorStop(.45,'#bd8650');gold.addColorStop(1,'#805132');
      ctx.font='bold 29px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
      for(let i=0;i<tags.length;i++){
        const {x,y,z,label}=tags[i],l=i%cols*112,t=Math.floor(i/cols)*56;
        ctx.save();ctx.translate(l,t);
        ctx.fillStyle=gold;ctx.fillRect(3,3,106,50);
        ctx.fillStyle='#331b16';ctx.fillRect(8,9,96,38);
        ctx.fillStyle='#ffdb98';ctx.fillText(label,56,29,76);
        for(const x of [15,97])ctx.fillRect(x-1,26,3,3);
        ctx.restore();
        for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
          xyz.push(x+(a-.5)*.118,y+(b-.5)*.055,z);
          uv.push((l+2+108*a)/w,1-(t+54-52*b)/h);
        }
        const j=i*4;indices.push(j,j+1,j+2,j,j+2,j+3);
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
    const plates=new T.Mesh(g,material(0xffffff,sheet,.16));
    plates.name='Seat numbers';scene.add(plates);
  }
  seatTags();
  const lamps=[[1.2,5.31],[5.65,5.4],[10.1,5.8],[13.7,5.99],[16.36,5.85]];
  // Ribbed acoustic lining with warm pools opposite the original fixtures.
  function wall(back){
    return material(0xffffff,canvas(1536,576,(ctx,w,h)=>{
      const grad=ctx.createLinearGradient(0,0,0,h);
      for(const [stop,col] of [[0,'#25161a'],[.17,'#653431'],[.55,'#35191d'],[1,'#210e13']]){
        grad.addColorStop(stop,col);
      }
      ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='lighter';
      for(const [along,y] of back?[[1.33,5.4],[6.54,5.4],[12.84,5.4],[16.08,5.4]]:lamps){
        const x=along/17.5*w;
        ctx.save();ctx.translate(x,h*(1-y/ceiling));ctx.scale(.79,1.4);
        const pool=ctx.createRadialGradient(0,0,0,0,0,139);
        pool.addColorStop(0,'#dc9043');pool.addColorStop(.4,'#6d3817');pool.addColorStop(1,'#000000');
        ctx.fillStyle=pool;ctx.fillRect(-142,-142,284,284);ctx.restore();
      }
      ctx.globalCompositeOperation='source-over';
      for(let i=0;i<246;i++){
        const x=i*w/246;
        ctx.fillStyle='rgba(0,0,0,.38)';ctx.fillRect(x,0,1.4,h);
        for(let j=0;j<21;j++)ctx.fillRect(x+2,29*j-7*(i%4),1,19);
        ctx.fillStyle='rgba(243,190,156,.08)';ctx.fillRect(x+4.9,0,.7,h);
      }
      const rails=back?[0,17.5]:[0,5.2,6.6,8,9.4,10.8,12.2,13.6,17.5];
      for(let j=1;j<rails.length;j++){
        const x=rails[j-1]/17.5*w,dx=(rails[j]-rails[j-1])/17.5*w;
        const top=back?3.701:(j===1?136:176+(j-2)*16)*unit;
        const y=h*(1-top/ceiling);
        ctx.fillStyle='#32141a';ctx.fillRect(x,y,dx+1,h);
        ctx.fillStyle='#783d2d';ctx.fillRect(x,y,dx+1,2);
        ctx.fillStyle='#170f11';ctx.fillRect(x,y+2,dx+1,3);
      }
    }));
  }
  const west=wall(false),back=wall(true);
  panel(west,17.5,ceiling,8.778,ceiling/2,8.735,-pi/2);
  panel(back,17.58,ceiling,0,ceiling/2,17.45,pi);
  panel(black,17.58,ceiling,0,ceiling/2,-.125);
  panel(black,17.5,ceiling,-8.797,ceiling/2,8.735,pi/2);
  panel(back,2.61,ceiling,-8.747,ceiling/2,16.16,pi/2);
  for(const [z,y] of lamps){
    box(dark,8.69,y,z,.16,1.01,.19);
    box(trim,8.592,y,z,.061,.938,.126);
    box(opal,8.55,y,z,.037,.84,.09);
    for(const s of [-1,1]){
      box(bronze,8.67,y,z+s*.119,.136,.69,.054);
      box(brass,8.595,y,z+s*.119,.018,.667,.019);
      box(trim,8.581,y+s*.439,z,.116,.054,.194);
    }
  }
  for(const x of [-7.33,-4.09,2.21,7.415]){
    box(dark,x,5.4,17.385,.195,1.04,.146);
    box(trim,x,5.4,17.29,.113,.957,.06);
    box(opal,x,5.4,17.251,.074,.862,.03);
  }
  const floor=material(0xffffff,canvas(1536,256,(ctx,w,h)=>{
    const shadow=ctx.createLinearGradient(0,0,0,h);
    for(const [y,color] of [[0,'#4b332c'],[.35,'#54332e'],[.79,'#5f4031'],[1,'#281b1b']]){
      shadow.addColorStop(y,color);
    }
    ctx.fillStyle=shadow;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#a36d42';
    for(const y of [22,27,223,228])ctx.fillRect(0,y,w,1.5);
    for(let i=0;i<w;i+=3)for(let j=0;j<h;j+=3){
      ctx.fillStyle=(i+j)%2?'#ffffff0a':'#08040819';ctx.fillRect(i,j,1.8,1.8);
    }
  }));
  panel(floor,17.58,2.57,0,rear,16.165,0,-pi/2);
  box(trim,0,rear+.004,14.895,17.5,.013,.038);
  box(dark,0,rear+.06,17.393,17.5,.12,.13);
  // Close the low service void below row F, out of the walking area.
  box(dark,-7.28,.765,9.35,2.96,1.54,.12);
  box(black,door.x,rear+1.325,door.z-.016,1.712,2.655,.019);
  box(black,0,ceiling+.053,8.71,17.68,.12,17.62);
  // A single painted soffit behind the existing beams. Bake the light
  // falloff around the twelve downlights here instead of adding lights.
  const coffers=canvas(960,960,(ctx,w,h)=>{
    const cell=w/12;
    ctx.fillStyle='#110d13';ctx.fillRect(0,0,w,h);
    const tile=ctx.createRadialGradient(40,40,2,40,40,50);
    tile.addColorStop(0,'#261b22');tile.addColorStop(.67,'#19121a');tile.addColorStop(1,'#09080d');
    for(let i=0;i<12;i++)for(let j=0;j<12;j++){
      ctx.save();ctx.translate(i*cell,j*cell);
      ctx.fillStyle=tile;ctx.fillRect(0,0,cell,cell);
      ctx.strokeStyle='#422c23';ctx.lineWidth=1.2;ctx.strokeRect(7,7,cell-14,cell-14);
      ctx.strokeStyle='#0e090e';ctx.lineWidth=2;ctx.strokeRect(10,10,cell-20,cell-20);
      ctx.restore();
    }
    ctx.globalCompositeOperation='lighter';
    for(const s of [-1,1])for(let k=0;k<6;k++){
      const x=w*(.5+s*5.81/17.4),y=h*(1-(1.38+k*2.9)/17.4);
      const halo=ctx.createRadialGradient(x,y,0,x,y,73);
      halo.addColorStop(0,'#e59141');halo.addColorStop(.31,'#5b2910');halo.addColorStop(1,'#000000');
      ctx.fillStyle=halo;ctx.fillRect(x-73,y-73,146,146);
    }
  });
  panel(material(0xffffff,coffers),17.4,17.4,0,ceiling-.015,8.73,0,pi/2);
  for(let i=0;i<=12;i++){
    box(dark,-8.7+1.45*i,ceiling-.069,8.7,.102,.16,17.5);
    box(dark,0,ceiling-.064,.03+i*1.45,17.55,.15,.102);
  }
  for(const s of [-1,1]){
    box(dark,s*8.25,6.698,8.72,.31,.172,17.48);
    box(trim,s*8.114,6.612,8.72,.046,.032,17.48);
    box(opal,s*8.21,6.609,8.72,.032,.021,17.48);
    for(let k=0;k<6;k++){
      const z=1.41+k*2.9;
      box(trim,s*5.81,6.674,z,.26,.074,.26);
      box(opal,s*5.81,6.632,z,.177,.015,.177);
    }
  }
  // The proscenium follows the offset projection axis. Keep the inner
  // brass fillets almost flush so the front corner seats see the full film.
  const axis=.65;
  box(dark,axis,6.532,.135,13.73,.185,.312);
  box(bronze,axis,6.517,.3,13.69,.124,.027);
  box(trim,axis,6.468,.322,13.68,.024,.028);
  box(brass,axis,6.577,.322,13.68,.015,.028);
  for(const y of [1.079,6.405]){
    box(trim,axis,y,.005,9.266,.025,.028);
  }
  for(const s of [-1,1]){
    box(trim,axis+s*4.62,3.742,.005,.026,5.31,.028);
    for(let i=0;i<3;i++){
      const x=axis+s*(6.66+i*.109);
      box(bronze,x,3.493,.081,.11,5.9,.19);
      box(trim,x,3.493,.19,.046,5.89,.043);
      box(brass,x-s*.017,3.493,.215,.012,5.89,.01);
      // Stepped capitals and a short run of inlaid glass over the pleats.
      box(trim,x,6.391-i*.078,.225,.123,.098+i*.156,.083);
      box(bronze,axis+s*(5.57+i*.29),6.397,.223,.255,.059,.059);
    }
  }
  // Projection booth glazing and lens, centred on the original screen.
  box(black,.65,5.22,17.38,4.52,1.26,.16);
  box(trim,.65,5.22,17.284,4.34,1.075,.048);
  for(let i=-1;i<=1;i++){
    box(dark,.65+1.433*i,5.22,17.225,1.422,1.046,.094);
    box(glass,.65+1.433*i,5.22,17.17,1.32,.922,.024);
  }
  box(dark,.65,5.22,17.123,.64,.54,.117);
  box(black,.65,5.22,17.045,.43,.42,.052);
  const lens=new T.Mesh(new T.CircleGeometry(.12,32),material(0xc6d7dc,null,1));
  lens.position.set(.65,5.22,17.011);lens.rotation.y=pi;scene.add(lens);
  const sign=material(0xffffff,null,.56);
  box(trim,door.x+1.565,rear+1.725,17.38,.665,.888,.128);
  panel(sign,.618,.843,door.x+1.565,rear+1.725,17.312,pi);

  const geo=new T.BoxGeometry(1,1,1);
  for(const [m,transforms] of groups){
    const mesh=new T.InstancedMesh(geo,m,transforms.length);
    transforms.forEach((transform,i)=>mesh.setMatrixAt(i,transform));
    scene.add(mesh);
  }
  let current;
  function setRoom(number){
    if(number===current)return;
    current=number;
    sign.map?.dispose();
    sign.map=canvas(384,524,(ctx,w,h)=>{
      ctx.fillStyle=['#261117','#112427','#261624'][number-1]||'#261117';
      ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#b18756';ctx.lineWidth=3;ctx.strokeRect(13,13,w-26,h-26);
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#ffdb9c';ctx.font='bold 40px Arial';
      ctx.fillText('S C R E E N',w/2,111);
      ctx.fillRect(130,170,w-260,4);
      ctx.font='203px Georgia, serif';
      ctx.fillText(String(number).padStart(2,'0'),w/2,320);
    });
    sign.needsUpdate=true;
  }
  function setDim(t){
    for(const {m,color,minimum} of house)m.color.copy(color).multiplyScalar(1-t*(1-minimum));
  }
  return {setDim,setRoom};
}

export async function createAuditorium(T){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [model,layout,maps]=await Promise.all([
    loader.loadAsync(asset('aud.glb')),
    fetch(asset('seats.json')).then(r=>{
      if(!r.ok)throw Error('Unable to load auditorium seating');
      return r.json();
    }),
    atlases(T)
  ]);
  const scene=new T.Scene();
  scene.name='Screening room';
  scene.background=new T.Color(0x09060b);
  const room=model.scene.getObjectByName('audRoot');
  room.position.set(-centre,0,0);
  const controls={dim:{value:0},fabric:{value:new T.Color()}};
  restoreBakes(T,room,maps,controls);scene.add(room);
  const door={x:left-centre,y:rear,z:17.45,yaw:Math.PI,width:1.7,height:2.65};
  const walls=enclosure(T,scene,door,layout.rows);
  const skylight=new T.HemisphereLight(0xffe6d4,0x948477,1.34);
  const key=new T.PointLight(0xffcb8c,7.5,4.8);
  key.position.set(door.x,rear+2.84,door.z-1.58);
  scene.add(skylight,key);
  const [a,b]=layout.screen.u,[low,high]=layout.screen.zpx_world;
  const screen=new T.Mesh(new T.PlaneGeometry(b-a,(high-low)*unit),new T.MeshBasicMaterial({color:0xc8c1ac}));
  screen.position.set((a+b)/2-centre,(high+low)*unit/2,.01);
  screen.name='Screen';
  scene.add(screen);
  const palette=[0xf44640,0x4ab1ac,0xc05688];
  function setRoom(n){
    n=Math.max(1,Math.floor(n)||1);
    controls.fabric.value.setHex(palette[(n-1)%palette.length]);
    walls.setRoom(n);
  }
  function setDim(amount){
    const t=clamp(amount);
    controls.dim.value=t;
    skylight.intensity=1.34-t*1.11;
    key.intensity=7.5-6*t;
    walls.setDim(t);
  }
  setRoom(1);
  scene.updateMatrixWorld(true);
  return {scene,screen,door,eyeHeight,setRoom,setDim,...circulation(layout.rows)};
}
