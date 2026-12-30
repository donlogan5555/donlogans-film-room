// Door positions are floor coordinates. yaw points from the visitor into the opening.
const pi=Math.PI;
function finish(T,parent){
 const mats=new Map(),block=new T.BoxGeometry();
 return (x,y,z,w,h,d,color,group=parent)=>{
   if(!mats.has(color))mats.set(color,new T.MeshBasicMaterial({color}));
   const o=new T.Mesh(block,mats.get(color));
   o.scale.set(w,h,d);o.position.set(x,y,z);group.add(o);return o;
 };
}
export function doorway(T,scene,at,title,{red=false,street=false,number='',trim=true}={}){
 const frame=new T.Group(),hinges=[];
 frame.name=title;frame.position.set(at.x,at.y,at.z);frame.rotation.y=at.yaw;
 const w=at.width||1.7,h=at.height||2.65;
 frame.scale.set(w/1.7,h/2.65,.85);
 scene.add(frame);
 const box=finish(T,frame), brass=red?0xd99959:0xb88d57, light=0xffdc9b;
 const cloth=red?0x891829:street?0x18383d:0x1b3b39,edge=red?0x4c0e1c:0x0e2225;
 const art=document.createElement('canvas');art.width=768;art.height=144;
 const ctx=art.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle=red?'#440e1c':'#0f2525';ctx.fillRect(0,0,768,144);
 ctx.fillStyle='#efb36e';ctx.fillRect(6,6,756,132);ctx.clearRect(10,10,748,124);
 ctx.fillStyle=red?'#541327':'#102726';ctx.fillRect(10,10,748,124);
 ctx.fillStyle='#ffdea0';ctx.shadowColor='#ff883c';ctx.shadowBlur=15;
 ctx.font='bold 64px Georgia,serif';ctx.fillText(title,384,72,614);
 for(const x of [50,718]){ctx.beginPath();ctx.moveTo(x-11,72);ctx.lineTo(x,54);ctx.lineTo(x+11,72);ctx.lineTo(x,90);ctx.fill()}
 const map=new T.CanvasTexture(art);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const sign=new T.Mesh(new T.PlaneGeometry(1.36,.255),new T.MeshBasicMaterial({map}));
 // Deep reveal with a lit sill. A short fade hides the join between coordinate spaces.
 const dark=box(0,1.32,.012,1.72,2.65,.02,0x090a10);
 for(const side of [-1,1]){
   box(side*.795,1.31,.027,.1,2.61,.01,0x332224);
   box(side*.754,1.31,.036,.016,2.55,.01,0xf29b5c);
   box(side*.919,1.33,.075,.15,2.7,.14,edge);
   box(side*.966,1.35,.151,.024,2.7,.012,brass);
   box(side*.851,1.33,.152,.023,2.64,.018,light);
   const leaf=new T.Group();leaf.position.set(side*.835,0,.112);frame.add(leaf);
   hinges.push(leaf);
   const panel=(x,y,z,a,b,d,c)=>box(-side*x,y,z,a,b,d,c,leaf);
   panel(.416,1.315,0,.83,2.61,.066,edge);
   panel(.415,1.325,.035,.773,2.53,.015,cloth);
   panel(.416,1.35,.049,.62,2.31,.017,brass);
   panel(.416,1.35,.062,.595,2.28,.016,edge);
   panel(.416,1.355,.074,.552,2.23,.012,cloth);
   panel(.416,1.72,.084,.448,1.21,.012,edge);
   panel(.416,1.72,.095,.41,1.165,.012,street?0x395059:red?0x761020:0x172e2c);
   for(const j of [-1,0,1])panel(.416+j*.067,1.63,.108,.014,.58-.18*Math.abs(j),.013,brass);
   panel(.416,.135,.048,.765,.155,.022,brass);
   for(const y of [.863,1.215])panel(.71,y,.135,.052,.064,.16,brass);
   panel(.71,1.04,.21,.047,.413,.051,light);
   panel(.696,1.04,.24,.012,.41,.01,brass);
 }
 box(0,.018,.125,1.7,.032,.24,brass);
 box(0,2.65,.089,1.99,.085,.15,edge);
 box(0,2.607,.154,1.7,.018,.029,light);
 if(trim){
   box(0,2.8,.073,2.02,.262,.131,edge);box(0,2.94,.081,2.06,.032,.161,brass);
   sign.position.set(0,2.79,.156);frame.add(sign);
 }else {sign.position.set(0,2.235,.136);hinges.forEach((leaf,i)=>{
   const half=sign.clone();half.material=sign.material.clone();const m=map.clone();
   m.repeat.x=.5;m.offset.x=i*.5;m.needsUpdate=true;half.material.map=m;
   half.scale.x=.5;half.position.x=(i? -1:1)*.495;leaf.add(half);
 })}
 frame.updateMatrixWorld(true);
 return {...at,width:w,height:h,title,frame,target:dark,open(t){
   hinges[0].rotation.y=-1.46*t;hinges[1].rotation.y=1.46*t;
 }};
}

