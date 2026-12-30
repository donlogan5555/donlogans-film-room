// Crossings, passengers and drivers all use the same cinema clock.
// The two cabs alternate so they have time to leave the far end of the block.
const runs=[
  // lane, epoch, speed, enamel, coachwork, optional route
  [-1, 0, 4.45, 0xe49b26,'taxi','drop'],
  [-1, 5.8, 5.5, 0x326b87,'estate'],
  [-1, 9, 4.1, 0xab3036,'coupe','turn'],
  [-1,12.9, 5.2, 0x9ba3ab,'sedan'],
  [-1,16, 4.45, 0xf6b12e,'taxi','drop'],
  [-1,21.4, 5.5, 0x2e7574,'coupe'],
  [ 1, 3.9, 6.2, 0x7c2845,'sedan'],
  [ 1, 9.0, 5.6, 0x449597,'coupe'],
  [ 1,13.8, 5.1, 0xeab344,'taxi'],
  [ 1,16.6, 5.3, 0x39456c,'estate'],
  [ 1,21.0, 6.1, 0xb8603d,'sedan']
];

const bend=Math.PI/4, k=Math.SQRT1_2, entry=5.1, exit=4.4;
const startX=-13.3+12.16+entry*(Math.SQRT2-1);
const endA=entry*bend, xA=startX-entry*k;
const xB=-22.1+12.16+exit*(1-k), startB=endA+(xA-xB)/k, endB=startB+exit*bend;
// Integrated smoothstep, with zero acceleration where braking starts and ends.
function travel(t,ramp,speed){
  if(t<=0)return 0;
  if(t>=ramp)return speed*(t-ramp/2);
  const f=t/ramp;
  return speed*ramp*f*f*f*(1-.5*f);
}
function turn(s){
  if(s<=0)return [startX-s,-13.3,0];
  if(s<endA){
    const a=s/entry;
    return [startX-entry*Math.sin(a),-13.3-entry*(1-Math.cos(a)),a];
  }
  if(s<startB){
    const x=xA-k*(s-endA);
    return [x,x-12.16,bend];
  }
  if(s<endB){
    const a=(endB-s)/exit;
    return [xB+exit*(Math.sin(a)-k),-22.1+exit*(1-Math.cos(a)),a];
  }
  return [xB-exit*k-(s-endB),-22.1,0];
}
function drive(run,seconds){
  const [dir,epoch,speed,,,path]=run;
  const t=seconds-epoch-32*Math.floor((seconds-epoch+(path?9:16))/32);
  if(!path)return [t*speed*dir,dir===1?-10:-13.3,0,t*speed*dir];
  const s=path==='drop'?10.1-travel(5-t,1.65,speed)+travel(t-8.35,1.65,4.7):t*speed;
  return [...turn(s),-s];
}

