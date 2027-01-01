import {globe,can,lasagna,fondue} from './specials.js';
// The projecting blade, lintel and brass door share the same cut metal knight.
function knightSeal(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r/50,r/50);
  const ink='#0b3034';
  for(const [radius,tint] of [[50,'#ffe5a1'],[47,ink],[43,'#f5ac4d']]){
    c.fillStyle=tint;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
  }
  for(let j=0;j<16;j++){
    c.fillStyle='#ffdc84';c.beginPath();c.moveTo(0,0);c.lineTo(-4,-43);c.lineTo(4,-43);
    c.fill();c.rotate(Math.PI/8);
  }
  c.fillStyle=ink;c.beginPath();c.moveTo(-19,24);
  c.bezierCurveTo(-18,10,-4,8,-4,-4);c.lineTo(-21,5);c.lineTo(-30,-1);
  c.lineTo(-27,-9);c.lineTo(-14,-23);c.lineTo(-14,-35);c.lineTo(-4,-29);
  c.bezierCurveTo(22,-30,25,-4,25,24);c.closePath();c.fill();
  c.fillRect(-23,26,47,5);c.fillStyle='#ffe7a7';
  c.beginPath();c.arc(-13,-14,2.3,0,2*Math.PI);c.fill();
  c.beginPath();c.moveTo(0,-25);c.quadraticCurveTo(23,-19,19,21);
  c.quadraticCurveTo(17,-16,0,-25);c.fill();c.restore();
}

// A small local atlas keeps the lettering and chessmen sharp at walking distance.
// The two demonstration boards show the Najdorf and the Queen's Gambit Declined.
function chessEnamel(){
  const board=document.createElement('canvas');board.width=1280;board.height=832;
  const c=board.getContext('2d'),gold='#efae56',ivory='#ffe8ac',ink='#0a292e';
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function text(str,x,y,font,width,color){
    c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(str,x,y,width);
  }
  const enamel=c.createLinearGradient(0,0,0,180);
  enamel.addColorStop(0,ink);enamel.addColorStop(.45,'#1c5852');enamel.addColorStop(1,'#081e28');
  rect(0,0,1280,832,ink);rect(0,0,1280,180,enamel);
  for(const side of [-1,1]){
    c.save();c.translate(640,90);c.scale(side,1);
    for(const t of [-1,1]){
      rect(69,t*75-2,556,4,gold);rect(87,t*65-1,528,2,ivory);
      for(let k=0;k<3;k++)rect(541+15*k,t*(12+11*k)-2,80-15*k,4,gold);
    }
    rect(536,-3,89,6,ivory);c.restore();
  }
  c.save();c.shadowColor='#ffa54e';c.shadowBlur=13;c.letterSpacing='8px';
  text('DINK DONK',330,96,'900 116px "Trebuchet MS",Arial,sans-serif',434,ivory);
  text('CHESS CLUB',955,96,'900 116px "Trebuchet MS",Arial,sans-serif',434,ivory);
  c.restore();knightSeal(c,640,90,86);
  function piece(p,x,y){
    if(!p)return;
    const white=p===p.toUpperCase(),kind=p.toLowerCase(),edge=white?'#5f291e':'#140e1b';
    c.save();c.translate(x,y);c.lineWidth=1.4;c.lineJoin='round';
    c.fillStyle=white?'#fff5cf':'#211624';c.strokeStyle=edge;
    function disc(x,y,r){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();c.stroke()}
    function shape(...points){
      c.beginPath();
      for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
      c.closePath();c.fill();c.stroke();
    }
    if(kind==='n'){
      shape(-12,14,-9,5,-2,-2,-12,2,-17,-4,-9,-12,-9,-18,1,-14,8,-12,13,1,13,14);
      c.fillStyle=white?edge:ivory;c.fillRect(-9,-9,3,3);c.fillStyle=white?'#fff5cf':'#211624';
    }else{
      shape(-13,14,-7,5,-6,-4,6,-4,7,5,13,14);
      if(kind==='k'){
        shape(-2,-20,2,-20,2,-17,6,-17,6,-14,2,-14,2,-10,-2,-10,-2,-14,-6,-14,-6,-17,-2,-17);
        shape(-8,-2,-14,-10,-8,-13,0,-10,8,-13,14,-10,8,-2);
      }else if(kind==='q'){
        shape(-9,-2,-14,-15,-6,-9,0,-18,6,-9,14,-15,9,-2);
        for(const i of [-1,0,1])disc(14*i,i?-15:-18,2);
      }else if(kind==='r'){
        shape(-9,-3,-13,-5,-13,-15,-7,-15,-7,-10,-3,-10,-3,-15,3,-15,3,-10,7,-10,7,-15,13,-15,13,-5,9,-3);
      }else if(kind==='b'){
        shape(-7,-2,-10,-9,0,-18,3,-14,-1,-6,6,-12,10,-9,7,-2);disc(0,-18,2);
      }else disc(0,-8,7.5);
      shape(-9,-2,9,-2,10,1,-10,1);
    }
    shape(-15,17,-13,12,13,12,15,17);
    rect(-11,13,22,1.6,white?'#e2ad6b':'#91604f');c.restore();
  }
  const lines=[
    ['SICILIAN DEFENCE','rnbqkb r',' p  pppp','p  p n  ','','   NP   ','  N     ','PPP  PPP','R BQKB R'],
    ['QUEEN’S GAMBIT','rnbqk  r','ppp bppp','    pn  ','   p  B ','  PP    ','  N     ','PP  PPPP','R  QKBNR']
  ];
  for(const [i,[title,...rows]] of lines.entries()){
    const u=440*i;
    rect(u,192,436,436,'#482329');rect(u+7,199,422,422,gold);rect(u+10,202,416,416,'#301923');
    for(let j=0;j<8;j++){
      text('abcdefgh'[j],u+50+j*48,613,'bold 15px Georgia',14,ivory);
      text(8-j,u+17,242+j*48,'bold 15px Georgia',14,ivory);
      for(let k=0;k<8;k++){
        const x=u+26+k*48,y=218+j*48;
        rect(x,y,48,48,(k+j)%2?'#b9683d':'#ffda94');
        piece(rows[j][k]?.trim(),x+24,y+24);
      }
    }
    rect(u,638,436,188,'#132f34');
    for(const y of [652,807])rect(u+14,y,408,4,gold);
    text(title,u+218,736,'bold 46px Georgia,serif',391,ivory);
    for(let k=0;k<11;k++)rect(u+130+k*16,672+8*(k%2),16,8,gold);
    rect(u+122,783,192,3,gold);
  }
  // From the apartment the animated doorway isn't loaded yet. A recessed
  // pair of leaves behind the reveal closes the gap in the street elevation.
  for(const u of [884,1080]){
    rect(u,192,192,628,gold);rect(u+5,197,182,618,'#143f41');
    rect(u+22,228,148,341,ink);rect(u+30,235,132,325,'#385359');
    rect(u+22,600,148,183,ink);rect(u+30,608,132,167,'#123034');
    rect(u+(u===884?154:28),479,11,111,ivory);
    knightSeal(c,u+96,372,52);
  }
  return board;
}

