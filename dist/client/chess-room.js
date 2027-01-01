import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

const pi=Math.PI, sides=[-1,1], initial='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
const square=.1, boardY=.865;

export function createChessRoom(T,redraw=()=>{},clubName='Chess Club',art={}){
  const scene=new T.Scene();
  scene.name=clubName;
  scene.background=new T.Color(0x101720);
  const doors=[{x:0,y:0,z:5.96,yaw:pi,width:1.94,height:2.62}];
  const tables=[1.35,-2.5].flatMap(z=>[-1.9,1.9].map(x=>({
    x,z,stand:{x,z:z+1.1},yaw:0
  })));
  const furniture=[];
  function footprint(x,z,w,d){furniture.push([x-w/2,x+w/2,z-d/2,z+d/2])}
  for(const {x,z} of tables){
    footprint(x,z,1.14,1.14);
    for(const side of sides)footprint(x+side*.88,z,.68,.644);
  }
  footprint(0,-5.46,3.36,.87);
  for(const s of sides){
    footprint(s*2.22,-5.5,.65,.65);
    footprint(s*3.69,-5.69,1.92,.62);
    footprint(s*3.24,5.46,2.98,.87);
  }
  function clear(x,z,r=.225){
    if(Math.abs(x)>=4.78-r||Math.abs(z)>=5.79-r)return false;
    for(const [left,right,back,front] of furniture){
      const dx=Math.max(0,left-x,x-right),dz=Math.max(0,back-z,z-front);
      if(dx*dx+dz*dz<=r*r)return false;
    }
    return true;
  }
  const waypoints=tables.map(t=>t.stand);
  for(const z of [4.55,2.44,-.52,-4.28])for(const x of [-3.9,0,3.9])waypoints.push({x,z});
  const pieces=chessmen(T);
  const {step,plates}=interior(T,scene,clubName,tables,pieces,redraw,art);
  const updateTable=installBoards(T,scene,tables,pieces,plates,redraw);
  return {scene,doors,tables,clear,furniture,waypoints,eyeHeight:1.7,height:()=>0,step,updateTable};
}

// Profiles are in square widths. The same turned pieces also stand either
// side of the reading couch as full-size, gilt ornaments.
function chessmen(T){
  const foot=[[0,0],[.33,0],[.36,.04],[.36,.09],[.34,.13],[.28,.16],
    [.28,.19],[.31,.21],[.3,.24],[.25,.27]];
  const collar=[[.15,.83],[.25,.86],[.26,.9],[.17,.94],[.24,.97],[.23,1],[.17,1.02]];
  const turn=profile=>new T.LatheGeometry([...foot,...profile].map(p=>new T.Vector2(...p)),16);
  const ball=(r,y)=>new T.SphereGeometry(r,14,10).translate(0,y,0);
  const block=(w,h,d,y)=>new T.BoxGeometry(w,h,d).translate(0,y,0);
  const join=(...parts)=>mergeGeometries(parts.every(p=>p.index)?parts:parts.map(p=>p.index?p.toNonIndexed():p));
  const p=join(turn([[.16,.37],[.125,.49],[.21,.52],[.21,.56],[.13,.59],[0,.59]]),ball(.222,.754));
  p.scale(.84,.98,.84);
  const k=join(turn([[.18,.42],[.14,.68],...collar,[.15,1.1],[.24,1.28],[.25,1.36],
    [.12,1.4],[.1,1.45],[0,1.48]]),block(.09,.38,.09,1.61),block(.29,.087,.09,1.66));
  const q=join(turn([[.17,.38],[.12,.67],...collar,[.14,1.12],[.225,1.3],[.272,1.36],
    [.27,1.38],[.2,1.38],[.16,1.33],[.127,1.47],[0,1.51]]),ball(.083,1.54),
    ...Array.from({length:8},(_,i)=>ball(.046,1.396).translate(.242,0,0).rotateY(i*pi/4)));
  const r=join(turn([[.21,.33],[.188,.76],[.29,.83],[.297,.99],[0,.99]]),
    ...Array.from({length:6},(_,i)=>block(.106,.12,.156,1.046).translate(.24,0,0).rotateY(i*pi/3)));
  const b=join(turn([[.17,.4],[.115,.69],...collar,[.15,1.04],[.2,1.12],[.19,1.2],
    [.14,1.29],[.05,1.4],[0,1.45]]),ball(.055,1.443));
  // A carved, slightly bevelled horse's head, with a mane and projecting ears.
  const head=new T.Shape();
  head.moveTo(-.255,.36);
  head.bezierCurveTo(-.32,.68,-.31,1.02,-.082,1.2);
  for(const xy of [[-.1,1.36],[.055,1.237],[.14,1.25],[.19,1.12],[.365,.933],
    [.34,.79],[.23,.795],[.134,.847],[.048,.824],[.026,.75]])head.lineTo(...xy);
  head.bezierCurveTo(.08,.63,.21,.61,.205,.36);head.closePath();
  const horse=new T.ExtrudeGeometry(head,{depth:.196,bevelSegments:2,steps:1,bevelSize:.026,bevelThickness:.041});
  const n=join(turn([[.244,.335],[.287,.346],[.282,.394],[0,.394]]),horse.translate(0,0,-.098),
    ...sides.map(s=>ball(.032,1.087).translate(.107,0,s*.138)));
  return {p,k,q,r,b,n};
}