export function addTraffic(T,city){
  const batch=()=>({p:[],c:[],slot:[],uv:[],index:[]});
  const body=batch(),lights=batch(),rgb=new T.Color();
  const transforms=runs.map(()=>new T.Vector3());
  const course=runs.map(()=>new T.Vector3());
  let car=0,dir=1,axle=0,sx=1;
  function panel(b,points,colors,effect=0){
    const i=b.p.length/3;
    for(let n=0;n<4;n++){
      const [x,y,z]=points[n];
      b.p.push(x*dir*sx,y-12.21,z*dir);
      rgb.set(colors[n]);
      b.c.push(rgb.r,rgb.g,rgb.b);
      b.slot.push(car,axle*dir*sx,effect);
      b.uv.push(n===0||n===3?-1:1,n<2?-1:1);
    }
    b.index.push(i,i+1,i+2,i,i+2,i+3);
  }
  function face(a,b,c,d,col,top=col){
    panel(body,[a,b,c,d],[col,col,top,top]);
  }
  function box(x,y,z,w,h,d,col,cap=col){
    const l=x-w/2,r=x+w/2,f=z-d/2,b=z+d/2,t=y+h;
    for(const v of [f,b])face([l,y,v],[r,y,v],[r,t,v],[l,t,v],col);
    for(const u of [l,r])face([u,y,f],[u,y,b],[u,t,b],[u,t,f],col);
    face([l,t,f],[r,t,f],[r,t,b],[l,t,b],cap);
  }
  // Effects share one transparent pass. Negative strength denotes the
  // contact shadow, positive values are light scattered on wet pavement.
  function pool(x,z,w,h,col,strength,level=.035){
    panel(lights,[[x-w,level,z-h],[x+w,level,z-h],[x+w,level,z+h],[x-w,level,z+h]],
      [col,col,col,col],strength);
  }
  function bloom(x,y,z,r,col){
    panel(lights,[[x-r,y-r,z],[x+r,y-r,z],[x+r,y+r,z],[x-r,y+r,z]],
      [col,col,col,col],2);
  }
  const dark=0x0b0b14,chrome=0x98949a,steel=0x434051;
  function wheel(x,s){
    axle=x;
    // Rolled shoulder, rubber sidewall, steel rim and slotted hubcap.
    const point=(a,r,d)=>[x+r*Math.cos(a)/sx,.205+r*Math.sin(a),s*d];
    for(let n=0;n<16;n++){
      const a=n*Math.PI/8,b=a+Math.PI/8;
      function ring(r,d,R,D,col){
        face(point(a,r,d),point(b,r,d),point(b,R,D),point(a,R,D),col);
      }
      ring(.205,.46,.205,.589,dark);
      ring(.205,.589,.176,.618,0x22202a);
      ring(.176,.618,.124,.618,0x111017);
      ring(.124,.618,.11,.63,chrome);
      ring(.11,.63,.055,.64,n%2?steel:0x12121a);
      ring(.055,.64,0,.65,n%4?chrome:0xded0b7);
    }
    axle=0;
  }
  function vehicle(paint,type){
    const cab=type==='taxi',wagon=type==='estate',low=type==='coupe';
    sx=low?.88:wagon?1.063:1;
    pool(0,0,2.09,.938,0x030208,-.94);
    const tint=f=>new T.Color(paint).multiplyScalar(f);
    const base=tint(.27),rim=tint(1.24),enamel=tint(.68),side=tint(.42);
    const tail=wagon?-1.31:-1.03,back=wagon?-1.14:low?-.47:-.63;
    const rise=low?.885:wagon?1.055:.995,front=low?.14:.265;
    // Rounded corners and a continuous raised belt line around the car.
    function section(l,r,y,w){
      return [[l,y,-w+.1],[l+.12,y,-w],[r-.12,y,-w],[r,y,-w+.1],
              [r,y,w-.1],[r-.12,y,w],[l+.12,y,w],[l,y,w-.1]];
    }
    let a=section(-1.39,1.38,.15,.51);
    function band(b,c,d=c){
      for(let n=0;n<8;n++){
        const j=(n+1)%8;
        face(a[n],a[j],b[j],b[n],c,d);
      }
      a=b;
    }
    function cap(c){
      for(let n=0;n<3;n++)face(a[n],a[7-n],a[6-n],a[n+1],c);
    }
    band(section(-1.46,1.46,.345,.555),dark,base);
    band(section(-1.45,1.435,.515,.57),base,side);
    band(section(-1.39,1.37,.59,.523),rim,enamel);
    band(section(tail,.775,.615,.507),enamel,rim);
    band(section(back,front,rise-.04,.407),side,rim);
    band(section(back+.035,front-.03,rise,.39),rim,enamel);
    cap(enamel);
    // Windshield and rear window. The thin painted sides form the pillars.
    for(const [u,v] of [[.785,front+.009],[tail-.01,back-.009]]){
      face([u,.615,-.392],[u,.615,.392],[v,rise-.04,.30],[v,rise-.04,-.30],
        0x10111c,0x63758a);
    }
    for(const s of [-1,1]){
      const pane=(l,r,L,R,col,hi)=>{
        face([l,.615,s*.512],[r,.615,s*.512],[R,rise-.04,s*.412],[L,rise-.04,s*.412],col,hi);
      };
      pane(tail+.22,-.144,back+.17,-.14,0x080b16,0x475266);
      pane(-.088,.605,-.088,front-.153,0x10101b,0x58697b);
      if(wagon){
        box(-.43,rise,s*.298,1.19,.036,.039,steel,chrome);
        box(-.43+s*.39,rise+.02,0,.042,.03,.608,steel,chrome);
      }
      box(-.11,.562,s*.56,2.13,.018,.026,steel,chrome);
      box(.518,.587,s*.572,.125,.065,.162,base,rim);
      for(const u of [-.064,-.71])box(u,.484,s*.569,.129,.024,.019,steel,chrome);
      if(cab)for(let n=0;n<12;n++){
        box(-.56+n*.092,.38+.047*(n%2),s*.577,.091,.047,.009,dark);
      }
      wheel(-.916,s);wheel(.91,s);
      for(const sign of [-1,1]){
        const head=sign>0;
        const bulb=head?0xfff0ce:0xff3421,shine=head?0xffc181:0xff2915;
        box(1.449*sign,.367,s*.385,.055,.132,.191,bulb,bulb);
        box(1.359*sign,.416,s*.515,.12,.086,.072,head?0xff9327:0xf23722,bulb);
        box(1.423*sign,.494,s*.39,.092,.039,.185,bulb,bulb);
        bloom(sign*1.485,.483,s*.47,head?.355:.326,shine);
        pool(sign*1.71,s*.454,.79,.255,shine,head?.44:.58);
        pool(sign*1.81,s*.43,.33,.87,shine,head?.27:.26);
      }
      pool(2.92,s*.53,2.15,.69,0xffda9c,.27);
    }
    for(const sign of [-1,1]){
      box(sign*1.456,.234,0,.108,.079,.98,steel,chrome);
      box(sign*1.508,.252,0,.021,.127,.22,0xc18840,0xdac39e);
    }
    box(1.449,.374,0,.044,.12,.555,dark,steel);
    for(const y of [.4,.453,.503])box(1.474,y,0,.018,.012,.543,chrome);
    if(cab){
      box(-.165,rise,0,.32,.052,.58,dark,steel);
      box(-.165,rise+.051,0,.263,.116,.51,0xffb533,0xffe8a2);
      // A five-row stencil on the roof lamp, visible from the apartment.
      const sign=['111011101010111','010010101010010','010011100100010','010010101010010','010010101010111'];
      sign.forEach((row,j)=>{
        for(let i=0;i<row.length;i++)if(row[i]==='1'){
          const x=-.165+(j-2)*.035,z=(7-i)*.029,y=rise+.17;
          face([x,y,z],[x+.035,y,z],[x+.035,y,z-.029],[x,y,z-.029],0x643716);
        }
      });
      for(const s of [-1,1])bloom(-.165,rise+.131,.23*s,.32,0xffbd45);
    }
  }
  for(const [direction,,,paint,type] of runs){
    dir=direction;
    vehicle(paint,type);car++;
  }

  // Translate the entire fleet and roll its wheels in the vertex stage.
  // Only transforms change between frames, all meshes stay resident.
  function build(b,light){
    const geometry=new T.BufferGeometry();
    for(const [name,data,size] of [['position',b.p,3],['tint',b.c,3],['part',b.slot,3],['uv',b.uv,2]]){
      geometry.setAttribute(name,new T.Float32BufferAttribute(data,size));
    }
    geometry.setIndex(b.index);
    const material=new T.ShaderMaterial({
      uniforms:{pose:{value:transforms},course:{value:course}},
      side:T.DoubleSide,transparent:light,depthWrite:!light,forceSinglePass:true,toneMapped:false,
      vertexShader:`
        uniform vec3 pose[${runs.length}];
        uniform vec3 course[${runs.length}];
        attribute vec3 part, tint;
        varying vec3 colour, effect;
        varying vec2 street;
        void main(){
          vec3 m=pose[int(part.x)], p=position;
          if(abs(m.x)>23.){gl_Position=vec4(2.,2.,2.,1.);return;}
          if(part.y!=0.){
            vec2 hub=vec2(part.y,-12.005);
            p.xy=hub+mat2(m.y,-m.z,m.z,m.y)*(p.xy-hub);
          }
          vec3 path=course[int(part.x)];
          p.xz=mat2(path.y,path.z,-path.z,path.y)*p.xz+vec2(m.x,path.x);
          // The car pitches as its axles cross the shallow entry ramp.
          float dz=.91*path.z;
          float a=smoothstep(14.78,16.95,-path.x+dz);
          float b=smoothstep(14.78,16.95,-path.x-dz);
          float rise=(a+b)*.5-(a-b)*position.x/1.82;
          if(part.z!=0.&&part.z<1.)rise=smoothstep(14.78,16.95,-p.z);
          p.y+=.374*rise;
          colour=tint;
          street=p.xz;
          effect=vec3(uv,part.z);
          ${light?'':`
            // Passing reflections of the marquee, street lamps and record shop.
            float coat=smoothstep(-11.88,-11.53,p.y);
            vec3 spill=vec3(.10,.043,.009)*exp(-.74*abs(p.x+8.8))
                      +vec3(.014,.072,.095)*exp(-.80*abs(p.x-8.6))
                      +vec3(.055,.012,.044)*exp(-.70*abs(p.x-1.8));
            colour+=coat*spill;
          `}
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }
      `,
      fragmentShader:`
        varying vec3 colour, effect;
        varying vec2 street;
        void main(){
          float alpha=1.;
          ${light?`
            float r=length(effect.xy);
            if(r>1.)discard;
            if(effect.z<0.)alpha=-effect.z*(1.-smoothstep(.48,1.,r));
            else if(effect.z>1.)alpha=.65*pow(1.-r,2.6);
            else {
              // Broken highlights stay put on the road as the beams pass.
              vec2 tile=floor(street*vec2(5.,32.));
              float grain=fract(52.982*fract(dot(tile,vec2(.06711,.00584))));
              alpha=effect.z*pow(1.-r,1.65)*(.44+.76*grain);
            }
          `:''}
          gl_FragColor=vec4(colour,alpha);
          #include <colorspace_fragment>
        }
      `
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.name=light?'Traffic • wet road and headlights':'Traffic • passing cars';
    mesh.frustumCulled=false;
    if(light)mesh.renderOrder=-1;
    city.add(mesh);
    return mesh;
  }
  const fleet=build(body,false),pools=build(lights,true);
  function move(seconds){
    let active=false;
    for(let i=0;i<runs.length;i++){
      const [x,z,angle,distance]=drive(runs[i],seconds);
      if(Math.abs(x)<23)active=true;
      transforms[i].set(x,Math.cos(distance/.205),Math.sin(distance/.205));
      course[i].set(z,Math.cos(angle),Math.sin(angle));
    }
    fleet.visible=pools.visible=active;
  }
  move(0);
  return move;
}