// Architectural details of the streets around the lobby. Batched static geometry,
// shared atlases, and one additive pass for window and streetlamp light.
export function boulevard(T,city,redraw,cinemaPoint){
  const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;
  const ctx=atlas.getContext('2d'),map=new T.CanvasTexture(atlas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  let seed=3157;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const choose=a=>a[Math.floor(rand()*a.length)];
  const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
  function pool(x,y,w,h,col){
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
    rect(-1,-1,2,2,g);ctx.restore();
  }
  function type(label,x,y,sz,col,w,blur=0,font='bold'){
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=font+' '+sz+'px '+(font==='italic bold'?'Georgia':'"Segoe UI",sans-serif');
    ctx.fillStyle=col;ctx.shadowColor=col;ctx.shadowBlur=blur;
    ctx.fillText(label,x,y,w);ctx.shadowBlur=0;
  }
  const glowUV=[1820,1820,2036,2036],white=[1650,1950,1650,1950];
  rect(1600,1900,100,100,'#fff');
  for(const [radius,a] of [[108,'42'],[70,'5a'],[25,'c7'],[13,'ff']])pool(1928,1928,radius,radius,'#ffffff'+a);
  // Reflections scattered along imperfect paving stones. Keep the light
  // sources anchored to their actual windows, in the ground's UV system.
  function groundPrint(y,h,paved){
    ctx.save();ctx.beginPath();ctx.rect(0,y,2048,h);ctx.clip();
    rect(0,y,2048,h,paved?'#39365a':'#222039');
    for(const [x,color] of [[110,'#ff8b49'],[310,'#ff507b'],[520,'#37cef0'],[695,'#ecbb65'],[922,'#ae65ff'],[1090,'#42dcfb'],[1270,'#ee426f'],[1465,'#ffbe57'],[1640,'#58ccff'],[1780,'#01e5c1'],[1950,'#ff4b8c']]){
      const mid=y+h*rand()*.35;
      pool(x,mid,130,h*1.4,color+'68');
      pool(x,mid,36,h*.88,color+'6b');
      for(let j=0;j<430;j++){
        const t=rand(),offset=(rand()-.5)*(50+rand()*127),sx=x+offset,sy=y+t*h;
        const len=2+rand()**2*36;
        rect(sx-len/2,sy,len,1.5+rand()*2,rand()<.25?'#0f122a68':color+(t<.55?'49':'2a'));
      }
    }
    for(let i=0;i<28000;i++)rect(rand()*2048,y+h*rand(),1+rand()*9,1,rand()<.75?'#04051930':'#a6cce624');
    for(let i=0;i<115;i++){
      const x=rand()*2048,z=y+rand()*h;
      ctx.lineWidth=1.4;ctx.strokeStyle='#b1d8ed49';
      for(let j=0;j<2;j++){ctx.beginPath();ctx.arc(x,z,3+j*4+rand()*3,.7,5.6);ctx.stroke()}
    }
    if(paved){
      for(let i=0;i<=2048;i+=52){rect(i,y,2,h,'#0e132597');rect(i+2,y,1,h,'#a1b4d343')}
      for(let i=0;i<=h;i+=48)rect(0,y+i,2048,2,'#0d0b2679');
      rect(0,y+h-14,2048,7,'#a6c6ea99');
    }else{
      for(let x=14;x<2048;x+=95)rect(x,y+h/2,47,4,'#ffda92ad');
      rect(0,y+20,2048,3,'#ffaa638a');rect(0,y+h-20,2048,3,'#ffc985ab');
      for(const x of [594,1454])for(let n=0;n<7;n++)rect(x-39,y+68+n*55,78,25,'#f4efde93');
    }
    ctx.restore();
  }
  groundPrint(0,512,false);groundPrint(520,192,true);
  const storefronts=[
    ['GAINS','Vegan Diner','#59ed90','#fff3bf',''],
    ['THE MELTING POT','','#00c5bb','#fff3c9','FONDUE'],
    ['CHESS CLUB','','#49d7b9','#ffe6ac','CHESS'],
    ['NUDDEL','OPEN LATE','#ee4737','#ffdb71','RAMEN']
  ];
  const displays=[];
  for(const [i,[name,sub,tint,paper,blade]] of storefronts.entries()){
    const x=i*512,y=720;
    // Counter, shelving, bottles and strip lighting in each bay.
    rect(x,y,512,600,'#131527');rect(x+10,y+10,492,140,tint+'4d');
    pool(x+256,y+65,223,110,tint+'a8');
    rect(x+22,y+20,468,5,tint);rect(x+22,y+140,468,4,paper);
    if(i===0){
      rect(x+4,y+3,504,152,'#07352e');
      for(const row of [12,138])rect(x+10,y+row,492,6,tint);
      type(name,x+116,y+76,108,paper,185,5,'900');
      type(sub,x+358,y+75,98,'#d3ff76',273,4,'italic bold');
    }else if(i===1){
      rect(x+16,y+11,480,134,'#042b33');
      for(const a of [x+32,x+304])rect(a,y+41,176,4,'#ffac57');
      type('THE',x+256,y+42,33,'#ffc264',77,5);
      type(name.slice(4),x+256,y+98,76,paper,454,7,'900');
    }else if(i===2){
      // Opaline pendant and scalloped shade above each display board.
      rect(x+4,y+4,504,151,'#442437');
      for(let j=0;j<18;j++)rect(x+9+j*28,y+6,12,146,'#77343a');
      pool(x+256,y+99,231,175,'#ff8d36fd');
      rect(x+251,y,10,59,'#201c27');
      ctx.beginPath();ctx.ellipse(x+256,y+99,84,28,0,0,2*Math.PI);
      ctx.fillStyle='#fff7c3';ctx.fill();
      ctx.beginPath();ctx.ellipse(x+256,y+98,99,58,0,Math.PI,2*Math.PI);
      ctx.fillStyle='#143f40';ctx.fill();
      rect(x+154,y+94,204,8,paper);rect(x+230,y+38,52,10,'#e6b561');
      pool(x+256,y+117,116,74,'#ffe79ac4');
    }else{
      type(name,x+256,y+68,80,paper,442,19);
      type(sub,x+256,y+118,22,'#ffeacf',308,6);
    }
    rect(x+4,y+172,504,360,'#753750');
    for(let j=0;j<9;j++){
      const a=x+6+j*56;
      pool(a+26,y+339,55,209,choose([tint,paper,'#ffa772'])+'d7');
      for(let n=0;n<4;n++){
        const b=y+237+n*64;
        rect(a,b,56,7,'#422039');
        for(let m=0;m<4;m++){
          const w=8+rand()*5,h=13+rand()*33;
          rect(a+m*13,b-h,w,h,choose(['#feefa4','#fe7995','#576fa8','#883249','#63dbc0','#2c2040']));
          rect(a+m*13,b-h+4,w,4,'#ffeeb2a8');
        }
      }
    }
    rect(x,y+440,512,94,'#45213a');
    rect(x,y+450,512,67,tint+'89');
    for(let k=0;k<30;k++)rect(x+k*17,y+451,3,66,'#ffedb94e');
    if(i===1){
      // The restaurant has three amber pendant lights, copper pots and wood booths.
      rect(x+3,y+167,505,365,'#431525');
      for(let k=0;k<25;k++)rect(x+6+20*k,y+177,14,344,'#792b28');
      for(const a of [x+88,x+256,x+424]){
        pool(a,y+310,122,180,'#ff9937ff');
        rect(a-3,y+170,6,62,'#29122a');
        ctx.fillStyle='#fff6b3';ctx.beginPath();ctx.arc(a,y+237,35,Math.PI,2*Math.PI);ctx.fill();
        pool(a,y+239,58,68,'#fff7a8');
        rect(a-71,y+371,142,73,'#a2382c');
        rect(a-70,y+373,140,7,'#f7844b');
        rect(a-14,y+421,28,108,'#32192a');
        rect(a-68,y+411,136,15,'#ffde9a');
        fondue(ctx,a,y+354,.91);
      }
      rect(x+4,y+488,504,46,'#07383b');
      rect(x+4,y+490,504,5,'#ffb966');
    }
    const panes=i===1?3:4;
    for(let k=0;k<=panes;k++)rect(x+Math.round(k*497/panes),y+163,11,370,'#110d25');
    if(i!==1)for(let k=0;k<4;k++)pool(x+68+k*125,y+202,69,93,'#fffacf');
    rect(x+5,y+162,502,10,'#fffcd2');rect(x+5,y+431,502,8,paper);
    rect(x,y+547,512,53,i===0?'#13824d':tint);
    for(let k=0;k<12;k++)rect(x+k*44,y+547,19,53,'#fff2c9');
    const bx=i*170;
    rect(bx,1330,164,668,'#241330');rect(bx+8,1337,148,654,tint);
    rect(bx+16,1345,132,638,'#281633');pool(bx+82,1660,85,385,tint+'97');
    if(i===1){
      rect(bx+15,1345,134,638,'#092938');
      fondue(ctx,bx+82,1423,.93);
      for(let k=0;k<blade.length;k++)type(blade[k],bx+82,1524+k*76,81,'#bcfff0',117,13,'900');
    }else if(i===2){
      rect(bx+14,1343,136,642,'#0a3335');
      pool(bx+82,1419,77,93,'#ffac37dc');
      knightSeal(ctx,bx+82,1420,59);
      for(let k=0;k<blade.length;k++)type(blade[k],bx+82,1536+k*91,103,paper,112,9,'900');
      for(let k=0;k<7;k++)rect(bx+26+k*16,1960+(k%2)*8,16,8,paper);
    }else for(let k=0;k<blade.length;k++)type(blade[k],bx+82,1420+k*123,111,paper,116,18);
    displays.push({label:[x+3,y+4,x+509,y+152],glass:[x+4,y+163,x+507,y+532],
      cloth:[x+4,y+550,x+506,y+597],blade:[bx+3,1332,bx+161,1995],tint,paper});
  }
  const blocks=()=>({p:[],u:[],c:[],ix:[]}),normal=blocks(),bloom=blocks(),print=blocks();
  const rgb=new T.Color();
  function quad(a,b,c,d,color,uv=white,buf=normal,intensity=1){
    const k=buf.p.length/3;
    buf.p.push(...a,...b,...c,...d);
    const [x,y,r,s]=uv;
    buf.u.push(x/2048,1-s/2048,r/2048,1-s/2048,r/2048,1-y/2048,x/2048,1-y/2048);
    rgb.set(color).multiplyScalar(intensity);
    for(let i=0;i<4;i++)buf.c.push(rgb.r,rgb.g,rgb.b);
    buf.ix.push(k,k+1,k+2,k,k+2,k+3);
  }
  function panel(x,z,r,s,y,h,color,uv,buf,gain){
    quad([x,y,z],[r,y,s],[r,y+h,s],[x,y+h,z],color,uv,buf,gain);
  }
  function deck(x,z,w,d,y,tint,uv,buf,gain){
    quad([x,y,z],[x+w,y,z],[x+w,y,z-d],[x,y,z-d],tint,uv,buf,gain);
  }
  function box(x,y,z,w,h,d,tint,top=tint,side=0x251f3e){
    panel(x,z,x+w,z,y,h,tint);panel(x,z-d,x,z,y,h,side);panel(x+w,z,x+w,z-d,y,h,side);
    deck(x,z,w,d,y+h,top);
  }
  function halo(x,y,z,w,h,c,g=1){
    panel(x-w*.5,z,x+w*.5,z,y-h*.5,h,c,glowUV,bloom,g);
  }
  function shine(x,z,w,d,y,c,g=.67){
    deck(x-w*.5,z+d*.5,w,d,y,c,glowUV,bloom,g);
  }
  const asphalt=-12.204,slab=-11.77;
  const sidewalk=[2,523,2046,709];
  // Cut out the lane before laying the pavement. Project each tile in world
  // space so joints stay straight on both sides of the splayed entrance.
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  const grade=d=>asphalt+.374*smooth((d-14.78)/2.17);
  const mouth=d=>{
    const w=1.64+.48*(1-Math.sqrt(Math.max(0,Math.min(1,(d-14.85)/.75))))**2;
    return [12.16-d-w,12.16-d+w];
  };
  const [west,east]=mouth(14.85);
  const roadV=d=>509-506*(d-8.12)/7.52;
  deck(-20,-8.12,40,6.66,asphalt,0xffffff,[2,roadV(14.78),2046,509]);
  deck(18,-14.78,2,.86,asphalt,0xffffff,[2+2044*38/40,3,2046,roadV(14.78)]);
  for(const [l,r] of [[-20,west],[east,18]]){
    deck(l,-14.78,r-l,.07,asphalt,0xffffff,[2+2044*(l+20)/40,roadV(14.85),2+2044*(r+20)/40,roadV(14.78)]);
    panel(l,-14.85,r,-14.85,asphalt,slab-asphalt,0x40384a);
    for(let j=Math.floor(l);j<r;j++){
      const a=Math.max(l,j+.02),b=Math.min(r,j+.98);
      if(b>a)panel(a,-14.846,b,-14.846,slab-.18,.157,j%2?0xdfa663:0x615561);
    }
  }
  for(let j=0;j<6;j++)deck(-21,-16.81-j*2.48,39,2.48,-11.897,0xf0e5fb,sidewalk);
  for(const [x,z,col] of [[7.28,-18.38,0xff5185],[-13.77,-20.61,0xff904b],[6.57,-17.06,0x41dcee],[-9,-21,0xec839f]]){
    shine(x,z,6.4,4.9,-11.886,col,.95);
  }
  deck(-11,-6.28,22,1.84,-12.072,0xf5e5ec,sidewalk);

  // A separate patch of the shared atlas carries the wet lane around the
  // bend. A local seed keeps every other window and prop exactly as before.
  function lanePrint(){
    let state=8342;
    const noise=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
    ctx.save();ctx.beginPath();ctx.rect(1512,1332,210,552);ctx.clip();
    rect(1512,1332,210,552,'#222039');
    for(const [x,y,c] of [[1554,1819,'#5fbdf4'],[1669,1741,'#ffc15f'],[1555,1625,'#22ebdf'],
      [1660,1577,'#fe628e'],[1550,1495,'#efa753'],[1678,1414,'#ff6849']]){
      pool(x,y,95,126,c+'48');pool(x,y,27,101,c+'52');
      for(let i=0;i<305;i++)rect(x+(noise()-.6)*89,y+(noise()-.5)*175,1+noise()**2*31,1+noise()*2,c+'35');
    }
    for(let i=0;i<5400;i++)rect(1512+210*noise(),1332+552*noise(),1+8*noise(),1,noise()<.7?'#08072049':'#c0cce62a');
    ctx.restore();
  }
  lanePrint();
  const mixPoint=(p,q,t,h=0)=>[p[0]+(q[0]-p[0])*t,p[1]+h,p[2]+(q[2]-p[2])*t];
  function paving(l,r,d,L,R,D){
    const points=[[l,slab,-d],[r,slab,-d],[R,slab,-D],[L,slab,-D]];
    quad(...points,0xfff4fb);
    normal.u.splice(-8,8,...points.flatMap(([x,,z])=>[(2+2044*(x+20)/38)/2048,1-(709+186*(z+14.85)/2.05)/2048]));
  }
  // Each strip shares both its edges and elevation with the adjacent strip.
  // The first two metres of the lane lie between raised sidewalk returns.
  let lastLane;
  function lane(l,r,v,sidewalkReturn=false){
    if(lastLane){
      const [a,b,u]=lastLane;
      quad(a,b,r,l,0xffffff,[1522,v,1712,u]);
      for(const [p,q,P,Q] of [[a,b,l,r],[b,a,r,l]]){
        const cap=sidewalkReturn?slab:-11.897;
        quad(p,P,[P[0],cap,P[2]],[p[0],cap,p[2]],0x453b52);
        quad(mixPoint(p,q,.028,.006),mixPoint(p,q,.049,.006),
          mixPoint(P,Q,.049,.006),mixPoint(P,Q,.028,.006),0xe1b57a);
        if(sidewalkReturn){
          const sign=p===a?-1:1;
          quad([p[0],slab+.005,p[2]],[p[0]+sign*.12,slab+.005,p[2]],
            [P[0]+sign*.12,slab+.005,P[2]],[P[0],slab+.005,P[2]],0xc2adad);
        }
      }
      if(sidewalkReturn){
        const d=-a[2],D=-l[2];
        paving(-20,a[0],d,-20,l[0],D);
        paving(b[0],18,d,r[0],18,D);
        // Clip the two outer zebra bars at the edges of the sloping road.
        if(d>=15.385&&D<=16.335){
          for(let i=0;i<6;i++){
            const x=-3.70+(i-2.5)*.58;
            const clip=(s,t)=>Math.max(s[0]+.21,Math.min(t[0]-.21,x));
            const x0=clip(a,b),x1=clip(l,r);
            if(Math.abs(x0-x)>.14||Math.abs(x1-x)>.14)continue;
            quad([Math.max(x-.14,a[0]+.21),a[1]+.008,-d],[Math.min(x+.14,b[0]-.21),a[1]+.008,-d],
              [Math.min(x+.14,r[0]-.21),l[1]+.008,-D],[Math.max(x-.14,l[0]+.21),l[1]+.008,-D],0xe0d5cb);
          }
        }
      }
    }
    lastLane=[l,r,v];
  }
  const sections=[14.78,14.85,14.86,14.89,14.96,15.06,15.2,15.385,15.55,15.7,15.86,16.02,16.18,16.335,16.5,16.65,16.8,16.9,16.95];
  for(const d of sections){
    const [l,r]=d<14.85?[west,east]:mouth(d);
    lane([l,grade(d),-d],[d>16.9?13.43-d:r,grade(d),-d],1874-(d-14.78)*38,d>14.85&&d<=16.9);
  }
  // Normal cross sections along the diagonal, then the radius 4.4 turn
  // behind GAINS. Keep the right edge clear of the cinema lot and
  // the far curb between the diner wall and the ramen shop's doorstep.
  const high=grade(16.95),radius=4.4,quarter=Math.PI/4;
  const turnX=-8.65-radius*Math.SQRT1_2,turnZ=-22.1+radius;
  const station=(x,z,t,w,e,v)=>{
    const point=s=>[x+s*Math.sin(t),high,z-s*Math.cos(t)];
    lane(point(-w),point(e),v);
  };
  station(-6.6,-18.76,quarter,1.14,.898,1721);
  for(let j=0;j<=12;j++){
    const t=quarter*(1-j/12);
    const right=.898+.242*smooth(j/6)-.28*smooth((j-8)/4);
    station(turnX+radius*Math.sin(t),turnZ-radius*Math.cos(t),t,1.14,right,1640-j*8);
  }
  for(const [x,w,v] of [[-14,1.14,1482],[-15.84,.88,1432],[-20.2,.88,1342]])
    station(x,-22.1,0,w,.86,v);
  // A broken specular streak in the gap between the lunch counter and lane
  // prints. Keep black padding for the additive pass and the lower mip levels.
  const streak=[1368,1342,1490,1654];
  {
    let seed=14316;
    const rain=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    rect(1360,1330,138,336,'#000');
    pool(1429,1498,55,154,'#ffffff2c');
    pool(1429,1500,13,136,'#ffffff50');
    for(let j=0;j<380;j++){
      const t=rain(),w=1+rain()**2*24;
      const x=1429+(rain()-.5)*(18+rain()*61);
      ctx.globalAlpha=Math.sin(t*Math.PI)**2*(.17+rain()*.57);
      rect(x-w/2,1344+t*307,w,1+rain()*2,rain()<.27?'#040404':'#fff');
    }
    ctx.globalAlpha=1;
  }
  // Six panes, bronze mullions, a spun metal cap and a fluted iron base.
  // The backs of the lanterns are visible from the pavement behind them.
  function lamp(x,z,h,col){
    const gold=0xe1a369,bronze=0x986044,iron=0x35273e;
    const pt=(i,r,v)=>[x+r*Math.sin((i-.5)*Math.PI/3),slab+v,z+r*Math.cos((i-.5)*Math.PI/3)];
    const ring=(a,r,b,s,tint,glass=false)=>{
      for(let i=0;i<6;i++){
        const gain=[1,.74,.41,.61,.53,.85][i];
        quad(pt(i,r,a),pt(i+1,r,a),pt(i+1,s,b),pt(i,s,b),tint,white,normal,glass?.77+.23*gain:gain);
        if(glass)quad(pt(i-.052,r+.002,a),pt(i+.052,r+.002,a),
          pt(i+.052,s+.002,b),pt(i-.052,s+.002,b),bronze);
      }
    };
    ring(0,.11,.063,.11,iron);
    ring(.063,.11,.089,.083,gold);
    ring(.089,.083,.37,.074,0x4d3d53);
    ring(.37,.074,.405,.086,bronze);
    ring(.405,.086,.47,.044,gold);
    ring(.47,.044,h-.12,.034,0x594352);
    ring(h-.12,.034,h-.064,.075,gold);
    ring(h-.064,.075,h,.131,iron);
    ring(h,.131,h+.038,.128,gold);
    ring(h+.038,.128,h+.103,.14,col,true);
    ring(h+.103,.14,h+.324,.176,col===0x97f5ff?0xedffff:0xfff6cf,true);
    ring(h+.324,.176,h+.364,.18,col,true);
    ring(h+.364,.18,h+.39,.232,gold);
    ring(h+.39,.232,h+.433,.232,iron);
    ring(h+.433,.232,h+.541,.043,0x795064);
    ring(h+.541,.043,h+.57,.058,gold);
    ring(h+.57,.058,h+.675,0,bronze);
  }
  const lamps=[],lampStart=bloom.p.length/3;
  for(const [i,x] of [-16.4,-10.08,-6.15,1.95,6.78,9.58,14.26].entries()){
    const z=-14.965,h=i===2||i===3?1.93:2.58,col=i%3===1?0x97f5ff:0xffd385;
    lamp(x,z,h,col);
    const y=slab+h+.205,offset=bloom.p.length/3;
    lamps.push({x,y,z,col,offset});
    halo(x,y,z+.18,2.12,2.3,col,1.15);
    deck(x-.75,-8.19,1.5,6.6,asphalt+.014,col,streak,bloom,.66);
  }
  const lampEnd=bloom.p.length/3;
  for(const {x,z,col} of lamps){
    shine(x,z-.46,3.9,3.1,slab+.015,col,.63);
    shine(x,z+1.35,1.65,3.8,asphalt+.021,col,.39);
  }
  // The poster sheet has three upright prints per row, ordered left to
  // right at the chess club, NUDDEL and the two cinema walls. quad() uses 2048 units.
  function printUV(row,col){
    const w=2048/3,h=2048/4;
    return [(col+.013)*w,(row+.013)*h,(col+.987)*w,(row+.987)*h];
  }
  function bulbs(x,z,r,s,y,n,depth=.5,offset=0){
    const pt=f=>[x+(r-x)*f,y-depth*4*f*(1-f),z+(s-z)*f];
    for(let j=1;j<=n;j++){
      const a=pt((j-1)/n),b=pt(j/n);
      quad(a,b,[b[0],b[1]+.032,b[2]],[a[0],a[1]+.032,a[2]],0x20132f);
      const [u,v,w]=b,col=[0xffe192,0xfff8e3,0xff9892,0x99feff][(j+offset)%4];
      box(u-.053,v-.115,w+.05,.106,.127,.1,col,col,col);
      halo(u,v-.061,w+.065,.86,.84,col,.88);
    }
  }
  function terrace(x,z,h,w,id){
    const {tint,paper}=displays[id];
    deck(x,z,w,1.45,h,0xffe4f3,[52,531,347,702]);
    for(let j=0;j<=12;j++)box(x+j*w/12,h,z+.045,.032,.33,.04,0x332643,0xd3c9cf);
    box(x,h+.33,z+.041,w,.047,.045,tint,paper);
    for(const u of [x+.04,x+w-.075])box(u,h,z-1.14,.057,2.1,.062,0x3e2a49,paper);
    bulbs(x+.04,z-1.12,x+w-.06,z-1.12,h+2.08,10,.4,id);
    shine(x+w*.5,z-.52,w*1.75,2,h+.01,tint,1.04);
  }
  // One enamel sign and two glazed displays share a single opaque draw.
  // The corner panel sits above the lanterns, clear of the rooftop rail.
  function gainsDiner(x,z,w){
    const board=document.createElement('canvas'),faces=blocks();
    board.width=1280;board.height=1408;
    const c=board.getContext('2d'),mint='#bbff62',ink='#06372e',cream='#fff3c8',gold='#ffbb55';
    const fill=(col,a,b,r,s)=>{c.fillStyle=col;c.fillRect(a,b,r,s)};
    const oval=(col,a,b,r,s,angle=0)=>{
      c.fillStyle=col;c.beginPath();c.ellipse(a,b,r,s,angle,0,Math.PI*2);c.fill();
    };
    const shape=(col,...points)=>{
      c.fillStyle=col;c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();c.fill();
    };
    const star=(a,b,r,col=cream)=>{
      c.save();c.translate(a,b);c.scale(r,r);
      shape(col,0,-1.25,.21,-.22,.9,0,.21,.22,0,1.25,-.21,.22,-.9,0,-.21,-.22);
      c.restore();
    };
    // Fit the actual glyphs, including the lowercase descender, even on
    // systems where the display faces fall back to another system font.
    function words(str,a,b,width,height,col,slant=0,script=false){
      c.save();c.fillStyle=col;
      c.font=script?'italic bold 135px Georgia,serif':'900 185px "Arial Black","Segoe UI",Arial,sans-serif';
      const m=c.measureText(str),asc=m.actualBoundingBoxAscent,desc=m.actualBoundingBoxDescent;
      c.translate(a,b);c.transform(1,0,-slant,1,slant*height,0);
      c.scale((width-slant*height)/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),height/(asc+desc));
      c.fillText(str,m.actualBoundingBoxLeft,asc);c.restore();
    }
    const enamel=c.createLinearGradient(0,0,0,790);
    enamel.addColorStop(0,'#136449');enamel.addColorStop(.53,'#063d31');enamel.addColorStop(1,'#042229');
    fill(ink,0,0,1280,792);fill(mint,7,7,1266,778);fill(enamel,16,16,1248,760);
    c.save();c.beginPath();c.rect(27,27,1226,738);c.clip();
    // A citrus sunburst frames the original transparent cutout.
    oval(mint,990,384,273,362);oval(ink,990,384,262,352);oval(gold,990,384,254,344);
    c.beginPath();c.ellipse(990,384,254,344,0,0,2*Math.PI);c.clip();
    c.translate(990,364);
    for(let i=0;i<18;i++){
      shape('#ffdc75',0,0,-36,-400,36,-400);c.rotate(Math.PI/9);
    }
    c.restore();
    for(const s of [-1,1]){
      for(let i=0;i<3;i++)fill(i===1?cream:gold,378+s*(76+i*12),72+15*i,s*(214-i*24),6);
      oval(mint,375+20*s,84,30,13,-s*.61);
    }
    for(const [a,b,r] of [[702,70,18],[795,135,29],[1182,112,21]])star(a,b,r);
    words('GAINS',49,148,651,197,'#e47131',.15);
    words('GAINS',54,136,651,197,cream,.15);
    words('Vegan Diner',60,375,639,128,'#072e2a',0,true);
    words('Vegan Diner',60,368,639,128,mint,0,true);
    shape(gold,49,553,715,553,690,705,25,705);
    shape(mint,49,543,715,543,690,695,25,695);
    words('VEGAN ONLY!',72,574,597,88,ink,.058);
    for(let j=0;j<11;j++)oval(cream,82+j*57,740,6,6);
    function gainsWindows(){
      c.save();c.translate(0,800);c.beginPath();c.rect(0,0,1280,608);c.clip();
      const wall=c.createLinearGradient(0,0,0,380);
      wall.addColorStop(0,'#754231');wall.addColorStop(.38,'#ffcb75');wall.addColorStop(1,'#a85845');
      fill(wall,0,0,1280,608);
      // Glazed tiles, fluted counter fronts and upholstered chrome stools.
      for(let j=0;j<11;j++){
        fill('#692e3759',0,j*36,1280,3);
        for(let k=0;k<18;k++)fill('#692e373b',k*77+j%2*38,j*36,3,36);
      }
      fill(ink,0,373,1280,235);fill('#2d8965',0,408,1280,155);
      for(let i=0;i<72;i++)fill('#12634f',i*18,410,6,155);
      fill(cream,0,376,1280,10);fill('#b06639',0,389,1280,9);fill(gold,0,562,1280,6);
      for(const a of [235,1045]){
        fill(ink,a-156,72,312,89);fill(gold,a-150,78,300,3);
        words(a<640?'Power Bowls':'Oat Shakes',a-127,94,254,49,cream,0,true);
        for(const s of [-1,1]){
          const t=a+178*s;
          fill('#50313a',t-4,0,8,92);oval(cream,t,111,28,16);
          shape('#d65c2b',t-34,111,t-15,79,t+15,79,t+34,111);
          fill(gold,t-35,107,70,6);
          const p=a+104*s;
          oval('#1a3643',p,572,68,14);oval('#bebdbc',p,565,62,12);
          fill('#6d7480',p-12,472,24,96);fill('#fff0bc',p-7,475,6,89);
          oval('#f0c98c',p,478,76,17);fill('#ab3b2c',p-73,451,146,26);
          oval('#ff7f4d',p,452,73,18);fill('#ffb263',p-71,467,142,4);
        }
      }
      // The illustration is painted into the display, so the neon, menu
      // and food stay registered as the visitor goes round the corner.
      oval('#9c4940',235,360,145,16);oval(cream,235,359,136,12);
      for(let i=-4;i<=4;i++)oval(i%2?'#277f38':'#70bb36',235+i*28,245+i*i*1.4,24,51,i*.3);
      for(const [a,b] of [[149,260],[196,249],[253,241],[303,257]]){
        oval('#559928',a,b,32,32);oval(mint,a,b,26,26);
        for(let i=0;i<6;i++)oval('#fff4af',a+14*Math.cos(i*1.047),b+14*Math.sin(i*1.047),4,7,i);
      }
      for(let i=0;i<7;i++){
        const a=147+31*i,b=277-9*(i%3);
        oval('#d43821',a,b,19,19);oval('#ff9c60',a-6,b-7,7,4,-.5);
      }
      shape('#d76530',86,281,384,281,304,354,166,354);
      shape('#ffb747',102,281,366,281,298,343,170,343);
      fill(cream,83,274,304,12);fill(ink,123,299,224,9);fill(ink,143,317,184,6);
      for(const [a,tint] of [[934,'#ff9666'],[1046,'#a3d84b'],[1158,'#fa7590']]){
        shape(cream,a-46,243,a+46,243,a+30,367,a-30,367);
        shape(tint,a-39,246,a+39,246,a+26,358,a-26,358);
        oval(cream,a,241,46,22);oval(cream,a-7,220,29,14);
        shape('#ca4232',a+7,243,a+29,177,a+38,177,a+16,243);
        fill(cream,a-50,242,100,9);fill('#ffffff99',a-22,253,6,96);
        oval(ink,a,303,22,22);star(a,303,14,mint);
      }
      fill('#143436',458,0,364,608);fill('#357f63',474,32,332,550);
      fill('#102f35',489,52,302,426);
      for(let k=0;k<9;k++)fill('#38766b',500+32*k,59,3,408);
      fill('#102b29',521,127,238,94);fill(gold,524,128,232,4);
      c.shadowBlur=12;c.shadowColor='#ff7543';
      words('OPEN',548,150,184,48,cream);c.shadowBlur=0;
      fill(mint,509,241,262,54);words('VEGAN ONLY!',522,253,236,30,ink);
      fill('#132b35',491,322,298,34);fill('#e7b16e',491,320,298,24);fill(cream,491,320,298,4);
      fill(ink,489,496,302,66);fill(gold,502,532,276,4);
      for(const a of [0,458,816,1261]){
        fill(ink,a,0,19,608);fill('#8adbbc',a+3,0,4,608);
        shape('#fff6dc15',a+31,15,a+93,15,a+215,421,a+166,421);
      }
      fill(cream,0,18,1280,10);fill(ink,0,583,1280,26);fill(gold,0,584,1280,3);
      c.restore();
    }
    gainsWindows();
    const tex=new T.CanvasTexture(board);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const logo=new Image();
    logo.onload=()=>{
      // The source has transparent side margins. Preserve the full height,
      // including the bandana and both hands, at the photo's own aspect.
      const width=716*logo.naturalWidth/logo.naturalHeight;
      c.save();c.shadowColor='#fff6bc';c.shadowBlur=13;
      c.drawImage(logo,981-width/2,37,width,716);c.restore();
      tex.needsUpdate=true;redraw();
    };
    logo.src='./gains.png';
    const uv=(a,b)=>[5,2048*a/board.height,2043,2048*b/board.height];
    const windowUV=uv(805,1403),side=x+w+.075;
    panel(x+.046,z+.235,x+w-.046,z+.235,slab+.015,2.04,0xffffff,windowUV,faces);
    panel(side,z-.12,side,z-4.12,slab+.015,2.04,0xffffff,windowUV,faces);
    // A shallow steel cabinet with transverse brackets and a brass lip.
    const pt=(t,h,d=0)=>[x+1.41+5.17*t-.015*h+.256*d,slab+3.34+3.39*h,z+1.07-1.37*t-.055*h+.967*d];
    const back=(t,h)=>pt(t,h,-.16);
    quad(pt(0,0),pt(1,0),pt(1,1),pt(0,1),0xffffff,uv(3,789),faces);
    quad(back(1,0),back(0,0),back(0,1),back(1,1),0x143537);
    for(const t of [0,1])quad(pt(t,0),back(t,0),back(t,1),pt(t,1),0x217459);
    for(const h of [0,1])quad(pt(0,h),pt(1,h),back(1,h),back(0,h),h?0xb9d791:0x0d413d);
    for(const h of [.16,.84]){
      for(const t of [.06,.32,.52]){
        const [a,b,f]=back(t,h);
        box(a,b,f+.01,.102,.096,f-z+.034,0x263038,0x926943);
      }
      const [a,b,f]=back(.94,h);
      box(x+w-.04,b,f+.058,a-x-w+.11,.096,.108,0x263038,0x926943);
    }
    for(const h of [-.017,1])quad(pt(-.006,h),pt(1.006,h),pt(1.006,h+.017),pt(-.006,h+.017),0xffbf76);
    for(const t of [0,1]){
      const [a,b,f]=pt(t,.5,.03);
      halo(a,b,f,1.09,4.32,0x73fca0,.22);
    }
    shine(x+2.38,z+1.09,4.82,3.28,slab+.023,0x60f793,.83);
    shine(x+2.68,z+3.21,2.73,3.95,asphalt+.026,0x6fff93,.73);
    batch(faces,tex,'GAINS Vegan Diner');
  }
  function chessClub(x,z,w){
    const {label,glass,tint,paper}=displays[2],faces=blocks(),art=chessEnamel();
    const uv=(a,b,r,s)=>[a*2048/art.width,b*2048/art.height,r*2048/art.width,s*2048/art.height];
    const ink=0x102631,teal=0x184445,gold=0xc1864a,bronze=0x593039;
    const center=x+w/2,Y=slab;
    // The door opening is shared with the hinged pair in streetwalk.js.
    panel(center-.83,z+.255,center+.83,z+.255,Y,2.28,0xffffff,uv(885,194,1271,816),faces);
    box(x,Y+2.26,z+.455,w,.73,.46,ink,gold,teal);
    panel(x+.025,z+.466,x+w-.025,z+.466,Y+2.298,.657,0xffffff,uv(3,2,1277,178),faces);
    for(const y of [2.26,2.955])box(x-.02,Y+y,z+.506,w+.04,.039,.50,gold,paper,bronze);
    deck(x,z+.49,w,.49,Y+2.255,bronze);
    for(let k=0;k<19;k++){
      const u=x+.16+(w-.32)*k/18;
      deck(u-.027,z+.46,.054,.064,Y+2.25,paper);
    }
    for(const [i,side] of [-1,1].entries()){
      const p=center+side*1.55,l=p-.62,r=p+.62;
      // A pendant lights a pair of sloped walnut boards in recessed bays.
      // The books occupy the back plane so they shift behind the pieces.
      panel(p-.73,z+.07,p+.73,z+.07,Y+.35,1.57,0x996452,glass);
      panel(l,z+.12,r,z+.12,Y+1.81,.445,0xffffff,label);
      for(const u of [l,r])panel(u,z+.07,u,z+.38,Y+.44,1.82,bronze);
      box(l,Y,z+.375,1.24,.62,.37,bronze,gold,ink);
      const u=i*440;
      panel(l+.03,z+.39,r-.03,z+.39,Y+.135,.44,0xffffff,uv(u+3,641,u+433,822),faces);
      quad([p-.57,Y+.635,z+.36],[p+.57,Y+.635,z+.36],
        [p+.57,Y+1.774,z+.217],[p-.57,Y+1.774,z+.217],0xffffff,uv(u+2,194,u+434,626),faces);
      for(const h of [.058,.59,1.79]){
        box(l-.026,Y+h,z+.405,1.292,.044,.36,gold,paper,bronze);
      }
      for(const t of [-1,1]){
        const a=p+t*.652;
        box(a-.071,Y,z+.411,.142,2.26,.42,teal,gold,ink);
        for(const f of [-.045,0,.045])box(a+f-.01,Y+.11,z+.429,.02,2.04,.02,gold,paper,bronze);
        for(const h of [.11,.64,1.75,2.11])box(a-.086,Y+h,z+.449,.172,.048,.115,gold,paper,bronze);
      }
      halo(p,Y+1.98,z+.39,1.54,1.21,0xffaf5f,.54);
      shine(p,z+1.04,2.36,3.02,Y+.015,0xff964b,.74);
    }
    // Checkerboard border around a short green entry mat.
    deck(center-.805,z+1.63,1.61,1.35,Y+.009,ink);
    for(let k=0;k<14;k++)for(let j=0;j<2;j++){
      deck(center-.805+k*.115,z+1.63-j*.115,.115,.115,Y+.011,(k+j)%2?gold:ink);
    }
    for(const t of [-1,1]){
      deck(center+.74*t-.012,z+1.37,.024,1.06,Y+.012,gold);
    }
    halo(center,Y+2.61,z+.524,5.18,1.83,tint,.18);
    shine(center,z+1.64,4.5,3.48,Y+.019,tint,.48);
    const tex=new T.CanvasTexture(art);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    batch(faces,tex,'Dink Donk Chess Club');
  }
  function shop(x,z,w,id,top){
    const {label,glass,cloth,blade,tint,paper}=displays[id];
    const inner=x+(x<0?w:0),sign=x<0?1:-1,Y=slab;
    if(id>1){
      box(x,-12.24,z,w,top+12.24,3.25,0x352844,0x584467,0x3a3b52);
      box(x-.05,top-.17,z+.11,w+.10,.085,3.37,tint,paper,tint);
      deck(x,z,w,1.88,top+.012,0xfbefff,[333,523,856,706]);
      for(const u of [.5*w,.75*w])box(x+u,top,z-2,.66,.27,.63,0x4c4667,0x766589);
      // The original baked alley has shadowed walls. Tint the forecourt and
      // bring the publicity frames forward into the light of the new shops.
      const apron=id===3?.45:2.72;
      deck(x,z+apron,w,apron,Y,0xf4f1ff,[id*398,525,id*398+295,705]);
      for(let k=0;k<3;k++){
        const panelX=x+.12+k*w/3;
        box(panelX,Y+3.01,z+.12,w/3-.24,1.65,.18,0x241933,paper);
        const width=Math.min(w/3-.35,1.52*2/3),height=width*1.5;
        const left=panelX+(w/3-.24-width)/2;
        panel(left,z+.135,left+width,z+.135,Y+3.835-height/2,height,
          0xffffff,printUV(id-2,k),print,1.12);
      }
    }else terrace(x,z,top,w,id);
    if(id!==0){
      const q=inner+sign*.52,u=q-.49,v=q+.49,bottom=Y+(id>1?2.56:2.87),height=id>1?3.64:4.76;
      for(const h of [bottom+.38,bottom+height-.28])box(u-.22,h,z+.35,1.43,.07,.085,0x292031,0x9b7770);
      box(u,bottom,z+.42,.98,height,.24,0x1e1932,tint);
      panel(u,z+.44,v,z+.44,bottom,height,0xffffff,blade);
      halo(q,bottom+height*.5,z+.47,2.7,height*1.42,tint,id===1?.43:.66);
    }
    if(id===2)return chessClub(x,z,w);
    // Recessed shop bay, transom, striped sunshade and polished trim.
    box(x,Y-.35,z+.225,w,3.22,.4,0x23192a,0x5f415b);
    if(id===0){
      gainsDiner(x,z,w);
      // Deep green pilasters, polished brass mullions and a raised canvas
      // canopy. Both doors and the projecting trim clear the pavement.
      const side=x+w+.075,edge=z+.87;
      panel(x+.034,z+.25,x+w-.034,z+.25,Y+2.24,.64,0xffffff,label);
      panel(side,z-.12,side,z-4.12,Y+2.08,.80,0xffffff,label);
      for(const t of [0,.36,.64,1]){
        const u=x+.046+(w-.092)*t,v=z-.12-4*t;
        box(u-.037,Y,z+.277,.074,2.10,.062,0x195345,0xecc592,0x133433);
        box(u-.014,Y,z+.284,.028,2.10,.012,0xdca764,0xf9dc96);
        box(side-.067,Y,v+.032,.11,2.09,.064,0x173f39,0x98c684,0x167359);
        box(side+.039,Y,v+.013,.01,2.09,.026,0xa97043,0xffdea0,0xdda771);
      }
      box(x+w-.05,Y,z+.27,.13,2.91,.41,0x1f6756,0x73d392,0x114842);
      box(x,Y+2.87,z+.295,w+.093,.065,4.52,0x8ef593,0x127453,0x8ef593);
      box(x,Y+2.04,z+.251,w+.088,.051,4.44,0x164a43,0xeac378,0xffe5b5);
      quad([x,Y+2.07,edge],[x+w,Y+2.07,edge],[x+w,Y+2.25,z+.245],[x,Y+2.25,z+.245],0xffffff,cloth);
      box(x,Y+1.98,edge,w,.092,.061,0x146346,0xcfef88,0x173b39);
      panel(x,edge+.008,x+w,edge+.008,Y+1.99,.025,paper);
      halo(x+w*.5,Y+2.51,z+.30,w*1.12,1.54,tint,.19);
      return;
    }
    panel(x+.05,z+.235,x+w-.05,z+.235,Y+.015,1.61,0xffffff,glass);
    panel(x+.055,z+.25,x+w-.055,z+.25,Y+1.83,1.05,0xffffff,label);
    const f=z+.84;
    quad([x,Y+1.51,f],[x+w,Y+1.51,f],[x+w,Y+1.84,z+.245],[x,Y+1.84,z+.245],0xfff2f5,cloth);
    panel(x,f,x+w,f,Y+1.43,.095,tint);
    panel(x,f+.008,x+w,f+.008,Y+1.42,.035,paper);
    panel(x,z+.23,x+w,z+.23,Y+2.88,.048,tint);
    halo(x+w/2,Y+2.37,z+.29,w*1.5,2.2,tint,id===1?.28:.6);
    shine(x+w/2,z+1.07,w*1.80,3.37,Y+.02,tint,1.2);
    if(id<2){
      // Side windows and a projecting double-faced neon sign.
      const side=inner+sign*.075;
      panel(side,z-3.98,side,z-.12,Y+.13,1.65,0xffffff,glass);
      panel(side,z-(sign>0?.12:3.95),side,z-(sign>0?3.95:.12),Y+1.83,.90,0xffffff,label);
    }
  }
  shop(-20.14,-16.93,4.3,0,-4.44);
  shop(10.24,-16.15,4.3,1,-4.92);
  shop(4.99,-19.77,4.57,2,-6.76);
  shop(-16.07,-23.44,4.0,3,-6.5);
  // Sit between the cinema's original projection (v=.072) and its brass
  // frames (v=.11), following the real wall as the visitor moves.
  for(const [k,u] of [5.55,8.95].entries()){
    const corner=(x,z)=>cinemaPoint(u+x,.09,.27217+z);
    quad(corner(0,0),corner(.81,0),corner(.81,1.2),corner(0,1.2),
      0xffffff,printUV(2,k),print,1.16);
  }
  // The chess club blocks the far recess, so display the last title with
  // the three illuminated cases on the return wall beyond the ticket desk.
  for(const [k,v] of [7.74,6.32,4.9,3.48].entries()){
    function frame(depth,half,low,high,colour,uv=white,buf=normal,gain=1){
      const corner=(dx,h)=>cinemaPoint(depth,v-dx,h);
      quad(corner(-half,low),corner(half,low),corner(half,high),corner(-half,high),
        colour,uv,buf,gain);
    }
    frame(.05,.611,1.23,2.99,0x150f20);
    frame(.064,.576,1.28,2.955,0xd7a666);
    frame(.076,.56,1.296,2.939,0x392431);
    frame(.09,.516,1.34,2.888,0xffffff,k===3?printUV(2,2):printUV(3,k),print,.81);
    frame(.105,.36,2.96,2.998,0xffdda2);
  }
  // Festival bulbs stay on the side streets and leave the lobby sightline clear.
  bulbs(-15.86,-17.21,-10.24,-26.69,-5.39,16,1.60);
  bulbs(10.10,-16.86,7.34,-25.53,-5.13,16,1.63,3);
  bulbs(-16.06,-17.43,-10.58,-25.35,-6.61,13,1.40,1);
  bulbs(10.24,-16.70,7.55,-24.06,-6.41,14,1.31);
  // Nearer side of the street. The second sidewalk has its own scale,
  // vanishing point and rain reflections as you lean toward the glass.
  for(const [i,x] of [[0,-11.92],[1,11.31]]){
    const d=i?-1:1;
    deck(Math.min(x,x+d*1.74),-.56,1.74,7.54,-12.069,0xf4efff,[571+i*658,525,694+i*658,706]);
    bulbs(x,-9.96,x+1.8*d,-.9,-7.88,14,1.27);
  }

  // RiN_LuX's Poll Center occupies the near left corner.
  function pollCenter(){
    const board=document.createElement('canvas');
    board.width=1024;board.height=768;
    const c=board.getContext('2d'),faces=blocks();
    const ink='#181530',pink='#fc498b',gold='#fff1bd',mint='#70ffe3';
    const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    function words(text,x,y,font,color,width){
      c.font=font;c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=color;c.fillText(text,x,y,width);
    }
    // Leave a full bay inside the enamel trim for the bell swing.
    fill(ink,0,0,1024,768);fill(pink,4,4,1016,308);fill('#ffcad8',11,11,1002,294);
    fill(ink,16,16,992,284);
    fill(mint,337,164,650,114);
    words("RiN_LuX's",666,95,'italic 900 139px Arial',pink,618);
    words("RiN_LuX's",662,89,'italic 900 139px Arial',gold,618);
    words('POLL CENTER',662,226,'900 103px Arial',ink,620);
    // The fascia is read along the shop wall. Three lit voting booths sit below it.
    fill('#322047',0,328,1024,150);fill(mint,0,329,1024,7);fill(pink,0,467,1024,9);
    words("RiN_LuX's Poll Center",333,403,'900 86px Arial',gold,633);
    for(let j=0;j<3;j++){
      const x=710+104*j;
      c.beginPath();c.arc(x,403,21,0,Math.PI*2);
      c.fillStyle=j===1?gold:mint;c.fill();
    }
    for(let i=0;i<3;i++){
      const x=10+337*i;
      fill('#775069',x,494,330,269);fill('#f9bc83',x+12,502,306,203);
      fill('#3a2548',x+69,525,192,145);fill(mint,x+94,551,141,14);
      for(let j=0;j<3;j++)fill(gold,x+94,581+19*j,119-12*j,7);
      for(let j=0;j<6;j++)for(const s of [x+12,x+245]){
        fill(j%2?'#7a1949':'#c43965',s+j*12,512,13,191);
      }
      fill('#fff0b7',x+16,499,298,15);fill('#ffc68f',x,668,329,12);
      fill(ink,x+9,680,309,83);fill(pink,x+12,683,303,8);
    }
    // quad uses a 2048-unit UV space, irrespective of the texture size.
    const uv=(y,h)=>[4,y*2048/board.height,2044,(y+h)*2048/board.height];
    panel(-11.74,-5.10,-11.74,-9.23,-12.04,1.74,0xffffff,uv(495,265),faces);
    panel(-11.74,-5.10,-11.74,-9.23,-10.02,.92,0xffffff,uv(330,143),faces);
    for(let n=0;n<=3;n++)box(-11.73,-12.06,-5.08-n*1.375,.12,1.77,.055,0x291e37,0xf1b980);
    box(-11.25,-10.55,-5.01,.07,.19,4.19,0x421b3e,0x943955,0xc13367);
    for(let j=0;j<14;j++)box(-11.17,-10.48,-5.14-j*.295,.044,.062,.067,0xffebbf,0xfffcda,0xffdda8);
    // Project the sign out from the corner, slightly tilted up to the apartment.
    const pt=(t,h,depth=0)=>[-11.19+3.38*t-.14*h+.55*depth,-9.35+1.28*h,-7.49-2.10*t-.21*h+.83*depth];
    const a=pt(0,0),b=pt(1,0),d=pt(0,1),e=pt(1,1);
    quad(a,b,e,d,0xffffff,uv(2,312),faces);
    quad(d,e,pt(1,1,-.16),pt(0,1,-.16),0x713250);
    quad(b,pt(1,0,-.16),pt(1,1,-.16),e,0x492740);
    quad(pt(0,0,-.16),pt(1,0,-.16),b,a,0x3f2339);
    for(const t of [.12,.72]){
      const [x,y,z]=pt(t,.14,-.14);
      box(-12.03,y,z,x+12.03,.12,.12,0x40243c,0xaf7b5d);
    }
    // A brass rail fastens the blade to the corner post beneath the lettering.
    const rail=(t,h)=>pt(t,h,.015);
    quad(rail(0,-.12),rail(.96,-.12),rail(.96,-.025),rail(0,-.025),0x472434);
    quad(rail(0,-.049),rail(.96,-.049),rail(.96,-.025),rail(0,-.025),0xffbd71);
    quad(rail(0,-.54),rail(.34,-.12),rail(.26,-.12),rail(0,-.43),0xbb7a4e);
    for(let j=0;j<13;j++){
      const [x,y,z]=pt(.035+j*.0775,1.015,-.03);
      box(x-.033,y,z+.032,.066,.058,.065,0xfff6c2,0xfffadc,0xffddb1);
    }
    const tex=new T.CanvasTexture(board);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    batch(faces,tex,"RiN_LuX's Poll Center");
    // Tenor sticker 21355948, two original 112px cells at 50ms each.
    // Draw only the occupied rows. Slide UVs on city renders so there is
    // no timer, GIF decoder or per-frame upload of the storefront texture.
    new T.TextureLoader().load('./dinkdonk.png',sheet=>{
      sheet.colorSpace=T.SRGBColorSpace;
      const logo=blocks(),corner=(t,h)=>pt(t,h,.012);
      quad(corner(.025,.08),corner(.314,.08),corner(.314,.92),corner(.025,.92),
        0xffffff,[6,408,1018,2048],logo);
      const badge=batch(logo,sheet,'DinkDonk bell');
      badge.material.transparent=true;
      badge.material.depthWrite=false;
      badge.onBeforeRender=()=>{sheet.offset.x=(Math.floor(performance.now()/50)%2)*.5};
      redraw();
    });
    shine(-10.54,-7.03,2.8,4.55,-12.034,0xfa467d,.74);
    shine(-9.33,-9.26,4.03,2.16,asphalt+.035,0x53edcc,.58);
  }
  pollCenter();

  // Corner lunch counter. The blade faces diagonally across the intersection
  // so the lettering is legible from the apartment, even through the rain.
  const fascia=[704,1334,1350,1494],cases=[704,1684,1500,2038];
  rect(700,1330,654,168,'#91eeff');rect(708,1338,638,152,'#101e51');
  rect(712,1342,630,144,'#e8f5ff');rect(712,1420,630,66,'#bd0924');
  globe(ctx,776,1381,34);
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#0e3998';ctx.font='italic 900 79px Arial';ctx.fillText('Diet Pepsi',1063,1385,442);
  ctx.restore();type('& LASAGNA',1025,1456,73,'#ffefd1',574,3);
  rect(700,1680,804,362,'#16213d');rect(709,1689,385,342,'#477adb');
  pool(889,1851,183,179,'#a7f9ff');rect(1099,1689,397,342,'#873923');
  pool(1290,1823,211,193,'#ffaa42');
  for(const j of [0,1,2]){
    for(let i=0;i<6;i++)can(ctx,726+i*60,1711+105*j,42,81);
    rect(716,1794+105*j,367,6,'#b5f6ff');
    for(let i=0;i<2;i++)lasagna(ctx,1111+i*188,1700+103*j,180,96);
    rect(1109,1795+103*j,378,7,'#ffe790');
  }
  for(const u of [712,1086,1481])rect(u,1688,9,344,'#d8eaff');
  rect(717,1692,366,8,'#fff');rect(1109,1692,371,8,'#fff5b9');
  panel(11.08,-9.25,11.08,-5.10,-12.04,1.79,0xffffff,cases);
  panel(11.08,-9.25,11.08,-5.10,-10.11,1.01,0xffffff,fascia);
  for(const z of [-9.28,-7.21,-5.09])box(11,-12.06,z,.19,2.98,.061,0x1a275b,0xffffff,0x94caed);
  for(const [z,col] of [[-8.13,0x49bcff],[-6.15,0xff6324]]){
    shine(10.47,z,3.72,3.94,-12.037,col,1.35);
    halo(10.98,-11.08,z,2.93,2.13,col,.45);
  }
  box(10.72,-10.245,-5.07,.53,.089,4.22,0xffffff,0x3668ad,0x98eaff);
  const l=8.16,r=11.26,zl=-9.41,zr=-7.96,lo=-8.93;
  for(const h of [lo+.11,lo+.94])box(l+.05,h,zl-.05,r-l,.082,.1,0x293158,0xb4cee7);
  panel(l,zl,r,zr,lo-.06,1.14,0x0d1d42);
  panel(l-.012,zl+.02,r-.012,zr+.02,lo,1.02,0xffffff,fascia);
  for(const [x,z] of [[l,zl],[r,zr]])box(x-.04,lo-.03,z+.035,.075,1.09,.14,0x9bdfff,0xffffff,0x34527b);
  for(let j=0;j<14;j++){
    const t=(j+.5)/14;
    box(l+t*(r-l)-.023,lo+1.038,zl+t*(zr-zl)+.055,.058,.053,.06,j%2?0xffffdd:0x73e5ff,0xffffff);
  }
  halo(9.52,-8.54,-8.61,5.76,2.66,0x5bbdff,.40);
  shine(9.58,-9.07,3.72,3.72,asphalt+.034,0x529aff,1.07);
  // Sculpted silver can and pull tab on the projecting marquee.
  rect(1734,1330,297,451,'#e6eef8');can(ctx,1737,1333,291,445);
  const cx=10.84,cz=-8.29,base=lo+1.083,cap=base+1.71;
  const at=(th,y,rad)=>[cx+Math.sin(th)*rad,y,cz+Math.cos(th)*rad];
  for(let j=0;j<32;j++){
    const t=j*Math.PI/16-.89-Math.PI/2,s=t+Math.PI/16;
    const uv=[1739+(j%16)*18,1336,1739+(j%16+1)*18,1775];
    quad(at(t,base,.47),at(s,base,.47),at(s,cap,.47),at(t,cap,.47),0xffffff,uv,normal,.76+.35*Math.cos(t));
    quad(at(t,cap,.47),at(s,cap,.47),at(s,cap+.06,.426),at(t,cap+.06,.426),0xffffff);
    quad(at(t,cap+.06,.426),at(s,cap+.06,.426),at(s,cap+.06,.39),at(t,cap+.06,.39),0xb1cee7);
    quad(at(t,cap+.06,.39),at(s,cap+.06,.39),[cx,cap+.06,cz],[cx,cap+.06,cz],0xe0e7f0);
  }
  box(cx-.064,cap+.073,cz+.13,.133,.016,.26,0x88a5b8,0x8695b2);
  deck(cx-.042,cz+.091,.08,.078,cap+.093,0x343647);

  // Use the actual green iron subway railings from the Workshop's props108
  // model, with the baked light, enamel and emissive colour on the vertices.
  const metroX=-13.24,metroZ=-17.77;
  deck(-15.84,-16.9,4.26,2.38,slab,0xfffffa,[599,524,1040,703]);
  deck(metroX-1.51,metroZ+.53,3.06,1.06,slab+.009,0x121327);
  fetch('./subway.bin').then(r=>r.arrayBuffer()).then(bytes=>{
    const [n,m]=new Uint32Array(bytes,0,2);
    if(bytes.byteLength!==8+n*15+m*2)throw Error('Subway data size');
    const geo=new T.BufferGeometry(),colors=new Float32Array(n*3);
    const c=new Uint8Array(bytes,8+12*n+2*m);
    for(let j=0;j<c.length;j++)colors[j]=Math.pow(c[j]/255,2.1);
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes,8,n*3),3));
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes,8+n*12,m),1));
    const subway=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    subway.scale.setScalar(1.52);
    subway.position.set(metroX+3.57*1.52,slab+.025,metroZ-9.63*1.52);
    subway.name='DGG Subway';city.add(subway);redraw();
  }).catch(e=>console.warn('Subway railings unavailable',e));
  const m=0x6ffdb5;
  box(-14.98,slab,-18.13,.065,1.98,.09,0x13564f,0x347769);
  rect(789,1510,514,156,'#083933');rect(794,1516,505,7,'#83edbc');
  type('SUBWAY',986,1598,80,'#fffbd9',360,12);
  for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(1184+41*j,1595,20,0,Math.PI*2);ctx.fillStyle=['#ff8937','#01e053','#4eb7f4'][j];ctx.fill()}
  panel(-15.02,-18.09,-12.31,-18.09,slab+1.39,.74,0xffffff,[790,1511,1301,1663]);
  halo(-13.71,slab+1.71,-18.06,4.0,1.89,m,.41);shine(metroX,metroZ,4.75,2.5,slab+.02,m,.78);
  // Clusters of pink and amber lanterns at the alley mouths.
  for(const [x,z] of [[-15.45,-16.1],[9.69,-16.3],[4.76,-18.5],[-11.6,-20.25]]){
    box(x-.042,slab,z,.085,2.82,.07,0x30203c,0xfbc985);
    for(let j=-1;j<=1;j++){
      const a=x+.36*j,t=j===0?0xffe584:0xff6c54,h=slab+2.52-Math.abs(j)*.15;
      box(a-.107,h,z+.066,.215,.34,.22,t,0xffe2a3,0xee5144);halo(a,h+.16,z+.11,1.39,1.6,t,.85);
    }
    shine(x,z,2.43,2.44,slab+.02,0xff975a);
  }
  function batch(arr,tex,name,light=false){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(arr.p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(arr.u,2));
    g.setAttribute('color',new T.Float32BufferAttribute(arr.c,3));
    g.setIndex(arr.ix);
    const mat=new T.MeshBasicMaterial({map:tex,vertexColors:true,side:T.DoubleSide,toneMapped:false,
      transparent:light,forceSinglePass:true,depthWrite:!light,blending:light?T.AdditiveBlending:T.NormalBlending});
    const mesh=new T.Mesh(g,mat);
    mesh.name=name;city.add(mesh);return mesh;
  }
  batch(normal,map,'Storefronts and wet asphalt');
  const glow=batch(bloom,map,'Neon and streetlamp reflections',true);glow.renderOrder=-1;
  // The walking and apartment cameras share this batch. Face each halo to
  // the active eye, and stretch the reflection along the line from lamp to
  // eye. Clip at the near curb and collapse it behind the far curb.
  const positions=glow.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
  const before=city.onBeforeRender;
  const last=new T.Vector3(Infinity,Infinity,Infinity);
  city.onBeforeRender=function(renderer,scene,camera,target){
    before.call(this,renderer,scene,camera,target);
    if(last.equals(camera.position))return;
    last.copy(camera.position);
    for(const {x,y,z,offset:k} of lamps){
      const dx=last.x-x,dz=last.z-z,len=Math.max(.02,Math.hypot(dx,dz));
      const u=dx/len,v=dz/len,cx=x+.19*u,cz=z+.19*v;
      positions.setXYZ(k,cx-1.06*v,y-1.15,cz+1.06*u);
      positions.setXYZ(k+1,cx+1.06*v,y-1.15,cz-1.06*u);
      positions.setXYZ(k+2,cx+1.06*v,y+1.15,cz-1.06*u);
      positions.setXYZ(k+3,cx-1.06*v,y+1.15,cz+1.06*u);
      const reach=(y-asphalt)/(y+last.y-2*asphalt);
      const t=dz>.18?Math.min(.97,reach*1.92,(-8.19-z)/dz):0;
      const edge=Math.max(-14.79,z+dz*t);
      positions.setXYZ(k+4,x+dx*t-.75,asphalt+.014,edge);
      positions.setXYZ(k+5,x+dx*t+.75,asphalt+.014,edge);
    }
    positions.clearUpdateRanges();
    positions.addUpdateRange(lampStart*3,(lampEnd-lampStart)*3);
    positions.needsUpdate=true;
  };
  new T.TextureLoader().load('./district-prints.jpg',sheet=>{
    sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=4;
    batch(print,sheet,'Cinema posters');redraw();
  });
}