function parsePosition(fen){
  if(typeof fen!=='string')return;
  const rows=fen.trim().split(/\s+/,1)[0].split('/');
  if(rows.length!==8)return;
  const men=[];
  for(const [row,line] of rows.entries()){
    let file=0;
    for(const letter of line){
      if(/[1-8]/.test(letter))file+=Number(letter);
      else if(/[prnbqk]/i.test(letter)){
        const type=letter.toLowerCase();
        men.push({type,white:type!==letter,row,file:file++});
      }else return;
    }
    if(file!==8)return;
  }
  return men;
}

// Six piece batches and one contact-shadow batch serve all four games.
// Refill them only after a position changes, including promotions and captures.
function installBoards(T,scene,tables,pieces,plates,redraw){
  const wood=new T.MeshPhongMaterial({shininess:46,specular:0x544839});
  const batches={},pose=new T.Object3D(),ivory=new T.Color(0xffedc5),ebony=new T.Color(0x33283a);
  function batch(name,geometry,material){
    const mesh=new T.InstancedMesh(geometry,material,64*tables.length);
    mesh.name=name;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);return mesh;
  }
  for(const [key,geometry] of Object.entries(pieces))batches[key]=batch('Chessmen · '+key,geometry,wood);
  const shade=batch('Piece shadows',new T.CircleGeometry(1,14).rotateX(-pi/2),
    new T.MeshBasicMaterial({color:0x1b0f18,transparent:true,opacity:.35,depthWrite:false}));
  function arrange(){
    for(const mesh of Object.values(batches))mesh.count=0;
    shade.count=0;
    for(const table of tables)for(const {type,white,row,file} of table.men){
      // White sits on the right, with a light h1 square on their right.
      const x=table.x+(row-3.5)*square,z=table.z+(3.5-file)*square;
      const mesh=batches[type],index=mesh.count++;
      pose.position.set(x,boardY,z);
      pose.rotation.y=white?pi:0;
      pose.scale.setScalar(square);
      pose.updateMatrix();
      mesh.setMatrixAt(index,pose.matrix);
      mesh.setColorAt(index,white?ivory:ebony);
      const r=type==='p'?.035:.042;
      pose.position.set(x+.002,boardY+.001,z+.004);
      pose.scale.set(r,1,r*1.08);
      pose.updateMatrix();
      shade.setMatrixAt(shade.count++,pose.matrix);
    }
    for(const mesh of [...Object.values(batches),shade]){
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
  }
  for(const [i,table] of tables.entries()){
    table.fen=initial;table.men=parsePosition(initial);table.status='Open';
    plates[i](table.status);
  }
  arrange();
  return function updateTable(index,fen,status){
    if(!Number.isInteger(index)||!tables[index])return false;
    const table=tables[index];
    const next=fen??table.fen,label=status??table.status;
    if(next===table.fen&&label===table.status)return false;
    if(next!==table.fen){
      const men=parsePosition(next);
      if(!men)return false;
      table.fen=next;table.men=men;arrange();
    }
    if(label!==table.status){table.status=label;plates[index](label)}
    redraw();return true;
  };
}

// Paint indirect light and textiles once. All lengths in the floor and wall
// drawings use the same coordinates as the fittings and collision volumes.
function paint(T,w,h,scale,draw){
  if(typeof document==='undefined')return new T.Texture();
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const c=canvas.getContext('2d',{alpha:false});
  c.scale(canvas.width/w,canvas.height/h);
  draw(c);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}
