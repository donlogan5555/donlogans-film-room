import {drawEdition} from './criterion-print.js';
import {drawCigar} from './cigar.js';
const tau=2*Math.PI;
function serif(c,txt,x,y,f,color,max=960){
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font=f;c.fillText(txt,x,y,max);
}
function arc(c,txt,color,angle){
  c.save();c.translate(512,512);c.rotate(angle);c.textAlign='center';c.fillStyle=color;c.font='bold 13px Arial';
  for(const ch of txt){c.fillText(ch,0,-474);c.rotate(.023)}
  c.restore();
}
function rng(seed){
  let s=seed;
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
}
function disk(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function printGrain(c,r){
  c.save();
  for(let i=0;i<8700;i++){
    c.fillStyle=r()<.48?'#fffffb16':'#210e1717';
    c.fillRect(r()*1024,r()*c.canvas.height,r()*3,r()*2);
  }
  c.restore();
}
function gemstone(c,face){
  const rand=rng(face==='disc'?190:face==='second'?203:421),H=c.canvas.height;
  if(face==='insert'){
    const sheen=c.createLinearGradient(0,0,980,1300);
    for(const [n,col] of [[0,'#babebf'],[.24,'#eeeef1'],[.4,'#fdfefe'],[.59,'#d8d9db'],[.94,'#edeef0'],[1,'#c2c5cc']])sheen.addColorStop(n,col);
    c.fillStyle=sheen;c.fillRect(0,0,1024,H);
    const metal='#37373c';
    const gem=(x,y,w,h,rot)=>{
      c.save();c.translate(x,y);c.rotate(rot);c.scale(w,h);
      for(let j=0;j<4;j++){
        const a=j===0?1:j===1?.97:j===2?.86:.54;
        c.lineWidth=(j===0?1.63:.77)/w;
        c.beginPath();c.ellipse(0,0,a,a,0,0,tau);c.stroke();
      }
      c.lineWidth=1/w;
      for(let i=0;i<12;i++){
        const p=i*tau/12;
        const pt=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
        c.beginPath();c.moveTo(...pt(.97,p));c.lineTo(...pt(.54,p+.262));c.lineTo(...pt(.97,p+.524));
        c.lineTo(...pt(.86,p+.262));c.lineTo(...pt(.97,p));c.lineTo(...pt(.32,p));c.stroke();
      }
      c.restore();
    };
    c.strokeStyle='#50556098';
    // Fine jeweler's construction lines and pavé settings.
    for(const [x,y,w,h,rot] of [[155,777,165,230,-.36],[554,916,196,200,.11],[917,694,160,216,.31],[96,1221,121,204,.12],[924,1207,215,141,-.53]]){
      gem(x,y,w,h,rot);
      for(let i=0;i<36;i++){
        const a=tau*i/36;
        gem(x+Math.cos(a)*(w+23),y+Math.sin(a)*(h+23),14,14,a);
      }
    }
    c.strokeStyle='#50556045';c.lineWidth=1;
    for(let j=0;j<4;j++){c.beginPath();c.ellipse(510,790,487-7*j,315+13*j,.42,0,tau);c.stroke()}
    c.fillStyle=sheen;c.fillRect(0,0,1024,483);
    c.strokeStyle=metal;c.lineWidth=2;c.strokeRect(49,45,926,1218);
    serif(c,'D I A M O N D    D I S T R I C T      /      N E W   Y O R K',512,97,'20px Georgia',metal);
    c.save();c.translate(500,270);c.transform(1,0,-.17,1,0,0);
    serif(c,'KMH',0,0,'900 254px Georgia',metal,770);c.restore();
    c.fillStyle=metal;c.fillRect(142,370,744,4);
    serif(c,'G E M S   &   J E W E L R Y',512,424,'51px Georgia',metal,757);
    c.fillStyle='#161722';c.fillRect(296,1154,432,65);
    serif(c,'U N C U T   G E M S',512,1188,'bold 28px Arial','#ffffff');
    printGrain(c,rand);return;
  }
  c.fillStyle='#080906';c.fillRect(0,0,1024,H);
  const flare=(x,y,w,h,a,col)=>{
    c.save();c.translate(x,y);c.rotate(a);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col+'e5');g.addColorStop(.43,col+'71');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  };
  const first=face==='disc';
  for(const [x,y,w,h,a,color] of [
    [188,167,344,244,-.81,'#004db5'],[265,352,720,232,-.54,'#20878b'],[794,46,310,240,.28,'#67fbce'],
    [903,410,314,407,.42,'#943317'],[570,915,410,260,-.68,'#608f68'],[728,990,320,124,-.41,'#6b8222'],
    [296,810,217,323,-.71,'#001128'],[415,606,119,57,-.71,'#ccc590'],[711,670,415,53,-1.2,'#00818b']]){
    flare(x,first?y:H-y,w,h,a,color);
  }
  c.globalCompositeOperation='screen';
  const colors=['#00c9ba','#0099c0','#00a8aa','#92d780','#ef791e','#00e09a','#74ccff'];
  for(let i=0;i<135;i++){
    const x=rand()*1332-132,y=first?536-x*.51:126+x*.84;
    flare(x,y+(rand()-.5)*328,14+rand()**2*180,9+rand()*28,rand()*.9-.96,colors[Math.floor(rand()*colors.length)]);
  }
  for(let i=0;i<65;i++)flare(364+rand()*660,640+rand()*560,23+rand()*100,12+rand()*54,-.44,colors[i%7]);
  c.globalCompositeOperation='source-over';
  printGrain(c,rand);
  if(face==='tray')return;
  c.save();c.shadowColor='#000';c.shadowBlur=7;
  serif(c,'A SAFDIE BROTHERS FILM',767,443,'bold 18px Arial','#f4f3de',268);
  serif(c,'UNCUT GEMS',776,504,'900 87px Arial','#fff',310);
  serif(c,first?'4K  ULTRA  HD':'BLU-RAY',777,568,'bold 18px Arial','#fff');
  c.restore();
  arc(c,'THE CRITERION COLLECTION     /     NO. 1101     /     UNCUT GEMS      •      2019      •      ', '#ffffffca',-2.65);
}

