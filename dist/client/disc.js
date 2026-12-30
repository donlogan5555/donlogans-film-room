import {drawPrint} from './print.js';
const pi=Math.PI, tau=2*pi;
const mix=(a,b,t)=>a+(b-a)*t;
function smooth(t,a,b){
  const v=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return v*v*(3-2*v);
}

// The chaise supports a lower, reclined view from the window side of the couch.
// Each exit is clear of the furniture,
// including the coffee table and the two lamps alongside the couch.
export const seats={
  couch:{x:0,y:1.32,z:1.27,exit:[1.72,.415]},
  recline:{x:-2.15,y:.965,z:.85,exit:[-3.28,.1]},
  chair:{x:4.02,y:1.36,z:.076,exit:[3.05,-1.135]}
};
export function discView(width,height,fov,seat='couch'){
  const {x,y,z}=seats[seat],d=z+6.427,rise=2.24-y,halfH=1.358;
  const yaw=Math.atan2(x,d),pitch=Math.atan2(rise,Math.hypot(x,d));
  const distance=Math.hypot(x,d,rise);
  // Fit every corner of the 16:9 player, including the nearer edge when
  // watching from the angled chair. Reserve the top and bottom for controls.
  let horizontal=0,vertical=0;
  for(const dx of [-halfH*16/9,halfH*16/9])for(const dy of [-halfH,halfH]){
    const depth=distance-dx*Math.sin(yaw)*Math.cos(pitch)+dy*Math.sin(pitch);
    horizontal=Math.max(horizontal,Math.abs(dx*Math.cos(yaw))/depth);
    vertical=Math.max(vertical,Math.abs(dy*Math.cos(pitch)+dx*Math.sin(yaw)*Math.sin(pitch))/depth);
  }
  const fit=Math.min(.94*width/height/horizontal,.58/vertical);
  return {x,y,z,yaw,pitch,zoom:Math.tan(fov*pi/360)*fit};
}
export function initDisc({T,scene,stage,eye,closeup,holder,redraw,complete,canvas}){
  const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion();
  const group=(parent,x=0,y=0,z=0)=>{
    const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o;
  };
  function part(parent,g,m,x=0,y=0,z=0){
    const o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);return o;
  }
  const paint=(color,metalness=.14,roughness=.43)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const ink=color=>new T.MeshBasicMaterial({color});
  function block(parent,m,x,y,z,w,h,d,r=0){
    if(!r)return part(parent,new T.BoxGeometry(w,h,d),m,x,y,z);
    const a=w/2,b=h/2,s=new T.Shape();
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);
    s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
    const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:5});
    return part(parent,g.translate(0,0,-d/2),m,x,y,z);
  }
  function band(p,m,r0,r1,z,y=0,x=0){
    return part(p,new T.RingGeometry(r0,r1,112),m,x,y,z);
  }
  function printed(p,w,h,z,draw){
    const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
    const ctx=c.getContext('2d');draw(ctx,c.width,c.height);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
    return part(p,new T.PlaneGeometry(w,h),m,0,0,z);
  }
  function title(ctx,text,y,max){
    ctx.textAlign='center';ctx.textBaseline='middle';
    let pt=78;
    for(;pt>20;pt-=2){
      ctx.font='bold '+pt+'px Georgia, serif';
      if(ctx.measureText(text).width<=max)break;
    }
    ctx.fillText(text,512,y,max);
  }
  // The console oak surface is at .519 m. The existing soundbar ends at x = 1.11.
  const unit=group(scene,1.78,.519,-6.015);
  unit.name='Slot 01 · Disc player';
  const shell=paint(0x1e2429,.33),face=paint(0x34383b,.52),metal=paint(0xd4a060,.51,.29);
  const velvet=paint(0x0b0f14,.06),gold=ink(0xe6b56f);
  for(const x of [-.291,.291])block(unit,velvet,x,.009,-.200,.082,.018,.326);
  block(unit,shell,0,.089,-.212,.714,.143,.414,.016);
  block(unit,face,0,.091,-.003,.714,.133,.010,.013);
  block(unit,metal,0,.027,.002,.681,.004,.002);
  block(unit,velvet,-.048,.095,.003,.398,.051,.003,.008);
  const tray=group(unit,-.048,.095,.005);
  block(tray,shell,0,-.007,-.174,.36,.017,.347,.003);
  const well=band(tray,velvet,0,.144,0,.002);
  well.position.z=-.174;well.rotation.x=-pi/2;
  block(tray,face,0,0,0,.388,.043,.008,.005);
  block(tray,metal,0,-.016,.005,.361,.002,.002);
  band(unit,metal,0,.023,.005,.094,.270);
  band(unit,velvet,0,.019,.006,.094,.270);
  const lamp=ink(0xf6bc74);
  band(unit,lamp,0,.0055,.007,.094,.270);
  for(let i=0;i<5;i++)block(unit,metal,.185+i*.006,.095,.003,.002,.012+i*.003,.003);
  printed(unit,.086,.017,.004,(c,w,h)=>{
    c.fillStyle='#cfb68e';c.font='bold 142px sans-serif';c.textAlign='center';c.fillText('C I N E M A',w/2,h*.84);
  }).position.set(-.300,.095,.004);
  const target=V(1.732,.621,-5.965),landing=V(1.732,.619,-5.829);
  const rest=V(.44,1.78,-2.10),screen=V(0,2.24,-6.427);
  const upright=Q().setFromAxisAngle(V(1,0,0),-pi/2);
  let shot=null;

  function paper(parent,width,height,z,entry,face){
    const disc=face==='disc'||face==='second';
    const c=document.createElement('canvas');c.width=1024;c.height=disc?1024:1310;
    let cover;
    entry.node.traverse(o=>{if(o.isMesh&&/front/i.test(o.material.name))cover=o.material.map?.image});
    const ctx=c.getContext('2d',{alpha:false});
    drawPrint(ctx,entry.item,face,cover);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const geometry=disc?new T.RingGeometry(.0235,.131,160):new T.PlaneGeometry(width,height);
    if(disc){
      const {position:p,uv}=geometry.attributes;
      for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/.266,.5+p.getY(i)/.266);
    }
    const m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xe2e2e2,color:0x818181,
      roughness:disc?.46:.81,metalness:disc?.15:.02});
    const mesh=part(parent,geometry,m,0,0,z);
    mesh.name='Edition '+face;
    return mesh;
  }
  function dispose(root){
    const materials=new Set();
    root.traverse(o=>{
      if(!o.isMesh||o.userData.borrowed)return;
      o.geometry.dispose();materials.add(o.material);
    });
    for(const m of materials){m.map?.dispose();m.dispose()}
    root.removeFromParent();
  }
  const twinItem=item=>['case005','case008','case010'].includes(item.id);
  let preview=null;
  function release(){
    if(!preview)return;
    preview.entry.node.visible=true;dispose(preview.root);preview=null;redraw();
  }
  function spread(entry,face){
    if(!preview){
      const root=group(holder);
      const folio=makeBook(root,entry);
      const first=makeDisc(folio.book,entry);
      const twin=twinItem(entry.item),lift=twin?.041:0;
      first.position.set(0,lift,folio.base+.008);
      let second;
      if(twin){
        second=makeDisc(folio.book,entry,true);
        second.position.set(0,-lift,folio.base+.002);
      }
      const objects=[null,folio.leaflet,first,second];
      objects.forEach((o,key)=>{if(o)o.userData.part=key});
      preview={...folio,objects,entry,root,open:0,aim:1,face:0,choice:0,focus:0};
      entry.node.visible=false;
    }
    preview.aim=1;preview.choice=face;
  }
  function fold(){
    if(preview){preview.aim=0;preview.choice=0}
  }
  function hit(ray,entry){
    if(!preview){
      if(ray.intersectObject(entry.node,true).length)return 0;
      return;
    }
    const p=preview;
    const result=ray.intersectObject(p.root,true).find(({object})=>{
      for(let o=object;o;o=o.parent)if(!o.visible)return false;
      return true;
    });
    if(!result)return;
    if(p.choice)return 0;
    for(let o=result?.object;o&&o!==p.root;o=o.parent)if(o.userData.part)return o.userData.part;
    if(result)return null;
  }
  const closed={w:1,h:1,d:0,moving:false};
  function examine(dt){
    const p=preview;
    if(!p)return closed;
    const ease=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(.16,dt/.64);
    const approach=(a,b,k)=>a+Math.sign(b-a)*Math.min(Math.abs(b-a),k);
    if(!p.focus&&p.open===1&&p.face!==p.choice)p.face=p.choice;
    const focusTarget=p.face&&p.choice===p.face&&p.open===1?1:0;
    p.focus=approach(p.focus,focusTarget,ease*1.85);
    p.open=approach(p.open,p.focus?1:p.aim,ease);
    if(!p.open&&!p.aim){release();return closed}
    const a=smooth(p.open,0,1),openAngle=a*(pi-.037);
    const reach=smooth(p.open,.22,.96),forward=Math.sin(openAngle);
    const k=smooth(p.focus,0,1);
    const {book,hinge,w,h}=p;
    hinge.rotation.y=-openAngle;
    book.position.set(w*.5*reach,0,0);
    const o=p.objects[p.face];
    if(o&&!p.saved){
      p.saved={parent:o.parent,pos:o.position.clone(),q:o.quaternion.clone()};
      p.root.updateWorldMatrix(true,true);
      p.root.attach(o);
      p.saved.base=o.position.clone();p.saved.rot=o.quaternion.clone();
    }
    if(p.saved){
      const s=p.saved,m=p.objects[p.face];
      m.position.copy(s.base).lerp(V(0,0,.18),k);
      m.position.z+=.058*Math.sin(pi*k);
      m.quaternion.copy(s.rot).slerp(Q(),k);
      m.rotateY((p.face===1?.15:-.18)*Math.sin(k*pi));
      if(!p.focus){
        s.parent.add(m);m.position.copy(s.pos);m.quaternion.copy(s.q);p.saved=null;p.face=0;
      }
    }
    book.visible=k<.99;
    book.position.y-=smooth(k,.18,1)*.62;
    const moving=p.open!==p.aim||p.choice!==p.face||p.focus!==(p.choice?1:0);
    return {w:mix(1+reach,p.face===1?.99:.93,k),h:mix(1,p.face===1?.98:.74,k),
      d:.18*k+w*.73*forward,moving};
  }

  function makeDisc(stageRoot,entry,under=false){
    const {item}=entry;
    const disc=group(stageRoot);disc.name='Optical disc';
    // Make the hub part of the disc's click target without covering its clear center.
    const hubTarget=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
    part(disc,new T.CircleGeometry(.016,24),hubTarget,0,0,.0058);
    const silver=paint(0xe2e8f6,.51,.21),matrix=paint(0x535d67,.28,.27);
    const film=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.26,roughness:.29,
      side:T.DoubleSide,iridescence:.82,iridescenceIOR:1.36,iridescenceThicknessRange:[130,390]});
    // Diffraction fan across a silvery substrate. Concentric tracks catch the light.
    for(const side of [1,-1]){
      const surface=part(disc,new T.RingGeometry(.029,.132,192,4),film,0,0,.0022*side);
      const g=surface.geometry,pos=g.attributes.position,col=new Float32Array(3*pos.count),c=new T.Color();
      for(let i=0;i<pos.count;i++){
        const a=Math.atan2(pos.getY(i),pos.getX(i));
        const stripe=Math.pow(.5+.5*Math.cos(4*a+.75),5);
        c.setHSL(.5+.5*Math.sin(a*4+.36),.11+.57*stripe,.70+.14*Math.sin(a*6)-.09*stripe,T.SRGBColorSpace);
        c.toArray(col,i*3);
      }
      g.setAttribute('color',new T.BufferAttribute(col,3));
      for(const [r0,r1,mat] of [[.015,.029,silver],[.028,.030,matrix],[.037,.038,silver],[.125,.126,matrix],[.132,.133,silver]]){
        band(disc,mat,r0,r1,.0025*side).rotation.y=side===1?0:pi;
      }
    }
    for(const radius of [.133,.015]){
      const wall=part(disc,new T.CylinderGeometry(radius,radius,.005,112,1,true),silver);
      wall.rotation.x=pi/2;
    }
    silver.side=T.DoubleSide;
    if(item.label==='Criterion')paper(disc,0,0,.003,entry,under?'second':'disc');
    else printed(disc,.267,.267,.0029,c=>{
      c.fillStyle='#15273a';title(c,item.title,275,740);
      c.font='600 29px sans-serif';c.fillText(item.format.toUpperCase()+'    /    '+item.year,512,350);
      c.font='600 24px sans-serif';c.fillText('F I L M    R O O M',512,744);
      c.fillRect(407,783,210,3);
      for(let i=0;i<3;i++){c.beginPath();c.arc(483+29*i,834,9,0,tau);c.fill()}
    });
    return disc;
  }
  function makeBook(parent,entry){
    const {item,node,size}=entry,{x:w,y:h,z:d}=size;
    const book=group(parent);book.name='Hinged sleeve';
    const hinge=group(book,-w/2,0,d/2-.009);
    const inside=group(hinge,w/2,0,0);
    const cc=item.label==='Criterion';
    const plastic=paint(cc?(item.id==='case008'?0x65381d:0x323439):item.format==='4K'?0x20262d:0x234f89,.11,.33);
    const rim=paint(cc?0xb7ac96:item.format==='4K'?0x475060:0x587eb3,.13,.28);
    const graphite=paint(0x132030,.14,.46);
    // The printed planes use the authored mesh, UVs, dimensions and material.
    // The closed Blender solid is replaced by two rigid leaves and a narrow spine.
    holder.updateWorldMatrix(true,true);
    const local=holder.matrixWorld.clone().invert();
    node.traverse(o=>{
      if(!o.isMesh||!o.material.map||!/front|spine|back/i.test(o.material.name))return;
      const front=/front/i.test(o.material.name);
      const m=new T.Mesh(o.geometry,o.material);m.userData.borrowed=true;
      const mat=o.matrixWorld.clone().premultiply(local);
      if(front)mat.premultiply(new T.Matrix4().makeTranslation(w/2,0,-hinge.position.z));
      mat.decompose(m.position,m.quaternion,m.scale);
      (front?hinge:book).add(m);
    });
    block(inside,plastic,0,0,.002,w-.001,h-.001,.013,.009);
    block(book,plastic,0,0,-d/2+.006,w-.001,h-.001,.011,.009);
    block(book,plastic,-w/2+.004,0,0,.008,h-.005,d-.001,.003);
    const depth=d-.021;
    for(const sign of [-1,1])block(book,plastic,0,sign*(h/2-.005),-.0005,w-.012,.009,depth,.003);
    block(book,plastic,w/2-.005,0,-.0005,.009,h-.01,depth,.003);
    const base=d/2-.028;
    block(book,plastic,0,0,mix(-d/2+.011,base,.5),w-.017,h-.023,Math.max(.003,d-.039),.007);
    if(cc){
      paper(book,w-.015,h-.018,base+.0007,entry,'tray');
      // Only the exposed hub sits above the top disc.
      {
        const y=twinItem(item)?.041:0;
        band(book,graphite,.132,.138,base+.001,y);
        band(book,rim,.135,.136,base+.0012,y);
        band(book,rim,.008,.014,base+.012,y);
        for(let i=0;i<9;i++){
          const t=i*tau/9;
          block(book,graphite,.012*Math.cos(t),y+.012*Math.sin(t),base+.0126,.0012,.006,.001).rotation.z=t-pi/2;
        }
      }
      const leaflet=group(inside,0,0,-.007);leaflet.rotation.y=pi;
      const W=w-.014,H=h-.018;
      block(leaflet,graphite,0,0,0,W+.002,H+.002,.003,.002);
      paper(leaflet,W,H,.00165,entry,'insert');
      for(const sign of [-1,1]){
        block(book,rim,sign*(w/2-.006),0,base+.002,.002,h-.017,.001);
        block(inside,rim,sign*(w/2-.006),0,-.008,.002,h-.017,.001);
      }
      return {book,hinge,w,h,d,base,leaflet};
    }
    band(book,graphite,0,.141,base+.001);
    band(book,rim,.135,.141,base+.002);
    const hub=part(book,new T.CylinderGeometry(.014,.014,.012,32),rim,0,0,base+.007);
    hub.rotation.x=pi/2;band(book,graphite,0,.009,base+.0135);
    // A small folded insert and two clips on the reverse of the front cover.
    const leaflet=group(inside,0,0,-.005);leaflet.rotation.y=pi;
    block(leaflet,graphite,0,0,0,w-.035,h-.04,.0015,.003);
    printed(leaflet,w-.044,h-.057,.001,(c,W,H)=>{
      c.fillStyle='#162c34';c.fillRect(0,0,W,H);c.fillStyle='#efbe7d';
      c.font='bold 34px sans-serif';c.textAlign='center';c.fillText('T H E    F I L M    R O O M',512,H*.13);
      c.strokeStyle='#e9af73';c.lineWidth=4;
      for(let j=0;j<12;j++){c.beginPath();c.arc(512,Math.round(H*.419),74+j*16,j*.21,j*.21+pi*1.47);c.stroke()}
      c.fillStyle='#fff2d9';title(c,item.title,H*.76,924);
      c.font='34px sans-serif';c.fillText(item.year+'   /   '+item.format,512,H*.87);
    });
    for(const y of [-h*.28,h*.28])block(inside,rim,w/2-.021,y,-.007,.039,.018,.005,.005);
    return {book,hinge,w,h,d,base};
  }

  function start(entry,seat='couch'){
    if(shot)cancel();
    const opened=!!preview,offset=twinItem(entry.item)?.041:0;
    release();
    const root=group(stage);
    shot={
      root,...makeBook(root,entry),disc:makeDisc(root,entry),age:opened?1.18:0,opened,offset,seat,
      from:holder.position.clone(),initial:holder.quaternion.clone(),zoom:holder.scale.x,
      eyePos:eye.position.clone(),eyeQ:eye.quaternion.clone(),eyeZoom:eye.zoom,camera:closeup.position.clone(),
      reduce:matchMedia('(prefers-reduced-motion: reduce)').matches
    };
    if(offset)makeDisc(shot.book,entry,true).position.set(0,-offset,shot.base+.002);
    lamp.color.setHex(0xf6bc74);
    step(0);
  }
  function clear(){
    const {root,disc,camera}=shot;
    root.add(disc);
    dispose(root);closeup.position.copy(camera);
    tray.position.z=.005;shot=null;redraw();
  }
  function cancel(){
    if(!shot)return;
    eye.position.copy(shot.eyePos);eye.quaternion.copy(shot.eyeQ);
    eye.zoom=shot.eyeZoom;eye.updateProjectionMatrix();
    lamp.color.setHex(0xf6bc74);clear();
  }
  function step(dt){
    if(!shot)return;
    const s=shot,{book,hinge,w,h,d,disc,base}=s;
    const t=s.age+=dt*(s.reduce?2.0:1);
    const settle=smooth(t,0,.42),open=smooth(t,.35,1.21);
    const pop=smooth(t,1.17,1.81),exit=smooth(t,1.55,2.09);
    const pull=smooth(t,3.84,5.1),fly=smooth(t,2.07,3.26);
    const eject=smooth(t,1.27,2.06)-smooth(t,3.37,3.98);
    const a=Math.max(.2,eye.aspect),tan=Math.tan(eye.fov*pi/360),nearTan=Math.tan(closeup.fov*pi/360);
    // A cut to the drive, with the case still in hand. Keep the full tray in shot
    // even if the visitor rotates their phone partway through the move.
    const reach=Math.max(.41,.54/a)/tan+.235;
    const driveView=V(.177,.402,.898).normalize().multiplyScalar(reach).add(target);
    const seat=discView(canvas.clientWidth,canvas.clientHeight,eye.fov,s.seat);
    rest.set(seat.x,seat.y,seat.z);
    eye.zoom=mix(1,seat.zoom,pull);eye.updateProjectionMatrix();
    const focus=target.clone().lerp(screen,pull);
    eye.position.copy(driveView).lerp(rest,pull);
    eye.position.y+=.22*Math.sin(pi*pull);
    eye.rotation.order='YXZ';eye.lookAt(focus);eye.updateMatrixWorld();
    tray.position.z=.005+.355*eject;
    if(t>3.95)lamp.color.setHex(0x82f6bd);
    const fitClosed=Math.max(h*.67,w*.75/a)/nearTan+d*.5;
    const fitOpen=Math.max(h*.78,w*1.25/a)/nearTan+d*.65;
    const hero=.192/nearTan/Math.min(1,a);
    const nearZ=mix(s.camera.z,mix(fitClosed,fitOpen,smooth(t,.21,.88)),settle);
    closeup.position.z=mix(nearZ,hero+.175,pop);
    book.position.copy(s.from).lerp(V(w*.5*open,0,0),settle);
    book.position.y-=exit*(fitOpen+.52);
    book.quaternion.copy(s.initial).slerp(Q(),settle);
    book.rotateX(-exit*.36);
    book.scale.setScalar(mix(s.zoom,1,settle));
    hinge.rotation.y=-open*(pi-.145)+.42*exit;
    book.visible=t<2.08;
    if(t<2.07){
      const lift=smooth(t,1.17,1.43);
      book.updateMatrix();
      disc.position.set(0,s.offset,base+.008).applyMatrix4(book.matrix);
      disc.position.z+=lift*.078;
      disc.position.lerp(V(0,0,.175),smooth(t,1.32,1.81));
      disc.quaternion.copy(book.quaternion).slerp(Q(),pop);
      disc.scale.copy(book.scale);
      disc.rotateY(-.22*Math.sin(pi*pop));
    }else{
      // Match angular size across the two lenses at the instant the disc leaves
      // the inspection stage. From here the real player and tray occlude it.
      if(!s.launch){
        s.launch=V(0,0,-hero*nearTan/tan).applyMatrix4(eye.matrixWorld);
        s.launchQ=eye.quaternion.clone();scene.add(disc);disc.scale.setScalar(1);
      }
      const arc=Math.sin(pi*fly);
      disc.position.copy(s.launch).lerp(landing,fly);
      disc.position.x-=.127*arc;
      disc.position.y+=.178*arc;
      disc.position.z+=.052*arc;
      disc.quaternion.copy(s.launchQ).slerp(upright,smooth(t,2.13,3.11));
      disc.rotateY(.18*arc);
      if(!s.reduce)disc.rotateZ(-tau*smooth(t,2.09,3.37));
      if(t>3.37)disc.position.z=landing.z-.355*(1-eject);
      disc.visible=t<3.91;
    }
    redraw();
    if(t>=5.1){clear();complete()}
  }
  return {start,step,cancel,release,spread,fold,examine,hit,twin:()=>!!preview?.objects[3]};
}
