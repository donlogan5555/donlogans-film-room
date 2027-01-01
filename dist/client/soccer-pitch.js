// Cinema Row's three-a-side pitch.
// +Z is the red end. Visitors arrive on the west touchline.
const pi=Math.PI,sides=[-1,1];
const colors={red:'#ff4354',blue:'#399bff',mint:'#86ffce',gold:'#ffcb79',ivory:'#fff6d9'};
const team=s=>s>0?colors.red:colors.blue;
const ink=0x11182a,steel=0x465779,edge=0x8294ae,cream=0xe7effa;

export function createPitch(T,redraw=()=>{}){
  let seed=34075;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const scene=new T.Scene();
  scene.name='Dink Donk FC';
  scene.background=new T.Color(0x070e24);
  const layer=name=>{const group=new T.Group();group.name=name;scene.add(group);return group};
  const west=layer('Visitors and dugouts'),east=layer('Grandstand'),ends=sides.map(s=>layer(s>0?'Red goal':'Blue goal'));
  const rail=layer('West rebound boards');
  const doors=[{x:-12.25,y:0,z:0,yaw:pi/2,width:1.9,height:2.64}];
  function clear(x,z,r=.225){
    if(Math.abs(Math.abs(z)-7.65)<3.36+r&&x<-11.62+r)return false;
    return x>=-12.05+r&&x<=-9.61-r&&Math.abs(z)<=14.5-r;
  }
  const waypoints=[-13,-7,0,7,13].map(z=>({x:-10.88,z}));
  const g=builder(T);
  const pitch=grass(T,rand),apron=paving(T,rand),ads=advertising(T),nets=netMaps(T);
  const signs=signage(T),score=scoreboard(T,redraw);
  g.flat(scene,0,0,0,19,30,pitch);
  g.flat(scene,-10.9,.001,0,2.8,30,apron);
  g.box(scene,0,-.16,0,88,.3,88,0x181c2a);
  district(T,scene,g,rand);
  fences(g,rail,east,ends,nets,ads,signs);
  dugouts(g,west,signs);
  const crowd=terrace(T,g,east,rand,signs,score.map,redraw);
  towers(T,g,scene,rand);
  g.finish();

  // The buildings and turf have baked light. These lights are for players,
  // the match ball and other 3D visitors shared with the rest of the block.
  const key=new T.DirectionalLight(0xfffae2,1.68),rim=new T.DirectionalLight(0xb4dfff,1.13);
  key.position.set(-7,12,6);rim.position.set(9,8,-11);
  scene.add(new T.HemisphereLight(0xe2efff,0x94c3a8,1.63),key,rim);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let time=0,last=0;
  function step(dt,eye){
    const p=eye?.position;
    const overhead=p&&p.y>3;
    // In chase view the camera can be outside the cage. Cut away only the
    // near wall, including its goal net, rather than looking through a stand.
    rail.visible=!overhead||p.x>-9.26;
    west.visible=!overhead||p.x>-11.83;
    east.visible=!overhead||p.x<9.26;
    ends[0].visible=!overhead||p.z>-14.76;
    ends[1].visible=!overhead||p.z<14.76;
    if(!reduced&&east.visible&&Number.isFinite(dt)){
      time+=dt;
      if(time-last>1/18){last=time;crowd(time);redraw()}
    }
  }
  return {scene,group:west,doors,clear,height:()=>0,eyeHeight:1.55,waypoints,step,updateScore:score.update};
}