function mishima(c,face,cover){
  const H=c.canvas.height,r=rng(face==='second'?141:274),disc=H===1024;
  const g=c.createLinearGradient(40,20,964,H);
  for(const [n,col] of (disc?[[0,'#1d2436'],[.38,'#101221'],[.8,'#090c14'],[1,'#212031']]:[[0,'#8c561b'],[.25,'#edce85'],[.56,'#d49e3f'],[.82,'#f6cf78'],[1,'#9c621a']]))g.addColorStop(n,col);
  c.fillStyle=g;c.fillRect(0,0,1024,H);
  if(!disc){
    c.save();c.translate(525,face==='insert'?670:1220);
    for(let j=0;j<62;j++){
      c.rotate(tau/62);
      c.fillStyle=face==='insert'?(j%2?'#ba3c1687':'#f639678f'):(j%5?'#167e7d':'#c51757');
      c.beginPath();c.moveTo(0,0);c.lineTo(0,-1950);c.lineTo(89,-1950);c.fill();
    }
    c.restore();
  }
  // Plum blossoms and branches alternate between the two sides of the tray.
  function sprig(x,y,angle,len,n){
    c.save();c.translate(x,y);c.rotate(angle);
    c.strokeStyle=disc?'#263344':'#110f18';c.lineWidth=3*n;c.lineCap='round';c.beginPath();
    c.moveTo(0,0);c.quadraticCurveTo(24,-len*.55,0,-len);c.stroke();
    if(n>0){
      sprig(0,-len,-.57+r()*.38,len*.79,n-1);
      sprig(10,-len*.73,.2+r()*.65,len*.63,n-1);
    }else{
      const k=8+14*r();c.translate(0,-len);
      for(let j=0;j<5;j++){
        c.rotate(tau/5);disk(c,0,k*.72,k*.57,disc?'#27344b':'#db2645');
        disk(c,0,k*.59,k*.25,disc?'#324158':'#fe6845');
      }
      disk(c,0,0,k*.24,disc?'#677083':'#fadd64');
    }
    c.restore();
  }
  if(disc){
    if(face==='second'){c.translate(1024,0);c.scale(-1,1)}
    sprig(48,709,.46,216,5);sprig(1064,60,-2.73,233,5);sprig(150,1134,1.42,206,4);
    if(face==='second'){c.translate(1024,0);c.scale(-1,1)}
    c.fillStyle='#05091994';c.fillRect(132,629,760,114);
    serif(c,'MISHIMA',340,670,'bold 56px Georgia','#f0bf73',273);
    serif(c,'A Life in Four Chapters',660,674,'italic 34px Georgia','#ef5286',343);
    serif(c,'P A U L    S C H R A D E R     /     1 9 8 5      /      '+(face==='disc'?'4K UHD':'BLU-RAY'),512,718,'17px Arial','#e3ddcf',534);
    arc(c,'THE CRITERION COLLECTION     •     NO. 432     •     MISHIMA     •     A LIFE IN FOUR CHAPTERS','#c3b496',-1.07);
  }else if(face==='insert'){
    // Echo the edition's mirrored medallions on a gold-foil gatefold.
    for(let i=0;i<2;i++){
      c.save();c.translate(512,655);c.rotate(i*Math.PI);
      sprig(-560,76,.64,252,4);sprig(498,72,-.32,220,4);
      c.fillStyle='#1d0c13';c.fillRect(-281,-523,562,565);
      c.fillStyle='#e83b64';c.fillRect(-267,-509,534,532);
      c.restore();
    }
    c.save();c.beginPath();c.roundRect(264,132,496,1046,235);c.clip();
    c.drawImage(cover,cover.width*.28,cover.height*.05,cover.width*.44,cover.height*.884,264,132,496,1046);
    c.restore();
    c.fillStyle='#151015';c.fillRect(108,588,808,135);
    serif(c,'M I S H I M A',512,636,'bold 53px Georgia','#ffce72');
    serif(c,'A Life in Four Chapters',512,690,'italic 33px Georgia','#fb7497');
    c.strokeStyle='#f7dba0';c.lineWidth=3;c.strokeRect(27,28,970,H-56);
  }
  printGrain(c,r);
}
export function drawPrint(c,item,face,cover){
  const draw=({'case005':gemstone,'case008':drawCigar,'case010':mishima})[item.id];
  if(draw===drawCigar||!draw)(draw||drawEdition)(c,item,face,cover);
  else draw(c,face,cover);
}