function fill(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function rim(c,x,y,w,h,weight,col){c.strokeStyle=col;c.lineWidth=weight;c.strokeRect(x,y,w,h)}
function disc(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();
}
function pool(c,x,y,rx,ry,col){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  fill(c,-1,-1,2,2,g);c.restore();
}
function diamond(c,x,y,w,h,col){
  c.fillStyle=col;c.beginPath();c.moveTo(x-w,y);c.lineTo(x,y-h);
  c.lineTo(x+w,y);c.lineTo(x,y+h);c.closePath();c.fill();
}
function label(c,str,x,y,size,width,col,font='bold Georgia,serif'){
  c.fillStyle=col;c.textBaseline='middle';c.textAlign='center';
  c.font=font.replace(' ',' '+size+'px ');c.fillText(str,x,y,width);
}
const ink='#0b2026',gold='#c28d51',cream='#ffe7b0';

function parquet(T,tables,rand){
  return paint(T,10,12,128,c=>{
    c.translate(5,6);
    fill(c,-5,-6,10,12,'#22151d');
    // Alternating quarter-turns of five narrow strips of figured walnut.
    for(let j=-8;j<8;j++)for(let i=-7;i<7;i++){
      c.save();c.translate((i+.5)*.75,(j+.5)*.75);
      if((i+j)%2)c.rotate(pi/2);
      for(let k=0;k<5;k++){
        const y=k*.15-.375;
        fill(c,-.373,y,.746,.147,['#4f2925','#65382a','#522b24','#512926','#74412c'][Math.floor(5*rand())]);
        for(let n=0;n<15;n++)fill(c,-.37+.22*rand(),y+.14*rand(),.51,.007,n%2?'#170e1a37':'#faac6d16');
      }
      c.restore();
    }
    fill(c,-.52,-5.49,1.04,11.49,'#692331');
    for(const s of sides){
      for(const x of [.485,.45,.33])fill(c,s*x,-5.49,s*.012,11.49,'#bd8954');
      for(let j=0;j<39;j++)diamond(c,s*.395,j*.29-5,.036,.105,'#eac47fbd');
    }
    for(let j=0;j<16;j++){
      const z=j*.69-4.89;
      diamond(c,0,z,.238,.304,'#c080558a');diamond(c,0,z,.214,.28,'#692331');
      diamond(c,0,z,.036,.085,'#dfb674');diamond(c,0,z,.09,.033,'#dfb674');
    }
    for(const {x,z} of tables){
      c.save();c.translate(x,z);
      fill(c,-1.34,-1.15,2.68,2.3,'#103b38');
      for(const d of [.032,.102,.196])rim(c,-1.34+d,-1.15+d,2.68-2*d,2.3-2*d,.014,'#c8975b');
      for(let j=-6;j<=6;j++)for(let i=-8;i<=8;i++){
        const a=i*.136,b=j*.153;
        diamond(c,a,b,.024,.031,'#f9d18855');
        if((i+j)%2)diamond(c,a,b,.058,.013,'#99c09d5e');
      }
      for(const side of sides)for(const end of sides){
        diamond(c,side*1.232,end*1.042,.099,.099,'#dbb475');
        diamond(c,side*1.232,end*1.042,.064,.064,'#782b32');
      }
      pool(c,0,0,2.55,2.36,'#ffa84a77');
      pool(c,0,0,1.24,1.13,'#fff1bd3c');
      pool(c,0,0,1.06,.98,'#120e18ec');
      pool(c,0,0,.55,.54,'#130813f5');
      for(const s of sides){
        pool(c,s*.91,0,.62,.61,'#100a15dc');
        for(const v of sides)for(const u of sides)pool(c,s*.91+u*.218,v*.24,.115,.115,'#0e0914dc');
      }
      c.restore();
    }
    for(const s of sides){
      for(const z of [-4,0,4])pool(c,s*4.55,z,2.38,1.8,'#489cb643');
      for(const z of [-5.54,-2,2,5.54])pool(c,s*4.89,z,1.8,1.45,'#ffb25574');
      for(const z of [-5.78,5.78])pool(c,s*3.24,z,2.56,1.52,'#140e18fd');
    }
    for(const d of [0,.05,.105,.17])rim(c,-5+d,-6+d,10-2*d,12-2*d,.12,'#0c0b1990');
    pool(c,0,-5.32,2.24,1,'#110b17ff');pool(c,0,5.92,1.54,1.84,'#ffbc5670');
  });
}

function wall(T,w,lamps,rand){
  return paint(T,w,4.5,132,c=>{
    c.translate(w/2,4.5);c.scale(1,-1);
    fill(c,-w/2,0,w,4.5,'#123d3c');
    for(let i=-20;i<20;i++)for(let j=3;j<17;j++){
      const x=(i+(j%2)/2)*.32,y=j*.28;
      diamond(c,x,y,.156,.273,'#b5ae7537');diamond(c,x,y,.15,.264,'#154141');
      for(const s of sides)diamond(c,x+s*.029,y,.017,.055,'#dbb46b44');
    }
    fill(c,-w/2,0,w,1,'#452423');
    for(let i=-w/2;i<w/2;i+=.5){
      rim(c,i+.032,.147,.438,.744,.026,'#28151c');rim(c,i+.061,.174,.38,.69,.009,'#ba7946');
      fill(c,i+.08,.195,.34,.65,'#562c24');
    }
    for(let i=0;i<w*100;i++)fill(c,i*.01-w/2,0,.007,1,'rgba(19,7,16,'+rand()*.27+')');
    for(const y of [.08,.932,1,4.05,4.29])fill(c,-w/2,y,w,.027,gold);
    fill(c,-w/2,0,w,4.5,'#0a091b44');
    for(const x of lamps){
      pool(c,x,2.3,1.43,2.8,'#ff9d425c');pool(c,x,2.3,.736,1.49,'#ffba5095');
      pool(c,x,2.3,.35,.838,'#ffdf80ee');
      pool(c,x,4.18,1.2,.628,'#ffb65469');
    }
    pool(c,0,4.4,w*.89,.48,'#ffc07757');
    for(const s of sides)pool(c,s*w/2,2.5,.58,3,'#0b071a9e');
  });
}

// A moonlit city beyond the leaded gallery windows.
function skyline(T,rand){
  return paint(T,4,3,192,c=>{
    const night=c.createLinearGradient(0,0,0,3);
    ['#0b1835','#234263','#967067','#341f31'].forEach((col,i)=>night.addColorStop(i/3,col));
    fill(c,0,0,4,3,night);
    for(let i=0;i<100;i++)disc(c,rand()*4,rand()*1.6,.004+rand()*.006,'#a8d6e07c');
    pool(c,2.4,.62,.85,.85,'#c1d5ef8a');disc(c,2.4,.62,.143,'#f6e7ce');
    for(let k=0;k<3;k++){
      for(let x=0;x<4;){
        const w=.24+rand()*.54,y=1.86+k*.41-1.22*rand(),color=['#262d48','#181e33','#101526'][k];
        fill(c,x,y,w,3,color);
        if(rand()>.68){
          fill(c,x+w*.19,y-.107,w*.62,.15,color);
          fill(c,x+w*.47,y-.276,.018,.245,color);
          disc(c,x+w*.47,y-.28,.014,'#ff7c51');
        }
        for(let b=y+.06;b<3;b+=.101)for(let a=x+.04;a<x+w-.05;a+=.081){
          if(rand()>.56)fill(c,a,b,.038,.05,rand()>.35?'#ffbd70bd':'#71b4d39f');
        }
        x+=w+.022;
      }
    }
    for(const x of [.8,3.2])pool(c,x,1.5,.37,1.07,'#ffc07725');
    for(let i=0;i<440;i++){
      const x=rand()*4,y=rand()*3;
      fill(c,x,y,.006,.006+rand()*.038,'#ccdded43');
    }
  });
}

function polygon(c,col,...pts){
  c.fillStyle=col;c.beginPath();
  for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);
  c.closePath();c.fill();
}
function knight(c,color,bg){
  c.fillStyle=color;c.beginPath();
  c.moveTo(19,80);c.lineTo(22,59);
  c.quadraticCurveTo(23,28,52,21);c.lineTo(55,6);c.lineTo(67,23);
  c.lineTo(85,51);c.lineTo(75,62);c.lineTo(55,52);
  c.quadraticCurveTo(45,61,72,80);c.fill();
  polygon(c,bg,31,67,35,41,52,27,40,46);
  diamond(c,62,34,5,3,bg);disc(c,76,51,2,bg);
  fill(c,16,84,64,8,color);
}