// The four boundaries must be independently drawable, even on a phone.
// Combine all fixed ironwork on each side into one vertex-colour mesh.
function builder(T){
  const boxGeo=new T.BoxGeometry(),roundGeo=new T.CylinderGeometry(1,1,1,12);
  const groups=new Map(),pose=new T.Object3D(),v=new T.Vector3(),color=new T.Color();
  const up=new T.Vector3(0,1,0);
  function bucket(layer,tex){
    if(!groups.has(layer))groups.set(layer,new Map());
    const list=groups.get(layer);
    if(!list.has(tex))list.set(tex,{pos:[],aux:[],indices:[]});
    return list.get(tex);
  }
  function solid(layer,geometry,col,lit){
    const {pos,aux,indices}=bucket(layer,null),start=pos.length/3;
    const {position,normal}=geometry.attributes;
    color.set(col);pose.updateMatrix();
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(pose.matrix);
      pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(normal,i).applyQuaternion(pose.quaternion);
      const f=lit?1:.64+.27*v.y+.12*Math.abs(v.x)-.07*v.z;
      aux.push(color.r*f,color.g*f,color.b*f);
    }
    for(const i of geometry.index.array)indices.push(start+i);
  }
  function box(layer,x,y,z,w,h,d,col,lit=false,yaw=0){
    pose.position.set(x,y,z);pose.rotation.set(0,yaw,0);pose.scale.set(w,h,d);
    solid(layer,boxGeo,col,lit);
  }
  function bar(layer,x,y,z,x2,y2,z2,r,col,lit=false){
    v.set(x2-x,y2-y,z2-z);
    pose.position.set((x+x2)/2,(y+y2)/2,(z+z2)/2);
    pose.scale.set(r,v.length(),r);pose.quaternion.setFromUnitVectors(up,v.normalize());
    solid(layer,roundGeo,col,lit);
  }
  // Corners run counter-clockwise from the bottom left.
  function quad(layer,map,a,b,c,d,u=0,v=0,w=1,h=1){
    const {pos,aux,indices}=bucket(layer,map),i=pos.length/3;
    pos.push(...a,...b,...c,...d);
    aux.push(u,v,u+w,v,u+w,v+h,u,v+h);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function face(layer,x,y,z,w,h,yaw,map,...uv){
    const dx=Math.cos(yaw)*w/2,dz=-Math.sin(yaw)*w/2;
    quad(layer,map,[x-dx,y-h/2,z-dz],[x+dx,y-h/2,z+dz],
      [x+dx,y+h/2,z+dz],[x-dx,y+h/2,z-dz],...uv);
  }
  function flat(layer,x,y,z,w,d,map){
    quad(layer,map,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]);
  }
  function finish(){
    for(const [layer,list] of groups)for(const [map,{pos,aux,indices}] of list){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute(map?'uv':'color',new T.Float32BufferAttribute(aux,map?2:3));
      geo.setIndex(indices);
      const mat=new T.MeshBasicMaterial({map,vertexColors:!map,toneMapped:false,...map?.userData.finish});
      const mesh=new T.Mesh(geo,mat);
      mesh.name=map?.name||'Stadium fittings';layer.add(mesh);
    }
    groups.clear();
  }
  return {box,bar,quad,face,flat,finish};
}

