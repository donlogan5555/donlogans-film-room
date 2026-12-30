// Both cabinets have a 4.957 × 0.485 m header. The new plate sits over the
// little archive numbers cast into the model, preserving their left/right order.
const W=2400,H=216,unit=4.65/W;
const outlines=[
  [[0,26],[26,0],[2374,0],[2400,26],[2400,190],[2374,216],[26,216],[0,190]],
  [[0,58],[70,58],[70,31],[142,31],[142,0],[2258,0],[2258,31],[2330,31],[2330,58],
   [2400,58],[2400,158],[2330,158],[2330,185],[2258,185],[2258,216],[142,216],[142,185],[70,185],[70,158],[0,158]],
  Array.from({length:50},(_,i)=>{
    const a=(i%25/24-.5)*Math.PI+(i<25?0:Math.PI);
    return [(i<25?2292:108)+108*Math.cos(a),108+108*Math.sin(a)];
  })
];

function wash(c,colors){
  const g=c.createLinearGradient(0,0,0,H);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function rule(c,path,ink,width){
  c.strokeStyle=ink;c.lineWidth=width;c.stroke(new Path2D(path));
}
function letters(c,str,font,x,baseline,w,ink,tracking=0){
  c.save();
  c.font=font;c.textAlign='center';
  c.letterSpacing=tracking+'px';
  c.translate(x,0);
  c.scale(w/c.measureText(str).width,1);
  c.fillStyle=ink;c.fillText(str,0,baseline);c.restore();
}

function walnut(c,number){
  c.fillStyle=wash(c,['#21110e','#4c2b21','#392019','#301714','#482617']);
  c.fillRect(0,0,W,H);
  // Narrow, irregular pores following the grain of the veneer.
  for(let i=0;i<304;i++){
    const y=i*.77-7,x=(i*313)%W;
    c.strokeStyle=i%3?'#1307022a':'#ceb78c17';
    c.lineWidth=.45+i%4*.29;
    c.beginPath();c.moveTo(x-850,y);
    c.bezierCurveTo(x-350,y+19*Math.sin(y*.12),x+330,y-15*Math.sin(y*.13),x+850,y+2);
    c.stroke();
  }
  const gold=wash(c,['#a96c39','#ffecb0','#f8d39a','#eab46b','#ad6938']);
  rule(c,'M14 33L33 14H2367L2386 33V183L2367 202H33L14 183Z M263 44V172 M2137 44V172',gold,3);
  for(const x of [146,2254]){
    c.beginPath();c.arc(x,108,72,0,Math.PI*2);c.stroke();
    c.fillStyle='#1e100c66';c.fill();
  }
  letters(c,'D','106px Georgia,serif',132,134,77,gold);
  c.shadowBlur=3;c.shadowColor='#2a110c';
  letters(c,'L','92px Georgia,serif',166,151,55,gold);
  letters(c,number,'76px Georgia,serif',2254,130,88,gold);
  const title=(y,ink)=>letters(c,'The DonLogan Collection','149px Georgia,serif',1200,y,1730,ink,2);
  c.shadowOffsetY=-4;
  title(154,'#713815');title(150,gold);
  c.shadowColor='transparent';
}

function archive(c,number){
  c.fillStyle=wash(c,['#08241f','#11483e','#0c3b34','#0c332b','#0b2520']);
  c.fillRect(0,0,W,H);
  const brass=wash(c,['#af844b','#ffe2a0','#d29954']),ivory='#fff1c8';
  for(const flip of [false,true]){
    c.save();
    if(flip){c.translate(W,0);c.scale(-1,1)}
    rule(c,'M13 108 H140 M43 84H152 M43 132H152 M97 59H166 M97 157H166',brass,6);
    rule(c,'M140 108L219 18H1200 M140 108L219 198H1200 M290 18L368 108L290 198',brass,4);
    rule(c,'M310 18L388 108L310 198 M342 34H1200 M342 182H1200',brass,2.5);
    c.restore();
  }
  // A five-hole film reel and the cabinet number occupy the two cartouches.
  c.beginPath();c.arc(254,108,49,0,2*Math.PI);c.fillStyle=ivory;c.fill();
  c.fillStyle='#0c3931';
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4;
    c.beginPath();c.arc(254+29*Math.sin(a),108-29*Math.cos(a),13,0,2*Math.PI);c.fill();
  }
  c.beginPath();c.arc(254,108,7,0,2*Math.PI);c.fill();
  letters(c,number,'79px "Trebuchet MS",sans-serif',2146,136,88,ivory);
  c.shadowColor='#031711';c.shadowOffsetY=4;
  letters(c,'DONLOGAN’S FILM ARCHIVE','144px "Century Gothic","Trebuchet MS",sans-serif',1200,160,1560,ivory,10);
}