function clubSeal(T,name){
  return paint(T,1280,720,1,c=>{
    fill(c,0,0,1280,720,ink);
    pool(c,640,260,745,530,'#278d777f');
    for(let i=0;i<45;i++){
      const angle=(i-22)*pi/50;
      c.save();c.translate(640,433);c.rotate(angle);
      polygon(c,i%2?'#b1823d':'#654c2e',-4,-130,-9,-342,0,i%2?-362:-392,9,-342,4,-130);
      c.restore();
    }
    for(const inset of [9,26])rim(c,inset,inset,1280-inset*2,720-inset*2,4,gold);
    for(const s of sides){
      for(let j=0;j<6;j++)fill(c,640+s*124,275+j*29,s*(427-43*j),j===0?9:4,'#f3be74');
      for(const y of [66,654])diamond(c,640+s*574,y,18,25,cream);
    }
    const brass=c.createLinearGradient(0,100,0,428);
    ['#bd7d39','#fff9d8','#f3be73','#b06f39'].forEach((col,i)=>brass.addColorStop(i/3,col));
    for(const [rad,col] of [[172,brass],[162,ink],[153,brass],[149,ink]])disc(c,640,269,rad,col);
    c.save();c.translate(510,141);c.scale(2.55,2.55);knight(c,brass,ink);c.restore();
    c.save();c.shadowColor='#ff973d';c.shadowBlur=15;
    label(c,name.toUpperCase(),640,543,89,1128,'#fff2bf','bold "Trebuchet MS",sans-serif');c.restore();
    for(const s of sides){
      fill(c,640+s*36,638,s*420,4,gold);fill(c,640+s*36,652,s*364,3,gold);
    }
    diamond(c,640,646,17,23,cream);
  });
}

function playingSurface(T,rand){
  return paint(T,880,880,1,c=>{
    fill(c,0,0,880,880,'#492226');
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=40+i*100,y=40+j*100;
      fill(c,x,y,100,100,(i+j)%2?'#f1d49b':'#80452b');
      for(let h=0;h<32;h++)fill(c,x,y+rand()*98,100,rand()*2,h%2?'#fece7b31':'#4420172b');
    }
    rim(c,30,30,820,820,4,gold);rim(c,6,6,868,868,4,cream);
    // Seen from the white player's chair, the top-left corner is a8.
    c.save();c.translate(440,440);c.rotate(-pi/2);
    for(let j=0;j<8;j++){
      label(c,'abcdefgh'[j],j*100-350,419,23,26,cream);
      label(c,8-j,-419,j*100-350,23,26,cream);
    }
    c.rotate(pi);
    for(let j=0;j<8;j++){
      label(c,'hgfedcba'[j],j*100-350,419,23,26,cream);
      label(c,j+1,-419,j*100-350,23,26,cream);
    }
    c.restore();
    pool(c,410,390,640,640,'#ffd88f24');
  });
}

function plaque(T,index){
  const map=paint(T,512,136,1,()=>{});
  function print(status){
    if(!map.image)return;
    const c=map.image.getContext('2d');
    fill(c,0,0,512,136,ink);rim(c,6,6,500,124,3,gold);
    label(c,'0'+(index+1),87,68,95,117,cream);
    fill(c,163,18,2,100,gold);
    label(c,'T A B L E',334,41,37,263,'#e3ab68','bold Arial,sans-serif');
    label(c,status,334,91,48,306,'#fff6d6');
    map.needsUpdate=true;
  }
  return {map,print};
}

