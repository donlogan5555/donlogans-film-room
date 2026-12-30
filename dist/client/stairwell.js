// Both flights share the same return landing. z increases away from the doors.
export function createStairwell(T){
  const scene=new T.Scene(), pi=Math.PI, v=(x,y,z)=>new T.Vector3(x,y,z);
  scene.background=new T.Color(0x100f12);
  scene.name='The projection stair';
  const top={x:-1.65,y:5.5,z:-5.5,yaw:0}, bottom={x:1.65,y:0,z:-5.5,yaw:0};
  const rise=2.75/16, going=.34, run=going*8, half=run-going/2, ceiling=9.45;
  function height(x,z){
    const incline=Math.min(1,Math.max(0,(run-z)/(2*run)));
    return 2.75+(x<0?1:-1)*2.75*incline;
  }
  function clear(x,z,r=.225){
    if(!(Math.abs(x)<3.06-r && z>top.z+.13+r && z<5.32-r))return false;
    const dx=Math.max(0,Math.abs(x)-.29), dz=Math.max(0,z-2.91);
    return dx*dx+dz*dz>r*r;
  }
  const waypoints=[
    [-1.65,-4.15],[-1.65,-run],[-1.65,0],[-1.65,run],[-1.56,3.65],
    [-1.05,4.1],[0,4.18],[1.05,4.1],[1.56,3.65],[1.65,run],
    [1.65,0],[1.65,-run],[1.65,-4.15]
  ].map(([x,z])=>({x,z}));

  // Static light is sampled once at construction. The metalwork and moving
  // doors also pick up view-dependent highlights from the three landing lamps.
  scene.add(new T.HemisphereLight(0xffefda,0x958a88,1.12));
  const key=new T.DirectionalLight(0xffe8bb,1.1);
  key.position.set(-2,6,4);
  scene.add(key);
  for(const [x,y,z] of [[-1.65,8.4,-3.82],[1.65,2.9,-3.82],[0,6.02,3.73]]){
    const lamp=new T.PointLight(0xffd39a,7.2,5.75,2);
    lamp.position.set(x,y,z);
    scene.add(lamp);
  }
  const fixtures=[];
  for(const side of [-1,1]){
    for(const z of [-4,-1.15,1.55,4.37]){
      fixtures.push([side*3.3,height(side,z)+2.01,z,-side,0]);
    }
  }
  const pools=fixtures.map(([x,y,z,nx])=>[x+.46*nx,y,z,2.18]);
  pools.push([0,6.05,3.95,3.8],[-1.65,8.38,-4.66,2.7],[1.65,2.88,-4.66,2.7]);
  for(const x of [-1.52,0,1.52])pools.push([x,7.16,5.05,.5]);
  function shade(x,y,z,nx,ny,nz,c,out){
    const wall=Math.min(3.3-Math.abs(x),5.5-Math.abs(z));
    const floor=height(x,z);
    // Soft contact darkening under the capping and at inside corners.
    const edge=ny>.5?Math.min(wall,z<2.8?Math.abs(x)-.12:5):Math.min(
      Math.abs(nx)>.5?5.5-Math.abs(z):3.3-Math.abs(x),Math.abs(y-floor-.97),ceiling-y);
    const ao=1-.54*Math.exp(-Math.max(0,edge)*7);
    let amber=0;
    for(const [lx,ly,lz,power] of pools){
      const a=lx-x,b=ly-y,d=lz-z;
      if(a*a+b*b+d*d>24)continue;
      const q=.13+a*a+b*b+d*d;
      amber+=power*Math.max(0,a*nx+b*ny+d*nz)/(q*Math.sqrt(q));
    }
    amber+=1.4*Math.exp(-Math.abs(ceiling-.31-y)*4.8);
    // Spill from the two amber markers recessed in each nosing.
    if(ny>.5&&Math.abs(z)<half+.33){
      const dx=Math.abs(Math.abs(x)-1.65)-1.256;
      const dz=z+half-going*Math.round((z+half)/going);
      amber+=1.18*Math.exp(-32*dx*dx-57*dz*dz);
    }
    const fill=.32+.17*ny;
    out.push(c.r*(fill+amber)*ao,c.g*(fill+.642*amber)*ao,c.b*(fill*1.17+.34*amber)*ao);
  }

  // Batch the fixed geometry by finish. The room has no per-frame work.
  const groups=new Map(), instances=new Map();
  function print(w,h,draw){
    if(typeof document==='undefined')return null;
    const sheet=document.createElement('canvas');
    sheet.width=w;sheet.height=h;
    draw(sheet.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(sheet);
    tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=4;
    return tex;
  }
  let seed=92071;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function grain(kind){
    return print(256,256,(ctx,w,h)=>{
      const img=ctx.createImageData(w,h), data=img.data;
      for(let i=0;i<w*h;i++){
        const x=i%w,y=Math.floor(i/w);
        let col=235+(random()-.5)*(kind==='linen'?45:28);
        if(kind==='oak'){
          const u=x+2*Math.sin(x*.11+Math.sin(y*pi/128));
          col-=14+14*Math.sin(u*1.3)+19*Math.cos(u*.27)+11*Math.sin(u*.51);
        }
        if(kind==='linen')col-=14*((x+y)%2);
        if(kind==='stone'&&random()<.12)col-=random()*102;
        data[4*i]=data[4*i+1]=data[4*i+2]=col;data[4*i+3]=255;
      }
      ctx.putImageData(img,0,0);
    });
  }
  function finish(name,map=null,lit=true){
    const m=new T.MeshBasicMaterial({name,map,vertexColors:true});
    groups.set(m,{pos:[],uv:[],color:[],index:[],lit});
    return m;
  }
  const plaster=finish('Mineral wash',grain('plaster'));
  const wood=finish('Walnut veneer',grain('oak'));
  const runner=finish('Wine mohair',grain('linen'));
  const stone=finish('Honed terrazzo',grain('stone'));
  // A quadrilateral described by its bottom left corner and two axes.
  function face(m,color,p,u,w,cols=1,rows=1,repeatX=1,repeatY=1){
    const batch=groups.get(m),base=batch.pos.length/3,c=new T.Color(color);
    const n=v(...u).cross(v(...w)).normalize();
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const a=i/cols,b=j/rows;
      const x=p[0]+u[0]*a+w[0]*b,y=p[1]+u[1]*a+w[1]*b,z=p[2]+u[2]*a+w[2]*b;
      batch.pos.push(x,y,z);
      batch.uv.push(a*repeatX,b*repeatY);
      if(batch.lit)shade(x,y,z,n.x,n.y,n.z,c,batch.color);
      else batch.color.push(c.r,c.g,c.b);
      if(i<cols&&j<rows){
        const h=base+j*(cols+1)+i;
        batch.index.push(h,h+1,h+cols+1,h+1,h+cols+2,h+cols+1);
      }
    }
  }
  function panel(m,color,x,y,z,width,h,yaw=0){
    const dx=width*Math.cos(yaw),dz=-width*Math.sin(yaw);
    face(m,color,[x-dx*.5,y-h*.5,z-dz*.5],[dx,0,dz],[0,h,0]);
  }
  const bronze=new T.MeshPhongMaterial({name:'Satin brass',color:0xd49b54,specular:0xffe4ae,shininess:45});
  const dark=new T.MeshPhongMaterial({name:'Patinated metal',color:0x2a2322,specular:0x9e7864,shininess:35});
  const timber=new T.MeshPhongMaterial({name:'Oiled walnut',color:0x713a21,specular:0xb57b59,shininess:24});
  const opal=new T.MeshBasicMaterial({name:'Warm opaline glass',color:0xffedc8});
  const strip=new T.MeshBasicMaterial({name:'Recessed amber light',color:0xffbc70});
  const black=new T.MeshBasicMaterial({name:'Door recess',color:0x070609});
  const cube=new T.BoxGeometry(1,1,1),tube=new T.CylinderGeometry(1,1,1,12);
  const place=new T.Object3D(),up=v(0,1,0);
  function stash(m,shape){
    if(!instances.has(shape))instances.set(shape,new Map());
    const list=instances.get(shape);
    if(!list.has(m))list.set(m,[]);
    place.updateMatrix();
    list.get(m).push(place.matrix.clone());
  }
  function box(m,x,y,z,w,h,d,tilt=0,yaw=0){
    place.position.set(x,y,z);place.scale.set(w,h,d);place.rotation.set(tilt,yaw,0);
    stash(m,cube);
  }
  function bar(m,r,x,y,z,a,b,d,shape=tube){
    const axis=v(a-x,b-y,d-z);
    place.position.set((x+a)/2,(y+b)/2,(z+d)/2);
    place.scale.set(r,axis.length(),r);
    place.quaternion.setFromUnitVectors(up,axis.normalize());
    stash(m,shape);
  }
  function along(m,x,z0,z1,above,width,h){
    const y0=height(x,z0),y1=height(x,z1);
    box(m,x,(y0+y1)*.5+above,(z0+z1)*.5,width,h,Math.hypot(z1-z0,y1-y0),Math.atan2(y0-y1,z1-z0));
  }

  // Walls and high ceiling. The central stringer follows the upper flight
  // so the view from the rail opens over the stair below.
  const green=0x567970, walnut=0x995b3c;
  face(plaster,green,[-3.3,-.35,-5.5],[6.6,0,0],[0,9.8,0],55,82,9,12);
  face(plaster,green,[3.3,2.5,5.5],[-6.6,0,0],[0,6.95,0],55,58,9,9);
  face(wood,0x61311c,[-3.3,ceiling,-5.5],[6.6,0,0],[0,0,11],24,39,11,5);
  for(let i=-36;i<=36;i++)box(dark,i*.09,ceiling-.023,0,.046,.046,11);
  const ranges=[[-5.5,-run],[-run,run],[run,5.5]];
  for(const side of [-1,1]){
    const x=side*3.3;
    face(plaster,green,[x,-.35,-side*5.5],[0,0,side*11],[0,9.8,0],92,82,14,12);
    box(dark,x-.082*side,ceiling-.395,0,.18,.16,11);
    box(strip,x-.167*side,ceiling-.34,0,.024,.017,11);
    box(bronze,x-.174*side,ceiling-.437,0,.02,.01,11);
    box(dark,0,ceiling-.395,side*5.416,6.6,.16,.18);
    box(strip,0,ceiling-.34,side*5.332,6.6,.017,.024);
    box(bronze,0,ceiling-.437,side*5.326,6.6,.01,.02);
    for(const [a,b] of ranges){
      const start=side<0?b:a,end=side<0?a:b;
      face(wood,walnut,[x-side*.042,height(x,start)-.18,start],
        [0,height(x,end)-height(x,start),end-start],[0,1.12,0],32,7,(b-a)*1.7,1);
      along(timber,x-side*.054,a,b,.958,.109,.067);
      along(bronze,x-side*.108,a,b,.947,.012,.016);
      along(dark,x-side*.056,a,b,.041,.118,.156);
    }
    for(let j=0;j<40;j++){
      const z=-5.36+j*.275;
      box(timber,x-side*.051,height(x,z)+.405,z,.025,1.05,.023);
    }
    for(const [a,b] of [[-5.5,-run],[-run,run],[run,2.91]]){
      const start=side<0?a:b,end=side<0?b:a;
      face(wood,0x7d422a,[side*.12,height(-1,start)-6,start],
        [0,height(-1,end)-height(-1,start),end-start],[0,6.1,0],32,32,(b-a)*1.7,4);
      along(dark,side*.082,a,b,.05,.14,.215);
    }
  }
  for(let j=0;j<72;j++){
    const z=-5.46+j*.115, h=height(-1,z)-height(1,z);
    box(timber,.132,2.75,z,.042,h+.1,.041);
  }
  for(const [a,b] of [[-5.5,-run],[-run,run],[run,2.91]]){
    along(timber,-.004,a,b,.122,.32,.074);
    along(bronze,-.004,a,b,.083,.33,.013);
  }
  box(timber,0,2.76,2.89,.32,.285,.055);
  face(wood,walnut,[3.3,2.7,5.451],[-6.6,0,0],[0,1,0],48,6,10,1);
  box(timber,0,3.71,5.434,6.6,.068,.14);
  box(bronze,0,3.709,5.362,6.6,.015,.015);
  box(dark,0,2.81,5.426,6.6,.12,.156);

  // Carpet has a wrapped front edge. Each riser sits on the midpoint of
  // its walking interval, keeping the smooth camera within half a rise.
  const border=0xd79052, rugWidth=2.1;
  // A five-across repeat sized to the treads. Keep the vertical folds plain.
  const carpet=finish('Claret fan jacquard',print(128,128,(ctx,w,h)=>{
    ctx.fillStyle='#923746';ctx.fillRect(0,0,w,h);
    ctx.translate(64,64);
    ctx.strokeStyle='#cf875c94';ctx.lineWidth=2.6;
    for(const side of [-1,1]){
      ctx.save();
      ctx.scale(1,side);
      ctx.beginPath();ctx.moveTo(-18,-9);ctx.lineTo(0,-27);ctx.lineTo(18,-9);
      ctx.lineTo(0,-2);ctx.closePath();ctx.stroke();
      for(const k of [-1,0,1]){
        ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(k*8,-24+Math.abs(k)*6);ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle='#e9ad73bc';ctx.fillRect(-2,-2,4,4);
    for(const x of [-46,46])ctx.fillRect(x-2,-2,4,4);
    const pixels=ctx.getImageData(0,0,w,h),p=pixels.data;
    // Keep the skyline's seeded window pattern independent of the weave.
    const start=seed;
    for(let i=0;i<w*h;i++){
      const shade=(random()-.5)*32-8*((i+(i>>7))&1);
      for(let j=0;j<3;j++)p[4*i+j]+=shade;
    }
    seed=start;
    ctx.putImageData(pixels,0,0);
  }));
  function deck(m,c,x,y,z,w,d,rows=2){
    const repeats=m===carpet?[Math.round(w/.42),Math.round(d/going)]:[w*2,d*2];
    face(m,c,[x-w/2,y,z+d/2],[w,0,0],[0,0,-d],Math.ceil(w*8),rows,...repeats);
  }
  function ribbon(x,y,z,w,d){
    deck(runner,border,x,y+.012,z,w,d,Math.max(1,Math.ceil(d*4)));
  }
  deck(stone,0x5f5653,0,2.75,4.025,6.6,2.95,18);
  deck(carpet,0xffffff,0,2.758,3.78,5.4,2.46,18);
  for(const inset of [.09,.14]){
    ribbon(0,2.75,5.01-inset,5.4-2*inset,.014);
    ribbon(0,2.75,2.55+inset,1.2+2*inset,.014);
  }
  for(const side of [-1,1]){
    const x=side*1.65,edge=side*1.71,y=height(side,-5.5),low=side<0?2.75:0;
    deck(stone,0x5f5653,edge,y,-4.025,3.18,2.95,18);
    deck(carpet,0xffffff,x,y+.008,-3.83,rugWidth,2.56,16);
    for(const s of [-1,1])for(const inset of [.09,.14]){
      ribbon(x+s*(rugWidth/2-inset),y,-3.83,.014,2.56);
      const d=s===side?2.46-inset:inset;
      ribbon(x+s*(rugWidth/2-inset),2.75,2.55+d/2,.014,d);
    }
    for(const inset of [.09,.14])ribbon(x,y,-5.11+inset,rugWidth-2*inset,.014);
    for(let i=0;i<16;i++){
      const riseY=low+(i+1)*rise,z=side*(-half+i*going);
      const dir=-side, treadZ=z+side*going/2;
      if(i!==15){
        deck(wood,0xbd7751,edge,riseY,treadZ,3.18,going);
        deck(carpet,0xffffff,x,riseY+.008,treadZ,rugWidth,going);
      }
      face(wood,0x804327,[edge-1.59*dir,riseY-rise,z],[3.18*dir,0,0],[0,rise,0],20,1,4,.25);
      face(runner,0x76212e,[x-rugWidth*.5*dir,riseY-rise,z+dir*.006],
        [rugWidth*dir,0,0],[0,rise,0],14,1,4,.35);
      for(const s of [-1,1]){
        for(const inset of [.09,.14]){
          const rx=x+s*(rugWidth/2-inset);
          if(i!==15)ribbon(rx,riseY,treadZ,.014,going);
          face(runner,border,[rx-.007*dir,riseY-rise,z+dir*.009],[.014*dir,0,0],[0,rise,0]);
        }
        box(strip,x+s*1.256,riseY-.021,z+dir*.022,.244,.016,.019);
      }
      box(dark,edge,riseY-.012,z+dir*.006,3.17,.044,.027);
      box(bronze,edge,riseY+.006,z+dir*.007,3.17,.016,.026);
    }
    // Paired wall rails, with a brass return at each end.
    for(const railX of (side<0?[-3.106]:[3.106,.258])){
      const wallX=railX<0?-3.24:railX>1?3.24:.13;
      for(const [a,b] of [[-3.01,-run],[-run,run],[run,2.9]]){
        bar(bronze,.035,railX,height(side,a)+.896,a,railX,height(side,b)+.896,b);
      }
      for(const z of [-3.01,-2.04,-.68,.68,2.04,2.9]){
        const level=height(side,z)+.896,offset=Math.abs(z)>run?0:.109;
        if(offset)bar(dark,.02,railX,level,z,railX,level-offset,z);
        bar(bronze,.026,railX,level-offset,z,wallX,level-offset,z);
      }
    }
  }
  // The open side of the upper stair overlooks the lower flight.
  for(const [a,b] of [[-5.5,-run],[-run,run],[run,2.9]]){
    for(const dy of [.285,.879,.988])along(dark,-.075,a,b,dy,.042,.038);
    along(bronze,-.075,a,b,.95,.028,.015);
    along(timber,-.075,a,b,1.037,.092,.069);
  }
  for(let j=-16;j<=33;j++){
    const z=-run+j*.17,y=height(-1,z),heavy=j%4===0||j===33;
    const width=heavy?.041:.019;
    box(dark,-.075,y+.578,z,width,.925,width);
    if(heavy)for(const dy of [.22,.837]){
      box(bronze,-.075,y+dy,z,.052,.071,.052);
    }
    // Pierced brass lozenges straddle the heavier newels.
    if(j%4===0&&j>-16)for(const s of [-1,1]){
      bar(bronze,.009,-.075,y+.389,z,-.075,y+.579,z+s*.087);
      bar(bronze,.009,-.075,y+.769,z,-.075,y+.579,z+s*.087);
    }
  }
  box(timber,-.074,3.34,2.887,.118,.99,.119);
  box(bronze,-.074,3.835,2.887,.133,.032,.133);
  box(dark,-.074,3.87,2.887,.11,.04,.11);

  // Ribbed opal sconces and the two suspended tiers over the turn.
  const glow=finish('Opal diffusion',print(128,128,ctx=>{
    const fill=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [at,alpha] of [[0,.4],[.23,.17],[.58,.052],[1,0]])fill.addColorStop(at,'rgba(255,167,83,'+alpha+')');
    ctx.fillStyle=fill;ctx.fillRect(0,0,128,128);
  }),false);
  Object.assign(glow,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  for(const [x,y,z,n] of fixtures){
    panel(glow,0xffffff,x+n*.208,y,z,1.12,1.94,n*pi/2);
    box(dark,x+n*.042,y,z,.09,.99,.185);
    box(bronze,x+n*.092,y,z,.019,.892,.128);
    for(let k=-1;k<=1;k++){
      const len=k===0?.776:.616;
      bar(opal,.035,x+n*.153,y-len/2,z+k*.073,x+n*.153,y+len/2,z+k*.073);
      for(const dy of [-1,1]){
        const end=y+dy*len/2;
        bar(bronze,.041,x+n*.153,end,z+k*.073,x+n*.153,end+dy*.042,z+k*.073);
      }
    }
  }
  const disc=new T.CylinderGeometry(1,1,1,64);
  function pendant(m,r,y,h){
    bar(m,r,0,y-h/2,3.825,0,y+h/2,3.825,disc);
  }
  pendant(dark,.32,ceiling-.06,.12);
  pendant(bronze,.25,ceiling-.13,.044);
  pendant(bronze,.027,8.075,2.55);
  for(const [r,y] of [[.775,6.942],[.587,6.705]]){
    pendant(opal,r,y,.19);
    for(const s of [-1,1])pendant(bronze,r+.028,y+s*.1,.031);
    pendant(dark,r+.036,y+.128,.038);
    for(let i=0;i<5;i++){
      const a=2*pi*i/5;
      bar(bronze,.012,0,8.34,3.825,r*Math.cos(a),y+.07,3.825+r*Math.sin(a));
    }
  }
  pendant(opal,.495,6.598,.037);

  // Sign lettering lives on the enamel itself so it remains legible when
  // the user switches off the heads-up display.
  function enamel(title,arrow=0){
    const letters=title==='EXIT'?'E X I T':'F I L M   R O O M';
    return finish(title,print(1024,192,(ctx,w,h)=>{
      const exit=title==='EXIT';
      ctx.fillStyle=exit?'#11443c':'#201d1a';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#ce9e61';ctx.lineWidth=3;ctx.strokeRect(10,10,w-20,h-20);
      ctx.fillStyle=exit?'#eaffed':'#fff0c7';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=exit?'bold 106px Arial':'bold 77px Arial';
      ctx.shadowBlur=14;ctx.shadowColor=exit?'#7edfb7':'#e09658';
      ctx.fillText(letters,w*.5-arrow*60,h*.525,arrow?710:825);
      if(arrow){
        ctx.translate(w*.5+arrow*396,h*.5);ctx.scale(arrow,1);
        ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=12;
        ctx.beginPath();ctx.moveTo(-57,0);ctx.lineTo(51,0);
        ctx.moveTo(7,-43);ctx.lineTo(51,0);ctx.lineTo(7,43);ctx.stroke();
      }else for(const x of [72,952]){
        ctx.save();ctx.translate(x,96);ctx.rotate(pi*.25);ctx.fillRect(-9,-9,18,18);ctx.restore();
      }
    }),false);
  }
  function plaque(m,x,y,z,w,h,front){
    box(dark,x,y,z,w+.08,h+.08,.113);
    box(bronze,x,y,z+.062*front,w+.034,h+.034,.019);
    panel(m,0xffffff,x,y,z+.075*front,w,h,front<0?pi:0);
  }
  for(const door of [top,bottom]){
    const {x,y,z}=door,dir=Math.sign(x),title=y?'FILM ROOM':'EXIT';
    box(black,x,y+1.325,z+.008,1.715,2.66,.012);
    for(const s of [-1,1]){
      const sX=x+s*1.29;
      face(wood,walnut,[sX-.318,y,z+.043],[.636,0,0],[0,.947,0],6,6,1.6,1);
      box(timber,sX,y+.953,z+.05,.636,.055,.11);
      box(bronze,sX,y+.944,z+.108,.636,.013,.009);
      for(const off of [1.45,1.502]){
        box(bronze,x+s*off,y+1.97,z+.037,.012,3.94,.014);
      }
    }
    plaque(enamel(title),x,y+3.1,z+.073,1.89,.36,1);
    // Stepped sunrise over the portal, repeated on the auditorium side.
    for(let j=-6;j<=6;j++){
      const a=j*pi/14,dx=Math.sin(a),dy=Math.cos(a),r=j%2?.317:.41;
      bar(bronze,.012,x+.111*dx,y+3.395+.111*dy,z+.049,x+r*dx,y+3.395+r*dy,z+.049);
    }
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const w=1.01-.145*j;
      box(bronze,x+s*(.429+w/2),y+3.39+j*.051,z+.049,w,.018,.018);
    }
    plaque(enamel(y?'EXIT':'FILM ROOM',dir),x,4.154,5.411,1.93,.362,-1);
    const numeral=finish('Level',print(256,320,(ctx,w,h)=>{
      ctx.fillStyle='#242222';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#ebbc7d';ctx.textAlign='center';ctx.font='bold 36px Arial';
      ctx.fillText('LEVEL',128,75);ctx.font='139px Georgia';ctx.fillText(y?'02':'01',128,230);
      ctx.fillRect(75,270,106,3);
    }),false);
    plaque(numeral,x+dir*1.213,y+1.716,z+.058,.286,.358,1);
  }

  // An original panoramic print over the turn. Three planes of towers,
  // hand-set searchlight cones and the lights reflected in the water.
  const city=finish('Last show over the river',print(1536,768,(ctx,W,H)=>{
    const band=ctx.createLinearGradient(0,0,0,520);
    band.addColorStop(0,'#102e37');band.addColorStop(.47,'#647f79');band.addColorStop(1,'#ebb573');
    ctx.fillStyle=band;ctx.fillRect(0,0,W,H);
    function polygon(col,...xy){
      ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(xy[0],xy[1]);
      for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);
      ctx.closePath();ctx.fill();
    }
    for(const [x,y,a,b] of [[235,490,552,675],[240,490,730,891],[1450,540,653,872],[1450,540,941,1053],[122,488,-233,-71]]){
      polygon('rgba(255,225,160,.19)',x,y,a,0,b,0);
    }
    ctx.fillStyle='#e79555';ctx.beginPath();ctx.arc(1071,271,165,0,2*pi);ctx.fill();
    ctx.fillStyle='#f7ca82';
    for(let i=0;i<5;i++)ctx.fillRect(772+i*19,282+12*i,387-i*26,2+i);
    for(let i=0;i<63;i++){
      ctx.fillStyle='rgba(255,234,196,.7)';ctx.fillRect(random()*W,random()*195,1.8,1.8);
    }
    const waterline=596;
    for(let layer=0;layer<3;layer++){
      const fill=['#4b6763','#2a4a4a','#102c31'][layer];
      let x=-53;
      while(x<W){
        const width=31+Math.floor(random()*(45+20*layer));
        let y=291+Math.floor(random()*166)+layer*38;
        if(layer===1&&((x>320&&x<465)||(x>1110&&x<1220)))y-=109;
        ctx.fillStyle=fill;ctx.fillRect(x,y,width,waterline-y);
        if(random()>.54){
          ctx.fillRect(x+width*.15,y-21,width*.7,21);ctx.fillRect(x+width*.35,y-32,width*.3,11);
          ctx.fillRect(x+width*.5,y-65,2,36);
        }
        ctx.fillStyle='rgba(250,178,100,.17)';ctx.fillRect(x,y,width*.2,waterline-y);
        for(let r=y+9;r<waterline-12;r+=15){
          for(let c=x+6;c<x+width-4;c+=11){
            if(random()>.66)continue;
            ctx.fillStyle=random()>.68?'#ebad63':'rgba(203,191,139,.27)';
            ctx.fillRect(c,r,4,8);
          }
        }
        x+=width+Math.floor(random()*4);
      }
    }
    // A stepped, fluted tower is the focal point opposite the moon.
    ctx.translate(562,0);
    ctx.fillStyle='#172d2e';ctx.fillRect(-5,47,10,249);
    for(let i=0;i<6;i++){
      const y=157+i*39,w=18+12*i;
      ctx.fillStyle='#13282c';ctx.fillRect(-w,y,w*2,waterline-y);
      ctx.fillStyle='#dd9856';ctx.fillRect(-w,y,w*2,3);
      for(let j=-w+6;j<=w-5;j+=12){
        ctx.fillStyle=j>=0?'#ce8745':'#5d7266';ctx.fillRect(j,y+4,4,waterline-y-6);
      }
    }
    ctx.translate(-562,0);
    ctx.fillStyle='#102b31';ctx.fillRect(0,waterline,W,H-waterline);
    for(let i=0;i<780;i++){
      ctx.fillStyle=random()>.82?'#cc9351':'#305258';
      ctx.globalAlpha=.2+.75*random();ctx.fillRect(random()*W,waterline+11+random()*161,8+random()*59,1+random()*3.6);
    }
    ctx.globalAlpha=1;ctx.strokeStyle='#d19c57';ctx.lineWidth=3;ctx.strokeRect(21,21,W-42,H-42);
    for(const side of [-1,1]){
      ctx.save();ctx.translate(side===1?0:W,0);ctx.scale(side,1);
      for(let i=0;i<3;i++)polygon('#ca9653',21,22+i*12,212-26*i,22+i*12,21,28+i*12);
      ctx.restore();
    }
    const fade=ctx.createLinearGradient(0,0,0,H);
    fade.addColorStop(0,'rgba(248,184,95,.08)');fade.addColorStop(1,'rgba(3,6,14,.29)');
    ctx.fillStyle=fade;ctx.fillRect(0,0,W,H);
  }),false);
  box(dark,0,5.86,5.428,5.1,2.62,.14);
  box(bronze,0,5.86,5.341,5.006,2.538,.042);
  panel(city,0xffffff,0,5.86,5.312,4.94,2.47,pi);
  for(const x of [-1.52,0,1.52]){
    bar(bronze,.019,x,7.32,5.5,x,7.32,5.068);
    bar(bronze,.057,x-.574,7.32,5.082,x+.574,7.32,5.082);
    box(opal,x,7.27,5.086,1.098,.017,.058);
  }

  for(const [material,{pos,uv,index,color}] of groups){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    const mesh=new T.Mesh(geo,material);mesh.name=material.name;scene.add(mesh);
  }
  for(const [shape,finishes] of instances)for(const [material,matrices] of finishes){
    const mesh=new T.InstancedMesh(shape,material,matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.name=material.name;scene.add(mesh);
  }
  scene.updateMatrixWorld(true);
  return {scene,top,bottom,clear,height,waypoints};
}