// Continuous pen strokes keep the signature the same on phones and desktops.
const signature=[
  'M0 58 C8 27 74 3 98 23 C134 54 70 97 23 77 Q16 74 30 68 M69 22 Q57 39 39 79',
  'M137 50 C119 38 90 80 111 80 C127 80 148 42 133 46 C118 51 141 68 163 46 L145 79 Q185 30 187 52 C188 59 160 92 193 74 L215 59',
  'M216 52 C228 72 294 6 260 12 C243 15 235 70 207 79 C189 82 212 65 233 76 Q275 95 303 61',
  'M313 48 C296 38 267 81 288 80 C304 80 325 42 310 46 Q294 60 338 51',
  'M362 49 C341 32 302 91 333 77 Q345 70 363 47 C348 71 333 120 313 105 C299 92 356 80 382 53',
  'M409 49 C388 32 353 88 379 78 Q396 68 411 46 C389 84 406 90 437 46 L420 79 Q464 27 462 53 C462 64 431 93 481 70 Q500 60 515 59'
].join(' ');
function signaturePlate(c,number){
  c.fillStyle=wash(c,['#271822','#311b23','#2a181f','#20161b']);
  c.fillRect(0,0,W,H);
  const rim=wash(c,['#663e30','#dfa974','#7d4127']);
  rule(c,'M108 15H2292 A93 93 0 0 1 2292 201H108 A93 93 0 0 1 108 15Z',rim,3);
  for(const x of [145,2255]){
    c.save();c.translate(x,108);
    c.fillStyle='#f3b277';
    c.fill(new Path2D('M-78 0Q-7 -3 0 -57Q7 -3 78 0Q7 3 0 57Q-7 3 -78 0'));
    c.restore();
  }
  c.shadowColor='#ff8646';c.shadowBlur=14;
  letters(c,'CURATED BY','78px "Trebuchet MS",sans-serif',532,136,551,'#ffdbac',12);
  letters(c,number,'78px "Trebuchet MS",sans-serif',2050,136,98,'#ffdbac',5);
  c.translate(875,8);c.scale(2.06,1.68);
  c.lineCap=c.lineJoin='round';
  c.shadowBlur=28;rule(c,signature,'#ec8649',7.5);
  c.shadowBlur=8;rule(c,signature,'#ffc37e',6.3);
  c.shadowBlur=0;rule(c,signature,'#fff1c8',4.4);
}

export function mountSign(T,scene,redraw){
  const paints=[walnut,archive,signaturePlate];
  const brass=new T.MeshStandardMaterial({color:0xe0a35f,metalness:.55,roughness:.34});
  const signs=outlines.map((outline,i)=>{
    const pair=new T.Group();
    pair.name=['The DonLogan Collection','DonLogan’s Film Archive','Curated by DonLogan'][i];
    const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2((x-W/2)*unit,(H/2-y)*unit)));
    const frame=new T.ExtrudeGeometry(shape,{depth:.035,bevelThickness:.007,bevelSize:.009,bevelSegments:3});
    const face=new T.ShapeGeometry(shape);
    const {position,uv}=face.attributes;
    for(let j=0;j<uv.count;j++)uv.setXY(j,.5+position.getX(j)/(W*unit),.5+position.getY(j)/(H*unit));
    for(const side of [-1,1]){
      const body=new T.Mesh(frame,brass);
      body.position.set(side*5.88,3.586,-6.283);
      const ink=new T.MeshStandardMaterial({
        name:pair.name,color:i===2?0x646464:0xc3c3c3,roughness:.64,
        emissive:0xffffff,emissiveIntensity:i===2?.9:.58
      });
      const panel=new T.Mesh(face,ink);panel.position.z=.043;
      body.add(panel);pair.add(body);
    }
    pair.visible=false;
    scene.add(pair);
    return pair;
  });
  function set(i){
    if(!Number.isInteger(i)||!signs[i])i=0;
    // Paint each pair on first use. Keep materials registered with the room's
    // existing seated-light fade, including options that haven't been seen yet.
    signs[i].children.forEach((body,j)=>{
      const m=body.children[0].material;
      if(m.map)return;
      const canvas=document.createElement('canvas');
      canvas.width=W;canvas.height=H;
      paints[i](canvas.getContext('2d'),'0'+(j+1));
      const tex=new T.CanvasTexture(canvas);
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      m.map=m.emissiveMap=tex;m.needsUpdate=true;
    });
    signs.forEach((group,j)=>group.visible=i===j);
    redraw();
  }
  set(1);
  return {set};
}