// Four illustrated club prints, each using the same narrow press format.
function heart(c,x,y,r,color){
  c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=color;
  c.beginPath();c.moveTo(0,.92);
  c.bezierCurveTo(-.31,.56,-1,.14,-1,-.35);
  c.bezierCurveTo(-1,-.99,-.28,-1.04,0,-.55);
  c.bezierCurveTo(.28,-1.04,1,-.99,1,-.35);
  c.bezierCurveTo(1,.14,.31,.56,0,.92);
  c.fill();c.restore();
}
function printSeries(T,index,redraw,art){
  const romance=index===2;
  const [title,name,base,accent,magnify=0]=[
    ['ALIEN GAMBIT','WITTY_ALIEN','#12243c','#73f0c3',1],
    ['THE ROOK!','LEVY ROZMAN','#471729','#ff7652'],
    ['MATING SEQUENCE','JYNXZI','#3e1124','#ff94a0',2],
    ['Qxf2#','xQc','#1e1c3a','#f582a5']
  ][index];
  // At 1.5× the two portrait prints fit the entire photograph at an
  // integer multiple of its original resolution, including the board.
  const scale=magnify?1.5:1;
  const map=paint(T,560,700,scale,c=>{
    fill(c,0,0,560,700,base);
    for(const r of [13,23])rim(c,r,r,560-2*r,700-2*r,2,accent);
    const sans='900 "Arial Black",sans-serif';
    for(const x of [62,498]){
      if(romance)heart(c,x,73,13,accent);
      else diamond(c,x,73,6,12,accent);
    }
    if(!romance)for(const x of [55,505])diamond(c,x,616,5,9,accent);
    if(magnify)for(const s of sides){
      const x=280+s*186;
      for(const d of sides){
        for(let j=-1;j<=1;j++)fill(c,x+11*j-1,311+d*58,2,d*(98-24*Math.abs(j)),accent);
        if(romance)heart(c,x,311+d*172,9,cream);
        else diamond(c,x,311+d*172,6,11,cream);
      }
      for(const [r,col] of [[49,accent],[46,base],[42,gold],[40,base]])disc(c,x,311,r,col);
      c.save();c.translate(x,311);c.scale(-s*.69,.69);c.translate(-50,-50);
      knight(c,romance&&s===1?accent:cream,base);c.restore();
    }else for(let j=0;j<9;j++){
      const w=228-Math.abs(4-j)*9;
      fill(c,280-w,135+j*41,w*2,18,accent+'1d');
    }
    label(c,'0'+(index+1),280,302,138,332,accent,sans);
    label(c,name,280,76,40,433,accent,sans);
    if(romance){
      label(c,'“I feel like we might have a',280,541,26,450,accent,'italic Georgia,serif');
      label(c,title+'”',280,584,52,480,cream,'bold Georgia,serif');
      fill(c,78,619,184,2,gold);fill(c,298,619,184,2,gold);
      heart(c,280,620,9,accent);
    }else{
      label(c,title,280,563,76,485,cream,sans);
      fill(c,88,616,384,3,accent);
    }
    label(c,'DINK DONK   •   Nº 0'+(index+1),280,647,22,399,accent);
  });
  // Load only on entering the club. Each print stays a single static texture.
  if(!map.image)return map;
  const images=[['gambit.jpg'],['rook.jpg'],['mating-sequence.jpg'],['before.png','after.png']][index];
  function frame(key,picture){
    const c=map.image.getContext('2d');
    const pw=picture.width*magnify,ph=picture.height*magnify;
    const [sx,sy,sw,sh,x,y,w,h]=magnify?[
      0,0,picture.width,picture.height,Math.round(280*scale-pw/2)/scale,
      Math.round(311*scale-ph/2)/scale,pw/scale,ph/scale
    ]:{
      'rook.jpg':[0,48,516,291,45,166,470,265],
      'before.png':[195,0,385,640,52,116,223,368],
      'after.png':[180,0,385,640,285,116,223,368]
    }[key];
    c.save();
    fill(c,x-7,y-7,w+14,h+14,base);rim(c,x-5,y-5,w+10,h+10,3,accent);
    c.imageSmoothingEnabled=!magnify;c.imageSmoothingQuality='high';
    c.drawImage(picture,sx,sy,sw,sh,x,y,w,h);
    c.restore();map.needsUpdate=true;redraw();
  }
  for(const key of images){
    if(art?.[key])frame(key,art[key]);
    else if(typeof Image!=='undefined'){
      const photo=new Image();
      photo.onload=()=>frame(key,photo);
      photo.src=new URL('./chess-art/'+key,import.meta.url).href;
    }
  }
  return map;
}