// A shallow, stepped light trap between the bright concession hall and each screen.
export function passage(T,n){
 const scene=new T.Scene();scene.background=new T.Color(0x130c14);
 const theme=['','#741933','#154c50','#532541'][n];
 const height=(x,z)=>Math.max(0,Math.min(.72,(z+2.4)*.15));
 const entry={x:0,z:4,y:.72,yaw:pi,width:1.86,height:2.58};
 const door={x:0,z:-4,y:0,yaw:0,width:1.86,height:2.58};
 const lamps=[-3,-1,1,3],steps=[];
 for(let j=0;j<10;j++){
   const z=j===0?-3.2:j===9?3.2:(j-4.5)*.6,d=j===0||j===9?1.6:.6;
   steps.push({z,d,y:height(0,z)});
 }
 const {side,end,rug,lid}=passageFabric(T,theme,height,lamps,steps);
 // Collect the fixed fittings in one vertex-colour mesh and one mesh per textile.
 const batches=new Map(),block=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,16);
 const ball=new T.SphereGeometry(1,16,10),face=new T.PlaneGeometry();
 function piece(geo,x,y,z,w,h,d,finish,rx=0,ry=0,rz=0){
   const mat=typeof finish==='number'?null:finish;
   if(!batches.has(mat))batches.set(mat,{xyz:[],colors:[],uv:[],indices:[]});
   const {xyz,colors,uv,indices}=batches.get(mat),start=xyz.length/3;
   const rot=new T.Euler(rx,ry,rz),v=new T.Vector3(),color=new T.Color(mat?0xffffff:finish);
   const {position,normal,uv:coords}=geo.attributes;
   for(let i=0;i<position.count;i++){
     v.fromBufferAttribute(position,i);v.set(v.x*w,v.y*h,v.z*d).applyEuler(rot);
     xyz.push(x+v.x,y+v.y,z+v.z);
     if(mat){
       const u=coords.getX(i),t=coords.getY(i);
       if(mat===rug)uv.push(u,(4-z+d*(t-.5))/8);
       else uv.push(ry>0&&mat===side?1-u:u,t);
     }else{
       v.fromBufferAttribute(normal,i).applyEuler(rot);
       const shine=finish===brass?Math.pow(Math.max(0,v.y*.82+Math.abs(v.x)*.57),24):0;
       const a=finish>=0xff0000?.95+.14*Math.abs(v.x):.61+.39*v.y+.15*Math.abs(v.x)+shine;
       colors.push(color.r*a,color.g*a,color.b*a);
     }
   }
   for(const i of geo.index.array)indices.push(start+i);
 }
 const brass=0xc99456,rim=0x694235,wood=0x341f26;
 const box=(...args)=>piece(block,...args);
 for(const s of [-1,1]){
   piece(face,0,2.06,s*4,3.4,4.12,1,end,0,s>0?pi:0);
   piece(face,s*1.7,2.06,0,8,4.12,1,side,0,-s*pi/2);
   for(const z of lamps){
     const y=height(0,z)+2.12;
     box(s*1.689,y,z,.022,.83,.188,wood);
     box(s*1.672,y,z,.024,.78,.155,brass);
     piece(round,s*1.618,y,z,.068,.56,.068,0xffefd2);
     for(const t of [-1,1]){
       piece(round,s*1.618,y+t*.287,z,.081,.036,.081,brass);
       piece(round,s*1.618,y+t*.323,z,.06,.037,.06,rim);
       piece(round,s*1.618,y+t*.347,z,.044,.013,.044,brass);
       box(s*1.566,y,z+t*.047,.012,.56,.011,brass);
     }
   }
   // Tangent lengths meet in round elbows where the stair meets the landings.
   for(const [a,b] of [[-4,-2.4],[-2.4,2.4],[2.4,4]]){
     const rise=height(0,b)-height(0,a),z=(a+b)/2,y=height(0,z);
     const len=Math.hypot(b-a,rise),angle=Math.atan2(rise,b-a);
     piece(round,s*1.606,y+1,z,.033,len,.033,brass,pi/2-angle);
     piece(block,s*1.685,y+.86,z,.035,.05,len,wood,-angle);
     piece(block,s*1.678,y+.89,z,.05,.009,len,brass,-angle);
   }
   for(const z of [-3.6,-2.4,-1.2,0,1.2,2.4,3.6]){
     const y=height(0,z);
     if(Math.abs(z)===2.4)piece(ball,s*1.606,y+1,z,.034,.034,.034,brass);
     box(s*1.65,y+.916,z,.102,.026,.024,rim);
     box(s*1.606,y+.941,z,.022,.07,.021,brass);
   }
   for(const {z,d,y} of steps){
     box(s*1.44,y+.008,z-d*.5+.042,.268,.012,.031,0xffc982);
   }
   for(const t of [-1,1]){
     const y=height(0,t*4);
     for(const j of [-1,0,1]){
       const h=1.72-.38*Math.abs(j);
       box(s*(1.409+.066*j),y+1.72,t*3.98,.018,h,.023,brass);
     }
     for(let j=0;j<3;j++){
       const w=.68-.14*j;
       box(s*(.57+w/2),y+2.96+j*.052,t*3.961,w,.017,.022,brass);
     }
   }
 }
 // A shallow brass fan over the lobby and a taller one over the screen.
 for(const s of [-1,1]){
   const base=height(0,s*4)+2.96,r=s>0?.34:.61;
   for(let k=-6;k<=6;k++){
     const a=k*pi/14,len=r*(k%2?.73:1);
     const x=(len/2+.045)*Math.sin(a),y=base+(len/2+.045)*Math.cos(a);
     box(x,y,s*3.961,.019,len-.09,.021,brass,0,0,-a);
   }
   box(0,base,s*3.952,1.15,.019,.034,brass);
   piece(round,0,base,s*3.95,.075,.037,.075,0xffcf85,pi/2);
 }
 for(const {z,d,y} of steps){
   piece(face,0,y+.004,z,3.4,d,d,rug,-pi/2);
   box(0,y-.061,z,3.4,.12,d-.0001,0x251323);
   box(0,y+.004,z-d/2+.006,3.4,.006,.012,rim);
   if(z!==steps[0].z)box(0,y-.014,z-d/2-.002,3.37,.008,.007,brass);
 }
 piece(face,0,4.115,0,3.4,8,1,lid,pi/2);
 for(const z of lamps){
   box(0,4.064,z,3.4,.1,.195,wood);
   box(0,4.009,z,1.42,.024,.125,brass);
   box(0,3.986,z,1.29,.028,.072,0xffd99f);
 }
 for(const [map,{xyz,colors,uv,indices}] of batches){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute(map?'uv':'color',new T.Float32BufferAttribute(map?uv:colors,map?2:3));
   geo.setIndex(indices);
   scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({map,vertexColors:!map})));
 }
 return {scene,entry,door,height,clear:(x,z,r=.225)=>Math.abs(x)<1.57-r&&Math.abs(z)<3.91-r,eyeHeight:1.67};
}

