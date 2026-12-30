import {routes,pose,smooth} from './journey.js';

// Same cast, native facing directions and counter locations as the 4K loop.
const cast=[
  'ComfyCat','pepeSmug','ComfyDog','ComfyFerret','OhNo','peepoHug',
  'wcat','PEEKSTINY','YeeSmug','nathanPEPE','ComfyBuddy','KEK',
  'FeelsBirthdayMan','YEE','nathanYee','LUPUS','pepoComfy'
];
const facing=[0,1,0,1,0,1,-1,-1,-1,1,0,1,1,-1,-1,1,1];
const staff=[[3.45,7.4],[3.45,6],[6.6,3.75],[8.2,3.75],[9.8,3.75],[5.3,3.8]];
const mod=(t,n=48)=>t-n*Math.floor(t/n);
const arch=x=>x<=0||x>=1?0:Math.sin(Math.PI*x);
const floor=.04;

function hop(t,move,seed,height){
  const phase=mod((t*3.9+seed)/Math.PI,1);
  const bounce=move&&phase<.5;
  const rise=bounce?Math.sin(phase*2*Math.PI):0;
  return {
    phase, lift:rise*height*.26,
    tilt:move&&!bounce?-Math.sin((phase-.5)*4*Math.PI)*.061:0,
    squash:bounce&&rise<.2?.91:1
  };
}