// Final position from the six-move xQc game. Draw the diagram ourselves
// so it reads even on phones without fonts containing chess symbols.
function scorecard(T,diagram){
  return paint(T,720,720,1,c=>{
    fill(c,0,0,720,720,ink);
    for(const r of [8,18])rim(c,r,r,720-2*r,720-2*r,2,gold);
    if(!diagram){
      label(c,'xQc',360,114,101,548,cream);
      label(c,'S I X   M O V E S',360,195,29,550,gold);
      fill(c,87,243,546,3,gold);
      const score=[['e4','e5'],['Nf3','Nc6'],['d4','exd4'],['Nxd4','Bc5'],['c3','Qf6'],['Nxc6','Qxf2#']];
      for(const [i,[w,b]] of score.entries()){
        label(c,i+1+'.',125,303+i*65,36,111,gold);
        label(c,w,287,303+i*65,47,210,cream);
        label(c,b,515,303+i*65,47,210,i===5?'#ff8568':cream);
      }
      return;
    }
    const fen='r1b1k1nr/pppp1ppp/2N5/2b5/4P3/2P5/PP3qPP/RNBQKB1R';
    c.translate(72,72);c.scale(.72,.72);
    for(let i=0;i<8;i++){
      label(c,8-i,-31,50+i*100,31,51,cream);
      label(c,'abcdefgh'[i],50+i*100,832,31,51,cream);
      for(let j=0;j<8;j++)fill(c,i*100,j*100,100,100,(i+j)%2?'#658175':'#deb476');
    }
    fill(c,500,600,100,100,'#e67155');fill(c,400,700,100,100,'#e67155');
    for(const {type,white,row,file} of parsePosition(fen)){
      c.save();c.translate(file*100,row*100);
      const col=white?'#fff3d7':ink,bg=white?ink:cream;
      c.shadowColor='#17121c';c.shadowBlur=4;
      if(type==='n')knight(c,col,bg);
      else{
        polygon(c,col,24,78,40,47,60,47,76,78);fill(c,17,80,66,9,col);
        if(type==='r'){
          fill(c,28,28,44,41,col);
          for(const x of [28,45,62])fill(c,x,14,10,18,col);
        }else if(type==='k'){
          fill(c,44,6,12,37,col);fill(c,32,15,36,10,col);
          polygon(c,col,20,36,80,36,66,58,34,58);
        }else if(type==='q'){
          polygon(c,col,14,25,34,40,50,12,66,40,86,25,69,57,31,57);
          for(const [x,y] of [[14,24],[50,12],[86,24]])disc(c,x,y,5,col);
        }else if(type==='b'){
          diamond(c,50,34,24,33,col);polygon(c,bg,30,16,50,40,38,14);
        }else disc(c,50,35,20,col);
      }
      c.restore();
    }
  });
}

