// The street is shared with the apartment window. Apply the fade only
// while drawing the walking camera, then restore the animated alpha.
export function crowdFade(T,scene,cast){
  const sprites=[],faded=[],staff=new Set();
  let actor,eye;
  for(const obj of cast.children){
    if(!obj.isSprite)continue;
    // Hoppers anchor their bodies at the feet and their props higher up.
    if(obj.center.y===0)actor=obj;
    if(obj.name==='cap_cashier'||obj.name==='cap_usher')staff.add(actor);
    if(actor)sprites.push({obj,actor,alpha:1});
  }
  const walkers=cast.getObjectByName('Evening pedestrians');
  let colors;
  if(walkers){
    const geo=walkers.geometry;
    colors=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*4).fill(1),4);
    colors.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('color',colors);
    walkers.material.vertexColors=true;
    walkers.material.needsUpdate=true;
  }
  // Guests can pass right in front of the lens. Fade them and their
  // props together, leaving the staff visible from the counter edge.
  const guestRadius=walkers?1.42:1.72;
  function amount(x,z,radius=guestRadius){
    const dx=x-eye.position.x,dz=z-eye.position.z,d2=dx*dx+dz*dz;
    if(d2>=radius*radius)return 1;
    const t=Math.max(0,2*Math.sqrt(d2)/radius-1);
    return t*t*(3-2*t);
  }
  const before=scene.onBeforeRender,after=scene.onAfterRender;
  scene.onBeforeRender=function(renderer,s,camera,target){
    before.call(this,renderer,s,camera,target);
    const walking=camera===eye;
    if(walking)for(const item of sprites){
      const {obj,actor}=item;
      if(!obj.visible)continue;
      const radius=staff.has(actor)?.98:guestRadius;
      let alpha=amount(actor.position.x,actor.position.z,radius);
      if(obj!==actor)alpha=Math.min(alpha,amount(obj.position.x,obj.position.z,radius));
      if(alpha===1)continue;
      item.alpha=obj.material.opacity;
      obj.material.opacity*=alpha;
      faded.push(item);
    }
    if(!walkers?.visible)return;
    // The sidewalk crowd uses a single mesh. Each billboard has four
    // vertices with the same anchor. Leave pavement and upper floors alone.
    const {attributes:{position,corner},drawRange}=walkers.geometry;
    let changed=false;
    const count=Math.min(position.count,drawRange.count*2/3);
    for(let i=0;i<count;i+=4){
      // Keep street-level walkers faded throughout a leap off a bench.
      // Only exclude actors above the camera on the roof terraces.
      const near=walking&&position.getY(i)<eye.position.y+2.3
        &&(corner.getX(i)!==0||corner.getY(i)!==0);
      const alpha=near?amount(position.getX(i),position.getZ(i)):1;
      if(colors.getW(i)===Math.fround(alpha))continue;
      for(let j=i;j<i+4;j++)colors.setW(j,alpha);
      changed=true;
    }
    if(changed)colors.needsUpdate=true;
  };
  scene.onAfterRender=function(renderer,s,camera){
    for(const item of faded)item.obj.material.opacity=item.alpha;
    faded.length=0;
    after.call(this,renderer,s,camera);
  };
  return camera=>{eye=camera};
}