// Work in metres, painting indirect light once, including the pools under the stair lights.
function passageFabric(T,theme,height,lamps,steps){
 let seed=315;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function cloth(w,h,res,paint){
   if(typeof document==='undefined')return new T.Texture();
   const a=document.createElement('canvas');
   a.width=Math.round(w*res);a.height=Math.round(h*res);
   const c=a.getContext('2d',{alpha:false});
   c.scale(a.width/w,a.height/h);
   const fill=(x,y,b,d,col)=>{c.fillStyle=col;c.fillRect(x,y,b,d)};
   function glow(x,y,b,d,col){
     c.save();c.translate(x,y);c.scale(b,d);
     const g=c.createRadialGradient(0,0,0,0,0,1);
     g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
     fill(-1,-1,2,2,g);c.restore();
   }
   paint(c,fill,glow);
   const pixels=c.getImageData(0,0,a.width,a.height),p=pixels.data;
   for(let i=0;i<p.length;i+=4){
     const v=(rand()-.5)*17;
     p[i]+=v;p[i+1]+=v;p[i+2]+=v;
   }
   c.putImageData(pixels,0,0);
   const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
   return tex;
 }
 const side=cloth(8,4.12,160,(c,fill,glow)=>{
   c.translate(4,4.12);c.scale(1,-1);
   fill(-4,0,8,4.12,theme);
   for(let j=0;j<1600;j++)fill(-4+j*.005,0,.004,4.12,'rgba(9,4,21,'+rand()*.23+')');
   for(let i=-4;i<4;i++){
     fill(i,0,.014,4.12,'#0b071b9c');fill(i+.014,0,.009,4.12,'#ffd59241');
     for(let k=0;k<5;k++){
       const z=i+k*.2;
       c.save();c.translate(z,height(0,z));c.transform(1,height(0,z+.2)*5-height(0,z)*5,0,1,0,0);
       fill(0,-.2,.205,1.08,'#3c2227');
       for(let f=0;f<21;f++)fill(f*.01,0,.009,.84,'rgba(10,4,11,'+rand()*.4+')');
       fill(0,0,.018,.84,'#170f1a');fill(.02,0,.006,.84,'#955b40');
       fill(0,.12,.21,.015,'#af774e');fill(0,.79,.21,.013,'#955d42');
       fill(0,.9,.21,.06,'#120a1866');c.restore();
     }
   }
   fill(-4,0,8,4.12,'#0c051e34');
   // Both wall maps increase along z. The winged arrows face the screen.
   c.save();c.translate(0,height(0,0)+1.69);
   for(const r of [.242,.218]){
     c.beginPath();c.arc(0,0,r,0,2*pi);
     c.fillStyle='#23151e';c.fill();
     c.strokeStyle=r>.23?'#b37a46':'#805032';c.lineWidth=r>.23?.013:.006;c.stroke();
   }
   for(let j=-2;j<=2;j++){
     const start=Math.sqrt(.242**2-(j*.039)**2);
     for(const s of [-1,1])fill(s*start,j*.039-.005,s*(.36-.088*Math.abs(j)),.01,'#a87948');
   }
   c.strokeStyle='#efbd71';c.lineWidth=.02;c.beginPath();
   c.moveTo(.144,0);c.lineTo(-.138,0);c.moveTo(-.048,.09);c.lineTo(-.138,0);c.lineTo(-.048,-.09);c.stroke();
   c.restore();
   for(const z of lamps){
     const y=height(0,z)+2.12;
     glow(z,y,1.36,2.22,'#f999454f');
     glow(z,y,.57,1.26,'#ffab4dbc');
     for(const s of [-1,1]){
       glow(z,y+s*.58,.4,.79,'#ffbb5d64');
       glow(z,y+s*.32,.185,.35,'#ffe697af');
     }
     glow(z,4.1,.94,.39,'#ffaa4e73');
   }
 });
 const rug=cloth(3.4,8,160,(c,fill,glow)=>{
   c.translate(1.7,4);
   fill(-1.7,-4,3.4,8,'#351925');fill(-1.23,-4,2.46,8,theme);
   for(const s of [-1,1]){
     fill(s*1.145,-4,s*.022,8,'#db9c60');fill(s*1.105,-4,s*.009,8,'#ecb971');
     fill(s*1.19,-4,s*.01,8,'#ecb971');
     for(const {z,d} of steps)glow(s*1.44,z-d/2+.055,.32,.21,'#ff812c9c');
   }
   for(let j=0;j<40;j++)for(let i=-3;i<=3;i++){
     const x=(i+(j%2)*.5)*.32;
     if(Math.abs(x)>1.05)continue;
     c.save();c.translate(x,j*.2-3.9);c.scale(.65,1);c.rotate(pi/4);
     fill(-.037,-.037,.074,.074,'#f5b37b72');fill(-.021,-.021,.042,.042,theme);
     fill(.106,.106,.018,.018,'#e5b37ba8');c.restore();
   }
   fill(-1.7,-4,3.4,8,'#08041a59');
   for(const z of lamps)glow(0,z,1.56,1.09,'#ffb76d36');
   for(const {z,d} of steps){
     const edge=z+d/2;
     const shade=c.createLinearGradient(0,edge-.13,0,edge);
     shade.addColorStop(0,'#12081900');shade.addColorStop(1,'#12081998');
     fill(-1.7,edge-.13,3.4,.13,shade);
     fill(-1.7,z-d/2,3.4,.028,'#d18c4228');
   }
 });
 const end=cloth(3.4,4.12,128,(c,fill,glow)=>{
   fill(0,0,3.4,4.12,'#2c1622');
   for(let j=0;j<85;j++){
     fill(j*.04,0,.014,4.12,'#120f18');fill(j*.04+.015,0,.007,4.12,'#532e30');
   }
   glow(1.7,.98,1.9,1.41,'#ff9e4757');
   for(const x of [.3,3.1])glow(x,2,.61,1.86,'#ffd06a4e');
 });
 const lid=cloth(3.4,8,64,(c,fill,glow)=>{
   fill(0,0,3.4,8,'#1c1120');
   for(const s of [-1,1]){
     fill(1.7+s*1.45,0,.027,8,'#8d543a');
     fill(1.7+s*1.37,0,.014,8,'#bd8244');
   }
   for(const z of lamps)glow(1.7,z+4,1.61,.93,'#ef8f4059');
 });
 return {side,rug,end,lid};
}

