// Coordinates are local to the glass. Keep the near buildings out of the
// sightline to the marquee, even where the pavement turns the corner.
export function addDistrict(T,scene){
  let seed=5843;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)];
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  function rect(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function spill(x,y,w,h,color){
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    rect(-1,-1,2,2,g);c.restore();
  }
  // One atlas for individual flats. Warm table lamps and cooler television
  // light both spill past the recessed frames onto the masonry.
  const rooms=[[],[]];
  const lights=[
    ['#fff1ba','#ffa765','#ac4c46'],['#fff7db','#ffcc8c','#ca7356'],
    ['#ffdda0','#ffa064','#8f3847'],['#ffefc0','#f29572','#a53e51'],
    ['#fff1d5','#ffd499','#995456'],['#ffdf99','#ffb955','#ab4e3b'],
    ['#ffd2c0','#ff8194','#952a61'],['#d2ffff','#62e5e3','#376296'],
    ['#dcf6ff','#89c5ff','#415fae'],['#ffe2ff','#c597fa','#63569a']
  ];
  for(let j=0;j<12;j++){
    const y=j*64;
    for(let i=0;i<16;i++){
      const x=i*64,wide=i>=8,lit=random()<.64;
      const lamp=pick(lights),[core,tint,shade]=lamp;
      rooms[+wide].push({tex:[x+.6,y+.6,x+63.4,y+63.4],lit,tv:lit&&lamp===lights[8]});
      rect(x,y,64,64,pick(wide?['#363e65','#33395b','#3a4067']:['#57445c','#53445e','#4d415a']));
      rect(x,y,64,5,'#09082388');rect(x,y,64,1.5,'#bdbbfa68');
      rect(x+2,y,3,64,'#19163480');rect(x+1,y,1,64,'#c0b7ee60');
      const w=wide?41:32,l=x+32-w/2,t=y+13,H=35;
      if(lit)spill(x+32,t+18,32,30,tint+'9d');
      rect(l-4,t-4,w+8,H+10,'#161629');rect(l-2,t-2,w+4,H+4,lit?shade:'#524a6d');
      const g=c.createLinearGradient(0,t,0,t+32);
      g.addColorStop(0,lit?tint:'#354977');g.addColorStop(.32,lit?core:'#242e55');
      g.addColorStop(1,lit?shade:'#181935');
      rect(l,t,w,H,g);
      if(lit){
        const curtain=random()*w*.43,edge=random()<.5?l:l+w-curtain;
        rect(edge,t,curtain,H,'#3c194878');
        for(let k=1;k<curtain;k+=3)rect(edge+k,t,1,H,'#190e3088');
        rect(l,t,w,random()*10,'#3a1b4266');
        const m=edge===l?l+w-9:l+9;
        rect(m-7,t+28,14,7,'#241735ba');
        if(random()<.35){
          // A resident against the far wall.
          c.fillStyle='#271b35dd';c.beginPath();c.ellipse(m,t+17,3,3.8,0,0,Math.PI*2);c.fill();
          c.beginPath();c.ellipse(m,t+27,5,7,0,0,Math.PI*2);c.fill();
        }else if(random()<.65){
          rect(m,t+20,1.5,8,'#2e1e3a');
          spill(m,t+19,11,11,core+'e0');
          rect(m-4,t+16,9,5,core);
        }else{
          rect(m-6,t+20,12,8,'#281b38');
          rect(m-5,t+21,10,6,'#88dfff');
        }
      }else{
        rect(l,t+23,w,3,'#8781df29');
        rect(l+2,t,4,H,'#c2ccf122');
      }
      rect(l+w/2-1,t,2,H,'#17152c');rect(l,t+9,w,1.4,'#1b1635');
      rect(l-5,t+37,w+10,2,lit?tint:'#7f80a5');
      rect(l-5,t+39,w+10,3,'#15142e');
      if(lit)spill(x+32,t+17,31,30,tint+'3b');
    }
  }
  // Keep pavement and traffic reflections independent of the room layouts.
  seed=1535350903;
  // Wet flagstones, light scattered in broken bands along the kerb.
  rect(0,768,1024,256,'#120f15');
  for(let i=0;i<24;i++){
    const x=random()*1024,y=786+random()*150;
    const hue=pick(['#c6732a','#376c81','#d59a58','#82274a']);
    spill(x,y,42,89,hue+'69');
    for(let n=0;n<72;n++){
      const z=random()-.5;
      rect(x+(random()-.65)*22,y+z*124,1+random()*14,random()*2,hue+'42');
    }
  }
  for(let i=0;i<1024;i+=32)rect(i,768,1,256,'#05040ab8');
  for(let i=768;i<1024;i+=32)rect(0,i,1024,1,'#05040ab8');
  for(let n=0;n<11000;n++)rect(random()*1024,random()*1024,1+random()*5,1,'#00000025');
  for(const [i,name,tint] of [[0,'GAINS Vegan Diner','#dbff94'],[1,'THE MELTING POT','#fff3c9']]){
    const x=512+i*256;
    rect(x,944,256,80,'#110f14');spill(x+128,984,132,44,tint+'4d');
    c.fillStyle=tint;c.textAlign='center';c.font='bold 29px sans-serif';
    c.shadowColor=tint;c.shadowBlur=6;c.fillText(name,x+128,995,226);c.shadowBlur=0;
    rect(x+14,958,228,1,tint);rect(x+14,1012,228,1,tint);
  }
  rect(0,968,56,56,'#ffffff');
  // Light cast across the roadway. Use a separate part of the atlas so
  // the nearest section of asphalt has longer, less regular reflections.
  rect(64,944,448,80,'#100d12');
  for(let n=0;n<16;n++){
    const x=74+random()*421,y=950+random()*56;
    const tint=pick(['#a76638','#947052','#24596c','#563963']);
    spill(x,y,18,38,tint+'3e');
    for(let i=0;i<32;i++)rect(x+random()*6-4,y+random()*44-22,random()*5,random(),tint+'54');
  }
  for(let x=70;x<500;x+=42)rect(x,984,18,.85,'#a9814c80');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;

  // One indexed mesh for the whole static district. Plain surfaces sample
  // the atlas's white swatch. All lighting here is baked into vertex colors.
  const pos=[],uv=[],colors=[],indices=[],solid=[28,996,28,996];
  const rgb=new T.Color();
  function quad(a,b,d,e,color,tex=solid,top=color){
    const i=pos.length/3,[x,y,u,v]=tex;
    pos.push(...a,...b,...d,...e);
    uv.push(x/1024,1-v/1024,u/1024,1-v/1024,u/1024,1-y/1024,x/1024,1-y/1024);
    for(const tint of [color,color,top,top]){
      rgb.set(tint);colors.push(rgb.r,rgb.g,rgb.b);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function wall(x,z,r,s,y,h,col,tex,top){
    quad([x,y,z],[r,y,s],[r,h,s],[x,h,z],col,tex,top);
  }
  function floor(x,z,r,s,y,col,tex){
    quad([x,y,z],[r,y,z],[r,y,s],[x,y,s],col,tex);
  }
  function box(x,y,z,w,h,d,col,cap,side=0x141118){
    const r=x+w,s=z-d;
    wall(x,z,r,z,y,y+h,col);
    wall(x,s,x,z,y,y+h,side);wall(r,z,r,s,y,y+h,side);
    wall(r,s,x,s,y,y+h,side);
    floor(x,z,r,s,y+h,cap);
  }
  // A curved dome lets the viewer look nearly parallel to the glass.
  const dusk=[[0,0xf48a92],[.085,0xb16bb2],[.22,0x6556a4],[.4,0x364182],[.74,0x202758],[1.2,0x101636],[Math.PI/2,0x0a1025]];
  const radius=62;
  for(let k=0;k<32;k++){
    const p=(a,h)=>[radius*Math.sin(a)*Math.cos(h),radius*Math.sin(h)-2,-radius*Math.cos(a)*Math.cos(h)];
    const a=Math.PI*(k/32-.5),b=a+Math.PI/32;
    for(let n=1;n<dusk.length;n++){
      const [u,t]=dusk[n-1],[v,q]=dusk[n];
      quad(p(a,u),p(b,u),p(b,v),p(a,v),t,solid,q);
    }
    wall(radius*Math.sin(a),-radius*Math.cos(a),radius*Math.sin(b),-radius*Math.cos(b),-13,-2,0x524275,solid,dusk[0][1]);
  }
  const ground=-12.25;
  for(let i=-2;i<2;i++)for(let j=0;j<6;j++){
    floor(i*23,-j*7,(i+1)*23,-j*7-7,ground,0xbab2be,[3,771,1020,938]);
  }
  function bays(n,f,wide){
    const x=(Math.floor(random()*(9-n))+(wide?8:0))*64;
    const y=Math.floor(random()*(13-f))*64;
    return [x+1,y+1,x+n*64-1,y+f*64-1];
  }
  const televisions=[];
  const trims=[
    [0x8afbf5,0x2e8fa5,0x304f73],[0xff99b6,0xb04e84,0x653864],
    [0xffcf8a,0xb06e58,0x644059],[0xbba4ff,0x765baf,0x433f77]
  ];
  function block(x,z,w,d,h,far=false){
    const r=x+w,s=z-d,wide=random()<.43;
    const f=Math.round((h-ground)/(far?1.73:1.98)),story=(h-ground)/f;
    const [neon,halo,trim]=d===4.25&&x<0?[0xcfff82,0x259768,0x145048]:
      trims[d===4.25?0:Math.floor(random()*4)];
    const crown=random()<.56||d===4.25;
    const front=far?0xd1c8ed:0xfff6ff,side=far?0xa1addd:0xdee9ff;
    // Pick flats independently so the skyline doesn't repeat the same
    // pattern of lights. Keep the wall behind the marquee a stop darker.
    function face(ax,az,bx,bz,tint){
      const n=Math.max(2,Math.round((Math.abs(bx-ax)+Math.abs(bz-az))/(far?1.08:1.35)));
      const dx=(bx-ax)/n,dz=(bz-az)/n;
      const base=new T.Color(tint);
      for(let j=0;j<f;j++){
        const y=ground+j*story;
        for(let i=0;i<n;i++){
          const u=ax+dx*i,v=az+dz*i;
          const behind=v<-33&&y< -4&&Math.abs(u)<13;
          let room=pick(rooms[+wide]);
          if(behind&&room.lit)room=pick(rooms[+wide]);
          const exposure=(behind?.32:far?.83:1)*(room.lit?.46+random()*.63:1);
          const col=base.clone().multiplyScalar(exposure);
          if(room.tv&&!behind&&random()<.45)televisions.push([colors.length,random()*17]);
          wall(u,v,u+dx,v+dz,y,y+story,col,room.tex);
        }
      }
    }
    face(x,z,r,z,front);
    face(x,s,x,z,side);face(r,z,r,s,side);
    box(x-.07,h,z+.07,w+.14,.14,d+.14,0x262446,0x857ca8,0x44466f);
    floor(x+.09,z-.09,r-.09,s+.09,h+.15,0x343651);
    const edge=x<0?r:x,out=x<0?1:-1;
    if(crown){
      box(x-.08,h+.025,z+.08,w+.16,.065,d+.16,neon,halo,neon);
      wall(x,z+.012,r,z+.012,h-.26,h,trim,solid,halo);
      wall(edge+out*.012,z,edge+out*.012,s,h-.26,h,trim,solid,halo);
    }
    // Stair core, air handlers, vent stacks and metal parapet.
    const door=x+w*.37;
    box(x+w*.24,h+.14,z-d*.36,w*.39,.68,d*.42,trim,0x766d94,0x262540);
    box(x+w*.22,h+.82,z-d*.36+.07,w*.43,.075,d*.42+.14,0x28294c,0x9886a7,0x50496b);
    wall(door,z-d*.36+.01,door+.31,z-d*.36+.01,h+.15,h+.72,0x211e39);
    wall(door+.05,z-d*.36+.02,door+.26,z-d*.36+.02,h+.4,h+.64,0xff9a6f,solid,0xffedbb);
    const mast=x+w*.53;
    box(mast,h+.82,z-d*.59,.045,1.15,.05,0x151633,0x7785af);
    for(let a=0;a<3;a++)box(mast-.32,h+1.45+a*.17,z-d*.59,.68,.024,.04,0x282749,0x655a91);
    box(mast-.035,h+1.97,z-d*.59+.03,.115,.11,.115,0xff506f,0xffb891,0xff5070);
    if(far)return;
    // Narrow balconies with iron balusters, warm planter boxes and foliage.
    if(d!==4.25){
      const a=x+(x<0?.51:.07)*w,b=a+.42*w;
      for(let j=2;j<f;j++){
        const y=ground+j*story+.12;
        box(a,y,z+.39,b-a,.085,.41,trim,0x8783a0,0x333556);
        wall(a,z+.38,b,z+.38,y+.52,y+.56,0x9e91ad);
        wall(a,z+.38,b,z+.38,y+.1,y+.17,0x232640);
        for(let k=0;k<=9;k++){
          const u=a+(b-a)*k/9;
          wall(u,z+.38,u+.029,z+.38,y+.08,y+.53,0x171d3a);
        }
        if(random()<.52){
          box(a+.12,y+.09,z+.405,.63,.19,.21,0xa25460,0xd4816e);
          for(let k=0;k<6;k++){
            const u=a+.11+k*.107;
            wall(u,z+.395,u+.12,z+.395,y+.28,y+.33+.19*random(),0x18474e,solid,pick([0x45a594,0x72c896,0x328e84]));
          }
        }
      }
    }
    for(let n=0;n<3;n++){
      const t=x+.44+n*.84;
      box(t,h+.15,z-.43,.64,.28,.59,0x57577a,0x8f86a3,0x454668);
      for(let j=0;j<5;j++)floor(t+.07+j*.1,z-.51,t+.13+j*.1,z-.9,h+.435,0x2a294e);
    }
    for(let i=0;i<d;i+=.8)box(x<0?r-.08:x,h+.14,z-i,.04,.4,.04,0x333b5a,0xbab9df);
    box(x<0?r-.08:x,h+.54,z,.04,.045,d,0x585b7e,0xb9a8cb,0x596287);
  }
  // Stagger the back row behind the sloped roof. The second, more distant
  // row wraps around both corners to close the gaps between streets.
  for(const [x,z,w,d,h] of [[-20,-20,5,4,10],[-15,-18.8,4.4,4,8.5],[-10.5,-20,4.5,3,6],[-6,-21,3,3,8.2],[-3,-19,5,3,4.2],[2,-21,4.7,3,5.4],[6.8,-19.3,4,3,8],[11,-18.6,4,3,10.6],[15.1,-19,6,4,7.3]]){
    block(x*1.13,z-16.15,w*1.14,d,h*1.33,true);
  }
  for(let j=0;j<24;j++){
    const a=(j/24-.5)*Math.PI,b=a+Math.PI/24;
    const h=1+random()*5.8;
    const x=49*Math.sin(a),z=-49*Math.cos(a),r=49*Math.sin(b),s=-49*Math.cos(b);
    wall(x,z,r,s,ground,h,0x796e99,bays(5,11,random()<.6),0xab9dcc);
    wall(x,z,r,s,h,h+.12,0x58517c,solid,0xad8aca);
  }
  // Beyond the taxi lane. The kerb, cast light and road markings are
  // below the film's lowest point, even when viewed from beside the pane.
  const road=ground+.04;
  floor(-14,-8.15,14,-15.95,road,0xd1c9cd,[67,947,509,1021]);
  box(-10.3,road,-8.03,20,.12,.14,0x241c1d,0x493831);
  floor(-10.3,-6.32,9.7,-8.03,road+.12,0xc0aaa1,[1,780,1021,838]);
  // Lower workshops set back from the cinema. The two sides have different
  // depths and roof heights because the view down the street is oblique.
  function shops(x,z,sign){
    const w=4.3,side=Math.min(x,x+sign*w),roof=sign<0?-4.62:-5.1;
    block(side,z,w,4.25,roof);
    const y=ground+.21;
    floor(side-.36,z+1.28,side+w+.36,z,y,0xbdb1b0,[15,789,395,887]);
    box(side-.36,ground,z+1.33,w+.72,.22,.09,0x120f15,0x504038);
    // Glazed fronts, recessed doors and lit shop fascias.
    wall(side+.1,z+.04,side+w-.1,z+.04,y,y+1.86,0xb7a698,bays(3,1,true));
    box(side+.1,y+1.86,z+.16,w-.2,1,.15,0x1b131a,0x493c33);
    wall(side+.15,z+.18,side+w-.15,z+.18,y+1.9,y+2.83,0xefdfce,
      sign<0?[516,947,764,1020]:[772,947,1020,1020]);
    if(sign>0)box(side+.04,y+1.82,z+.72,w-.08,.13,.72,0x302326,0x2d4a50);
    // Apartment balconies wrap the corner above the awnings.
    const rail=x-sign*.47;
    for(const deck of [y+3.35,y+5.07]){
      box(Math.min(rail,x),deck,z-.35,.47,.08,3.5,0x392724,0x43322e);
      for(let k=0;k<=10;k++)box(rail,deck+.08,z-.35-k*.35,.026,.46,.035,0x171318,0x4b352d);
      box(rail,deck+.54,z-.33,.035,.034,3.56,0x23191b,0x704634);
    }
    const post=sign>0?x-.56:x+sign*.42;
    box(post,y,z+1.16,.068,2.97,.068,0x141415,0x423830);
    box(post-.11,y+2.97,z+1.24,.29,.3,.26,0xd89e69,0x463426,0xb5926c);
    box(post-.16,y+3.27,z+1.29,.39,.06,.38,0x18141b,0x5c4237);
  }
  block(-27.5,-18.4,5.8,5.8,5.7,true);
  block(-24.5,-24.3, 5.25,5.15,.25);
  block(-20.8,-29.5,5.35,5.7,4.37);
  block(10.7,-29.5,7.35,5.7,3.6);
  block(18.1,-16.8,5.9,6,5.6,true);
  block(11.3,-22.95,5.3,5.5,-1.78);
  // A shallow bronze crown on the parapet behind The Melting Pot.
  // The stepped edges and the arched top have real depth from the side.
  function snarkTower(){
    const w=1040,h=420,face=document.createElement('canvas');
    face.width=w;face.height=h;
    const g=face.getContext('2d');
    const edge=[[0,h],[0,255],[47,255],[47,220],[128,220],[128,183],
      [207,183],[207,146],[278,146],[278,109]];
    const contour=edge.slice();
    for(let i=0;i<=28;i++){
      const a=Math.PI*(.16+.68*i/28);
      contour.push([520-202*Math.cos(a),211-211*Math.sin(a)]);
    }
    contour.push(...edge.reverse().map(([x,y])=>[w-x,y]));
    const point=([x,y],depth)=>[13.95+(x-520)/200,-1.635+(h-y)/200,-22.96-depth];
    for(let i=0;i<contour.length;i++){
      const a=contour[i],b=contour[(i+1)%contour.length];
      quad(point(a,0),point(b,0),point(b,.17),point(a,.17),a[0]===b[0]?0x49354a:0x936445);
    }
    const shape=new T.Shape(contour.map(p=>{
      const [x,y]=point(p,0);
      return new T.Vector2(x,y);
    }));
    const shell=new T.ShapeGeometry(shape);
    const vertices=shell.attributes.position,coords=shell.attributes.uv;
    for(let i=0;i<vertices.count;i++){
      coords.setXY(i,.5+(vertices.getX(i)-13.95)*200/w,(vertices.getY(i)+1.635)*200/h);
    }
    const enamel=new T.CanvasTexture(face);
    enamel.colorSpace=T.SRGBColorSpace;enamel.anisotropy=4;
    const sign=new T.Mesh(shell,new T.MeshBasicMaterial({map:enamel,toneMapped:false}));
    sign.position.z=-22.96;sign.name='SNARK TOWER';
    scene.add(sign);

    // Quiet amber lettering, with the same copper pinstripe carried
    // up the stepped wings. Keep the original emote in full colour.
    const finish=g.createLinearGradient(0,0,0,h);
    finish.addColorStop(0,'#3c4659');finish.addColorStop(.59,'#213545');
    finish.addColorStop(.64,'#182339');finish.addColorStop(1,'#111828');
    g.fillStyle=finish;g.fillRect(0,0,w,h);
    g.beginPath();
    for(const [x,y] of contour)g.lineTo(x,y);
    g.closePath();
    g.strokeStyle='#b88753';g.lineWidth=17;g.stroke();
    g.strokeStyle='#f5c982';g.lineWidth=6;g.stroke();
    for(const sign of [-1,1]){
      g.save();g.translate(520,0);g.scale(sign,1);
      for(let i=0;i<4;i++){
        g.fillStyle='#c99251';
        g.fillRect(203,128+37*i,19+73*i,7);
      }
      g.restore();
    }
    g.fillStyle='#c69b63';g.fillRect(13,260,1014,6);g.fillRect(23,398,994,4);
    g.fillStyle='#ffdfa5';g.shadowColor='#fea457';g.shadowBlur=17;
    g.font='bold 121px "Trebuchet MS", Arial, sans-serif';
    g.textAlign='center';g.letterSpacing='6px';
    g.fillText('SNARK TOWER',520,375,935);
    g.shadowBlur=0;
    function medallion(image){
      g.save();g.translate(520,0);g.beginPath();
      g.ellipse(0,224,180,202,Math.PI,0,Math.PI);
      g.lineTo(180,256);g.lineTo(-180,256);g.closePath();
      const light=g.createRadialGradient(0,180,40,0,180,190);
      light.addColorStop(0,'#dca071');light.addColorStop(1,'#4e3541');
      g.fillStyle=light;g.fill();g.strokeStyle='#e8b777';g.lineWidth=7;g.stroke();
      g.clip();
      for(let i=-6;i<=6;i++){
        g.save();g.translate(0,228);g.rotate(i*.24);
        g.fillStyle='#ffd79e42';g.beginPath();g.moveTo(0,0);
        g.lineTo(-8,-210);g.lineTo(8,-210);g.fill();g.restore();
      }
      if(image){
        const width=236*image.naturalWidth/image.naturalHeight;
        g.drawImage(image,-width/2,20,width,236);
      }
      g.restore();enamel.needsUpdate=true;
    }
    medallion();
    const logo=new Image();
    logo.onload=()=>medallion(logo);
    logo.src='./gsn.avif';
  }
  snarkTower();
  shops(-15.84,-16.93,-1);
  shops(10.24,-16.15,1);
  for(const sign of [-1,1]){
    const left=sign<0;
    block(left?-25.26:15.41,-10.3,5.8,5.4,left?3.2:1.1);
    const x=left?-11.95:11.35;
    // Keep the west end clear of the outside wheels in the nearer tunnel.
    block(left?x-6:x,-4.8,6,left?4.5:4.7,left?-.25:-5.8);
    block(left?-21:15,-.15,6,4.4,left?5.6:6.2);
    const edge=x-sign*1.65;
    floor(edge,-.1,sign*15,-8.1,ground+.16,0xbcbac0,[5,772,433,940]);
    box(Math.min(edge,edge+sign*.15),ground,-.1,.15,.17,8,0x241f28,0x55453c);
    const light=x-sign*.12;
    // Shuttered ground-floor arcade on the near side of the intersection.
    wall(light,-9.1,light,-5.1,-10.32,-9.1,0x45373a,solid,0x1b181d);
    for(let i=0;i<8;i++)wall(light-sign*.02,-9.1,light-sign*.02,-5.1,-10.28+i*.15,-10.26+i*.15,0x171317);
    for(let i=0;i<4;i++){
      const z=-8.84+i*1.13;
      wall(light-sign*.05,z,light-sign*.05,z+.33,-9.35,-9.26,left?0xda9b65:0x76b5b3);
    }
    box(Math.min(x,x-sign*.72),-10.54,-5,.72,.18,4.2,0x2d2021,left?0x664630:0x264448);
    const pole=x-sign*(left?.63:.14),top=left?2.4:-2.7;
    const poleZ=left?-7.75:-5.15;
    box(pole,ground,poleZ,.09,top-ground,.09,0x151317,0x654633);
    for(const dz of [0,.19,.4]){
      const y=top-dz;
      const point=t=>[pole+sign*3*t,y+1.3*t-5*t*(1-t)*(1+dz),poleZ-(15.25+poleZ)*t];
      for(let k=0;k<12;k++){
        const [a,b,d]=point(k/12),[u,v,w]=point((k+1)/12);
        quad([a,b,d],[u,v,w],[u,v+.024,w],[a,b+.024,d],0x090810);
      }
    }
  }
  const geo=new T.BufferGeometry();
  for(const [name,data,n] of [['position',pos,3],['color',colors,3],['uv',uv,2]]){
    geo.setAttribute(name,new T.Float32BufferAttribute(data,n));
  }
  geo.setIndex(indices);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,toneMapped:false}));
  mesh.name='Night district';
  scene.add(mesh);
  // Subtle, independent changes in blue screen light, batched in the same
  // vertex buffer as the rest of the street. Leave the atlas untouched.
  const attr=geo.getAttribute('color');
  const stride=Math.max(1,Math.ceil(televisions.length/16));
  const screens=televisions.filter((_,i)=>i%stride===0)
    .map(([start,phase])=>[start,phase,attr.array.slice(start,start+12)]);
  let last=-1;
  return t=>{
    if(t-last<.13||!screens.length)return;
    last=t;
    attr.clearUpdateRanges();
    for(const [start,phase,base] of screens){
      const light=.86+.18*Math.sin(t*2.9+phase)+.09*Math.cos(t*7.4-phase*3);
      for(let i=0;i<12;i++)attr.array[start+i]=base[i]*light;
      attr.addUpdateRange(start,12);
    }
    attr.needsUpdate=true;
  };
}