function texture(T,name,width,height,draw,finish){
  let map;
  if(typeof document==='undefined')map=new T.Texture();
  else{
    const el=document.createElement('canvas');el.width=width;el.height=height;
    draw(el.getContext('2d'));map=new T.CanvasTexture(el);
  }
  map.name=name;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  if(finish)map.userData.finish=finish;
  return map;
}
function fill(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function light(c,x,y,w,h,col){
  c.save();c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  fill(c,-1,-1,2,2,g);c.restore();
}
function disc(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill();
}
function type(c,text,x,y,size,w,col,blur=0){
  c.save();c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
  c.font='900 '+size+'px "Arial Black","Trebuchet MS",sans-serif';
  c.shadowColor=col;c.shadowBlur=blur;c.fillText(text,x,y,w);c.restore();
}
function gradient(c,h,...cols){
  const grad=c.createLinearGradient(0,0,0,h);
  cols.forEach((s,i)=>grad.addColorStop(i/(cols.length-1),s));return grad;
}

function grass(T,rand){
  const map=texture(T,'Floodlit artificial turf',1216,1920,c=>{
    c.save();c.scale(64,64);c.translate(9.5,15);
    for(let j=0;j<12;j++){
      const z=-15+j*2.5;
      fill(c,-9.5,z,19,2.51,j%2?'#187958':'#156b52');
      for(let i=0;i<40;i++)fill(c,-9.5,z+.0625*i,19,.024,i%2?'#fbffde0b':'#031b2609');
    }
    light(c,0,0,15,20,'#56b97961');
    for(const s of sides){
      light(c,s*9.5,0,1.8,22,'#0a132a9a');light(c,0,s*15,17,2.2,'#0a14289a');
      light(c,0,s*15,5.5,1.7,team(s)+'4d');
      for(const t of sides){
        light(c,s*5.24,t*9.43,8.2,8.7,'#dffebb42');
        light(c,s*2.55,t*14.99,.42,.91,'#06131bd3');
      }
      for(const z of [-8,0,8])light(c,s*9.5,z,1.35,2.22,'#88ffee42');
      c.save();c.translate(7.88*s,0);c.rotate(-s*pi/2);
      type(c,'DINK DONK FC',0,0,.64,5,'#dbfadc47');c.restore();
    }
    c.lineWidth=.095;c.strokeStyle='#f1ffe9ed';
    const arc=(x,z,r,a=0,b=2*pi)=>{c.beginPath();c.arc(x,z,r,a,b);c.stroke()};
    c.strokeRect(-9.32,-14.83,18.64,29.66);
    fill(c,-9.32,-.0475,18.64,.095,'#f1ffe9ed');
    arc(0,0,2.91);disc(c,0,0,.158,'#f3ffec');
    for(const s of sides){
      c.save();c.scale(1,s);
      c.strokeRect(-5.42,10.2,10.84,4.63);c.strokeRect(-3.36,13.18,6.72,1.65);
      disc(c,0,11.43,.125,'#f3ffec');
      const a=Math.asin(1.23/2.54);
      arc(0,11.43,2.54,pi+a,pi*2-a);
      arc(-9.32,14.83,.72,pi*1.5,pi*2);arc(9.32,14.83,.72,pi,pi*1.5);
      c.restore();
    }
    c.restore();
    // Fine fibres and intermittent rubber flecks, with no repeating tile.
    const data=c.getImageData(0,0,1216,1920),pixels=data.data;
    for(let i=0;i<pixels.length;i+=4){
      const k=(rand()-.48)*30;
      pixels[i]+=k*.68;pixels[i+1]+=k;pixels[i+2]+=k*.81;
    }
    c.putImageData(data,0,0);
  });
  map.anisotropy=8;return map;
}

function paving(T,rand){
  return texture(T,'Sideline apron',192,1920,c=>{
    fill(c,0,0,192,1920,'#212d42');
    for(let y=0;y<1920;y+=64){
      fill(c,0,y,192,2,'#111a29');
      fill(c,y%128?62:121,y,2,64,'#142131');
      fill(c,177,y+5,3,51,'#f3c482');
    }
    for(let i=0;i<8400;i++)fill(c,rand()*192,rand()*1920,1,2,i%2?'#1119216e':'#cfede01b');
    for(const s of sides){
      light(c,0,960+s*467,165,372,team(s)+'5a');
      for(const y of [144,694])light(c,186,960+s*y,57,134,'#59f7da36');
    }
    light(c,0,960,191,193,'#ffc67185');
    for(const x of [14,170])fill(c,x,0,2,1920,'#f4c6877b');
    c.translate(96,960);c.rotate(pi/2);type(c,'DINK DONK FC',0,0,35,325,'#fff9cba6');
  });
}

function badge(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  c.beginPath();c.moveTo(0,-1);c.lineTo(.82,-.8);c.lineTo(.78,.28);
  c.quadraticCurveTo(.61,.74,0,1);c.quadraticCurveTo(-.61,.74,-.78,.28);
  c.lineTo(-.82,-.8);c.closePath();c.fillStyle='#153e3a';c.fill();
  c.lineWidth=.056;c.strokeStyle=colors.gold;c.stroke();
  disc(c,0,-.08,.605,colors.ivory);c.translate(0,-.08);
  c.fillStyle='#09352e';c.strokeStyle='#09352e';c.lineWidth=.043;
  c.beginPath();
  for(let j=0;j<5;j++)c.lineTo(Math.sin(2*pi*j/5)*.248,-Math.cos(2*pi*j/5)*.248);
  c.closePath();c.fill();
  for(let j=0;j<5;j++){
    c.rotate(2*pi/5);fill(c,-.022,-.59,.044,.4,'#09352e');
    c.beginPath();c.moveTo(-.195,-.578);c.lineTo(0,-.439);c.lineTo(.195,-.578);c.fill();
  }
  c.restore();
}
function advertising(T){
  return texture(T,'Perimeter sponsors',2048,96,c=>{
    for(const [i,text] of ['DINK DONK FC','CINEMA ROW','DINK DONK FC','FILM ROOM'].entries()){
      c.save();c.translate(i*512,0);
      const accent=[colors.mint,colors.gold,colors.mint,'#ffc5bc'][i];
      fill(c,0,0,512,96,i%2?'#271e33':'#0c3637');
      fill(c,0,0,512,4,accent);fill(c,0,90,512,4,accent+'91');
      if(i%2){
        for(const x of [30,456])for(let j=0;j<4;j++)fill(c,x,12+19*j,25,12,accent);
        type(c,text,256,50,55,366,accent,6);
      }else{
        badge(c,55,48,37);type(c,text,284,50,51,357,accent,9);
      }
      c.restore();
    }
  });
}
function signage(T){
  // The fascia, two end banners, terrace flags and tunnel are one atlas.
  return texture(T,'Neon club signs',1536,768,c=>{
    fill(c,0,0,1536,768,'#10162b');
    fill(c,0,0,1536,192,gradient(c,192,'#0d5246','#081823','#0b3432'));
    for(const y of [6,182])fill(c,0,y,1536,4,colors.gold);
    for(const s of sides){
      badge(c,768+s*611,96,75);
      for(let j=-2;j<=2;j++)fill(c,768+s*686,95+j*16,s*(67-Math.abs(j)*15),4,colors.gold);
    }
    type(c,'DINK DONK FC',768,98,135,1034,'#9bffdb',24);
    type(c,'DINK DONK FC',768,98,135,1034,'#e6fff0',6);
    for(const s of sides){
      const x=s<0?0:768,accent=team(s);
      c.save();c.translate(x,192);
      fill(c,0,0,768,192,s<0?'#113878':'#841e36');
      light(c,384,96,522,177,accent+'a0');
      for(const d of sides)for(let j=0;j<5;j++){
        c.save();c.translate(384+d*(226+32*j),96);c.rotate(-.38);
        fill(c,-9,-86,18,172,'#fffbdd80');c.restore();
      }
      type(c,s<0?'AWAY':'HOME',384,100,124,349,colors.ivory,9);
      for(const y of [0,184])fill(c,0,y,768,8,accent);
      fill(c,0,192,768,192,s<0?'#112853':'#4d1124');
      for(let j=0;j<12;j++)fill(c,j*64,192,33,192,accent+'a0');
      badge(c,384,286,83);
      c.restore();
    }
    fill(c,0,576,1536,192,'#102b32');
    for(const y of [585,756])fill(c,10,y,1516,5,colors.gold);
    type(c,'CINEMA ROW',768,679,127,1060,'#ffdfa0',15);
    for(const x of [144,1392])badge(c,x,673,74);
  });
}
function scoreboard(T,redraw){
  const map=texture(T,'Live match score',768,210,()=>{});
  let last;
  function update(red,blue){
    const key=red+'-'+blue;
    if(key===last)return;
    map.name='Dink Donk FC · '+key;
    if(map.image){
      const c=map.image.getContext('2d');
      fill(c,0,0,768,210,'#090f1d');
      for(const x of [36,729])fill(c,x,23,4,164,x<300?colors.red:colors.blue);
      for(const s of sides){
        const x=384-s*215;
        light(c,x,125,182,150,team(s)+'49');
        type(c,s>0?'HOME':'AWAY',x,40,37,212,team(s),8);
        type(c,String(s>0?red:blue),x,130,129,200,colors.ivory,11);
      }
      badge(c,384,93,56);type(c,'3  v  3',384,173,26,117,colors.gold);
      map.needsUpdate=true;
    }
    if(last!==undefined)redraw();last=key;
  }
  update(0,0);
  return {map,update};
}

function netMaps(T){
  function net(goal){
    const map=texture(T,goal?'Woven goal net':'Diamond chain link',256,256,c=>{
      c.lineWidth=goal?4.4:2.2;c.strokeStyle=goal?'#f1fcff':'#68899d';
      c.beginPath();
      for(let j=-8;j<=16;j++){
        const x=j*32;
        if(goal){c.moveTo(x,0);c.lineTo(x,256);c.moveTo(0,x);c.lineTo(256,x)}
        else{c.moveTo(x,0);c.lineTo(x+256,256);c.moveTo(x,0);c.lineTo(x-256,256)}
      }
      c.stroke();
    },{side:goal?T.DoubleSide:T.FrontSide,transparent:true,depthWrite:false,
      forceSinglePass:true,opacity:goal?.88:.38});
    map.wrapS=map.wrapT=T.RepeatWrapping;
    return map;
  }
  return {goal:net(true),fence:net(false)};
}

function fences(g,west,east,ends,nets,ads,signs){
  for(const [i,s] of sides.entries()){
    const side=s<0?west:east,end=ends[i],z=s*15,yaw=s>0?pi:0,accent=team(s);
    // 1.2 m solid rebound panels, top capping and laced mesh above.
    g.box(side,s*9.545,.6,0,.09,1.2,30,ink);
    g.face(side,s*9.494,.592,0,30,1.11,-s*pi/2,ads);
    g.face(side,s*9.55,3.1,0,30,3.8,-s*pi/2,nets.fence,0,0,15,1.9);
    // Padded back of the rebound boards, seen up close from the apron.
    if(s<0){
      g.box(side,-9.596,1.113,0,.018,.02,30,colors.mint,true);
      for(let j=-7;j<=7;j++){
        const z=j*2;
        g.box(side,-9.599,.611,z,.022,.929,1.989,0x23414d);
        g.box(side,-9.611,1.024,z,.006,.019,1.966,0x77948d);
        for(const t of sides){
          g.box(side,-9.611,.598,z+.956*t,.006,.816,.016,0x112636);
          for(const y of [.23,.963])g.box(side,-9.617,y,z+.893*t,.013,.036,.036,edge);
        }
      }
    }
    for(const y of [.064,1.177,5])g.box(side,s*9.54,y,0,.106,.065,30,y>4?steel:edge);
    for(let j=0;j<=10;j++){
      const at=j*3-15;
      // Keep the support out of the middle of the entrance sightline.
      if(at===0)continue;
      g.box(side,s*9.57,2.52,at,.091,5.04,.071,steel);
      for(const y of [.2,1.1])g.box(side,s*9.493,y,at,.012,.1,.048,edge);
    }
    for(const t of sides){
      g.box(end,t*6,.6,s*15.045,7,1.2,.09,ink);
      g.face(end,t*6,.592,s*14.993,6.96,1.11,yaw,ads,t<0?0:.25,0,.25,1);
      g.face(end,t*6,3.11,s*15.05,6.96,3.78,yaw,nets.fence,0,0,3.48,1.89);
      for(const y of [.064,1.177])g.box(end,t*6,y,z,6.97,.062,.084,accent,true);
      g.box(end,t*6,2.52,s*15.12,.082,5.04,.077,steel);
    }
    g.face(end,0,3.692,s*15.06,5.04,2.62,yaw,nets.fence,0,0,2.52,1.31);
    g.box(end,0,5,s*15.075,19,.083,.099,edge);
    goal(g,end,s,nets.goal);
    // Raised supporter banners behind each goal mark the attacking end.
    g.box(end,0,1.67,s*18.86,25,3.34,.32,ink);
    for(const t of sides){
      for(const x of [2.96,8.87])g.box(end,x*t,3.79,s*18.79,.157,3.7,.217,steel);
      g.face(end,t*5.94,3.91,s*18.635,5.72,1.425,yaw,signs,s<0?0:.5,.25,.5,.25);
      g.box(end,t*5.94,4.71,s*18.7,5.92,.082,.13,accent,true);
      g.box(end,t*5.83,2.81,s*18.68,6.15,.029,.14,edge);
    }
    g.box(end,0,4.027,s*18.75,6.09,1.87,.24,ink);
    g.face(end,0,4.027,s*18.61,5.89,1.57,yaw,signs,s<0?0:.5,.5,.5,.25);
    g.box(end,0,4.996,s*18.77,6.08,.07,.27,accent,true);
  }
}

function goal(g,layer,s,net){
  const z=15*s,rear=16.6*s;
  g.box(layer,0,-.016,s*15.81,5.1,.026,1.62,0x145941);
  g.bar(layer,-2.56,2.36,z,2.56,2.36,z,.06,cream,true);
  for(const t of sides){
    const x=t*2.56;
    g.bar(layer,x,0,z,x,2.36,z,.06,cream,true);
    for(const h of [.046,2.346])g.bar(layer,x,h,z,x,h,rear,.033,edge);
    g.bar(layer,x,.02,rear,x,2.36,rear,.034,edge);
    g.bar(layer,x,.05,z,x,.32,z,.063,team(s),true);
    g.quad(layer,net,[x,0,z],[x,0,rear],[x,2.32,rear],[x,2.32,z],0,0,1.375,2);
  }
  for(const h of [.04,2.34])g.bar(layer,-2.56,h,rear,2.56,h,rear,.033,edge);
  // A shallow sag between the steel crossbars keeps the top net off the ball.
  for(let i=0;i<12;i++){
    const x=(i-6)*5.12/12,x2=(i-5)*5.12/12;
    const a=2.34-.115*Math.sin(i*pi/12),b=2.34-.115*Math.sin((i+1)*pi/12);
    g.quad(layer,net,[x,0,rear],[x2,0,rear],[x2,b,rear],[x,a,rear],i*.375,0,.375,2);
    g.quad(layer,net,[x,a,rear],[x2,b,rear],[x2,2.34,z],[x,2.34,z],i*.375,0,.375,1.375);
  }
}

function dugouts(g,group,signs){
  g.box(group,-12.443,1.815,0,.31,3.63,30,0x142237);
  g.box(group,-12.138,3.63,0,.958,.125,30,steel);
  g.box(group,-11.693,3.574,0,.077,.051,29.96,colors.mint,true);
  g.box(group,-12.341,4.17,0,.242,1.12,8.5,ink);
  g.face(group,-12.21,4.17,0,8.37,1.01,pi/2,signs,0,.002,1,.246);
  for(const s of sides){
    const z=s*7.65,accent=team(s);
    g.box(group,-10.91,.51,s*14.66,2.61,1.02,.12,ink);
    g.box(group,-10.91,1.05,s*14.66,2.61,.06,.14,edge);
    // Six bucket seats recessed into the tunnel wall.
    g.box(group,-12.286,1.56,z,.061,2.81,6.89,steel);
    g.box(group,-12.24,1.54,z,.06,2.641,6.74,ink);
    for(let j=0;j<6;j++){
      const at=z+j*1.01-2.525;
      g.box(group,-12.13,.894,at,.143,.732,.818,accent);
      g.box(group,-11.934,.504,at,.571,.145,.817,accent);
      for(const t of sides)g.box(group,-11.99,.614,at+t*.397,.391,.111,.054,ink);
      g.box(group,-11.933,.226,at,.127,.452,.134,steel);
    }
    for(const t of sides){
      g.box(group,-12.08,1.376,z+t*3.3,.258,2.75,.086,steel);
      g.box(group,-11.935,1.42,z+t*3.3,.052,2.38,.077,accent,true);
      g.bar(group,-12.06,2.12,z+t*3.3,-11.2,2.838,z+t*3.3,.036,edge);
    }
    g.box(group,-11.737,2.864,z,1.42,.116,6.91,steel);
    g.box(group,-11.025,2.887,z,.049,.106,6.94,accent,true);
    g.box(group,-11.728,2.792,z,.137,.034,5.77,0xffecd7,true);
    g.face(group,-12.185,1.923,z,3.57,.865,pi/2,signs,s<0?0:.5,.501,.5,.248);
    g.face(group,-12.269,1.908,s*12.78,2.9,.72,pi/2,signs,s<0?0:.5,.251,.5,.248);
    for(const dz of [1.81,3.66,11.56,14.42]){
      g.box(group,-12.228,1.716,s*dz,.123,3.42,.159,steel);
      g.box(group,-12.15,1.918,s*dz,.044,2.34,.063,dz<2?colors.gold:accent,true);
    }
  }
}

function terrace(T,g,group,rand,signs,score,redraw){
  g.box(group,16.05,2.8,0,.4,5.6,30.4,ink);
  g.box(group,13.347,6.14,0,6.12,.313,30.7,0x17253b);
  g.box(group,10.265,5.958,0,.134,.108,30.6,colors.mint,true);
  for(let j=-5;j<=5;j++){
    const z=j*2.95;
    g.box(group,15.64,3,z,.191,6,.168,steel);
    g.box(group,13.082,5.922,z,5.39,.145,.157,edge);
    g.bar(group,15.64,4.56,z,12.97,5.907,z,.081,steel);
    g.box(group,11.43,5.87,z,.824,.099,.371,0xe8faff,true);
  }
  for(const s of sides){
    const accent=team(s);
    g.box(group,10.391,6.385,s*11.154,.139,.971,7.617,ink);
    g.face(group,10.31,6.385,s*11.154,7.451,.919,-pi/2,signs,s<0?0:.5,.25,.5,.25);
    g.box(group,10.386,6.926,s*11.16,.153,.059,7.492,accent,true);
    g.bar(group,10.167,1.297,s*3.855,15.28,4.337,s*3.855,.037,edge);
    for(let j=0;j<8;j++){
      const x=10.17+.728*j;
      g.box(group,x,.853+j*.171,s*2.263,.722,1.705+j*.342,3.02,steel);
      g.box(group,x-.354,1.708+j*.342,s*2.263,.022,.021,2.925,accent,true);
    }
    for(const z of [5.08,10.8,14.46])g.box(group,10.712,2.98,s*z,.12,5.942,.12,steel);
  }
  g.box(group,10.397,6.861,0,.323,1.976,14.92,ink);
  g.face(group,10.224,6.861,0,14.731,1.842,-pi/2,signs,0,.751,1,.248);
  g.box(group,11.31,3.58,0,.526,2.415,8.027,ink);
  g.box(group,11.036,3.58,0,.046,2.274,7.87,colors.gold,true);
  g.face(group,11.003,3.58,0,7.818,2.207,-pi/2,score);
  for(const z of [-3.16,3.16])g.box(group,11.31,2.83,z,.195,5.66,.162,steel);
  g.face(group,10.213,1.585,0,4.43,1.107,-pi/2,signs,0,.25,.5,.25);
  const people=[];
  for(let j=0;j<5;j++){
    const x=10.61+j*1.041,y=1.085+.635*j;
    for(const s of sides){
      g.box(group,x,y/2,s*9.468,1.058,y,10.868,0x354360);
      g.box(group,x-.527,y-.062,s*9.47,.035,.083,10.803,edge);
      for(let k=0;k<11;k++){
        const z=s*(4.59+k*.965),tint=rand()<.72?team(s):0x394765;
        g.box(group,x,y+.158,z,.662,.255,.825,tint);
        g.box(group,x+.267,y+.415,z,.13,.57,.83,tint);
        if(rand()<.11)continue;
        people.push({x:x-.084,y:y+.706,z,size:.771+rand()*.164,phase:rand()*9});
        g.box(group,x-.276,y+.364,z,.271,.209,.602,rand()>.68?colors.ivory:team(s));
      }
    }
  }
  return fans(T,group,people,redraw);
}

// All supporters, including their short waves of jumping, share one atlas and
// one draw call. Reuse the small transparent emotes already in Cinema Row.
function fans(T,group,people,redraw){
  const cast=['ComfyCat','ComfyDog','ComfyFerret','pepeSmug','YeeSmug','nathanPEPE',
    'OhNo','ComfyBuddy','KEK','YEE','nathanYee','FeelsBirthdayMan'];
  const map=texture(T,'Supporters',512,384,()=>{});
  if(map.image&&typeof Image!=='undefined'){
    const c=map.image.getContext('2d');
    cast.forEach((name,i)=>{
      const image=new Image();
      image.onload=()=>{
        const scale=122/Math.max(1,image.width,image.height);
        const w=image.width*scale,h=image.height*scale;
        c.drawImage(image,128*(i%4)+(128-w)/2,128*Math.floor(i/4)+125-h,w,h);
        map.needsUpdate=true;redraw();
      };
      image.src=new URL('./hoppers/'+name+'.png',import.meta.url).href;
    });
  }
  const pos=[],uv=[],indices=[];
  for(const [i,{x,y,z,size}] of people.entries()){
    const actor=(i*7+Math.floor(i/11)*3)%cast.length;
    const u=(actor%4)/4,v=1-(Math.floor(actor/4)+1)/3;
    const w=size/2,dx=-z*.019;
    pos.push(x-dx,y-w,z-w, x+dx,y-w,z+w, x+dx,y+w,z+w, x-dx,y+w,z-w);
    uv.push(u,v,u+.25,v,u+.25,v+1/3,u,v+1/3);
    const k=i*4;
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  const vertices=new T.Float32BufferAttribute(pos,3);vertices.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',vertices);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  const crowd=new T.Mesh(geo,new T.MeshBasicMaterial({map,alphaTest:.38,toneMapped:false}));
  crowd.name='Cinema Row supporters';group.add(crowd);
  return time=>{
    for(const [i,person] of people.entries()){
      const wave=Math.max(0,Math.cos(time*1.12+person.z*.3));
      const jump=.028*Math.sin(time*2.3+person.phase)+wave*wave*.203*Math.max(0,Math.sin(time*8+person.phase));
      for(let j=0;j<4;j++)vertices.setY(i*4+j,pos[i*12+3*j+1]+jump);
    }
    vertices.needsUpdate=true;
  };
}

function towers(T,g,scene){
  const lamps=texture(T,'Floodlight arrays',512,208,c=>{
    fill(c,0,0,512,208,'#1a243e');
    for(let j=0;j<3;j++)for(let i=0;i<7;i++){
      const x=43+i*71,y=40+j*64;
      fill(c,x-32,y-29,64,58,'#91bbe0');fill(c,x-28,y-25,56,50,'#edfaff');
      light(c,x,y,57,57,'#d7f8ffdf');
      for(let k=-2;k<=2;k++)fill(c,x+k*10-2,y-18,4,36,'#ffffff');
    }
  });
  const halo=texture(T,'Light spill',256,256,c=>{
    light(c,128,128,128,128,'#5aaaff40');
    light(c,128,128,102,68,'#80d5ff51');
    light(c,128,128,73,42,'#d5f0ff75');
  },{blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  for(const s of sides)for(const t of sides){
    const x=s*15.91,z=t*19.81,yaw=Math.atan2(-x,-z),ux=Math.cos(yaw),uz=-Math.sin(yaw);
    const nx=Math.sin(yaw),nz=Math.cos(yaw);
    for(const d of sides){
      g.bar(scene,x+ux*d*.62,0,z+uz*d*.62,x+ux*d*.344,11.16,z+uz*d*.344,.092,steel);
      g.bar(scene,x+ux*d*.352,9.62,z+uz*d*.352,x+ux*d*1.95,11.04,z+uz*d*1.95,.053,edge);
    }
    for(let i=0;i<12;i++){
      const a=(.606-i*.022)*(i%2?1:-1);
      g.bar(scene,x-ux*a,.5+i*.835,z-uz*a,x+ux*a,1.335+i*.835,z+uz*a,.042,edge);
    }
    g.box(scene,x,11.91,z,5.047,2.143,.367,ink,false,yaw);
    g.face(scene,x+nx*.2,11.91,z+nz*.2,4.956,2.01,yaw,lamps);
    g.face(scene,x+nx*.24,11.91,z+nz*.24,14,11,yaw,halo);
    g.box(scene,x,13.126,z,.132,.225,.132,0xff414b,true);
  }
}

function district(T,scene,g,rand){
  // The four skyline faces meet behind a ring of solid apartment blocks.
  // Background windows and stars share one panorama across the entire block.
  const sky=texture(T,'City after dark',3072,512,c=>{
    fill(c,0,0,3072,512,gradient(c,512,'#070e24','#141f4b','#433465','#ab5d76'));
    for(let i=0;i<1940;i++){
      const x=rand()*3072,y=rand()*322;
      fill(c,x,y,rand()*.88+.39,1,'#e7f2ff9d');
    }
    light(c,1431,188,139,139,'#bfdcfc55');disc(c,1431,188,19,'#fff1c6');
    for(let k=0;k<2;k++)for(let x=0;x<3072;){
      const w=rand()*57+26,h=rand()*139+62-k*37,y=512-h;
      const col=k?'#172340':'#242f53';
      fill(c,x,y,w,h,col);
      if(rand()>.64){
        fill(c,x+w*.19,y-13,w*.62,15,col);fill(c,x+w*.52,y-61,2,55,col);
        disc(c,x+w*.52,y-61,1.6,'#ff5c69');
      }
      for(let j=y+5;j<512;j+=8)for(let a=x+4;a<x+w-4;a+=6){
        if(rand()>.54)fill(c,a,j,3.45,3,rand()>.54?'#ffcf958d':'#8ab9ff7c');
      }
      x+=w+rand()*4;
    }
  });
  const windows=texture(T,'Apartment facades',1024,768,c=>{
    const stone=['#35263b','#223148','#282d48','#3d2f39'];
    for(let k=0;k<4;k++){
      const x=k*256;
      fill(c,x,0,256,768,stone[k]);
      for(let y=0;y<768;y+=64){
        fill(c,x,y,256,5,'#0b1126ae');fill(c,x,y+5,256,2,'#79849f49');
        for(let j=0;j<5;j++){
          const a=x+12+j*48;
          fill(c,a,y+12,36,42,'#131627');
          const lit=rand()>.48;
          const col=lit?['#f3b778','#88accf','#ffd68c','#e38266','#c3dcf6'][Math.floor(rand()*5)]:'#1b2236';
          fill(c,a+3,y+16,30,34,col);
          if(lit)light(c,a+18,y+33,40,50,col+'42');
          fill(c,a+3,y+16,30,rand()*16,'#2d1f31a2');
          fill(c,a+17,y+16,2,34,'#111729a8');fill(c,a+3,y+36,30,2,'#111729a8');
          fill(c,a-2,y+54,40,3,'#6367868b');
        }
      }
    }
  });
  for(let k=0;k<4;k++){
    const yaw=k*pi/2,nx=Math.sin(yaw),nz=Math.cos(yaw),dx=nz,dz=-nx;
    g.face(scene,-nx*46,26,-nz*46,92.1,62,yaw,sky,k*.25,0,.25,1);
    for(let i=-4;i<=4;i++){
      const dist=(k%2?28:31)+rand()*5;
      const x=-nx*dist+dx*i*6.55,z=-nz*dist+dz*i*6.55;
      const h=7.8+rand()*11.2+(i%3===0?5:0),w=5.44+rand()*1.94;
      const style=Math.floor(rand()*4);
      g.box(scene,x,h/2,z,w,h,4.6,0x273650,false,yaw);
      g.face(scene,x+nx*2.315,h/2,z+nz*2.315,w-.13,h-.18,yaw,windows,
        style*.25+.002,0,.246,Math.min(1,Math.ceil(h/2)/12));
      g.box(scene,x,h+.088,z,w+.25,.21,4.91,steel,false,yaw);
      const color=rand()<.52?0xffae74:0x7095ef;
      if(i%3===0){
        g.box(scene,x+nx*2.49,h-.093,z+nz*2.49,w,.08,.047,color,true,yaw);
        g.box(scene,x,h+.863,z,w*.51,1.685,3.04,ink,false,yaw);
        g.bar(scene,x,h+1,z,x,h+4.86,z,.048,steel);
        g.box(scene,x,h+4.91,z,.106,.19,.106,0xff4942,true);
      }else if(i%2===0){
        // Rooftop water tanks with steel hoops.
        for(const t of sides)g.box(scene,x+t*.74,h+.7,z,.14,1.57,.145,steel);
        g.bar(scene,x,h+1.08,z,x,h+3.26,z,1.14,0x443345);
        for(const y of [1.09,1.73,2.62,3.24])g.bar(scene,x,h+y,z,x,h+y+.084,z,1.18,edge);
      }else{
        for(const s of sides)g.box(scene,x+dx*s*1.61,h+.65,z+dz*s*1.61,1.31,1.13,1.51,steel);
      }
    }
  }
}