export function addHoppers(T,city,place,scale,redraw){
  const loader=new T.TextureLoader(), textures=new Map();
  function texture(name){
    if(!textures.has(name)){
      const map=loader.load(new URL('./hoppers/'+name+'.png',import.meta.url).href,()=>redraw());
      map.colorSpace=T.SRGBColorSpace;
      textures.set(name,map);
    }
    return textures.get(name);
  }
  // The portal uses an off-axis perspective matrix. Its vertical and
  // horizontal axes stay aligned with the window even as the eye moves.
  const pieces=[];
  function sprite(name,anchor=.5){
    const material=new T.SpriteMaterial({
      map:texture(name),transparent:true,depthTest:true,depthWrite:false,
      alphaTest:.018,toneMapped:false
    });
    const s=new T.Sprite(material);
    s.name=name;
    s.center.set(.5,anchor);
    s.visible=false;
    city.add(s);
    pieces.push(s);
    return s;
  }
  function draw(s,p,w,h,tilt=0,opacity=1){
    s.visible=opacity>.018;
    s.material.rotation=tilt;
    s.material.opacity=opacity;
    s.position.copy(p);
    s.scale.set(w*scale,h*scale,1);
  }

  // Soft contact under each hop, painted in the actual plane of the floor.
  const rgba=new Uint8Array(64*64*4);
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const r2=((i-31.5)**2+(j-31.5)**2)/1024;
    rgba.set([255,255,255,Math.round(190*Math.max(0,1-r2)**2)],4*(i+j*64));
  }
  const shade=new T.DataTexture(rgba,64,64);
  shade.magFilter=shade.minFilter=T.LinearFilter;
  shade.needsUpdate=true;
  const plane=new T.PlaneGeometry(),ring=new T.RingGeometry(.92,1,36);
  function ground(label,geo,color,map=null){
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({
      color,map,transparent:true,depthTest:true,depthWrite:false,toneMapped:false
    }));
    mesh.name=label;
    mesh.rotation.x=-Math.PI/2;
    mesh.renderOrder=-1;
    mesh.visible=false;
    city.add(mesh);
    pieces.push(mesh);
    return mesh;
  }

  const actors=cast.map((name,i)=>{
    const head=sprite(name,0),walker=i<6||i>=12&&i<15;
    const shadow=i<6||i>=11?ground(name+' shadow',plane,0x0d061c,shade):null;
    const ripple=walker?ground(name+' ripple',ring,0xb1d9ff):null;
    const cap=i>=6&&i<12?sprite(i===11?'cap_usher':'cap_cashier',1/6):null;
    const ticket=i<6?sprite('ticket'):null;
    const popcorn=i===1||i===4||i===16;
    const snack=i<6||i===16?sprite(popcorn?'popcorn':'soda',popcorn?.1:1/9):null;
    const cover=i<6&&!routes[i].cab?['blue','red','yellow'][i>>1]:
      i>=12&&i<15?['red','blue','yellow'][i-12]:null;
    const umbrella=cover?sprite(cover+'_open',.15):null;
    const fold=cover&&i<6?texture(cover+'_fold'):null;
    if(fold)fold.repeat.x=1/6;
    const height=i===0?1.12:i>=15?.88:i<6?.97:.96;
    return {head,shadow,ripple,cap,ticket,snack,popcorn,umbrella,fold,height};
  });
  const service=new Float32Array(6);
  function emote(i,u,v,dir,motion,opacity=1,age=-1){
    const {head,shadow,ripple,cap,ticket,snack,popcorn,umbrella,fold,height}=actors[i];
    const {lift,tilt=0,squash=1,phase=0}=motion;
    const map=head.material.map,frame=map.image;
    const width=height*(frame?frame.width/frame.height:1)*(2-squash);
    const flip=facing[i]===-dir;
    map.repeat.x=flip?-1:1;
    map.offset.x=flip?1:0;
    const elevated=cap&&i!==11;
    const p=place(u,v,floor+(elevated?.36:0)+lift);
    draw(head,p,width,height*squash,tilt,opacity);
    if(shadow){
      const pressure=1-.84*lift/height;
      const size=pressure*Math.min(width*1.44,height*1.55);
      draw(shadow,place(u,v,floor-.008),size,.56*pressure,0,opacity*pressure*.86);
    }
    if(ripple&&v>9.1&&phase>.5){
      const elapsed=(phase-.5)*2,r=.08+elapsed*.28;
      const center=place(u,v,floor-.006);
      center.x-=.21*dir*scale;
      draw(ripple,center,r,r,0,opacity*(1-elapsed)*.42);
    }
    // Keep the artwork intact. Props follow the same pivot as the head.
    function attached(x,y){
      const c=Math.cos(tilt),s=Math.sin(tilt);
      return p.clone().addScaledVector(new T.Vector3(c*x-s*y,s*x+c*y,.016),scale);
    }
    if(cap)draw(cap,attached(0,.88*height),.54,.54*24/56,tilt);
    if(umbrella&&age<3.8){
      if(fold){
        const elapsed=age-3.3;
        umbrella.material.map=elapsed<0?texture(umbrella.name):fold;
        fold.offset.x=Math.max(0,Math.min(5,Math.floor(elapsed*12)))/6;
      }
      draw(umbrella,attached(.18,height*.77*squash),1.58,1.58*160/176,tilt,opacity);
    }
    if(ticket&&age>=9.93&&age<24.82){
      const target=attached(-width*.44,.27);
      const k=Math.min(1,(age-9.93)/.67);
      if(k<1){
        const origin=place(...staff[routes[i].cab?1:0],.82);
        origin.x+=scale*.22;
        target.lerp(origin,1-k);
        target.y+=scale*.76*arch(k);
      }
      draw(ticket,target,.39,.39*22/36,tilt+.22+2*Math.PI*(1-k),opacity);
    }
    if(snack&&(i===16||age>=16.49)){
      const sip=popcorn?0:Math.max(arch((age-17.96)/.62),arch((age-26.75)/.85));
      const target=attached(width*.45-.22*sip,.07+.11*sip);
      const k=i===16?1:Math.min(1,(age-16.49)/.96);
      if(k<1){
        const origin=place(routes[i].bar,3.75,.77);
        origin.x-=scale*.18;
        target.lerp(origin,1-smooth(k));
        target.y+=scale*.76*arch(k);
      }
      const size=(popcorn?.56:.47)*smooth(k*6);
      draw(snack,target,size*(popcorn?.8:2/3),size,tilt+.38*sip-.18*arch(k),opacity);
    }
  }
  return function moveGuests(t){
    for(const s of pieces)s.visible=false;
    service.fill(0);
    t=mod(t);
    for(const r of routes){
      const a=mod(t-r.start);
      if(a>=r.end+1.56)continue;
      const {u,v,move,dir}=pose(r,a);
      const opacity=(r.cab?smooth(a/.31):1)*(1-smooth((a-r.end-1.14)/.42));
      const counter=r.cab?1:0,clerk=2+[6.6,8.2,9.8].indexOf(r.bar);
      service[counter]=Math.max(service[counter],arch((a-9.67)*2.4));
      service[clerk]=Math.max(service[clerk],arch((a-16.35)*2.4));
      service[5]=Math.max(service[5],arch((a-24.6)*2.4));
      const motion=hop(a,move,r.i*.82,actors[r.i].height);
      if(!move)motion.lift=.22*Math.max(arch((a-10.54)*2.4),arch((a-17.44)*2.4));
      emote(r.i,u,v,dir,motion,opacity,a);
    }
    for(const [i,[u,v]] of staff.entries()){
      const clock=mod(t+i*1.427,12);
      emote(6+i,u,v,i<2?1:-1,{lift:Math.max(service[i]*.22,arch(clock*2.4)*.11)});
    }
    for(let i=0;i<3;i++){
      const a=mod(t+16*i+(i===1?8:0)),dir=i===1?-1:1;
      if(a>20)continue;
      const u=dir>0?-5+1.02*a:15.4-1.02*a;
      if(u>11.4)continue;
      const v=10.48-(i===1?.91:.72)*smooth((u-3.55)/1.1)+(i===1?0:.64)*smooth((u-5.5)/1.3);
      emote(12+i,u,v,dir,hop(a,true,i+.1,actors[12+i].height),smooth((11.4-u)/.7));
    }
    for(const [i,u,v] of [[15,11.6,6.81],[16,10.57,6.5]]){
      emote(i,u,v,mod(t+i*.4,12)<7?1:-1,{lift:.24*arch(mod(t+i*.67,6)*2.1)});
    }
  };
}
