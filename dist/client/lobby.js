import {addHoppers} from './hoppers.js';
import {routes,smooth} from './journey.js';
import {crowdFade} from './streetwalk.js?v=09928aa912d0';

// The Workshop and journey.js both use (u,v) on the ground, in tiles.
// Keep y vertical here. One tile is one unit throughout this scene.
export function createLobby(T,redraw=()=>{}){
  const scene=new T.Scene(),pi=Math.PI;
  scene.name='Dink Donk Cinemas · Lobby';
  scene.background=new T.Color(0x100d1b);
  const entry={x:9.5,y:0,z:9.1,yaw:pi,width:2.11,height:1.85};
  const doors=[4.8,8.2,11.2].map(x=>({x,y:0,z:.028,yaw:0,width:1.12,height:1.65}));
  const eyeHeight=1.06,snack={x:8.2,z:5.28};
  // Public edges of the Workshop counters, including the narrow outer trim.
  // Keep the ticket glass and the equipment behind the snack bar solid.
  const counters=[
    [4.14,4.414,5,8.409,.59875],  // ticket ledge
    [5.6,11.6,4,4.614,.59875],    // concession counter
    [4.553,4.997,3.553,3.997,.5444] // usher's desk
  ];
  const barriers=[
    [2.8,4.14,5,8.42],             // ticket windows
    [2.8,3.81,8.40,9.11],
    [4.4,13.05,2.89,3.14],        // back of the concession stand
    [5.52,11.64,3.12,4],
    [11.61,13.05,3.12,3.99],
    [5.095,9.05,7.704,7.896],     // two runs of velvet ropes
    [5.755,9.05,6.904,7.096],
    [11.19,12.63,5.99,6.41],      // teal banquette
    [11.81,12.61,7.48,8.26]       // claw machine
  ];
  const furniture=[...barriers,...counters],rounds=[];
  const height=()=>0;
  function overlaps(x,z,r,[a,b,c,d]){
    const dx=Math.max(0,a-x,x-b),dz=Math.max(0,c-z,z-d);
    return dx*dx+dz*dz<=r*r;
  }
  function counterTop(x,z,r=.225){
    for(const counter of counters)if(overlaps(x,z,r,counter))return counter[4];
    return null;
  }
  function clear(x,z,r=.225,feet=-Infinity){
    if(x<3.16+r||x>12.9-r||z<.15+r||z>9.01-r)return false;
    for(const barrier of barriers)if(overlaps(x,z,r,barrier))return false;
    const y=counterTop(x,z,r);
    return y===null||feet>=y-.001;
  }
  const waypoints=[
    [9.5,8.35],[9.68,7.41],[9.68,6.08],[8.2,5.28],[6.58,5.28],
    [4.9,5.23],[4.82,4.51],[3.82,4.47],[3.82,3.03],[3.82,1.39],
    [4.8,1.39],[8.2,1.39],[11.2,1.39],[4.8,.74],[8.2,.74],[11.2,.74],
    [4.83,6.01],[4.83,7.4],[9.8,5.28],[11.13,5.28],[11.14,7.84]
  ].map(([x,z])=>({x,z}));

  const browser=typeof document!=='undefined';
  const chandelierX=[4.72,8.1,11.47],chandelierZ=[1.48,5.64,7.99];
  const buckets=[6.035,7.624,9.091,10.49];
  let seed=3819;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function texture(w,h,paint){
    if(!browser)return null;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');
    const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    function spot(x,y,rx,ry,col){
      c.save();c.translate(x,y);c.scale(rx,ry);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
      fill(-1,-1,2,2,g);c.restore();
    }
    function gradient(x,y,w,h,cols){
      const g=c.createLinearGradient(x,y,x,y+h);
      cols.forEach((q,i)=>g.addColorStop(i/(cols.length-1),q));
      fill(x,y,w,h,g);
    }
    paint(c,fill,spot,gradient);
    const m=new T.CanvasTexture(canvas);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;
    return m;
  }
  const carpet=texture(2000,1820,(c,fill,spot)=>{
    // Flocked plum carpet, contrasting gallery runner and woven motifs.
    // All pools of light and contact shadows below use the actual plan.
    c.scale(200,200);c.translate(-3,0);
    fill(3,0,10,9.1,'#382344');fill(3,0,10,3,'#19273c');
    fill(3.33,.7,9.48,1.43,'#771d37');
    for(const t of [0,.044]){
      c.strokeStyle=t?'#fee9a38c':'#e2ae73b3';c.lineWidth=t?.006:.014;
      c.strokeRect(3.34+t,.71+t,9.46-2*t,1.41-2*t);
      c.strokeRect(3.34+t,3.29+t,9.46-2*t,5.52-2*t);
    }
    function diamond(x,z,w,h,color){
      c.fillStyle=color;c.beginPath();c.moveTo(x-w,z);c.lineTo(x,z-h);
      c.lineTo(x+w,z);c.lineTo(x,z+h);c.closePath();c.fill();
    }
    // Repeat the stepped brass motif from the screen portals in the runner.
    for(const s of [-1,1]){
      for(let j=0;j<26;j++){
        const x=3.575+j*.36,z=1.415+s*.594;
        diamond(x,z,.11,.037,'#edb2769c');diamond(x,z,.085,.024,'#761634');
        diamond(x+.18,z,.018,.018,'#f7c785');
      }
    }
    for(let y=0;y<28;y++)for(let i=0;i<26;i++){
      const x=3.15+(i+.5*(y%2))*.39,z=.18+y*.328;
      diamond(x,z,.027,.047,y<8?'#d5b07260':'#a97e7966');
      diamond(x,z,.016,.028,'#1a132740');
      diamond(x+.094,z,.013,.013,'#b8988694');
    }
    for(let j=0;j<9500;j++){
      const x=3+10*rand(),y=2.9+6.2*rand();
      c.save();c.translate(x,y);c.rotate(rand()*pi);
      fill(0,0,.001+.017*rand(),.005,['#edc6966a','#aa93a673','#f58e8248','#13173288'][j%4]);c.restore();
    }
    c.strokeStyle='#ebc287aa';
    c.beginPath();c.arc(8.05,5.96,.79,0,2*pi);c.fillStyle='#210d2c56';c.fill();
    for(const rad of [.76,.795,.863]){
      c.beginPath();c.arc(8.05,5.96,rad,0,2*pi);c.lineWidth=rad===.76?.009:.004;c.stroke();
    }
    c.save();c.translate(8.05,5.96);
    for(let j=0;j<16;j++){
      c.rotate(pi/8);diamond(0,.83,.012,.021,'#efc38bca');
      diamond(0,.402,j%2?.018:.034,j%2?.188:j%4?.25:.32,j%2?'#ba7e5a84':'#e9ad75b3');
    }
    c.restore();
    // Soft edges where the carpet meets the skirting. All light is baked
    // into this single floor map, including the reflected neon at the toe kicks.
    for(const [x,z,angle,length] of [[3.075,0,-pi/2,9.1],[13,9.1,pi/2,9.1],[3,0,0,10],[13,9.1,pi,10]]){
      c.save();c.translate(x,z);c.rotate(angle);
      const g=c.createLinearGradient(0,0,0,.52);
      g.addColorStop(0,'#10071bbc');g.addColorStop(.28,'#10071b66');g.addColorStop(1,'#10071b00');
      fill(-length,0,2*length,.52,g);c.restore();
    }
    for(const z of chandelierZ)for(const x of chandelierX){
      spot(x,z,1.53,1.37,'#ffbf6835');spot(x,z,.77,.72,'#ffdfa31c');
    }
    for(const [x,z,w,d,col] of [
      [6.5,4.6,1.63,1.69,'#ff98644b'],[9.9,4.6,1.9,1.99,'#ffb3694c'],
      [4.4,6.6,1.8,2.1,'#6bffff4d'],[8.6,4.61,3.88,.41,'#ff617e82'],
      [11.96,3.95,.85,.93,'#ff6ca97f'],[12,7.84,1.08,.51,'#49dce597'],
      [9.5,9,1.9,1.83,'#4971c058'],[11.75,8.1,1.45,1.58,'#f864a762'],
      [4,3.64,.8,1.76,'#ffeeb952'],[11.6,6,1.49,1.63,'#67ffea35']
    ])spot(x,z,w,d,col);
    for(const z of [6,7.4])spot(4.38,z,.61,.52,'#65fcdf5f');
    for(const {x} of doors){
      spot(x,.38,.93,1.37,'#ffb16c86');spot(x,.05,.62,.5,'#ffe5a595');
      diamond(x,.95,.067,.12,'#ffd698a0');
    }
    // Shadows follow the actual plinths. The invisible collision hulls
    // also cover the gaps around the equipment and the velvet ropes.
    for(const [x1,x2,z1,z2] of [
      [3.825,4.375,5.025,8.375],[4.4,13,2.90,3.10],[5.625,11.575,4.025,4.575],
      [4.56,4.99,3.56,3.99],[11.25,12.55,6.04,6.36],[11.84,12.57,7.505,8.235]
    ]){
      c.save();c.shadowColor='#0e071ed6';c.shadowBlur=46;
      fill(x1,z1,x2-x1,z2-z1,'#140e1fb0');
      c.shadowBlur=12;fill(x1,z1,x2-x1,z2-z1,'#0c0717c0');c.restore();
    }
    for(const [z,posts] of [[7.8,[5.2,6.46,7.72,8.94]],[7,[5.86,6.88,7.9,8.94]]]){
      c.save();c.shadowColor='#10061eb0';c.shadowBlur=8;
      fill(posts[0],z+.024,posts.at(-1)-posts[0],.023,'#160d2433');c.restore();
      for(const x of posts){
        spot(x,z,.27,.23,'#10071ba4');spot(x,z,.15,.14,'#0b0418f4');
      }
    }
    c.resetTransform();
    // Small, irregular fibres avoid a repeating tile even at eye height.
    const pixels=c.getImageData(0,0,2000,1820),d=pixels.data;
    for(let i=0;i<d.length;i+=4){
      const n=(rand()-.52)*18;
      d[i]+=n;d[i+1]+=n;d[i+2]+=n;
    }
    c.putImageData(pixels,0,0);
  });
  const floor=new T.Mesh(new T.PlaneGeometry(10,9.1),new T.MeshBasicMaterial({map:carpet,toneMapped:false}));
  floor.rotation.x=-pi/2;floor.position.set(8,0,4.55);floor.name='Theatre carpet';scene.add(floor);
  const signUV={};
  const atlas=texture(2048,2048,(c,fill,spot,gradient)=>{
    const cream='#fff1c0',berry='#531730',amber='#fcb761',teal='#87f8ea',ink='#15172a';
    function text(str,x,y,size,width,col,font='bold "Trebuchet MS",Arial,sans-serif',blur=0){
      c.save();c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
      c.font=font.replace(' ',' '+size+'px ');c.shadowColor=col;c.shadowBlur=blur;
      c.fillText(str,x,y,width);c.restore();
    }
    function poly(color,...points){
      c.fillStyle=color;c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();c.fill();
    }
    function star(x,y,r,col){
      poly(col,x,y-r,x+r*.24,y-r*.24,x+r,y,x+r*.24,y+r*.24,x,y+r,x-r*.24,y+r*.24,x-r,y,x-r*.24,y-r*.24);
    }
    function fan(x,y,r,col){
      c.save();c.translate(x,y);c.fillStyle=col;
      for(let j=-4;j<=4;j++){
        c.save();c.rotate(j*.267);
        const h=r*(1-.056*Math.abs(j));
        poly(col,0,0,-.086*h,-.9*h,0,-h,.086*h,-.9*h);c.restore();
      }
      c.restore();
    }
    function plate(key,x,y,w,h,lit=false){
      signUV[key]=[x+3,y+3,x+w-3,y+h-3];
      gradient(x,y,w,h,lit?['#b56e37','#ffe1a0','#fff9da','#ffdda0','#b56e37']:
        ['#462537','#22182e','#101527','#15121e','#351a2a']);
      const line=lit?'#923631':amber;
      if(lit)for(let j=0;j<w;j+=15)fill(x+j,y,2,h,'#c5833925');
      c.strokeStyle=line;c.lineWidth=4;c.strokeRect(x+9,y+9,w-18,h-18);
      c.lineWidth=2;c.strokeRect(x+17,y+17,w-34,h-34);
      for(const a of [x+18,x+w-18])for(const b of [y+18,y+h-18]){
        poly(line,a-9,b,a,b-9,a+9,b,a,b+9);
      }
    }
    plate('bar',0,0,2048,236,true);
    text('FREE POPCORN & DRINKS',1024,126,151,1594,'#cf8254','900 "Arial Black",Arial,sans-serif');
    text('FREE POPCORN & DRINKS',1024,122,151,1594,berry,'900 "Arial Black",Arial,sans-serif');
    for(const a of [139,1913]){
      star(a-72,123,16,'#a33d31');star(a+72,123,16,'#a33d31');
      poly('#bd292c',a-51,95,a+51,95,a+36,195,a-36,195);
      for(const d of [-1,0,1])poly(cream,a-9+32*d,95,a+9+32*d,95,a+5+23*d,195,a-5+23*d,195);
      if(a<500){
        for(let j=0;j<25;j++){
          c.fillStyle=j%3?'#ffcc43':'#fff1af';c.strokeStyle='#b97236';c.lineWidth=2;
          c.beginPath();c.arc(a+10*(j%9-4),65+Math.floor(j/9)*13+7*Math.sin(j*65),13,0,pi*2);c.fill();c.stroke();
        }
      }else{
        poly('#a83935',a,86,a+11,86,a+27,51,a+57,46,a+54,37,a+20,41);
        fill(a-55,82,110,14,'#579997');fill(a-49,75,98,9,ink);
      }
      fill(a-53,95,106,7,'#992d22');
    }
    plate('tickets',0,248,1136,234,true);
    text('T I C K E T S',568,369,146,824,berry,'900 "Arial Black",Arial,sans-serif');
    for(const a of [90,1046]){
      fan(a,361,65,'#a33d31');star(a,379,19,'#bb322e');
      for(let j=0;j<3;j++)fill(a-40+j*8,404+j*9,80-j*16,4,'#a33d31');
    }
    plate('gallery',1152,248,896,234);
    text('SCREENS  1 – 3',1661,369,186,665,cream);
    poly(amber,1194,366,1276,282,1276,339,1310,339,1310,393,1276,393,1276,450);
    for(let i=0;i<3;i++){
      const a=684*i;
      plate('screen'+i,a,496,676,214);
      text('SCREEN',a+256,611,87,370,cream,'bold "Trebuchet MS",Arial,sans-serif',5);
      fill(a+461,524,4,158,amber);
      text(String(i+1),a+559,609,153,145,teal,'bold "Trebuchet MS",Arial,sans-serif',12);
    }
    plate('cinema',0,720,1096,244);
    // Bent neon tubes for the house name. Draw at atlas scale so the
    // tracking and geometric curves are the same on every device.
    c.save();c.translate(548,811);c.scale(.96,1);
    c.strokeStyle=teal;c.shadowColor='#33cedd';c.shadowBlur=15;
    c.lineWidth=10;c.lineJoin='round';c.lineCap='round';
    c.beginPath();
    for(const x of [-343,46]){
      c.moveTo(x,-43);c.lineTo(x,43);c.lineTo(x+20,43);
      c.bezierCurveTo(x+87,43,x+87,-43,x+20,-43);c.closePath();
      c.moveTo(x+177,43);c.lineTo(x+177,-43);c.lineTo(x+237,43);c.lineTo(x+237,-43);
      c.moveTo(x+279,43);c.lineTo(x+279,-43);
      c.moveTo(x+336,-43);c.lineTo(x+284,2);c.lineTo(x+339,43);
    }
    c.moveTo(-227,-43);c.lineTo(-227,43);c.moveTo(199,0);c.ellipse(170,0,29,44,0,0,pi*2);
    c.stroke();c.restore();
    for(const x of [111,985])fan(x,854,91,'#fcb761');
    text('C  I  N  E  M  A  S',548,904,48,532,cream);
    for(const a of [201,895])for(let i=0;i<3;i++)fill(a-68+i*11,888+13*i,136-i*22,4,amber);
    plate('exit',1108,720,456,244);text('EXIT',1336,852,135,365,'#93ffc8','bold Arial,sans-serif',12);
    plate('back',1576,720,472,244);
    text('LOBBY',1812,852,100,328,cream);text('›',2011,842,137,50,teal);
    // Upholstery, brass and walnut rails, a warm cove along the upper edge.
    gradient(0,980,1024,532,['#25152c','#7a244a','#4d213b','#40223b','#371d31','#16182b']);
    gradient(0,1342,1024,170,['#251529','#2d2039','#20162a','#110f1c']);
    for(let i=0;i<8;i++){
      const x=i*128;
      for(let j=0;j<3;j++)fan(x+64,1091+107*j,84,'#ffad7713');
      for(let j=0;j<7;j++)fill(x+j*18,985,4,351,'#11091d13');
      fill(i*128,985,3,526,'#080c1f75');fill(i*128+3,985,2,526,'#ebbc9d36');
      fill(i*128+9,1353,110,132,'#1a142442');
      c.strokeStyle='#d7a17955';c.lineWidth=1.5;c.strokeRect(i*128+8,1352,112,134);
      fan(x+64,1453,71,'#cd895340');
    }
    gradient(0,1349,1024,57,['#0d071cca','#0d071c00']);
    fill(0,1336,1024,5,'#f1ae74');fill(0,1341,1024,9,'#18122c');
    for(let i=0;i<13500;i++)fill(1024*rand(),980+526*rand(),.8,5*rand(),rand()<.5?'#f3b68621':'#0002153d');
    gradient(1032,980,1016,532,['#51334a','#261b30','#161629','#241f36','#493246']);
    for(const a of [0,7,24,48]){
      c.strokeStyle=a<18?'#cc884844':'#080a1d91';c.lineWidth=a<18?3:9;
      c.strokeRect(1037+2*a,985+a,1006-4*a,522-2*a);
    }
    for(const x of [1177,1903])for(const y of [1064,1428]){
      c.save();c.translate(x,y);c.rotate(Math.atan2(1540-x,y-1246));
      fan(0,0,118,'#d9a05241');c.restore();
    }
    fill(0,1520,1024,528,'#14132c');
    gradient(0,1520,1024,528,['#1c2752','#4f477a','#1e233b','#121526']);
    for(let j=0;j<16;j++){
      const x=68*j,y=1522+126*rand();
      fill(x,y,66,1990-y,'#23233b');fill(x,y,66,5,'#89759b');
      for(let k=0;k<4;k++)for(let h=0;h<9;h++){
        const col=['#ffcf99','#ffb085','#afcfff','#ef9cc8','#efdbac'][Math.floor(rand()*5)];
        if(rand()<.44)fill(x+6+15*k,y+15+h*29,8,14,col+'99');
      }
    }
    for(let j=0;j<9;j++){
      const x=j*127,col=['#ff5076','#5fc6fc','#ffda91','#ff764f'][j%4];
      fill(x,1822,124,144,'#1f1e32');fill(x+5,1832,112,9,col);
      for(let k=0;k<3;k++)fill(x+8+37*k,1851,30,93,col+'6f');
      spot(x+48,1861,84,127,col+'55');spot(x+62,1990,34,82,col+'4c');
    }
    for(let j=0;j<2300;j++)fill(1024*rand(),1520+518*rand(),1,1+rand()*12,'#b7d9fc37');
    fill(1032,1520,508,528,'#000');
    for(const [r,a] of [[248,'23'],[142,'65'],[67,'b7'],[31,'ff']])spot(1286,1784,r,r,'#ffffff'+a);
    fill(1552,1520,496,528,'#fff');
    fill(1556,1526,488,268,'#8e2636');
    for(let i=0;i<28;i++)fill(1556+i*17,1526,9,268,'#f4ce8d');
    text('POPCORN',1800,1659,64,454,cream,'bold Georgia,serif',5);
    fill(1556,1808,488,105,'#0c4858');
    text('DINK DONK',1800,1865,66,396,teal);
    // Stone counter with warm reflected downlights and shadows under the
    // four snack sets. Reserve the white swatch at the bottom left.
    gradient(1556,1920,488,49,['#635260','#b29790','#cfb19d','#b49997','#927584']);
    c.save();c.beginPath();c.rect(1556,1920,488,49);c.clip();
    const counterX=x=>1556+(x-5.625)*488/5.95;
    for(const x of [6.6,8.2,9.8]){
      spot(counterX(x),1946,74,35,'#ffdb956f');
      spot(counterX(x),1936,23,19,'#1a1021cb');
    }
    for(const x of buckets)for(const dx of [0,.188]){
      const a=counterX(x+dx),r=dx?7:10;
      spot(a+2,1951,r*1.4,r,'#28142db2');spot(a,1951,r,r,'#100817ff');
    }
    c.restore();
    gradient(1664,1984,376,60,['#895032','#fff6cc','#ffdd98','#95542b','#eab370','#77432c']);
    for(let j=0;j<376;j++)fill(1664+j,1984,1,60,'rgba(51,20,22,'+(.11+.105*Math.cos(j*.044))+')');
  });

  // Batched opaque architecture and one additive pass for pools of light.
  const blocks=()=>({p:[],u:[],rgb:[],ix:[]}),solid=blocks(),glow=blocks();
  const white=[1606,2010,1606,2010],bloom=[1040,1538,1532,2030];
  const metalUV=[1668,1987,2036,2040];
  const wallUV=[4,987,1020,1507],roofUV=[1035,982,2045,1509];
  const amber=0xd58b51,gold=0xffcb7d,ivory=0xffe9b1,plum=0x361c32,walnut=0x562b32;
  const pink=0xff78b3,mint=0x8cf9f3,ink=0x191526;
  const rgb=new T.Color();
  function quad(a,b,c,d,color,uv=white,dst=solid,k=1){
    const i=dst.p.length/3,[x,y,r,s]=uv;
    dst.p.push(...a,...b,...c);
    dst.u.push(x/2048,1-s/2048,r/2048,1-s/2048,r/2048,1-y/2048);
    rgb.set(color).multiplyScalar(k);
    for(let n=0;n<3;n++)dst.rgb.push(rgb.r,rgb.g,rgb.b);
    dst.ix.push(i,i+1,i+2);
    if(c===d)return; // A disk cap uses a triangle per wedge.
    dst.p.push(...d);dst.u.push(x/2048,1-y/2048);dst.rgb.push(rgb.r,rgb.g,rgb.b);
    dst.ix.push(i,i+2,i+3);
  }
  function local(x,y,z,yaw=0){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    return (u,h,d)=>[x+c*u+s*d,y+h,z-s*u+c*d];
  }
  function face(x,y,z,w,h,col,uv=white,yaw=0,dst=solid,k=1){
    const p=local(x,y,z,yaw),a=w/2,b=h/2;
    quad(p(-a,-b,0),p(a,-b,0),p(a,b,0),p(-a,b,0),col,uv,dst,k);
  }
  function box(x,y,z,w,h,d,col,yaw=0){
    const p=local(x,y,z,yaw),a=w/2,b=h/2,j=d/2;
    const brass=(col===amber||col===gold)&&w>h*1.2;
    for(const s of [-1,1]){
      quad(p(-a,-b,s*j),p(a,-b,s*j),p(a,b,s*j),p(-a,b,s*j),
        brass?0xffffff:col,brass?metalUV:white,solid,s<0?.84:1);
      quad(p(s*a,-b,-j),p(s*a,-b,j),p(s*a,b,j),p(s*a,b,-j),col,white,solid,s<0?.68:.79);
      quad(p(-a,s*b,j),p(a,s*b,j),p(a,s*b,-j),p(-a,s*b,-j),col,white,solid,s<0?.55:1.2);
    }
  }
  function disk(x,y,z,r,h,col,n=24,taper=1){
    const base=[x,y,z],cap=[x,y+h,z];
    const pt=(j,t)=>[x+r*Math.cos(j*2*pi/n)*(t?taper:1),y+t*h,z+r*Math.sin(j*2*pi/n)*(t?taper:1)];
    for(let i=0;i<n;i++){
      const a=pt(i,0),b=pt(i+1,0),c=pt(i+1,1),d=pt(i,1);
      const tint=Array.isArray(col)?col[i%col.length]:col;
      quad(a,b,c,d,tint,white,solid,.81+.33*Math.sin((i-.8)*pi*2/n));
      quad(a,b,base,base,tint,white,solid,.79);
      quad(c,d,cap,cap,tint);
    }
  }
  function lamp(x,y,z,w,h,color,k=.42,yaw=0){
    face(x,y,z,w,h,color,bloom,yaw,glow,k);
  }
  function board(x,y,z,w,h,name,yaw=0,bulbs=0){
    const p=local(x,y,z,yaw);
    box(x,y,z,w+.08,h+.084,.089,ink,yaw);
    box(...p(0,0,.045),w+.03,h+.028,.019,amber,yaw);
    face(...p(0,0,.057),w,h,0xffffff,signUV[name],yaw);
    if(bulbs){
      for(let i=0;i<=bulbs;i++)for(const s of [-1,1]){
        const u=(i/bulbs-.5)*(w+.034);
        box(...p(u,s*(h/2+.028),.062),.022,.023,.023,ivory,yaw);
        lamp(...p(u,s*(h/2+.028),.078),.122,.116,gold,.57,yaw);
      }
    }
  }
  function panelRun(x,z,w,yaw=0){
    const p=local(x,0,z,yaw),count=Math.ceil(w/4.8);
    for(let i=0;i<count;i++){
      const d=(i+.5-count/2)*w/count;
      face(...p(d,1.39,0),w/count,2.78,0xffffff,wallUV,yaw);
      lamp(...p(d,2.32,.007),w/count*1.5,.84,0xff825b,.39,yaw);
    }
    box(...p(0,.066,.025),w,.13,.05,ink,yaw);
    box(...p(0,.128,.06),w,.013,.012,amber,yaw);
    box(...p(0,.883,.03),w,.047,.058,walnut,yaw);
    face(...p(0,.89,.063),w,.014,mint,white,yaw);
  }
  function sconce(x,z,yaw=0){
    const p=local(x,1.43,z,yaw);
    lamp(...p(0,0,.015),1.75,2.46,0xff9861,.88,yaw);
    box(...p(0,0,.052),.21,.47,.085,walnut,yaw);
    box(...p(0,0,.122),.127,.377,.1,ivory,yaw);
    for(const s of [-1,1]){
      lamp(...p(0,.297*s,.017),1.08,1.42,0xffab57,.46,yaw);
      box(...p(.084*s,0,.105),.026,.29,.032,0xffca7b,yaw);
      box(...p(0,.223*s,.097),.128,.023,.12,amber,yaw);
      box(...p(0,.198*s,.113),.18,.028,.14,amber,yaw);
      box(...p(.054*s,0,.18),.011,.378,.01,gold,yaw);
    }
    lamp(...p(0,0,.187),.65,.9,0xffc683,.52,yaw);
  }
  function poster(x,z,yaw,file,big=false){
    const p=local(x,1.032,z,yaw),w=big?.916:.808,h=w*1.5;
    box(...p(0,0,.044),w+.148,h+.15,.078,ink,yaw);
    box(...p(0,0,.088),w+.067,h+.065,.016,amber,yaw);
    box(...p(0,0,.102),w+.044,h+.044,.017,0x170f21,yaw);
    const print=blocks();
    const localFile=typeof file==='string';
    const uv=localFile?[4,4,2044,2044]:[
      ((file%3)+.006)*2048/3,(Math.floor(file/3)+.006)*512,
      ((file%3)+.994)*2048/3,(Math.floor(file/3)+.994)*512
    ];
    face(...p(0,0,.114),w,h,0xffffff,uv,yaw,localFile?print:films);
    if(localFile&&browser)loadPrint(file,print);
    for(const s of [-1,1]){
      for(let k=0;k<13;k++){
        const b=h*(k/12-.5);
        box(...p((w/2+.054)*s,b,.09),.014,.014,.014,ivory,yaw);
      }
      box(...p(0,s*(h/2+.037),.087),w+.078,.008,.038,gold,yaw);
    }
    lamp(...p(0,h/2,.136),w+.32,.32,0xffd28e,.26,yaw);
  }
  const films=blocks();
  function loadPrint(path,b){
    const map=new T.TextureLoader().load(path,()=>redraw());
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    batch(b,map,'Framed cinema art');
  }
  const top=2.78;
  // Rear gallery. Leave full-size recesses for the interactive door leaves.
  let edge=3;
  for(const [i,d] of doors.entries()){
    const l=d.x-d.width/2,r=d.x+d.width/2;
    panelRun((edge+l)*.5,0,l-edge);
    face(d.x,(d.height+top)/2,0,d.width,top-d.height,0xffffff,[0,988,324,1214]);
    face(d.x,d.height/2,-.32,d.width+.35,d.height+.2,0x090714);
    // Three diminishing lintels above each moving pair of door leaves.
    for(let j=0;j<3;j++)
      box(d.x,1.71+.043*j,.074,1.39-j*.115,.032,.15-j*.016,j===1?walnut:amber);
    lamp(d.x,1.807,.084,2.16,.64,0xffac63,.51);
    board(d.x,2.065,.081,1.19,.352,'screen'+i,0,8);
    lamp(d.x,.105,.18,1.16,.21,0xffb358,.47);
    poster([5.99,9.39,12.374][i],0,0,'./foyer/screen-'+(i+1)+'.jpg');
    edge=r;
  }
  panelRun((edge+13)*.5,0,13-edge);
  for(const x of [3.955,6.986,10.227])sconce(x,0);
  // Deep-set ticket windows, the gallery wall and a palette shared with
  // the original shopfront. Every facade can be seen from either side.
  panelRun(3.075,4.55,9.1,pi/2);
  panelRun(13,4.55,9.1,-pi/2);
  for(const [z,i] of [[.98,0],[3.95,1],[5.25,2],[6.62,7],[8,8]])poster(13,z,-pi/2,i,true);
  for(const z of [2.24,4.59,7.30,8.81])sconce(13,z,-pi/2);
  board(3.135,1.59,1.5,2.14,.49,'cinema',pi/2,15);
  poster(3.075,3.65,pi/2,3);
  board(3.46,1.91,6.72,3.02,.485,'tickets',pi/2,21);
  for(const z of [5.3,8.17])box(3.46,2.45,z,.04,.69,.04,amber);
  for(const z of [.25,2.63,4.9,8.63])sconce(3.075,z,pi/2);
  box(8.7,.59,3.0,8.6,1.18,.199,plum);
  box(8.7,1.20,3.0,8.62,.055,.228,amber);
  box(8.7,1.24,3.0,8.62,.044,.251,walnut);
  for(let i=0;i<11;i++){
    const x=4.79+i*.78;
    face(x,.624,2.898,.75,1.023,0xefcfc1,[6,1020,259,1413],pi);
    box(x-.382,.607,2.891,.009,1.115,.009,amber);
  }
  face(8.7,.09,2.884,8.6,.018,mint,white,pi);
  face(8.7,1.145,2.886,8.6,.014,pink,white,pi);
  board(10.91,.77,2.826,1.16,.332,'back',pi);
  board(6.42,.77,2.826,1.16,.332,'back',pi);
  // The two visible menu rows stand high enough to clear the staff's hops.
  board(8.56,2.017,3.49,5.92,.576,'bar',0,36);
  box(8.56,2.381,3.56,6.15,.084,.77,walnut);
  box(8.56,2.428,3.56,6.18,.021,.79,gold);
  face(8.56,2.377,3.951,6.09,.021,pink);
  face(8.56,2.008,3.396,5.93,.615,0xf4ddcc,[51,1033,974,1281],pi);
  board(8.56,2.027,3.365,2.34,.497,'cinema',pi);
  for(const x of [5.74,8.56,11.38])box(x,2.555,3.58,.048,.445,.046,amber);
  // Mount this sign flush against the ceiling for jumps from the usher's desk.
  board(4.432,top-.152,4.067,1.56,.22,'gallery');
  for(const x of [6.325,7.385]){
    lamp(x,.78,3.49,.76,.55,0xff9746,.62);
    face(x,.914,3.455,.448,.057,0xffefd5,[1560,1528,2040,1794]);
  }
  for(const x of [6.6,8.2,9.8]){
    box(x,.862,4.246,.18,.048,.011,ink);
    // Golden zeroes on each guest-facing register.
    for(let j=0;j<3;j++){
      const a=x+(j-1)*.035;
      for(const s of [-1,1]){
        box(a+s*.007,.862,4.253,.003,.022,.002,gold);
        box(a,.862+s*.012,4.253,.014,.003,.002,gold);
      }
    }
    box(x-.019,.851,4.253,.004,.004,.002,gold);
  }
  // Fresh buckets and cups on the public side of the concession desk.
  const counter=(x,z)=>[x,.6003,z];
  quad(counter(5.625,4.575),counter(11.575,4.575),counter(11.575,4.025),counter(5.625,4.025),
    0xffffff,[1557,1921,2043,1968]);
  for(const x of buckets){
    disk(x,.6,4.387,.076,.204,[0xffe8af,0xe64142],20,1.37);
    disk(x,.794,4.387,.107,.012,ivory);
    for(let i=0;i<36;i++){
      const t=i*2.4,r=.084*Math.sqrt(i/36);
      disk(x+r*Math.cos(t),.799+.047*(1-r/.09)+rand()*.012,4.387+r*Math.sin(t),
        .018+.007*rand(),.023,i%3?ivory:0xffc958,6,.76);
    }
    const u=x+.188;
    disk(u,.60,4.371,.049,.179,[0x1c797f,0x278e8c],16,1.32);
    disk(u,.776,4.371,.068,.014,ivory);disk(u,.79,4.371,.055,.009,ivory);
    disk(u+.01,.795,4.371,.007,.123,0xec5d54,8);
    face(u,.699,4.434,.104,.034,0xffffff,[1559,1810,2041,1908]);
  }
  // Exterior return. The blue backdrop is set well beyond the entry so
  // the original umbrella carriers can still pass the ticket windows.
  face(8,1.36,11.79,16,4.04,0xf6f1ff,[4,1524,1020,2045],pi);
  for(const [l,r,n] of [[3,8.445,5],[10.555,13,2]]){
    box((l+r)*.5,.137,9.095,r-l,.274,.061,ink);
    box((l+r)*.5,2.422,9.095,r-l,.718,.068,plum);
    for(const h of [.25,1.67,2.09])box((l+r)*.5,h,9.062,r-l,.039,.091,amber);
    for(let i=0;i<=n;i++)box(l+(r-l)*i/n,1.17,9.057,.054,1.87,.093,ink);
  }
  box(9.5,2.316,9.119,2.11,.93,.061,plum);
  board(9.5,2.264,9.035,.653,.282,'exit',pi);
  board(5.8,2.394,9.012,2.225,.426,'cinema',pi);
  for(const x of [3,13])box(x,1.34,10.47,.07,3.7,2.8,0x211b32);
  box(8,-.062,10.47,10,.12,2.8,0x28243d);
  box(8,2.735,10.47,10,.086,2.8,ink);
  for(let j=0;j<13;j++)box(9.5,.007,8.45+j*.043,1.94,.012,.032,0x1d192b);
  // Luminous stepped ceiling, brass ceiling roses and opal downlights.
  for(let i=0;i<5;i++)for(let j=0;j<6;j++){
    const x=3+2*i,z=j*9.1/6;
    quad([x,top,z+9.1/6],[x+2,top,z+9.1/6],[x+2,top,z],[x,top,z],0xffffff,roofUV);
  }
  for(const [x,z,w,yaw] of [[8,0,10,0],[13,4.55,9.1,-pi/2],[8,9.1,10,pi],[3.075,4.55,9.1,pi/2]]){
    const p=local(x,0,z,yaw);
    box(...p(0,2.605,.146),w,.343,.302,plum,yaw);
    box(...p(0,2.534,.307),w,.012,.019,gold,yaw);
    box(...p(0,2.458,.314),w,.026,.025,pink,yaw);
    box(...p(0,2.697,.351),w,.058,.15,walnut,yaw);
    box(...p(0,2.696,.433),w,.012,.016,ivory,yaw);
    for(let i=0;i<10;i++)lamp(...p((i-4.5)*w/10,2.46,.335),3.15,.47,0xff6089,.34,yaw);
  }
  for(const z of chandelierZ)for(const x of chandelierX){
    disk(x,2.7,z,.418,.078,ink,40);
    disk(x,2.666,z,.351,.036,amber,40,1.08);
    disk(x,2.59,z,.285,.076,0xffda8b,40,1.19);
    disk(x,2.57,z,.278,.024,0xffefb9,40);
    disk(x,2.56,z,.051,.011,amber);
    quad([x-1,2.774,z+1],[x+1,2.774,z+1],[x+1,2.774,z-1],[x-1,2.774,z-1],0xffae66,bloom,glow,.8);
    quad([x-.84,2.55,z+.84],[x+.84,2.55,z+.84],[x+.84,2.55,z-.84],[x-.84,2.55,z-.84],0xff9e63,bloom,glow,.55);
  }
  function batch(b,map,name,add=false){
    const g=new T.BufferGeometry();
    for(const [key,arr,n] of [['position',b.p,3],['color',b.rgb,3],['uv',b.u,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
    g.setIndex(b.ix);
    const m=new T.Mesh(g,new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false,
      side:T.DoubleSide,transparent:add,depthWrite:!add,forceSinglePass:true,blending:add?T.AdditiveBlending:T.NormalBlending}));
    m.name=name;scene.add(m);if(add)m.renderOrder=-2;
  }
  if(browser)loadPrint('./district-prints.jpg',films);
  batch(solid,atlas,'Lobby architecture, lit signs and concessions');
  batch(glow,atlas,'Warm sconces and cove light',true);

  // Extracted from Cinema Workshop · roxy3d/three/lobby/lobby.glb.
  // Counter cabinets, tills, popcorn makers, fountain, booth, palm, ropes,
  // usher stand, banquette, jukebox and Buddy machine keep their real depth.
  // XYZ fixed-point (1/4800 tile), RGB8 and u16 triangles, in three batches.
  const ambient=new T.HemisphereLight(0xffeed4,0xb5a0ce,1.65);
  const key=new T.DirectionalLight(0xffeca4,1.42);key.position.set(-2,6,4);scene.add(ambient,key);
  for(const [x,y,z,k,color] of [
    [6.2,2.03,4.65,3.2,0xffbf72],[10.34,2.22,4.83,4.3,0xffbc84],
    [4.96,2.24,6.55,4.25,0x8befff],[11.43,1.82,7.47,2.3,0xf4a5db],
    [8.2,2.39,1.3,3.7,0xffbf83]]){
    const light=new T.PointLight(color,k,4.6);light.position.set(x,y,z);scene.add(light);
  }
  function workshop(bytes){
    const buf=new DataView(bytes);
    let offset=0;
    const mats=[
      new T.MeshPhongMaterial({vertexColors:true,shininess:39,side:T.DoubleSide,specular:0x35272a,toneMapped:false}),
      new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.128,depthWrite:false,forceSinglePass:true,toneMapped:false}),
      new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
    ];
    for(const [layer,mat] of mats.entries()){
      const n=buf.getUint32(offset,true),m=buf.getUint32(offset+4,true);
      offset+=8;
      if(n>65535||offset+10*n+2*m>bytes.byteLength)throw Error('Invalid furniture data');
      const pos=new Float32Array(3*n),col=new Float32Array(3*n);
      for(let j=0;j<n;j++,offset+=10){
        for(let k=0;k<3;k++){
          pos[j*3+k]=buf.getUint16(offset+k*2,true)/4800;
          col[j*3+k]=Math.pow(buf.getUint8(offset+k+6)/255,2.18);
        }
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(pos,3));
      geometry.setAttribute('color',new T.BufferAttribute(col,3));
      geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes,offset,m),1));offset+=2*m;
      if(!layer)geometry.computeVertexNormals();
      const mesh=new T.Mesh(geometry,mat);
      mesh.name=['Cinema Workshop · Lobby fittings','Counter and prize case glass','Cabinet lights'][layer];
      // The glass is one batch spanning multiple cases. Depth-test each
      // pane against the cast instead of sorting by the batch's center.
      if(layer===1)mesh.renderOrder=1;
      scene.add(mesh);
    }
    redraw();
  }
  if(browser)fetch('./foyer/workshop.bin').then(r=>{
    if(!r.ok)throw Error('Workshop fixtures unavailable');
    return r.arrayBuffer();
  }).then(workshop).catch(e=>console.warn('Lobby furniture',e));

  // Hoppers are the very same 48-second company seen from the apartment.
  // Prop offsets in that shot were fixed in camera space. Rotate those
  // offsets to follow a turning observer, while seats and feet stay put.
  const cast=new T.Group();cast.name='Cinema guests and staff';scene.add(cast);
  const move=browser?addHoppers(T,cast,(u,v,h=0)=>new T.Vector3(u,h,v),1,redraw):null;
  const props=[],hands=new Set(['cap_usher','cap_cashier','ticket','popcorn','soda','blue_open','red_open','yellow_open']);
  let actor;
  for(const obj of cast.children){
    if(!obj.isSprite)continue;
    // The sprite's alpha test leaves the cutout clear for glass behind it.
    obj.material.depthWrite=true;
    if(hands.has(obj.name))props.push({obj,actor,offset:new T.Vector3()});
    else actor=obj;
  }
  const direction=new T.Vector3();
  scene.onBeforeRender=(renderer,s,camera)=>{
    direction.setFromMatrixColumn(camera.matrixWorld,0);direction.y=0;direction.normalize();
    for(const {obj,actor,offset} of props){
      if(!obj.visible||!actor.visible)continue;
      obj.position.set(actor.position.x+direction.x*offset.x-direction.z*offset.z,
        actor.position.y+offset.y,actor.position.z+direction.z*offset.x+direction.x*offset.z);
      obj.updateMatrixWorld();
    }
  };
  const open=[0,0,0,0];
  function step(t){
    move?.(t);
    for(const {obj,actor,offset} of props)if(obj.visible)offset.subVectors(obj.position,actor.position);
    open.fill(0);
    for(const r of routes){
      const age=((t-r.start)%48+48)%48;
      const lobby=smooth((age-2.72)/.59)*smooth((4.78-age)/.66);
      const hall=smooth((age-r.end-.05)/.65)*smooth((r.end+2.04-age)/.56);
      open[0]=Math.max(open[0],lobby);open[r.screen]=Math.max(open[r.screen],hall);
    }
    return open;
  }
  step(0);
  return {scene,entry,doors,snack,clear,height,top:counterTop,eyeHeight,step,waypoints,furniture,rounds,fadeCrowd:crowdFade(T,scene,cast)};
}