function interior(T,scene,name,tables,pieces,redraw,art){
  let seed=82247;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const walnut=0x793d2b,dark=0x432222,green=0x14625b,leather=0x952f39;
  const brass=0xd9a65d,edge=0xffda87,bulb=0xffedbd,glass=0x309c77;
  const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry();
  const cylinder=new T.CylinderGeometry(1,1,1,16),ball=new T.SphereGeometry(1,16,10);
  const cone=new T.CylinderGeometry(.42,1,1,32);
  const polish=new T.MeshPhongMaterial({specular:0x63452b,shininess:36});
  const satin=new T.MeshPhongMaterial({specular:0x2a1b1a,shininess:24});
  const radiant=new T.MeshBasicMaterial();
  const groups=new Map(),prints=new Map(),pose=new T.Object3D();
  // One draw per material and geometry combination across the entire room.
  function place(geometry,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,material){
    material??=color===brass?polish:[edge,bulb,glass].includes(color)?radiant:satin;
    const key=geometry.id+'-'+material.id;
    if(!groups.has(key))groups.set(key,{geometry,material,items:[]});
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz);
    pose.updateMatrix();
    groups.get(key).items.push([pose.matrix.clone(),color]);
  }
  const box=(...p)=>place(cube,...p),round=(...p)=>place(cylinder,...p);
  function print(map,x,y,z,w,h,ry=0,rx=0){
    if(!prints.has(map))prints.set(map,new T.MeshBasicMaterial({map}));
    place(plane,x,y,z,w,h,1,0xffffff,rx,ry,0,prints.get(map));
  }
  const sky=skyline(T,rand),long=wall(T,12,[-5.54,-2,2,5.54],rand);
  const back=wall(T,10,[-2.22,2.22],rand),front=wall(T,10,[-1.42,1.42],rand);
  print(parquet(T,tables,rand),0,0,0,10,12,0,-pi/2);
  print(back,0,2.25,-6,10,4.5);
  print(front,0,2.25,6,10,4.5,pi);
  box(0,4.542,0,10,.09,12,0x173433);
  for(const s of sides){
    print(long,s*5,2.25,0,12,4.5,-s*pi/2);
    // Layered skirting and a projecting, stepped cornice.
    for(const [y,h,d,col] of [[.08,.16,.094,dark],[.95,.07,.098,walnut],[1.01,.044,.084,brass],
      [4.09,.086,.134,dark],[4.166,.045,.169,brass],[4.23,.061,.189,edge],
      [4.31,.102,.29,walnut],[4.4,.073,.388,dark],[4.469,.059,.46,brass]]){
      box(0,y,s*(6-d/2),10,h,d,col);
      box(s*(5-d/2),y,0,d,h,12,col);
    }
    for(const n of [0,1]){
      const x=3.72+n*.11,z=4.72+n*.11;
      box(s*x,4.476,0,.028,.03,z*2,brass);box(0,4.476,s*z,x*2,.03,.028,brass);
    }
    for(const x of [-3.8,0,3.8])box(x,4.44,s*2.28,.148,.116,4.48,walnut);
    box(0,4.44,s*4.5,7.76,.116,.148,walnut);
  }
  box(0,4.44,0,7.76,.116,.148,walnut);

  function sconce(x,z,alongX,sign){
    function at(delta){return alongX?[x+sign*delta,z]:[x,z+sign*delta]}
    for(const [push,w,h,d,col] of [[.031,.34,1.44,.062,dark],[.068,.28,1.35,.03,brass],[.089,.244,1.31,.018,green]]){
      const [a,b]=at(push);box(a,2.3,b,alongX?d:w,h,alongX?w:d,col);
    }
    const [a,b]=at(.161);
    round(a,2.3,b,.088,.84,.088,bulb);
    for(const s of sides){
      round(a,2.3+s*.443,b,.11,.062,.11,brass);
      round(a,2.3+s*.493,b,.079,.049,.079,dark);
      round(a,2.3+s*.536,b,.046,.042,.046,brass);
    }
  }
  for(const s of sides){
    sconce(s*1.42,6,false,-1);sconce(s*2.22,-6,false,1);
    for(const z of [-5.54,-2,2,5.54])sconce(s*5,z,true,-s);
    // A deep sill, individual mullions and a rolled valance.
    print(sky,s*4.986,2.5,0,3.24,2.83,-s*pi/2);
    for(const t of sides){
      box(s*4.921,2.5,t*1.67,.158,2.98,.135,walnut);
      box(s*4.827,2.5,t*1.611,.019,2.86,.019,brass);
      box(s*4.897,2.5+t*1.439,0,.194,.093,3.42,walnut);
      box(s*4.796,2.5+t*1.414,0,.02,.028,3.36,brass);
    }
    for(let j=-2;j<3;j++)box(s*4.961,2.5,j*.54,.039,2.84,j%2?.022:.04,brass);
    for(const y of [1.49,3.32,3.49])box(s*4.936,y,0,.039,.032,3.26,brass);
    for(let j=-3;j<=3;j++){
      const h=.092+.114*(1-Math.abs(j/3));
      box(s*4.916,3.912-h/2,j*.448,.11,h,.452,green);
      box(s*4.91,3.91-h,j*.448,.11,.022,.452,brass);
    }
    for(const t of sides){
      const z=t*3.8;
      const i=(s===1?2:0)+(t===1?1:0);
      box(s*4.941,2.49,z,.114,2.76,2.24,dark);
      box(s*4.874,2.49,z,.032,2.688,2.168,brass);
      print(printSeries(T,i,redraw,art),s*4.855,2.49,z,2.102,2.628,-s*pi/2);
    }
    // Two score panels flank the door, with the moves on the viewer's left.
    box(s*3.24,2.56,5.934,2.31,2.31,.117,dark);
    box(s*3.24,2.56,5.863,2.211,2.211,.04,brass);
    print(scorecard(T,s===-1),s*3.24,2.56,5.839,2.153,2.153,pi);
  }
  box(0,2.57,-5.922,3.838,2.269,.139,dark);
  box(0,2.57,-5.838,3.76,2.168,.038,brass);
  print(clubSeal(T,name),0,2.57,-5.81,3.66,2.059);

  function settee(x,z,w,facing){
    box(x,.204,z,w,.306,.81,dark);
    box(x,.296,z,w+.015,.034,.834,brass);
    box(x,.44,z,w-.14,.164,.78,leather);
    box(x,.738,z-facing*.28,w-.08,.87,.26,dark);
    for(let j=0;j<18;j++){
      const delta=(w-.248)/18,a=x+delta*(j-8.5);
      round(a,.822,z-facing*.166,delta*.53,.644,.102,leather);
      place(ball,a,1.138,z-facing*.166,delta*.53,.072,.101,leather);
    }
    for(const t of sides){
      const a=x+t*(w/2-.08);
      box(a,.55,z,.153,.468,.811,leather);
      round(a,.769,z,.081,.813,.078,walnut,pi/2);
      round(a,.769,z+facing*.413,.079,.014,.076,brass,pi/2);
    }
  }
  settee(0,-5.46,3.34,1);
  for(const s of sides){
    settee(s*3.24,5.46,2.97,-1);
    // Built-in library, including irregular embossed cloth bindings.
    const x=s*3.69;
    box(x,1.857,-5.888,1.921,3.705,.204,dark);
    for(const t of sides){
      box(x+t*.916,1.91,-5.702,.104,3.821,.566,walnut);
      box(x+t*.916,1.91,-5.411,.026,3.804,.024,brass);
    }
    for(let j=0;j<7;j++){
      const y=.149+j*.597;
      box(x,y,-5.703,1.841,.097,.571,walnut);
      box(x,y+.018,-5.41,1.84,.012,.016,brass);
      if(j===6)break;
      for(let a=-.843;a<.786;){
        const h=.293+rand()*.18,w=.077+rand()*.065,z=-5.63+rand()*.052;
        const color=[0x306661,0x9a4934,0x233850,0x5c3439,0x702432,0x98714a][Math.floor(rand()*6)];
        box(x+a+w/2,y+.049+h/2,z,w,h,.256,color);
        for(const v of [.22,.8])box(x+a+w/2,y+.049+h*v,z+.13,w*.84,.014,.008,brass);
        a+=w+.007;
      }
    }
    for(const [y,r,h,color] of [[.09,.333,.18,dark],[.197,.303,.042,brass],[.624,.251,.834,green],[1.05,.3,.055,brass],[1.12,.322,.083,dark]]){
      round(s*2.22,y,-5.5,r,h,r,color);
    }
    place(s===-1?pieces.k:pieces.q,s*2.22,1.16,-5.5,.704,.704,.704,brass);
  }

  const plates=[],board=playingSurface(T,rand);
  for(const [i,{x,z}] of tables.entries()){
    // Pedestal tables, leather club chairs, brass sabots and a mechanical clock.
    for(const [y,r,h,color] of [[.058,.356,.1,dark],[.115,.316,.024,brass],[.176,.207,.106,walnut],
      [.236,.189,.029,brass],[.401,.142,.323,walnut],[.568,.2,.033,brass],[.61,.249,.07,dark]]){
      round(x,y,z,r,h,r,color);
    }
    const plate=plaque(T,i);plates.push(plate.print);
    box(x,.711,z,1.048,.18,1.103,dark);
    box(x,.784,z,1.125,.036,1.125,brass);
    box(x,.821,z,1.14,.046,1.14,walnut);
    box(x,.852,z,.893,.019,.893,brass);
    print(board,x,boardY,z,.88,.88,0,-pi/2);
    box(x,.91,z-.493,.331,.132,.084,dark);
    for(const s of sides){
      print(plate.map,x,.69,z+s*.555,.576,.147,s===1?0:pi);
      const dial=x+s*.08;
      round(dial,.91,z-.446,.057,.018,.057,brass,pi/2);
      round(dial,.91,z-.434,.05,.009,.05,bulb,pi/2);
      box(dial,.929,z-.428,.004,.042,.003,dark);
      box(dial+.011,.899,z-.428,.006,.033,.003,dark,0,0,.768);
      round(dial,.984,z-.493,.025,.024,.025,brass);
      const cx=x+s*.91;
      for(const v of sides)for(const u of sides){
        const a=cx+u*.218,b=z+v*.24;
        round(a,.222,b,.035,.44,.035,walnut);
        round(a,.057,b,.036,.088,.036,brass);
      }
      box(cx,.445,z,.565,.085,.584,dark);
      box(cx,.525,z,.58,.105,.594,green);
      for(const u of sides){
        box(cx+s*.23,.795,z+u*.264,.067,.683,.062,walnut);
        box(cx+s*.23,1.109,z+u*.264,.077,.041,.068,brass);
      }
      box(cx+s*.237,.927,z,.089,.361,.507,green);
      box(cx+s*.24,1.123,z,.097,.049,.619,walnut);
      for(let j=-2;j<=2;j++)box(cx+s*.285,.94,z+j*.084,.011,.263,.014,brass);
      box(cx+s*.288,.946,z,.01,.12,.12,brass,pi/4);
    }
    // Graduated emerald pendant shades, with a shallow opal lens below.
    round(x,3.734,z,.019,1.458,.019,brass);
    for(const [y,r,h,col] of [[4.415,.217,.127,dark],[4.346,.159,.033,brass],
      [3.07,.103,.153,brass],[2.99,.18,.067,dark],[2.95,.204,.038,edge],
      [2.667,.472,.057,brass],[2.627,.443,.043,glass],[2.598,.429,.022,brass]]){
      round(x,y,z,r,h,r,col);
    }
    place(cone,x,2.816,z,.453,.264,.453,glass);
    place(ball,x,2.601,z,.407,.079,.407,bulb);
    for(let j=0;j<16;j++){
      const a=j*pi/8;
      round(x+.327*Math.cos(a),2.815,z-.327*Math.sin(a),.009,.371,.009,brass,0,a,.787);
    }
    const light=new T.PointLight(0xffdfa3,3.66,4.8);
    light.position.set(x,2.489,z);scene.add(light);
  }
  scene.add(new T.HemisphereLight(0xfff5dc,0xc7a0ae,1.64));
  const key=new T.DirectionalLight(0xffe2be,1.31);
  key.position.set(-2,6,4);scene.add(key);
  const blue=new T.DirectionalLight(0xaddbff,.68);
  blue.position.set(4,3,-6);scene.add(blue);

  // A working station clock above the street doors.
  for(const [z,r,col] of [[5.883,.449,dark],[5.839,.424,brass],[5.802,.385,bulb]]){
    round(0,3.52,z,r,.058,r,col,pi/2);
  }
  for(let j=0;j<12;j++){
    const a=j*pi/6;
    box(.323*Math.sin(a),3.52+.323*Math.cos(a),5.765,.022,j%3?.052:.083,.012,dark,0,0,-a);
  }
  round(0,3.52,5.739,.029,.042,.029,brass,pi/2);
  const hands=[.195,.294].map((len,i)=>{
    const hand=new T.Mesh(new T.BoxGeometry(i?.013:.024,len,.01).translate(0,len/2,0),
      new T.MeshBasicMaterial({color:dark}));
    hand.position.set(0,3.52,5.756-.012*i);scene.add(hand);return hand;
  });
  let lastMinute;
  function step(){
    const minute=Math.floor(Date.now()/60000);
    if(minute===lastMinute)return;
    lastMinute=minute;
    const now=new Date(),mins=now.getMinutes();
    hands[0].rotation.z=(now.getHours()+mins/60)*pi/6;
    hands[1].rotation.z=mins*pi/30;
    redraw();
  }
  step();
  for(const {geometry,material,items} of groups.values()){
    const mesh=new T.InstancedMesh(geometry,material,items.length);
    mesh.name=material.map?'Club artwork':'Club fittings';
    const color=new T.Color();
    items.forEach(([mx,col],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,color.setHex(col))});
    scene.add(mesh);
  }
  return {step,plates};
}
