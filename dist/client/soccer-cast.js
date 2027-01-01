import {BALL_RADIUS} from './soccer-engine.js?v=03340582a8a3';

// Build a sewn panel pattern on a sphere from the twelve corners of an
// icosahedron. Great-circle distance keeps the panels continuous at the seam.
function football(T){
  const corners=new T.IcosahedronGeometry(1,0),points=[];
  const v=new T.Vector3();
  for(let i=0;i<corners.attributes.position.count;i++){
    v.fromBufferAttribute(corners.attributes.position,i);
    if(!points.some(p=>p.distanceTo(v)<.001))points.push(v.clone());
  }
  corners.dispose();
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d'),image=ctx?.createImageData?.(512,256);
  if(image){
    for(let y=0;y<256;y++)for(let x=0;x<512;x++){
      const phi=(x+.5)*Math.PI/256,theta=(y+.5)*Math.PI/256;
      v.set(-Math.cos(phi)*Math.sin(theta),Math.cos(theta),Math.sin(phi)*Math.sin(theta));
      let a=-1,b=-1,d=-1;
      for(const p of points){
        const dot=v.dot(p);
        if(dot>a){d=b;b=a;a=dot}else if(dot>b){d=b;b=dot}else if(dot>d)d=dot;
      }
      const ink=a-b>.20?[10,19,31]:b-d<.009?[158,174,178]:[255,252,232];
      image.data.set([...ink,255],4*(y*512+x));
    }
    ctx.putImageData(image,0,0);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.Mesh(new T.SphereGeometry(BALL_RADIUS,28,16),new T.MeshStandardMaterial({map,roughness:.63,emissiveMap:map,emissive:0x555555}));
}

const kits=[0xff354e,0x2088ff],dark=[0x851332,0x103288],light=[0xffbf74,0x82ffff];
const numbers=[9,7,1];
// Sample the simulation's countdowns so a late snapshot resumes a gesture
// in progress instead of starting a second animation.
const pulse=(remaining,duration)=>remaining>0?Math.sin(Math.PI*Math.min(1,remaining/duration)):0;
export function createSquads(T,scene){
  const ball=football(T),base=new T.Group();scene.add(base);base.add(ball);
  // Only blocked fragments of the ball are drawn a second time. This makes
  // possession readable even when a boot or keeper is directly in the way.
  const ghost=new T.Mesh(ball.geometry,new T.MeshBasicMaterial({map:ball.material.map,color:0xffeb97,
    transparent:true,opacity:.66,depthFunc:T.GreaterDepth,depthWrite:false,toneMapped:false}));
  ghost.renderOrder=4;ball.add(ghost);
  ball.name='Match ball';base.name='Dink Donk FC · match';
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.81});
  const round=new T.SphereGeometry(1,12,9).toNonIndexed();
  const tube=new T.CylinderGeometry(.88,1,1,12).toNonIndexed();
  // Rigid parts each take a single draw call, even with all their kit trim.
  function part(parent,x,y,z,build){
    const positions=[],colors=[],normals=[];
    function shape(g,color,x,y,z,w,h,d){
      const c=new T.Color(color),v=new T.Vector3();
      for(let i=0;i<g.attributes.position.count;i++){
        v.fromBufferAttribute(g.attributes.position,i);
        positions.push(x+v.x*w,y+v.y*h,z+v.z*d);
        v.fromBufferAttribute(g.attributes.normal,i);v.set(v.x/w,v.y/h,v.z/d).normalize();
        normals.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);
      }
    }
    build(shape.bind(null,round),shape.bind(null,tube));
    const geo=new T.BufferGeometry();
    for(const [id,a] of [['position',positions],['normal',normals],['color',colors]])geo.setAttribute(id,new T.Float32BufferAttribute(a,3));
    const m=new T.Mesh(geo,cloth);m.position.set(x,y,z);parent.add(m);return m;
  }
  const ring=new T.Mesh(new T.RingGeometry(.51,.56,50),new T.MeshBasicMaterial({color:0xffef86,toneMapped:false}));
  ring.rotation.x=-Math.PI/2;base.add(ring);
  const ready=new T.Mesh(new T.RingGeometry(.205,.233,36),new T.MeshBasicMaterial({
    color:0xffc04a,transparent:true,opacity:.76,depthWrite:false,toneMapped:false}));
  ready.name='Manual touch available';ready.rotation.x=-Math.PI/2;base.add(ready);
  const marker=new T.Group();base.add(marker);
  const arrow=new T.Shape();
  arrow.moveTo(0,-1.47);arrow.lineTo(.19,-.92);arrow.lineTo(0,-1.04);arrow.lineTo(-.19,-.92);arrow.closePath();
  const point=new T.Mesh(new T.ShapeGeometry(arrow),new T.MeshBasicMaterial({color:0xffef86,side:T.DoubleSide,toneMapped:false}));
  point.rotation.x=Math.PI/2;marker.add(point);
  const shadowMat=new T.MeshBasicMaterial({color:0x00171e,transparent:true,opacity:.35,depthWrite:false});
  function shadow(r){
    const m=new T.Mesh(new T.CircleGeometry(r,20),shadowMat);
    m.rotation.x=-Math.PI/2;base.add(m);return m;
  }
  const drop=shadow(.16);
  const players=Array.from({length:6},(_,i)=>{
    const root=new T.Group();base.add(root);
    const team=+(i>2),num=numbers[i%3];
    const shirt=kits[team],trim=light[team],stripe=dark[team],socks=0xfffbed;
    const skin=[0xb86945,0xf0ad74,0x80412c,0xe79d60,0x995435,0xe7b38a][i];
    const hair=[0x201c2a,0x75402b,0x121b21,0x402426,0x14151d,0xe7b675][i];
    root.name=(team?'Blue ':'Red ')+num;
    const core=part(root,0,.86,0,(orb,cyl)=>{
      cyl(shirt,0,.26,0,.257,.49,.165);orb(shirt,0,.48,0,.26,.094,.156);
      cyl(stripe,0,.04,0,.259,.052,.17);cyl(trim,0,.083,0,.255,.022,.168);
      cyl(skin,0,.59,0,.095,.18,.1);cyl(trim,0,.537,0,.146,.045,.13);
      orb(skin,0,.766,.019,.198,.222,.19);orb(hair,0,.88,0,.216,.141,.205);
      orb(hair,0,.804,-.082,.207,.144,.124);
      if(i===1||i===4)orb(hair,0,1,-.135,.108,.11,.11);
      if(i===3||i===0)cyl(trim,0,.866,0,.226,.034,.215);
      for(const side of [-1,1]){
        orb(skin,side*.19,.758,.014,.034,.053,.03);
        orb(0x171c25,side*.074,.775,.196,.018,.027,.014);
        orb(trim,side*.127,.432,.131,.032,.039,.014);
      }
      cyl(0x16213b,0,-.025,0,.256,.132,.161);
    });
    const c=document.createElement('canvas');c.width=128;c.height=144;const ctx=c.getContext('2d');
    if(ctx){
      ctx.textAlign='center';ctx.fillStyle='#fff7d5';ctx.font='900 25px Arial';ctx.fillText('DDFC',64,27);
      ctx.font='900 113px Arial';ctx.fillText(String(num),64,128);
    }
    const label=new T.CanvasTexture(c);label.colorSpace=T.SRGBColorSpace;
    const name=new T.Mesh(new T.PlaneGeometry(.277,.312),new T.MeshBasicMaterial({map:label,transparent:true,depthWrite:false}));
    name.rotation.y=Math.PI;name.position.set(0,.286,-.17);core.add(name);
    const limbs=[-1,1].map(side=>{
      const thigh=part(core,side*.123,-.017,0,(o,c)=>{
        c(skin,0,-.26,0,.089,.224,.088);o(skin,0,-.342,0,.09,.084,.09);
        c(0x152039,0,-.108,0,.122,.217,.14);c(trim,0,-.208,0,.121,.027,.138);
      });
      const shin=part(thigh,0,-.345,0,(o,c)=>{
        c(socks,0,-.205,0,.08,.336,.078);c(shirt,0,-.092,0,.081,.06,.079);
        o(0x121c30,0,-.401,.058,.095,.082,.175);o(trim,0,-.443,.071,.094,.036,.163);
      });
      const arm=part(core,side*.245,.462,0,(o,c)=>{
        o(shirt,0,-.043,0,.102,.121,.11);
        c(shirt,0,-.099,0,.099,.159,.098);c(trim,0,-.184,0,.099,.032,.099);
        c(skin,0,-.256,0,.065,.124,.07);o(skin,0,-.329,.074,.073,.08,.142);
        if(num===1)o(socks,0,-.356,.193,.089,.104,.089);else o(skin,0,-.356,.193,.069,.077,.076);
      });
      arm.rotation.z=.18*side;
      return {side,arm,thigh,shin};
    });
    return {root,core,limbs,shade:shadow(.41)};
  });
  round.dispose();tube.dispose();
  const axis=new T.Vector3(),boot=new T.Vector3();
  // Contact points along the heel, sole and toe, relative to the knee.
  const studs=[[-.432,-.10],[-.478,.071],[-.432,.228]];
  let prevPhase='';
  function draw(state,you,yaw,dt){
    const snap=!prevPhase||state.phase==='kickoff'&&prevPhase!=='kickoff';
    const t=snap?1:1-Math.exp(-dt*24);
    prevPhase=state.phase;
    players.forEach(({root,core,limbs,shade},i)=>{
      const p=state.players[i],pos=root.position,step=p.step;
      const desired=Math.atan2(p.ax,p.az),delta=desired-root.rotation.y;
      pos.x+=(p.x-pos.x)*t;pos.y+=(p.y-pos.y)*t;pos.z+=(p.z-pos.z)*t;
      const turn=p.roulette||p.dive?32:17;
      root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(snap?1:1-Math.exp(-dt*turn));
      const speed=Math.min(1,Math.hypot(p.vx,p.vz)/5),cheer=state.goal===p.team;
      const wave=p.call>0?Math.min(1,p.call*5,(1.6-p.call)*7):0;
      const celebrate=state.phase==='goal'&&wave>0;
      const dive=pulse(p.dive,.42),save=pulse(p.save,.36),dash=pulse(p.dash,.22);
      const tackle=pulse(p.tackle,.31),poke=pulse(p.poke,.17),kick=pulse(p.kick,.26);
      const spin=pulse(p.roulette,.5),reach=Math.cos(root.rotation.y)*(p.diveX||0);
      const guard=p.input?.jockey&&!p.hold&&!p.dash&&!p.dive&&!p.tackle&&!p.roulette&&
        !p.skill&&!p.y&&state.phase==='play' ? 1 : 0;
      const crouch=Math.max(guard*.48,save);
      const bounce=cheer||celebrate?(.12+.15*wave)*Math.abs(Math.sin(state.time*6)):0;
      core.position.y=.86+speed*.055*Math.abs(Math.sin(step))+bounce
        -.31*dive-.51*tackle-.17*crouch-.06*dash-.06*poke;
      core.rotation.x=.13*speed+.48*pulse(p.header,.3)-.56*tackle+.21*dash+.19*crouch
        +.08*poke-.08*kick+(p.rushing ? .1 : 0);
      core.rotation.z=-reach*1.14*dive+.28*pulse(p.stun,.22)-.19*pulse(p.skill,.275)
        -.27*(p.turn||0)*spin+.12*poke;
      let ground=0;
      for(const {side,arm,thigh,shin} of limbs){
        const swing=side*Math.sin(step)*speed*(1-tackle)*(1-dive),lead=side===1;
        const strike=lead?Math.max(kick,poke):0;
        const raise=celebrate||lead?wave:0;
        const hand=raise*(.22*Math.sin(14*state.time)+2.66);
        const spread=.21+speed*.13+spin*.68+.51*crouch+.34*poke+.46*tackle;
        arm.rotation.x=swing*(p.rushing ? .96 : .74)-.12+side*.46*dash-.63*save;
        arm.rotation.z=side*Math.max(spread,hand,cheer?2.41:0,p.y>.1 ? .9 : 0);
        if(p.hold){
          // The gloves cup the ball even while the torso leans into a run.
          arm.rotation.x=-.60+core.rotation.x;arm.rotation.z=-side*.12;
        }else if(p.dive){
          const leading=side*reach>0;
          arm.rotation.z=side*(.4+(leading?2.52:1.73)*dive);arm.rotation.x=-.36;
        }
        thigh.rotation.z=side*(crouch*.43+.16*tackle);
        thigh.rotation.x=(swing*.54-.16-(p.y>.13 ? .41 : 0)-.64*crouch)*(1-strike)
          -strike*(1.28-.26*poke)-side*.38*dash;
        shin.rotation.x=.19+(.82*Math.max(0,swing)+(p.y>.13 ? .56 : 0)+crouch*.88)*(1-strike);
        if(p.tackle){
          thigh.rotation.x+=(lead?-.84:-1.29)*tackle;
          shin.rotation.x+=(lead?-.14:.74)*tackle;
        }
        for(const [y,z] of studs){
          boot.set(0,y,z).applyQuaternion(shin.quaternion).add(shin.position)
            .applyQuaternion(thigh.quaternion).add(thigh.position).applyQuaternion(core.quaternion);
          ground=Math.max(ground,-boot.y);
        }
      }
      // Plant the lower boot through a slide or crouch without flattening
      // jumps, dives or celebrations.
      core.position.y=Math.max(ground+.026+.026*dive,core.position.y);
      if(!p.y&&!p.dive&&!bounce)core.position.y=Math.min(ground+.03+.05*speed,core.position.y);
      shade.position.set(pos.x,.022,pos.z);shade.scale.y=.69;
    });
    const b=state.ball,v=ball.position;
    axis.set(b.vz,0,-b.vx);const rate=axis.length();
    if(rate>.01)ball.rotateOnWorldAxis(axis.normalize(),dt*rate/BALL_RADIUS);
    ball.rotateY(dt*b.spin);
    if(state.players[state.owner]?.hold){
      // Mix the held ball with the keeper's rendered pose. Interpolating it
      // separately would let it slide between the arms during a quick turn.
      const {root,core}=players[state.owner];
      v.set(.44*Math.sin(root.rotation.y),core.position.y+.26,.44*Math.cos(root.rotation.y));
      v.add(root.position);
    }else{
      v.x+=(b.x-v.x)*t;v.y+=(b.y-v.y)*t;v.z+=(b.z-v.z)*t;
    }
    drop.position.set(v.x,.025,v.z);drop.scale.setScalar(1/(1+v.y*.12));
    ghost.visible=ring.visible=marker.visible=you!=null;
    ready.visible=false;
    if(you!=null){
      const p=state.players[you],d=Math.hypot(p.x-b.x,p.z-b.z);
      ready.visible=state.phase==='play'&&p.y===0&&!p.stun&&!p.cooldown&&b.y<.8&&d<1&&
        (state.owner==null||state.owner===you||d<.68)&&(!b.lock||state.last!==you);
      ready.position.set(v.x,.033,v.z);
      const {x,z}=players[you].root.position;
      ring.position.set(x,.036,z);marker.position.set(x,.037,z);marker.rotation.y=yaw;
      return players[you].root.position;
    }
  }
  return {draw,ball};
}