// All positions use the local coordinates of the city seen through the glass.
// The additional street-facing surfaces are invisible from the apartment.
export function createStreet(T,city){
  const group=new T.Group();
  group.name='At street level';group.visible=false;city.add(group);
  const pavement=-12.072,road=-12.204,far=-11.77,lobby=-11.86;
  const door={x:0,y:pavement,z:-1.20,yaw:Math.PI};
  const cinema={x:-3.74,y:lobby,z:-19.01,yaw:-Math.PI/4};
  const chess={x:7.275,y:far,z:-19.48,yaw:0,width:1.42,height:2.26};
  const pitch={x:-17.72,y:pavement,z:-11.65,yaw:Math.PI/2,width:1.36,height:2.25};
  let seed=123;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)];
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  const mix=(a,b,t)=>a+(b-a)*t;

  // Keep the street grade in step with the two pavement returns and the
  // curved taxi ramp. Blend at curbs, so the eye rises over a full stride.
  function height(x,z){
    const d=-z;
    if(d<9)return mix(pavement,road,smooth((d-7.84)/.56));
    // The two lanes split around a kerbed walk to the football club.
    if(x< -11.5&&Math.abs(z-pitch.z)<1.14){
      const curb=Math.min(-11.5-x,1.14-Math.abs(z-pitch.z));
      return mix(road,pavement,smooth(curb/.46));
    }
    const lane=road+.374*smooth((d-14.78)/2.17);
    const width=1.64+.48*(1-Math.sqrt(Math.max(0,Math.min(1,(d-14.85)/.75))))**2;
    const curb=smooth((Math.abs(x+d-12.16)-width+.25)/.5);
    let y=mix(lane,mix(road,far,smooth((d-14.52)/.66)),curb);
    const apron=Math.max(smooth((2.56-Math.abs(x-7.275))/.55),
      smooth((2.4-Math.abs(x+13.71))/.54)*smooth((19.56-d)/.56));
    y=mix(y,mix(lane,-11.897,curb),smooth((d-16.60)/.55)*(1-apron));
    if(d>16.56&&x<4.85)y=mix(y,lobby,smooth((d-16.56)/.65)*smooth((x+d-13.23)/.6));
    return y;
  }

  // Door jambs, arcade returns, storefront awnings, subway stairs and
  // the limits of the finished block. Rounded obstacles slide in stride.js.
  const furniture=[
    [-26,-.86,-1.63,6],[.86,26,-1.63,6],[-.86,.86,-1.20,6],
    [-26,-11.13,-9.42,2],[10.68,26,-9.42,2],
    [-26,-19.46,-25,-9.42],[15.12,26,-25,-9.42],
    [-20,-16.68,-14.62,pitch.z-.83],[-20,-16.68,pitch.z+.83,-9.3],
    [-20,pitch.x+.31,pitch.z-.83,pitch.z+.83],
    [-26,-15.72,-25,-16.06],[10.13,26,-25,-15.29],
    [4.93,9.65,-25,-18.91],[-15.1,-11.68,-18.5,-17.06],
    [-20,16,-33,-22.92],[-12.05,-9.04,-25,-22.51],
    [-9.04,10,-27,-21.36]
  ];
  const rounds=[];
  for(const x of [-16.4,-10.08,-6.15,1.95,6.78,9.58,14.26])rounds.push([x,-14.94,.11]);
  for(const [x,z] of [[-15.45,-16.1],[9.69,-16.3],[4.76,-18.5],[-11.6,-20.25],
    [-16.23,-15.82],[9.72,-15.03],[-7.94,-21.82]])rounds.push([x,z,.105]);
  // The two glass faces of the lobby are at 45 degrees. Use overlapping
  // disks for a smooth contact normal even when walking along the mullions.
  for(let j=0;j<=40;j++){
    const t=j*.16;
    rounds.push([-.56-t,-17.33-t,.54],[-.56+t,-17.33-t,.54]);
  }
  const benches=[];
  function overlaps(x,z,r,[a,b,c,d]){
    if(x<a-r||x>b+r||z<c-r||z>d+r)return false;
    const dx=Math.max(0,a-x,x-b),dz=Math.max(0,c-z,z-d);
    return dx*dx+dz*dz<=r*r;
  }
  function top(x,z,r=.225){
    for(const {bounds,back,arms,seat} of benches){
      if(!overlaps(x,z,r,bounds))continue;
      // Use the body radius along the outer edge and just a toe's width
      // on the narrow rails, leaving space to stand between them.
      const toe=Math.min(r,.09);
      if(z+toe>=back.front)return back.top;
      for(const arm of arms)if(x+toe>=arm.left&&x-toe<=arm.right)return arm.top;
      return seat.top;
    }
    return null;
  }
  function clear(x,z,r=.225,feet=-Infinity){
    if(x< -19.74+r||x>15.12-r||z< -22.92+r||z>door.z-r)return false;
    if(x+z< -17.89 && x-z>16.77)return false;
    for(const bounds of furniture)if(overlaps(x,z,r,bounds))return false;
    for(const [u,v,s] of rounds){
      const dx=x-u,dz=z-v;
      if(dx*dx+dz*dz<(s+r)**2)return false;
    }
    const support=top(x,z,r);
    return support===null||feet>=support-.001;
  }

  // A single new texture carries the close paving, lamps, lobby glass,
  // lettering and brick. Reuse the live district's window atlas upstairs.
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=2048;
  const c=atlas.getContext('2d');
  const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  function light(x,y,w,h,color){
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    fill(-1,-1,2,2,g);c.restore();
  }
  function type(str,x,y,font,col,width,glow=0){
    c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;
    c.shadowColor=col;c.shadowBlur=glow;c.fillText(str,x,y,width);c.shadowBlur=0;
  }
  function gradient(y,h,colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  // The near plaza is continuous from the doorway to the old sidewalk.
  // Narrow reflected streaks line up with the sconces, shop windows and rain.
  fill(0,0,2048,512,gradient(0,512,['#2e2842','#393852','#202039']));
  for(const [x,col] of [[0,'#ed4064'],[208,'#ffb467'],[430,'#529dff'],[656,'#ff884c'],
    [884,'#ffb952'],[1024,'#95e4db'],[1164,'#ffb952'],[1392,'#ff884c'],[1618,'#529dff'],
    [1840,'#ffb467'],[2048,'#51bdff']]){
    light(x,100,173,461,col+'84');light(x,148,37,324,col+'64');
    for(let j=0;j<475;j++){
      const t=random(),u=x+(random()-.5)*(60+143*random());
      const w=2+random()**2*38;
      fill(u-w/2,t*520,w,random()*2+.5,random()<.32?'#03092060':col+(t<.55?'48':'26'));
    }
  }
  for(let j=0;j<28500;j++)fill(random()*2048,random()*512,random()*8+.5,1,random()<.67?'#00001f27':'#eeeaff21');
  for(let j=0;j<8;j++){
    fill(0,j*64,2048,2,'#141325ad');
    for(let k=0;k<=20;k++){
      const x=k*102.4-(j%2)*51.2,y=j*64;
      fill(x,y,2,64,'#181730d9');fill(x+2,y+2,99,1,'#e8e5ff35');
      if(random()<.42)fill(x+3,y+3,99,61,'#160f2630');
    }
  }
  for(let j=0;j<128;j++){
    const x=random()*2048,y=random()*512;
    c.strokeStyle='#cbe5ff3e';c.lineWidth=1;
    for(const r of [4,8]){c.beginPath();c.arc(x,y,r,.4,4.9);c.stroke()}
  }
  // Paint contact shadows into this one stretch of pavement. Map directly
  // from metres so the feet stay registered at street level and mid-jump.
  function shadePavers(x,z,w,d,color){
    const u=2040/22.4,v=504/5.36;
    c.save();c.beginPath();c.rect(0,0,2048,512);c.clip();
    light(1024+x*u,4+(-z-.92)*v,w*u,d*v,color);
    c.restore();
  }
  for(const s of [-1,1]){
    for(const a of [1.3,4.94,7.79,10.64])shadePavers(a*s,-1.54,.57,.73,'#100d23d9');
    for(const [i,a] of [3.26,6.36,9.22].entries()){
      // Three pools of window light, separated by the mullions.
      const span=i?.69:.82,warm=(i+(s>0?1:0))%2===0;
      for(const n of [-1,0,1]){
        const x=a*s+n*span;
        shadePavers(x,-2.07,.47,2.87,warm?'#ffad6554':'#8dccff54');
        shadePavers(x,-1.68,.25,1.77,warm?'#ffdf9857':'#a9eaff57');
      }
    }
  }
  // Deep green enamel with a fine gold keyline on the apartment canopy.
  const apartment=[4,524,1020,688],cinemas=[4,704,1020,888],entry=[4,904,1020,1012];
  fill(0,520,1024,172,gradient(520,172,['#162837','#275150','#093437','#0a1824']));
  for(const y of [535,671])fill(16,y,992,3,'#f3c67e');
  type('A P A R T M E N T S',512,611,'bold 83px Georgia','#ffe5a9',844,9);
  for(const x of [58,966]){
    c.save();c.translate(x,605);c.rotate(Math.PI/4);
    fill(-14,-14,28,28,'#eac07f');fill(-9,-9,18,18,'#1d4447');c.restore();
  }
  fill(0,700,1024,192,gradient(700,192,['#100f1e','#35233a','#181529']));
  for(const y of [714,873]){
    fill(16,y,992,3,'#fe9d87');fill(16,y+5,992,2,'#f75361');
  }
  for(let j=0;j<12;j++)fill(25+j*84,722,27,151,'#09061845');
  type('D I N K   D O N K',512,804,'500 109px "Trebuchet MS",sans-serif','#83ebff',860,18);
  type('D I N K   D O N K',512,804,'500 109px "Trebuchet MS",sans-serif','#efffff',860,5);
  fill(0,900,1024,116,gradient(900,116,['#ffbf84','#ffeed3','#ffcf9e']));
  type('C  I  N  E  M  A  S',512,964,'bold 79px "Trebuchet MS",sans-serif','#712234',738);
  // Ground-floor reading rooms with draped windows, brass table lamps,
  // paperback spines, and a reflected strip of sky on the outer glass.
  const windows=[];
  for(let k=0;k<2;k++){
    const x=1024+512*k,y=520;
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,512,496);c.clip();
    fill(0,0,512,496,gradient(0,496,k?['#181e34','#355374','#635477','#30253c']:['#321d2c','#b16342','#d3854f','#512437']));
    for(let i=0;i<13;i++)fill(40*i,0,4,496,'#38192c35');
    const lamp=k?346:164;
    light(lamp,302,232,217,'#ffac58f0');
    fill(lamp-4,314,8,103,'#422432');fill(lamp-36,408,72,8,'#643134');
    c.fillStyle='#ffda99';c.beginPath();c.moveTo(lamp-42,245);c.lineTo(lamp+42,245);
    c.lineTo(lamp+68,322);c.lineTo(lamp-68,322);c.closePath();c.fill();
    fill(lamp-70,316,140,9,'#ffefb6');light(lamp,295,113,121,'#fff5aeaf');
    const shelf=k?60:278;
    fill(shelf-8,122,194,303,'#25192c');
    for(let row=0;row<4;row++){
      const v=196+row*70;
      for(let u=shelf;u<shelf+172;){
        const w=6+9*random(),h=32+random()*29;
        fill(u,v-h,w-1,h,pick(['#934343','#426264','#534052','#ae694d','#945552','#635345']));
        fill(u,v-h+7,w-1,2,'#f9c57385');u+=w;
      }
      fill(shelf-10,v,196,9,'#4b2934');fill(shelf-10,v,196,2,'#ecaa6c');
    }
    fill(0,416,512,80,'#302130');fill(0,416,512,3,'#ffc487');
    for(let i=0;i<8;i++){
      for(const u of [i*9,503-i*9]){
        fill(u,0,9,496,i%2?'#442235':'#662238');fill(u,0,2,496,'#fa918443');
      }
    }
    fill(0,0,512,8,'#ffdb93');fill(0,8,512,108,'#170f2d54');
    c.transform(1,0,-.4,1,140,0);
    for(const u of [84,123,406])fill(u,0,random()*45+12,496,'#a8eaff13');
    c.restore();windows.push([x+5,y+5,x+507,y+491]);
  }
  const brick=[5,1034,1019,1529],glow=[1040,1040,1520,1520],white=[1900,1330,1900,1330];
  fill(0,1024,1024,512,'#231e32');
  for(let j=0;j<16;j++)for(let k=-1;k<11;k++){
    const x=k*102.4+(j%2)*51.2,y=1024+j*32;
    fill(x+2,y+2,99.4,29,pick(['#50374a','#543748','#553c50','#603f4e','#48364c','#4b344d']));
    fill(x+2,y+2,99,1.6,'#bd968836');
  }
  for(let i=0;i<11000;i++)fill(random()*1024,1024+random()*512,random()*14,1,'#10112e26');
  fill(1024,1024,512,512,'#000');
  for(const [r,a] of [[240,'1b'],[155,'30'],[71,'55'],[36,'fd']])light(1280,1280,r,r,'#ffffff'+a);
  fill(1792,1160,256,256,'#fff');
  // Varnished slats. The bevel, recessed brass fasteners and grain share
  // unused space above the white swatch. Keep the city seed independent.
  const timber=[];
  let grainSeed=8415;
  const grain=()=>((grainSeed=(Math.imul(grainSeed,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<4;j++){
    const x=1548,y=1032+j*30;
    fill(x,y,488,30,gradient(y,30,['#67313a','#ffcf91','#b06446','#a05740','#794038','#411f31']));
    for(let i=0;i<84;i++){
      const u=grain()*453;
      fill(x+u,y+4+grain()*22,Math.min(487-u,8+grain()*114),.5+grain(),
        grain()<.5?'#61233947':'#ffe59f36');
    }
    for(const a of [x+46,x+442]){
      fill(a-3,y+12,6,7,'#4a2632');fill(a-2,y+12,4,5,'#bf8247');
      fill(a-1,y+12,3,2,'#ffe7a4');
    }
    timber.push([x+1,y+1,x+487,y+29]);
  }
  const carpet=[5,1544,1019,2043];
  fill(0,1536,1024,512,gradient(1536,512,['#8c213a','#c03347','#951a35']));
  for(let j=0;j<20000;j++)fill(random()*1024,1536+random()*512,2,1,random()<.5?'#15112039':'#fdaf8f33');
  for(const x of [18,36,984,1002])fill(x,1536,6,512,'#f6b85e');
  const stone=[1030,1541,2042,2043];
  fill(1024,1536,1024,512,gradient(1536,512,['#29414d','#365963','#203941','#283047']));
  for(let j=0;j<6500;j++)fill(1024+random()*1024,1536+random()*512,1+random()*19,1,'#cbf4ff18');
  for(let j=0;j<4;j++){
    fill(1024,1536+j*128,1024,3,'#101d27');fill(1024,1540+j*128,1024,2,'#ceba863f');
    for(let k=0;k<4;k++)fill(1024+k*256+(j%2)*128,1536+j*128,3,128,'#1b2331');
  }
  const map=new T.CanvasTexture(atlas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const district=city.getObjectByName('Night district')?.material.map;
  const batch=()=>({p:[],uv:[],color:[],index:[]});
  const solid=batch(),bloom=batch(),flats=batch(),rgb=new T.Color();
  function quad(a,b,d,e,color,uv=white,buffer=solid,top=color){
    const i=buffer.p.length/3,[x,y,X,Y]=uv;
    buffer.p.push(...a,...b,...d,...e);
    buffer.uv.push(x/2048,1-Y/2048,X/2048,1-Y/2048,X/2048,1-y/2048,x/2048,1-y/2048);
    for(const tint of [color,color,top,top]){
      rgb.set(tint);buffer.color.push(rgb.r,rgb.g,rgb.b);
    }
    buffer.index.push(i,i+1,i+2,i,i+2,i+3);
  }
  function wall(x,z,r,s,y,h,col,tex,buf,top){
    quad([x,y,z],[r,y,s],[r,y+h,s],[x,y+h,z],col,tex,buf,top);
  }
  function floor(x,z,w,d,y,col,tex,buf){
    quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],col,tex,buf);
  }
  function box(x,y,z,w,h,d,col,edge=col,cap=edge,tex){
    const l=x-w/2,r=x+w/2,f=z-d/2,b=z+d/2;
    wall(l,f,r,f,y,h,col,tex);wall(r,b,l,b,y,h,col,tex);
    wall(l,b,l,f,y,h,edge);wall(r,f,r,b,y,h,edge);
    floor(x,z,w,d,y,edge);floor(x,z,w,d,y+h,cap,tex);
  }
  function halo(x,y,z,w,h,col){
    wall(x-w/2,z,x+w/2,z,y-h/2,h,col,glow,bloom);
  }
  function pool(x,z,w,d,y,col){floor(x,z,w,d,y,col,glow,bloom)}
  const gold=0xc89759,brass=0x785044,cream=0xffdb93,pearl=0xfff6ce,ink=0x15172a,iron=0x213142;
  function dwellings(x,z,X,Z,y,stories,n,story,exposure=0xe2dfed){
    const dx=(X-x)/n,dz=(Z-z)/n;
    for(let i=0;i<n;i++)for(let j=0;j<stories;j++){
      const a=x+dx*i,b=z+dz*i;
      const u=128*Math.floor(random()*16),v=128*Math.floor(random()*12);
      wall(a,b,a+dx,b+dz,y+j*story,story,exposure,[u+2,v+2,u+126,v+126],flats);
    }
  }
  // Mirror the missing half of the district sky at the original meridian.
  const sky=[[0,0xf48a92],[.085,0xb16bb2],[.22,0x6556a4],[.4,0x364182],
    [.74,0x202758],[1.2,0x101636],[Math.PI/2,0x0a1025]];
  function skyPoint(a,h){return [62*Math.sin(a)*Math.cos(h),62*Math.sin(h)-2,62*Math.cos(a)*Math.cos(h)]}
  for(let k=0;k<32;k++){
    const a=Math.PI*(k/32-.5),b=a+Math.PI/32;
    for(let j=1;j<sky.length;j++){
      const [u,col]=sky[j-1],[v,cap]=sky[j];
      quad(skyPoint(a,u),skyPoint(b,u),skyPoint(b,v),skyPoint(a,v),col,white,solid,cap);
    }
    wall(62*Math.sin(a),62*Math.cos(a),62*Math.sin(b),62*Math.cos(b),-16,14,0x524275,white,solid,sky[0][1]);
  }
  floor(0,7,96,14,-12.25,0x1d1627);
  // Complete the formerly unseen rear elevations of the two corner stores.
  for(const [a,b,z,h] of [[-17.95,-11.95,-9.3,-.25],[11.35,17.35,-9.5,-5.8],
    [-25.26,-19.46,-15.7,3.2],[15.41,21.21,-15.7,1.1],
    [-21,-15,-4.55,5.6],[15,21,-4.55,6.2]]){
    dwellings(a,z,b,z,-12.25,Math.round((h+12.25)/2),5,(h+12.25)/Math.round((h+12.25)/2),0xbec3ed);
    const start=a===-17.95?-16.61:a;
    box((start+b)/2,-9.16,z-.09,b-start+.08,.23,.2,0x41344f,ink,brass);
    box((start+b)/2,-9.12,z-.20,b-start,.052,.042,a<0?0xf77998:0x78d9ef);
  }
  for(const s of [-1,1]){
    const x=s*11.86;
    dwellings(x,-5,x,2,-12.25,8,4,2.14,0xc5c2e1);
    dwellings(x,-4.84,s*18,-4.84,-12.25,8,4,2.14,0xb3bddc);
    dwellings(s*11.83,1,s*30,1,-12.25,11,12,2.08,0xadacd1);
    dwellings(s*32,0,s*32,-24,-12.25,12,13,1.98,0x9394c9);
  }

  // The apartment's entrance faces -Z. Its transom and open recess frame
  // the independently animated door, with no wall across the threshold.
  const y=pavement;
  floor(0,-3.6,22.4,5.36,y,0xffffff,[4,508,2044,4]);
  floor(0,-.55,2.1,1.35,y,0x58303f);
  wall(.98,.07,-.98,.07,y,2.86,0x27192b,white,solid,0x0e1422);
  for(const s of [-1,1]){
    const x=s*6.42;
    wall(s*.86,-1.15,s*.86,.11,y,2.7,0x583a38,white,solid,0x231629);
    wall(s*.86,-1.14,s*12,-1.14,y-.22,4.04,0xffffff,stone);
    box(x,y,-1.19,11.1,.21,.24,iron,ink,brass);
    box(x,y+.24,-1.21,11.1,.043,.23,gold,brass,cream);
    for(const u of [1.30,4.94,7.79,10.64]){
      const p=s*u;
      box(p,y,-1.32,.45,3.66,.42,0x2e4150,iron,brass);
      for(const a of [-.145,0,.145])box(p+a,y+.42,-1.548,.032,2.95,.04,0x617071,ink);
      for(const v of [.12,.33,3.24,3.4])box(p,y+v,-1.36,.56,.081,.48,gold,brass,cream);
    }
    for(const [i,u] of [3.26,6.36,9.22].entries()){
      const p=u*s,w=i?2.08:2.47;
      box(p,y+.43,-1.235,w+.19,2.48,.17,ink);
      wall(p+w/2,-1.339,p-w/2,-1.339,y+.54,2.27,0xffffff,windows[(i+(s>0?1:0))%2]);
      for(const a of [-w/2,-w/6,w/6,w/2]){
        box(p+a,y+.49,-1.39,.056,2.36,.102,0x322839,ink);
        box(p+a-.024,y+.49,-1.451,.009,2.36,.018,brass);
      }
      box(p,y+2.32,-1.38,w,.057,.076,0x201d2d,iron);
      box(p,y+.43,-1.36,w+.27,.084,.39,brass,iron,gold);
      box(p,y+2.87,-1.40,w+.32,.15,.41,0x1d2939,iron,gold);
      box(p,y+2.87,-1.61,w+.32,.028,.025,gold);
      halo(p,y+1.74,-1.56,3.2,2.85,i===1?0x846893:0xa55d38);
      pool(p,-2.02,3.46,4.6,y+.009,i===1?0x7181ad:0xcb8457);
    }
    // Etched opal lantern with bronze rails on either side of the doorway.
    box(s*.947,y,-1.295,.173,2.68,.38,iron,ink);
    box(s*.893,y,-1.50,.049,2.68,.054,cream,brass);
    box(1.38*s,y+1.12,-1.61,.35,1.30,.17,brass,iron);
    box(1.38*s,y+1.24,-1.74,.253,1.06,.23,pearl,cream);
    for(const h of [1.20,1.36,2.15,2.31])box(1.38*s,y+h,-1.74,.36,.042,.31,brass,gold,cream);
    for(const a of [-.094,.094])box(1.38*s+a,y+1.21,-1.866,.02,1.1,.021,brass);
    halo(1.38*s,y+1.77,-1.91,2.64,3.53,0xffb765);
    pool(1.38*s,-2.07,2.11,4.34,y+.014,0xffbf64);
    furniture.push([1.38*s-.18,1.38*s+.18,-1.89,-1.50]);
  }
  box(0,y+2.66,-1.09,2.36,1.09,.78,iron,ink);
  box(0,y+2.67,-1.52,2.33,.064,.11,gold,brass);
  box(0,y+2.84,-1.98,4.01,.53,1.83,iron,0x142433,gold);
  wall(1.98,-2.903,-1.98,-2.903,y+2.852,.49,0xffffff,apartment);
  for(const h of [2.795,3.358])box(0,y+h,-1.97,4.13,.057,1.95,gold,brass,cream);
  for(let j=-6;j<=6;j++){
    box(j*.297,y+2.767,-2.74,.064,.06,.063,pearl,cream);
    halo(j*.297,y+2.8,-2.81,.41,.42,0xffb85d);
  }
  floor(0,-2.03,1.73,1.64,y+.007,0x8d9181,carpet);
  box(0,y+3.50,-1.30,23.87,.21,.7,0x624754,iron,gold);
  box(0,y+3.51,-1.67,23.83,.037,.062,gold);
  const facade=y+3.70;
  for(let i=-2;i<=2;i++){
    wall(i*4.77-2.385,-1.065,i*4.77+2.385,-1.065,facade,15,0xffffff,brick);
    for(let j=0;j<5;j++){
      const start=facade+3*j;
      const living=i===0&&j===3;
      if(!living)dwellings(i*4.77-2.17,-1.075,i*4.77+2.17,-1.075,start,1,2,2.98);
      box(i*4.77,start,-1.19,4.65,.14,.31,0x69485b,ink,0x886b70);
      if(!living&&(j+Math.abs(i))%2===0){
        box(i*4.77,start+.07,-1.48,4.37,.09,.96,0x644656,0x30223b,0x706074);
        box(i*4.77,start+.78,-1.92,4.37,.055,.068,brass,ink,gold);
        for(let k=-8;k<=8;k++)box(i*4.77+k*.264,start+.16,-1.92,.032,.62,.04,iron,ink);
      }
    }
  }
  // At the height of the apartment glass, a single wide amber window,
  // drawn curtains and the same pair of narrow glazing bars as upstairs.
  const roomY=-2.10;
  box(0,roomY-.14,-1.26,9.99,4.43,.47,iron,ink);
  wall(4.88,-1.508,-4.88,-1.508,roomY,4.17,0xffdda1,[1028,524,1530,1012]);
  for(const x of [-4.91,-3.96,3.96,4.91])box(x,roomY,-1.59,.079,4.19,.17,ink);
  for(const h of [-.078,3.62,4.16])box(0,roomY+h,-1.61,10.04,.083,.28,iron,ink,gold);
  halo(0,roomY+2,-1.78,13,6.2,0xc75e21);
  for(let j=-2;j<=3;j++)box((j-.5)*4.77,facade,-1.19,.26,15,.34,0x583746,0x33273b);
  box(0,facade+14.92,-1.16,24,.3,.95,0x463249,iron,gold);

  // Balcony gardens and benches break up the edge of the near sidewalk.
  function benchPart(x,y,z,w,h,d,...colors){
    box(x,y,z,w,h,d,...colors);
    return {left:x-w/2,right:x+w/2,front:z-d/2,top:y+h};
  }
  function planter(x,z,w,d,h,base){
    shadePavers(x,z-.15,w*.89,d*1.21,'#0c0e24d9');
    for(const t of [-.37,0,.37])shadePavers(x+t*w,z,w*.38,d*.86,'#0a0b20fc');
    box(x,base,z,w,h,d,0x43314a,0x271e31,gold);
    box(x,base+.074,z,w+.026,.047,d+.03,brass,ink);
    box(x,base+h-.07,z,w+.057,.08,d+.065,brass,iron,gold);
    floor(x,z,w-.072,d-.08,base+h+.002,0x181323);
    for(let j=0;j<52*w;j++){
      const u=x+(random()-.5)*(w-.1),v=z+(random()-.5)*(d-.1),a=random()*Math.PI*2;
      const b=base+h,H=.12+random()*.36,R=random()*.26;
      const point=(r,t,y)=>[u+r*Math.cos(a)-t*Math.sin(a),y,v+r*Math.sin(a)+t*Math.cos(a)];
      quad(point(0,-.018,b),point(R*.6,-.082,b+H*.5),point(R,0,b+H),point(R*.5,.065,b+H*.6),
        0x103137,white,solid,pick([0x508568,0x378572,0x3c685c,0x32877d,0x889858]));
    }
    furniture.push([x-w/2-.03,x+w/2+.03,z-d/2-.03,z+d/2+.03]);
  }
  for(const s of [-1,1]){
    planter(s*2.63,-2.10,1.2,.67,.56,y);
    planter(s*8.93,-4.27,1.41,.64,.54,y);
    const x=s*6.64,z=-4.15;
    shadePavers(x,z-.18,1.64,.85,'#0c0925bd');
    for(let k=0;k<5;k++)shadePavers(x,z-.47+k*.121,1.33,.136,'#100c255e');
    const bench={arms:[],bounds:[x-1,x+1,z-.29,z+.34]};
    for(const t of [-.81,.81]){
      shadePavers(x+t,z,.32,.62,'#090920f5');
      shadePavers(x+t,z,.15,.46,'#070717f4');
      box(x+t,y,z,.084,.46,.58,iron,ink);
      box(x+t,y,z,.132,.044,.58,ink,iron,0x596075);
      box(x+t,y+.05,z,.089,.021,.582,brass,iron,gold);
      box(x+t,y+.37,z+.27,.065,.58,.075,brass,iron);
      bench.arms.push(benchPart(x+t,y+.59,z,.057,.048,.59,gold,brass,0xf8bf79));
      box(x+t,y+.42,z-.25,.046,.17,.046,iron);
    }
    for(let k=0;k<5;k++)bench.seat=benchPart(x,y+.411,z-.24+k*.112,1.98,.055,.093,
      0xc4a7bc,0x582c34,[0xffe9ef,0xffeff6,0xffe5ce,0xecdcdc,0xc6b5c9][k],timber[k%4]);
    for(let k=0;k<3;k++)bench.back=benchPart(x,y+.532+k*.143,z+.19,1.98,.124,.069,
      [0xd7bcc4,0xf6dae8,0xfff2ff][k],0x62313a,0xffffec,timber[3-k]);
    benches.push(bench);
  }

  // The original cinema is a cutaway seen from above. Keep the projected
  // counters, ushers, posters and machines visible through real glazing.
  // Build the missing street elevation around the two existing mullion runs.
  function cp(u,v,h){
    return [-2.95+(u-v-1)*1.12*Math.SQRT1_2,lobby+h,-24.55+(u+v-12)*1.12*Math.SQRT1_2];
  }
  function facing(u,v,U,V,h,H,col,tex,buf){
    quad(cp(u,v,h),cp(U,V,h),cp(U,V,H),cp(u,v,H),col,tex,buf);
  }
  function lid(u,v,U,V,h,col,tex,buf){
    quad(cp(u,V,h),cp(U,V,h),cp(U,v,h),cp(u,v,h),col,tex,buf);
  }
  const burgundy=0x671c38,coral=0xff7079;
  // Polished stone returns and a full-height illuminated lintel.
  lid(2.96,1.2,13.04,9.10,2.32,0x39243c);
  lid(3.16,3.16,12.90,9.07,2.308,0x4b2f42);
  for(const h of [2.14,2.30,2.65]){
    const color=h===2.30?burgundy:h===2.65?gold:brass;
    facing(2.96,9.11,13.09,9.11,h,h+(h===2.30?.35:.165),color);
    facing(13.09,9.11,13.09,1.20,h,h+(h===2.30?.35:.165),color);
  }
  for(const h of [2.19,2.58,2.74]){
    facing(3,9.119,13.10,9.119,h,h+.035,h<2.4?cream:coral);
    facing(13.10,9.119,13.10,1.2,h,h+.035,h<2.4?cream:coral);
  }
  for(const u of [3,3.9,4.8,5.7,6.6,7.5,8.4,10.6,11.4,12.2,13]){
    const frame=u===8.4||u===10.6;
    facing(u-.046,9.07,u+.046,9.07,0,2.21,frame?gold:iron);
    facing(u-.017,9.078,u+.017,9.078,.12,2.12,frame?pearl:brass);
  }
  for(const [l,r] of [[3,8.4],[10.6,13]]){
    facing(l,9.072,r,9.072,-.13,.115,iron);
    facing(l,9.073,r,9.073,.106,.123,gold);
    facing(l,9.073,r,9.073,1.79,1.85,brass);
  }
  // Corner post on the very tip where the original window crop stops.
  facing(12.48,9.10,13.09,9.10,-.11,2.26,burgundy);
  facing(13.09,9.10,13.09,8.49,-.11,2.26,burgundy);
  for(let k=0;k<3;k++){
    const u=12.55+.225*k,v=8.56+.225*k;
    facing(u,9.112,u+.043,9.112,.15,2.11,k===1?cream:gold);
    facing(13.105,v,13.105,v+.043,.15,2.11,k===1?cream:gold);
  }
  facing(13.03,8.48,13.03,1.15,-.15,.107,iron);
  facing(13.03,8.48,13.03,1.15,1.80,1.866,brass);
  for(let j=0;j<=8;j++){
    const v=8.49-.91*j;
    facing(13.025,v,13.025,v-.054,0,2.20,iron);
    facing(13.04,v,13.04,v-.012,.1,2.15,gold);
  }
  // Extend the right-hand paving to meet the outer edge of the lobby floor.
  lid(13,5.45,14.33,8.75,-.015,0xd7cbd3,[480,120,656,510]);
  // A lit canopy and a crimson runner reach out to the wet curb. The side
  // return of the sign reads from the apartment across the main road.
  lid(8.47,8.56,10.53,10.475,.015,0xffffff,carpet);
  lid(7.59,9.055,11.41,10.35,2.22,0x552039);
  lid(7.59,9.055,11.41,10.35,3.58,0x2c263b);
  facing(7.59,10.35,11.41,10.35,2.22,3.58,burgundy);
  facing(7.61,10.365,11.39,10.365,2.28,2.69,0xffffff,entry);
  facing(7.61,10.365,11.39,10.365,2.72,3.52,0xffffff,cinemas);
  for(const u of [7.59,11.41])facing(u,9.055,u,10.35,2.22,3.58,burgundy);
  for(const h of [2.22,2.69,3.53]){
    facing(7.56,10.39,11.44,10.39,h,h+.05,cream);
    for(const u of [7.56,11.44])facing(u,9.055,u,10.39,h,h+.05,gold);
  }
  for(let i=0;i<18;i++){
    const u=7.67+i*.215;
    facing(u-.023,10.41,u+.023,10.41,2.17,2.235,pearl);
    facing(u-.29,10.432,u+.29,10.432,1.89,2.51,0xffb75b,glow,bloom);
    for(let j=0;j<3;j++)lid(u-.031,9.29+.316*j,u+.031,9.352+.316*j,2.207,pearl);
  }
  facing(7.28,10.45,11.72,10.45,2.06,4.15,0x64a2ac,glow,bloom);
  lid(7.1,8.73,11.9,10.52,.022,0xfd913b,glow,bloom);
  for(const s of [-1,1]){
    const u=9.5+1.15*s;
    facing(u-.43,9.09,u+.43,9.09,.02,2.23,0xffae57,glow,bloom);
  }
  // A blade above the short side of the lobby points to the turn.
  facing(13.14,8.60,13.14,4.95,2.32,2.72,0xffffff,entry);
  facing(13.14,8.60,13.14,4.95,2.74,3.51,0xffffff,cinemas);
  facing(13.14,8.60,13.14,4.95,3.51,3.56,cream);
  facing(13.155,9.80,13.155,4.2,2.28,3.95,0x639ead,glow,bloom);

  // West end. The traffic underpass splits into two one-way bores with a
  // pedestrian entrance between them. Facing down the road, left is +Z.
  const football=batch();
  {
    const {x,z,y}=pitch,navy=0x0b1e2c,green=0x125049,steel=0x437777;
    const mint=0x75ffdc,ice=0xddfffb,honey=0xffcb6a;
    function panel(u,v,h,w,d,tex,col=0xffffff){
      wall(u,v+w/2,u,v-w/2,road+h,d,col,tex,football);
    }
    function flare(u,v,h,w,d,col){
      wall(u,v+w/2,u,v-w/2,road+h-d/2,d,col,glow,bloom);
    }
    // Recede into black behind several progressively dimmer arches. The
    // lights, kerbs and steel ribs are outside the cars' wheel and mirror paths.
    // Set the entrance lintel back from the arches so a jump beneath
    // the marquee clears the lamps, even at the end of the handrails.
    box(-18.1,road+2.77,z,2.64,.065,1.76,navy,iron);
    box(-18.6,road,z,1.74,2.81,1.71,ink,green);
    for(const s of [-1,1]){
      const lane=z+s*1.65,edge=z+s*2.74;
      box(-18.1,road+2.41,z+s*1.89,2.64,.43,2.14,navy,iron);
      box(-17.15,road+2.728,z+s*.645,.52,.04,.05,ice,mint);
      wall(-19.38,lane+1,-19.38,lane-1,road-.018,2.46,0x0d0c1a,white,solid,0x050714);
      box(-18.09,road,s>0?-9.136:edge,2.62,2.53,s>0?.36:.44,ink,iron,steel);
      box(-18.09,road,z+s*.867,2.62,2.46,.08,navy,green);
      for(let j=0;j<4;j++){
        const a=-16.86-j*.783,rib=[steel,0x2c3950,0x202239,0x141123][j];
        const lamp=[0xffe1b4,0xe59462,0x935342,0x532c34][j];
        const point=(t,d=0)=>[a,road+1.62+(.68+d)*Math.sin(t),lane+(.74+d)*Math.cos(t)];
        for(let i=0;i<12;i++){
          const t=i*Math.PI/12,b=(i+1)*Math.PI/12;
          quad(point(t),point(b),point(b,.16),point(t,.16),rib);
          const l=point(t),r=point(b);
          quad(l,r,[a-.18,r[1],r[2]],[a-.18,l[1],l[2]],j?navy:green);
        }
        for(const sign of [-1,1]){
          box(a,road,lane+sign*.79,.18,1.63,.102,iron,rib);
          box(a+.103,road+.34,lane+sign*.784,.037,.25,.082,lamp);
        }
        box(a,road+2.24,lane,.27,.068,.39,lamp,lamp);
        flare(a+.15,lane,2.27,1.68,1.81,lamp);
        pool(a+.23,lane,1.51,1.65,road+.015,j?0x853f27:0xf98c4b);
      }
      if(s<0){
        box(-16.89,road,z-2.76,.39,2.69,.36,navy,green,gold);
        for(const h of [.13,.44,2.23])box(-16.89,road+h,z-2.76,.43,.065,.403,brass,gold,honey);
        box(-16.68,road+.63,z-2.76,.031,1.36,.088,mint);
        flare(-16.63,z-2.76,1.29,1.32,3.1,0x3cc6a3);
      }
      // Set the glow of the gate lights into the wet asphalt.
      pool(-16.38,lane,3.91,2.97,road+.023,0x299475);
      pool(-15.92,z+s*2.47,3.3,.45,road+.025,0x8fe5c3);
    }

    // The approach is a raised island with an open end for crossing
    // from either pavement. The guide rails protect the final steps.
    box(-14.77,road,z,6.08,y-road,1.8,iron,navy,0x304750);
    for(let j=0;j<6;j++)floor(-12.24-j*1.005,z,.995,1.74,y+.002,0xe1efed,stone);
    for(const s of [-1,1]){
      const edge=z+s*.801;
      floor(-14.65,edge,5.74,.035,y+.006,honey);
      for(let j=0;j<11;j++)wall(-11.76-j*.53,z+s*.903,-12.18-j*.53,z+s*.903,
        road+.037,.065,j%2?0xeda858:0x826755);
      furniture.push([-17.48,-13.49,edge-.067,edge+.067]);
      for(let j=0;j<5;j++){
        const u=-13.57-j*.964;
        box(u,y,edge,.097,.68,.085,green,steel,gold);
        box(u,y+.084,edge,.13,.042,.131,brass,gold);
        box(u,y+.55,edge,.116,.096,.115,ice,mint);
        flare(u+.061,edge,.73,.69,1.06,0x39ccac);
        pool(u,edge,1.14,.95,y+.011,0x37bc98);
      }
      for(const h of [.277,.669])box(-15.47,y+h,edge,3.93,.041,.058,h>.3?gold:steel,brass,honey);
      // Lit reveal and the tiny gold corner strips on the door posts.
      box(x+.073,y,z+s*.811,.193,2.34,.054,gold,mint);
      flare(x+.19,z+s*.8,1.33,1.17,3.42,0x28a89c);
      for(let j=0;j<3;j++){
        const u=-12.59+j*.327;
        quad([u,y+.008,z],[u+.164,y+.008,z+s*.29],[u+.254,y+.008,z+s*.29],[u+.09,y+.008,z],mint);
      }
    }
    const turf=[6,1176,748,2040];
    quad([x+1.16,y+.009,z+.67],[x+1.16,y+.009,z-.67],[x,y+.009,z-.67],[x,y+.009,z+.67],0xfff4cd,turf,football);
    pool(x+.75,z,2.81,2.17,y+.017,0x81bb77);
    panel(-17.43,z,2.40,1.64,.41,[6,749,744,1140]);
    for(const s of [-1,1]){
      box(-16.76,road+2.44,z+s*1.97,.21,.425,2.25,iron,green);
      for(let i=0;i<3;i++)box(-16.65,road+2.56,z+s*(1.29+i*.38),.027,.071,.25,honey);
    }
    // A miniature floodlit end of the pitch. Rake the turf upwards behind
    // the marquee like a shop display so the white lines read from the road.
    const deck=road+3.89,back=deck+1.08;
    box(-18.13,road+2.83,z,2.54,1.06,6.18,navy,iron,green);
    panel(-16.59,z-.39,2.85,5.24,1.035,[6,12,2042,708]);
    for(const h of [2.803,3.883]){
      box(-16.7,road+h,z,.37,.063,6.22,green,brass,gold);
      box(-16.502,road+h+.012,z,.029,.031,6.16,mint);
    }
    flare(-16.46,z,3.4,8.2,2.08,0x2b8c7f);
    quad([-16.83,deck,z+3.06],[-16.83,deck,z-3.06],[-19.31,back,z-3.06],[-19.31,back,z+3.06],0xffffff,turf,football);
    panel(-19.33,z,3.77,6.13,3.25,[1238,749,2040,2026],0x929fb4);
    for(const s of [-1,1]){
      const v=z+s*3;
      wall(-19.36,v,-16.83,v,deck,2.59,green,white,solid,navy);
      box(-16.9,deck,v,.21,2.67,.166,steel,green,gold);
      box(-16.782,deck,v,.028,2.58,.051,s>0?0xff4354:0x399bff);
      const a=z+s*1.87;
      panel(-17.28,a,4.37,.81,1.31,[770,754,1214,1800]);
      for(const h of [4.31,5.72])box(-17.29,road+h,a,.07,.045,.86,brass,gold,honey);
      for(const u of [-17.24,-18.36,-19.09])box(u,deck+2.53,a,.077,.077,1.22,steel,mint,honey);
      // Goal posts and a taut depth of net behind the crossbar.
      box(-18.15,back-.52,z+s*1.34,.088,1.52,.068,ice);
      for(let n=0;n<7;n++)wall(-18.18,z+s*1.34,-18.68,z+s*1.34,back-.26+n*.18,.015,0x91c9bd);
      // Separate floodlight banks high above the scarlet and blue wings.
      box(-17.26,deck+2.62,a,.107,1.1,.089,steel,iron);
      box(-17.21,deck+3.06,a,.155,.65,1.29,ink,steel,gold);
      for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
        box(-17.109,deck+3.125+j*.28,a+i*.244,.084,.204,.19,0xc4e5f5,0xffffff);
      }
      flare(-17.01,a,7.27,4.8,3.75,0x9be6fa);
      flare(-17,a,7.27,2.39,1.45,0x9be6fa);
      flare(-17.15,a,4.21,2.07,3.34,s>0?0xff3637:0x2998ff);
    }
    for(let i=-9;i<=9;i++)wall(-18.7,z+i*.14,-18.7,z+i*.14+.015,back-.27,1.29,0x98bdbc);
    for(let j=0;j<8;j++)wall(-18.7,z-1.34,-18.7,z+1.34,back-.25+j*.18,.014,0x96c1bc);
    box(-18.15,back+.98,z,.091,.082,2.76,ice);
    // Trim each corner off an icosahedron for the football's dark
    // pentagons and pale hexagons, lit from the two banks above.
    const shell=new T.IcosahedronGeometry(.395),points=shell.attributes.position;
    const centre=new T.Vector3(-17.25,deck+.64,z-.45);
    for(let i=0;i<points.count;i+=3){
      const face=[0,1,2].map(n=>new T.Vector3().fromBufferAttribute(points,i+n));
      const tint=face.reduce((v,p)=>v.add(p),new T.Vector3()).normalize();
      const whitePanel=new T.Color(0xfffff6).multiplyScalar(.71+.35*tint.y+.08*tint.x);
      const hub=centre.clone().addScaledVector(tint,.314).toArray();
      const at=(a,b,t)=>face[a].clone().lerp(face[b],t).add(centre).toArray();
      for(let j=0;j<3;j++){
        const k=(j+1)%3,h=(j+2)%3;
        const a=at(j,k,1/3),b=at(j,h,1/3),tip=centre.clone().addScaledVector(face[j],.865).toArray();
        quad(tip,a,b,tip,0x0b1631);
        quad(a,at(k,j,1/3),hub,b,whitePanel);
      }
    }
    shell.dispose();
    box(-18.16,deck+2.61,z,2.68,.142,6.23,green,iron,steel);
    box(-16.796,deck+2.61,z,.066,.052,6.17,honey);
    for(let j=-6;j<=6;j++)box(-16.85,deck+2.53,z+j*.445,.063,.081,.123,ice,mint);
  }
  // Lamps under the eastern railway hide the far end of the road.
  {
    const edge=15.36;
    const z=-11.65;
    wall(edge,-8.32,edge,-14.82,road-.05,4.04,0x100f21,white,solid,0x211a33);
    box(edge-1.06,road+3.44,z,2.35,.98,7.6,0x2e2341,0x31314a,0x4b4762);
    for(let j=0;j<3;j++){
      const x=edge-(.12+j*.91);
      box(x,road+3.20,z,.16,.29,7.57,0x221d30,0x16182c);
      for(const v of [-14.58,-8.39]){
        if(j>0&&v===-14.58)continue;
        box(x,road,v,.25,3.36,.31,0x272237,0x302a42);
        box(x,road+.18,v,.36,.39,.43,iron,brass);
        box(x,road+2.31,v,.27,.49,.33,0xfec590,0xffedbf);
        halo(x,road+2.55,v+.18,1.81,2.73,0xffab67);
        pool(x,v,3.61,2.97,road+.017,0xefa35a);
        rounds.push([x,v,.24]);
      }
      for(const v of [-10.15,-13.16]){
        box(x,road+3.122,v,.51,.058,1.15,cream,0xffe1a0,pearl);
        wall(x-.29,v-.94,x-.29,v+.94,road+2.36,1.49,0xffb276,glow,bloom);
        pool(x,v,2.6,1.54,road+.012,0xeb884b);
      }
    }
    for(const h of [3.6,4.22,4.43])box(edge-1.16,road+h,z,2.42,.072,7.81,brass,0x82565b,gold);
    for(let i=0;i<=16;i++){
      const v=-15.36+i*.469;
      box(edge-2.32,road+3.66,v,.15,.55,.064,ink,iron);
    }
    wall(edge-2.43,-10.30,edge-2.43,-13.13,road+3.66,.53,0x342136);
    for(const v of [-10.31,-13.12])box(edge-2.45,road+3.70,v,.071,.44,.053,coral,cream);
  }
  // Durable curb face under the new paving. The warm trim follows the
  // existing crossings, stopping short of the two side-street shops.
  wall(-11.9,-8.12,11.31,-8.12,road,pavement-road,0x39273e,white,solid,0x71607b);
  for(let j=-11;j<11;j++){
    if(Math.abs(j+.5)>7&&Math.abs(j+.5)<10)continue;
    wall(j+.043,-8.126,j+.957,-8.126,road+.044,.061,j%2?0xb08157:0x4f435c);
  }
  // Close off the workshop yards beyond the last visible alley bend.
  dwellings(-19.3,-28.79,-10.82,-28.79,-12.19,5,6,2,0xbcc0d8);
  dwellings(5.83,-23.39,11.29,-23.39,-12.19,6,4,2,0xb3a5d1);
  wall(-15.725,-20.31,-15.725,-16.89,-12.04,.24,iron);
  wall(10.143,-20.12,10.143,-16.19,-12.04,.24,iron);
  wall(4.99,-19.719,4.99,-22.96,-12.07,5.33,0xc9cee5,brick);
  // Doorways and cinema glass sit above these slipper strips.
  wall(4.99,-17.045,9.56,-17.045,-11.9,.13,0x5e4458);
  wall(4.99,-17.045,4.99,-19.70,-11.9,.13,0x43374a);
  wall(9.56,-17.045,9.56,-19.70,-11.9,.13,0x43374a);
  wall(-15.84,-19.28,-11.58,-19.28,-11.9,.13,0x40384a);
  wall(-11.58,-16.9,-11.58,-19.28,-11.9,.13,0x40384a);
  for(const [l,r] of [[-20,-6.4],[-3.08,18]])wall(l,-16.901,r,-16.901,-11.90,.13,0x514251);
  // One draw call per texture, with a separate pass for additive glows.
  function finish(b,texture,name,light=false){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    geometry.setAttribute('color',new T.Float32BufferAttribute(b.color,3));
    geometry.setIndex(b.index);
    const material=new T.MeshBasicMaterial({map:texture,vertexColors:true,toneMapped:false,
      side:T.DoubleSide,transparent:light,forceSinglePass:true,depthWrite:!light,
      blending:light?T.AdditiveBlending:T.NormalBlending});
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;if(light)mesh.renderOrder=-1;group.add(mesh);
  }
  finish(solid,map,'Plaza, apartment entrance and cinema canopy');
  finish(flats,district,'Apartments above the street');
  finish(football,footballSigns(T),'Dink Donk FC');
  finish(bloom,map,'Light on the wet plaza',true);
  return {group,door,cinema,chess,pitch,clear,height,top,rounds,fadeCrowd:crowdFade(T,city,city),
    furniture:furniture.concat(benches.map(bench=>bench.bounds))};
}

// One small print sheet for the enamel, club crest, pitch and distant stand.
function footballSigns(T){
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=512;
  const c=sheet.getContext('2d'),mint='#80ffe0',amber='#ffcf74',navy='#0a2530';
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  function type(str,x,y,size,width,col){
    c.font='italic 900 '+size+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=col;c.fillText(str,x,y,width);
  }
  function path(points,fill){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function shield(x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    for(const [r,col] of [[1,amber],[.92,navy],[.87,mint],[.83,'#11635e']]){
      c.save();c.scale(r,r);
      path([[-54,-51],[0,-62],[54,-51],[51,23],[34,45],[0,68],[-34,45],[-51,23]],col);
      c.restore();
    }
    for(const s of [-1,1])rect(s*25-3,-40,6,64,navy);
    c.fillStyle='#fffadd';c.beginPath();c.arc(0,-6,38,0,Math.PI*2);c.fill();
    path([[0,-23],[16,-11],[10,8],[-10,8],[-16,-11]],navy);
    for(let n=0;n<5;n++){
      path([[-1,-21],[1,-21],[1,-35],[-1,-35]],navy);
      path([[0,-31],[-12,-41],[0,-44],[12,-41]],navy);
      c.translate(0,-6);c.rotate(Math.PI*.4);c.translate(0,6);
    }
    path([[0,50],[-16,38],[16,38]],amber);c.restore();
  }
  rect(0,0,1024,512,navy);
  const enamel=c.createLinearGradient(0,0,0,180);
  enamel.addColorStop(0,'#062438');enamel.addColorStop(.6,'#116057');enamel.addColorStop(1,navy);
  rect(0,0,1024,180,enamel);
  for(let i=0;i<26;i++)rect(6+40*i,0,14,180,'#010f1d36');
  for(const y of [13,164])rect(15,y,994,3,amber);
  shield(930,86,1.04);
  c.shadowBlur=14;c.shadowColor=mint;
  type('DINK DONK FC',433,94,123,788,'#e6fff7');
  c.shadowBlur=0;
  rect(0,186,374,102,'#091f2b');type('3 v 3',187,241,84,227,amber);
  for(const s of [-1,1])for(let j=0;j<3;j++)rect(187+s*121,218+j*15,s*(44-j*9),6,mint);
  rect(379,185,233,269,'#131c30');
  for(let j=0;j<10;j++)rect(389+j*22,185,12,269,'#234253');
  shield(496,312,1.78);
  for(let j=0;j<10;j++)rect(j*38,292,38,220,j%2?'#238f59':'#35ad62');
  let seed=1517;
  const noise=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let j=0;j<7400;j++)rect(noise()*372,292+noise()*220,1,3,noise()<.5?'#10352555':'#aaff993a');
  c.strokeStyle='#e6ffda';c.lineWidth=4;
  c.strokeRect(10,308,358,220);c.strokeRect(62,308,254,118);c.strokeRect(128,308,122,49);
  c.beginPath();c.arc(189,395,51,.66,Math.PI-.66);c.stroke();
  rect(186,392,6,6,'#eeffdd');
  for(let j=0;j<11;j++){
    const y=202+j*24;
    rect(616,y,408,3,'#345496');
    for(let i=0;i<47;i++){
      const x=616+9*i+noise()*4;
      rect(x,y+5,5,5,noise()>.6?'#ffe8c3':'#7590b6');
      rect(x-1,y+11,7,10,noise()>.42?(i>22?'#1771d8':'#c73047'):'#667487');
    }
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}
