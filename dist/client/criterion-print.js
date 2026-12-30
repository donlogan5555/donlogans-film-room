// Original interior treatments for the gallery. The jacket is already decoded
// by the room loader. Its crop coordinates below are fractions of that image.
const editions = {
  //                            paper    ink      spot     type       lines
  1:  ['142f30','e6efe8','87b3a9','narrow','S H O A H'],
  3:  ['f6f2e9','171514','ba1b29','roman','BARRY|LYNDON'],
  6:  ['121423','f6e8e4','f485ab','script','Brazil'],
  7:  ['d4b98b','241b19','84443b','west','NO COUNTRY|FOR OLD MEN'],
  12: ['e9e4d4','1c1e1d','777263','book','D E K A L O G'],
  13: ['100818','fff1cb','ff2841','script','Anora'],
  14: ['e7d5ad','2d353b','b33a20','heavy','WALL·E'],
  15: ['efede7','252422','ad8a46','narrow','A N D R E I|R U B L E V'],
  16: ['151c21','f3e7cb','97aba9','book','Au revoir|les enfants'],
  17: ['ed771f','201713','c62e17','heavy','ANATOMY OF|A MURDER'],
  18: ['291c1b','efded3','ab6252','book','S A L Ò'],
  19: ['879299','25131c','7e2028','roman','THE THIN|RED LINE'],
  20: ['f1e5d5','242024','b91e29','heavy','SHORT CUTS'],
  22: ['212025','f7f3eb','9b9b9c','heavy','I K I R U'],
  24: ['080c15','e9e6da','8eaabf','narrow','FOR ALL|MANKIND'],
  25: ['100e0e','f1e8da','ac9480','book','THE HUMAN|CONDITION'],
  28: ['f9f3df','212f32','ba4735','roman','D R E A M S'],
  29: ['24160f','f8daa6','d3a040','book','The Double Life|of Véronique'],
  31: ['f3f0e9','131313','736d67','heavy','THE MOTHER|AND THE WHORE'],
  57: ['202328','ecebe7','a9b0b6','roman','Ingmar Bergman’s|Cinema'],
  94: ['bd351a','f7e7c9','171412','heavy','ESSENTIAL|FELLINI'],
  114:['ffe55d','111d44','d93033','play','Pee-wee’s|Big Adventure'],
  120:['f6b810','171311','d36e1c','heavy','NETWORK'],
  121:['f4efdc','195681','be362d','slab','THE RIGHT|STUFF'],
  122:['060f23','9ed8ff','3b78cf','script','Thief'],
  123:['090915','b6dcee','b30d27','heavy','EYES WIDE SHUT']
};
const typefaces = {
  narrow:'600 @px "Arial Narrow", "Roboto Condensed", Arial, sans-serif',
  roman:'@px "Times New Roman", Georgia, serif',
  book:'@px Georgia, "Times New Roman", serif',
  script:'italic bold @px "Brush Script MT", "Snell Roundhand", Georgia, serif',
  west:'bold @px Impact, "Arial Narrow", sans-serif',
  heavy:'900 @px "Arial Black", Arial, sans-serif',
  slab:'900 @px Rockwell, Georgia, serif',
  play:'italic 900 @px "Trebuchet MS", Arial, sans-serif',
  mono:'bold @px "Courier New", monospace'
};
const pi=Math.PI, tau=pi*2;

export function drawEdition(c,item,face,cover){
  const n=Number(String(item.id).replace(/^case/,''));
  const [paper,ink,spot,font,heading]=editions[n]||['202426','fff7dd','c89255','book',item.title];
  const bg='#'+paper, fg='#'+ink, accent='#'+spot;
  const disc=face==='disc',tray=face==='tray';
  const H=c.canvas.height;
  const lower=[3,6,14,16,17,19,25,28,31,57,94,121,123].includes(n);
  const cy=disc?510:tray?655:lower?487:750;
  let seed=n*743+H;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function saved(fn){c.save();fn();c.restore()}
  function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function path(col,width,...xy){
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    if(width){c.lineWidth=width;c.strokeStyle=col;c.stroke()}
    else{c.closePath();c.fillStyle=col;c.fill()}
  }
  function arc(col,x,y,r,width=0,start=0,end=tau){
    c.beginPath();c.arc(x,y,r,start,end);
    if(width){c.lineWidth=width;c.strokeStyle=col;c.stroke()}
    else{c.fillStyle=col;c.fill()}
  }
  function turn(x,y,a,fn){saved(()=>{c.translate(x,y);c.rotate(a);fn()})}
  function mask(x,y,r,fn){saved(()=>{c.beginPath();c.arc(x,y,r,0,tau);c.clip();fn()})}
  function fade(alpha,fn){saved(()=>{c.globalAlpha*=alpha;fn()})}
  function label(str,x,y,max,pt,col=fg,style=font,align='center'){
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;
    c.font=typefaces[style].replace('@',pt);
    c.fillText(String(str),x,y,max);
  }
  function photo(x,y,w,h,u,v,uw,vh,opacity=1){
    if(!cover?.width||!cover?.height)return;
    // Cover the destination without stretching the subject.
    const cw=cover.width,ch=cover.height;
    const sw=Math.min(uw*cw,vh*ch*w/h),sh=sw*h/w;
    fade(opacity,()=>c.drawImage(cover,(u+uw/2)*cw-sw/2,(v+vh/2)*ch-sh/2,sw,sh,x,y,w,h));
  }
  function rays(x,y,from,to,count,start,end,col,width){
    for(let i=0;i<count;i++)turn(x,y,start+(end-start)*i/count,()=>rect(col,from,-width/2,to-from,width));
  }
  function star(x,y,r,col){
    const pts=[];
    for(let i=0;i<10;i++){
      const a=-pi/2+i*pi/5,d=i%2?r*.41:r;
      pts.push(x+d*Math.cos(a),y+d*Math.sin(a));
    }
    path(col,0,...pts);
  }
  function stars(count,opacity=1){
    for(let i=0;i<count;i++)fade(rand()*opacity,()=>arc(fg,rand()*1024,rand()*H,rand()*2+.5));
  }
  function stamp(x,y,s,col){
    // Angular cut at the foot and the raised right terminal of the C.
    arc(col,x,y,s*.77,s*.46,pi*.45,pi*1.89);
  }
  c.save();c.lineCap='butt';c.lineJoin='round';
  rect(bg,0,0,1024,H);
  switch(n){
    case 1: { // Twin rails receding through the mist
      photo(0,0,1024,H,.085,.517,.914,.482,.65);
      const sky=c.createLinearGradient(0,0,0,H);
      sky.addColorStop(0,bg);sky.addColorStop(.4,bg+'ca');sky.addColorStop(.77,bg+'31');sky.addColorStop(1,bg);
      rect(sky,0,0,1024,H);
      for(let i=1;i<=44;i++){
        const z=(i/44)**2,d=z*423,y=cy-142+z*886;
        rect('#141f1f',512-d,y,d*2,2+16*z);
      }
      for(const dir of [-1,1])path('#bfcac0',0,512,cy-144,512+dir*319,cy+720,512+dir*342,cy+720);
      break;
    }
    case 3: { // A single rose and an eighteenth-century cartouche
      for(const k of [19,29,42]){c.strokeStyle=fg;c.lineWidth=k===29?4:1;c.strokeRect(k,k,1024-2*k,H-2*k)}
      for(const sign of [-1,1])turn(512,cy,sign*.64,()=>{
        path(fg,5,0,-360,0,336);rect(fg,-63,189,126,8);rect(fg,-9,194,18,103);arc(fg,0,311,15);
      });
      arc(bg,512,cy,172);arc(fg,512,cy,161,2);
      for(let i=0;i<15;i++)turn(512,cy,i*2.39,()=>{
        const s=1-i*.047; c.scale(s,s);c.fillStyle=accent;
        c.beginPath();c.ellipse(48,0,89,68,0,0,tau);c.fill();c.strokeStyle=bg;c.lineWidth=4;c.stroke();
      });
      if(disc)for(const s of [-1,1])arc(accent,512+s*264,cy,24);
      break;
    }
    case 6: { // Office windows, ducts and a break in the grid
      turn(525,cy,-.29,()=>{
        for(let x=-780;x<800;x+=51)for(let y=-960;y<900;y+=66){
          if(Math.abs(x)<130&&Math.abs(y)<180)continue;
          rect(rand()>.88?'#f4e9e266':'#bcb6c529',x,y,26,40);
        }
        for(let x of [-373,318])for(const [w,col] of [[38,'#080e19'],[27,'#74808b'],[19,'#2b3844'],[3,'#becbd9']]){
          path(col,w,x,-980,x,-80,x+99,37,x+99,850);
        }
      });
      if(!tray)mask(512,cy,disc?173:287,()=>photo(211,cy-301,602,602,.16,.36,.6,.58));
      break;
    }
    case 7: { // A hard horizon and the headlight of a car
      for(let i=0;i<56;i++){
        const x=rand()*1270-200;rect('#70383029',x,rand()*H,rand()*390,rand()*10);
      }
      arc('#efd7aa',696,cy-54,146);
      path(accent,0,0,cy-26,195,cy-64,417,cy+18,654,cy+7,924,cy-74,1024,cy-86,1024,H,0,H);
      path(fg,0,0,cy+43,520,cy+16,1024,cy-14,1024,H,0,H);
      path('#86634e',0,470,cy+18,1002,H,53,H);path(fg,0,470,cy+20,878,H,121,H);
      for(let i=0;i<7;i++){
        const k=(i/7)**2;rect(bg,470+34*k,cy+21+k*(H-cy),3+8*k,3+k*53);
      }
      for(const x of [737,798])arc('#fce9ba',x,cy+51,8);
      break;
    }
    case 12: { // Ten numbered windows in a concrete elevation
      const cells=[[0,-1],[-1,-1],[1,-1],[0,0],[-1,0],[1,0],[0,1],[1,1],[-1,1],[0,2]];
      const unit=disc?90:tray?265:165;
      cells.forEach(([x,y],i)=>{
        const a=-pi*.5+i*tau/10;
        const l=512+(disc?177*Math.cos(a):unit*x)-unit*.5;
        const t=cy+(disc?177*Math.sin(a):unit*(y-.35))-unit*.5;
        rect(i===5?accent:fg,l,t,unit-5,unit-5);
        label(['I','II','III','IV','V','VI','VII','VIII','IX','X'][i],l+unit/2,t+unit/2,unit*.76,unit*.37,bg);
      });
      break;
    }
    case 13: { // Neon and scattered mirrored tiles
      for(let i=0;i<190;i++){
        const x=rand()*1024,y=rand()*H;
        turn(x,y,rand()*pi,()=>rect(i%3?'#d31a4c48':'#d9cdec47',0,0,rand()*36,rand()*8));
      }
      for(let i=0;i<5;i++){
        const r=117+54*i;
        arc(i%2?'#93385b':'#562040',512,cy,r,2,pi*.79,pi*2.24);
      }
      if(!tray){
        const r=disc?158:294;
        mask(512,cy,r,()=>photo(512-r,cy-r,2*r,2*r,.235,.31,.54,.49));
        arc(accent,512,cy,r,4);
      }
      break;
    }
    case 14: { // Weathered caution stripes, orbital optics
      for(let x=-60;x<1140;x+=113)for(const y of [cy-216,cy+154]){
        path('#39372cb0',0,x,y,x+52,y,x-3,y+62,x-55,y+62);
      }
      rect('#bd8530',0,cy-154,1024,308);
      for(const side of [-1,1])turn(512+side*211,cy,-side*.17,()=>{
        for(const [r,col] of [[179,fg],[165,'#9e9073'],[143,fg],[122,'#6d7879'],[99,'#12212b'],[66,'#213747']])arc(col,0,0,r);
        arc('#edf2eb',-24,-32,18);arc('#a5c7cc',22,40,8);
        rays(0,0,148,157,16,0,tau,fg,4);
      });
      break;
    }
    case 15: { // Gold leaf with a torn charcoal print
      arc(accent,512,cy,disc?178:290);
      for(let i=0;i<75;i++){
        const x=rand()*650+187;rect('#49361d38',x,cy+rand()*410-209,rand()*58,rand()*8);
      }
      if(!tray){
        const r=disc?155:246;
        mask(512,cy,r,()=>photo(512-r,cy-r,2*r,2*r,.262,.082,.405,.25));
      }
      for(const x of [85,932])for(let i=0;i<4;i++)rect(accent,x+i*5,0,1,H);
      break;
    }
    case 16: {
      const half=disc?146:tray?443:294;
      photo(0,cy-half,1024,half*2,.11,.313,.88,.428);
      for(const y of [cy-half-13,cy+half+11])rect(accent,0,y,1024,2);
      for(let x=24;x<1024;x+=54)rect('#0a101c66',x,cy-half,5,half*2);
      break;
    }
    case 17: { // Cut paper, with every joint separated by daylight
      path(accent,0,0,cy+176,1024,cy+119,1024,H,0,H);
      turn(511,cy-.05*H,-.16,()=>{
        if(disc)c.scale(.83,.83);
        path(fg,0,-185,-67,133,-87,241,-49,183,40,-132,64);
        arc(fg,300,-10,61);
        path(fg,0,-211,-64,-399,-221,-445,-154,-385,-85,-413,-44);
        path(fg,0,-190,37,-253,82,-406,118,-403,199,-351,173,-314,187);
        path(fg,0,113,-104,192,-202,293,-214,279,-170,219,-178,175,-91);
        path(fg,0,133,62,184,49,237,150,176,204,194,159);
        path(fg,0,238,161,271,191,262,220,256,204,247,221,239,200,218,199);
      });
      break;
    }
    case 18: { // Restrained type and the tally from the type-only sleeve
      for(let row=0;row<8;row++)for(let column=0;column<7;column++){
        const x=84+column*143,y=55+row*(H-105)/7;
        if(!tray&&Math.abs(y-cy)> (disc?174:298))continue;
        turn(x,y,rand()*.18-.12,()=>{
          const color=(row+column)%6===0?accent:fg;
          for(let j=-2;j<2;j++)path(color,3,j*13,-24+rand()*10,j*13+3,29-rand()*11);
          path(color,4,-44,-18,34,24);
        });
      }
      break;
    }
    case 19: {
      const grad=c.createLinearGradient(0,0,0,H);
      grad.addColorStop(0,'#424a56');grad.addColorStop(.38,'#b0b4b1');grad.addColorStop(.83,'#d2c9b3');
      rect(grad,0,0,1024,H);
      photo(0,cy-253,1024,425,.081,.552,.592,.202,.8);
      const fog=c.createLinearGradient(0,cy-254,0,cy-74);
      fog.addColorStop(0,'#999fa1');fog.addColorStop(1,'#999fa100');
      rect(fog,0,cy-254,1024,181);
      for(let i=0;i<3;i++){
        const ridge=[0,cy+139];
        for(let x=0;x<=1024;x+=8)ridge.push(x,cy+54*i+44*Math.sin(x*.009-i)+rand()*12);
        path(['#4f554b','#353b34','#252f2f'][i],0,...ridge,1024,cy+163,0,cy+163);
      }
      rect(accent,705,0,disc?5:3,H);
      rect(accent,0,cy+160,1024,4);
      break;
    }
    case 20: {
      turn(512,cy,-.075,()=>{
        const s=disc?.52:tray?1.95:1;
        c.scale(s,s);c.fillStyle=accent;c.beginPath();c.moveTo(0,310);
        c.bezierCurveTo(-536,-57,-207,-443,0,-176);
        c.bezierCurveTo(207,-443,536,-57,0,310);c.fill();
        path(bg,12,-338,-337,-72,-9,-111,247);
        path(bg,7,8,-246,-6,-49,51,329);
        path(bg,10,329,-220,138,-124,161,301);
        path(bg,5,-397,-34,-6,-49,447,31);
      });
      for(let i=0;i<4;i++)path('#30242187',1,0,cy+212+i*9,1024,cy+116+i*27);
      break;
    }
    case 22: { // Snow settling on a swing
      stars(760,.8);
      for(let i=0;i<4;i++){
        const a=c.createLinearGradient(0,cy+23+i*46,0,H);
        a.addColorStop(0,'#aaa9ac27');a.addColorStop(1,'#18161c00');
        path(a,0,0,cy+55+41*i,1024,cy+91+32*i,1024,H,0,H);
      }
      const x=disc?220:512,t=disc?cy+58:cy+183;
      const span=disc?83:174;
      for(let side of [-1,1]){
        const sx=x+span*side;
        path(accent,4,sx,-12,sx,t);
        for(let i=0;i<t;i+=21)arc('#f1f1eb',sx,i,4,2);
      }
      path(fg,0,x-span-13,t,x+span+13,t,x+span-17,t+21,x-span+12,t+21);
      rect('#0c0a10',x-span+12,t+21,2*span-29,12);
      break;
    }
    case 24: { // The lunar terminator
      stars(520);
      const y=disc?cy:cy+120;
      for(let i=14;i>0;i--)arc('#8caace0b',512,y+937,991+2*i);
      mask(512,y+937,991,()=>{
        rect('#56616c',0,y-56,1024,789);
        photo(0,y-57,1024,666,.008,.492,.987,.365);
        const tint=c.createLinearGradient(0,y,0,y+420);
        tint.addColorStop(0,'#070f2008');tint.addColorStop(1,'#070911ef');
        rect(tint,0,y-60,1024,856);
      });
      arc(fg,512,y+937,991,3);
      if(!disc){arc(accent,262,cy-107,57);arc(bg,274,cy-112,54)}
      break;
    }
    case 25: {
      // The diagonal carries across all three panels of the trilogy.
      const h=disc?218:tray?H:448;
      saved(()=>{
        c.beginPath();c.moveTo(0,cy-h);c.lineTo(1024,cy-h);c.lineTo(1024,cy-h*.48);c.lineTo(0,cy+h*.77);c.clip();
        photo(0,cy-h,1024,2*h,.1,0,.9,.235);
        rect('#ede7d16e',0,cy-h,1024,2*h);
      });
      path(fg,3,0,cy+h*.77,1024,cy-h*.48);
      for(let j=0;j<3;j++){
        const x=329+j*183;
        rect(accent,x,cy-h-25,2,h+18);
        label(['I','II','III'][j],x,cy-h+56,73,55,bg);
      }
      break;
    }
    case 28: { // Streaks of coloured pencil
      const y=cy+(disc?123:259),r=disc?295:457;
      const colors=['#95302e','#c45536','#d5a139','#dec65b','#7b964f','#27847c','#38487a','#674652'];
      for(let j=0;j<colors.length;j++){
        const band=r*(1-.053*j);
        for(let i=0;i<88;i++){
          const a=pi+rand()*(pi-.12);
          arc(colors[j]+'b5',509+rand()*7,y-3+rand()*7,band+rand()*r*.056,rand()*8+1,a,a+.1+rand()*.6);
        }
      }
      for(let i=0;i<535;i++){
        const x=rand()*1024,a=y-49+rand()*(disc?89:126);
        path(colors[2+Math.floor(rand()*5)]+'91',1+rand()*5,x,a,x+rand()*88,a-4-rand()*14);
      }
      break;
    }
    case 29: {
      const r=disc?173:tray?366:268;
      for(const sign of [-1,1]){
        const x=512+sign*(disc?193:227),y=cy+(disc?26:89)*sign;
        mask(x,y,r,()=>{
          saved(()=>{
            if(sign<0){c.translate(2*x,0);c.scale(-1,1)}
            photo(x-r,y-r,2*r,2*r,.24,.08,.76,.545);
          });
          rect(sign<0?'#76311557':'#9e9f2738',x-r,y-r,2*r,2*r);
          const glint=c.createRadialGradient(x,y,r*.13,x,y,r);
          glint.addColorStop(0,'#54231100');glint.addColorStop(.9,'#2b190691');glint.addColorStop(1,'#fbe6947e');
          rect(glint,x-r,y-r,2*r,2*r);
          arc('#fff5ca77',x,y,r*.9,6,3.66,4.22);
        });
        arc(accent,x,y,r,3);
      }
      break;
    }
    case 31: {
      const h=disc?308:tray?1082:552;
      const crops=[[.16,.34,.172,.398],[.34,.34,.275,.398],[.615,.365,.213,.398]];
      crops.forEach((p,i)=>{
        const x=i*337+11;
        photo(x,cy-h/2,325,h,...p);
        rect(fg,x,cy-h/2,325,5);
        rect(fg,x,cy+h/2,325,5);
      });
      break;
    }
    case 57: {
      const h=disc?352:tray?H:704;
      photo(0,cy-h*.5,1024,h,.1,.067,.89,.6);
      for(const x of [43,961]){
        rect(bg,x-23,0,72,H);
        for(let y=0;y<H;y+=46)rect(accent,x,y,22,19);
      }
      break;
    }
    case 94: {
      const x=disc?147:269,y=cy-25;
      for(let i=0;i<15;i++){
        const start=-.72+i*.078;
        path(i%2?bg:fg,0,x,y,x+1420*Math.cos(start),y+1420*Math.sin(start),
          x+1420*Math.cos(start+.073),y+1420*Math.sin(start+.073));
      }
      path(accent,0,x-33,y-43,x+289,y-207,x+282,y+131,x-33,y+38);
      path(fg,0,x+8,y-22,x+249,y-154,x+249,y+84,x+8,y+22);
      path(accent,0,x+16,y+23,x+68,y+28,x+102,y+161,x+56,y+155);
      for(let i=0;i<4;i++)star(640+i*107,cy-88-i*9,23+i*4,accent);
      break;
    }
    case 114: {
      rays(512,cy,0,990,45,0,tau,'#faac2375',23);
      turn(512,cy,-.17,()=>{
        if(disc)c.scale(.69,.69);
        for(const x of [-258,258]){
          arc('#fff7d7',x,67,166);arc(fg,x,67,160,14);arc(accent,x,67,145,6);
          rays(x,67,5,139,26,0,tau,'#485068',2);arc(fg,x,67,14);
        }
        c.lineJoin='round';
        path(accent,18,-258,67,-108,-121,-36,67,-258,67,148,-138,-108,-121);
        path(accent,18,-36,67,180,-108,258,67,145,-185,235,-225);
        path(fg,20,209,-214,251,-235);
        path(fg,19,-165,-130,-65,-130);
        arc(fg,-36,67,31,7);path(fg,9,-99,109,21,31);
        star(17,-40,37,accent);
      });
      break;
    }
    case 120: {
      // A test card whose lines converge in a cracked picture tube.
      const h=disc?330:tray?1004:592;
      const t=cy-h/2;
      rect(fg,0,t,1024,h);
      const bars=['#e2d8c5','#e1c34a','#63a8ac','#44725b','#98556b','#b04932','#182c51'];
      for(let i=0;i<7;i++)rect(bars[i],77+124*i,t+23,124,h-46);
      for(let y=t+22;y<t+h-22;y+=7)rect('#14100e62',72,y,875,3);
      for(let i=0;i<18;i++)turn(587,cy-24,rand()*tau,()=>{
        path(fg,3+rand()*6,0,0,33+rand()*67,22,98+rand()*112,-14,199+rand()*184,18);
      });
      for(const x of [34,990])for(let j=0;j<9;j++)rect(bg,x-12,t+(j+1)*h/10,24,4);
      break;
    }
    case 121: {
      const t=cy-(disc?143:243);
      for(let i=0;i<4;i++)path(i%2?fg:accent,0,0,t+80*i,1024,t-170+80*i,1024,t-154+80*i,0,t+14+80*i);
      const h=disc?216:tray?951:386;
      photo(0,cy+99-h/2,1024,h,.052,.522,.896,.375);
      rect(fg,0,cy+99+h/2,1024,6);
      for(let j=0;j<7;j++)star(239+j*91,t-(disc?2:20),22,j===3?accent:fg);
      break;
    }
    case 122: {
      for(let i=0;i<34;i++){
        const x=rand()*1024;
        rect('#437bbe23',x,rand()*H,rand()*18,rand()*740);
      }
      for(const [x,y] of [[277,cy-111],[854,cy+94]]){
        const g=c.createRadialGradient(x,y,0,x,y,196);
        g.addColorStop(0,'#fffbdb');g.addColorStop(.15,'#f7934bc8');g.addColorStop(1,'#d0301800');
        rect(g,x-196,y-196,392,392);
        for(let i=0;i<135;i++)turn(x,y,rand()*pi*1.78,()=>{
          rect(rand()>.5?'#e6ecf7aa':'#ffa049bf',rand()*215,0,rand()*90,rand()*4);
        });
      }
      break;
    }
    case 123: {
      const t=disc?145:tray?402:263;
      for(let i=0;i<8;i++)rect(i%2?'#7a1422':'#991326',i*128,cy-t-24,128,t*2+48);
      // The two masks on the retail jacket, without its overprinted type.
      photo(0,cy-t,1024,t*2,.126,.126,.761,.504);
      for(const y of [cy-t-24,cy+t+21])rect('#ceac69',0,y,1024,3);
      break;
    }
  }
  // Display type is kept in the outer two arcs on the label. The tray reads
  // above and below the well even with the disc still on the spindle.
  const print=n===7?bg:fg;
  const spine=item.criterionSpine;
  const issue=spine?String(spine):item.films?.length?item.films.length+' FILMS':'';
  const year=String(item.year||'');
  const format=item.format==='4K'?'4K UHD':'BLU-RAY';
  const title=item.title||heading.replace('|',' ');
  const base=n===17?accent:n===19?'#d2c9b3':bg;
  function wash(col,top,start,end){
    const g=c.createLinearGradient(0,top?0:H,0,top?end:H-end);
    g.addColorStop(0,col);g.addColorStop(start/end,col+'fa');g.addColorStop(1,col+'00');
    rect(g,0,top?0:H-end,1024,end);
  }
  if(tray){
    wash(bg,true,111,300);wash(n===7?fg:base,false,115,310);
    const left=81;
    stamp(left,73,35,fg);
    label(title,145,76,781,52,fg,font,'left');
    rect(fg,52,139,920,2);
    label(issue,64,H-75,229,43,print,'mono','left');
    label(year,512,H-74,349,34,print,'mono');
    label(format,954,H-75,231,33,print,'heavy','right');
    rect(print,52,H-141,920,2);
  }else{
    const y=disc?(lower?745:226):(lower?1035:238);
    if([3,6,13,17,19,22,25,28,57,94,114,121,122].includes(n)){
      wash(base,!lower,disc?233:270,disc?366:439);
    }
    // A different masthead for each release, sharing only the cap-height grid.
    const two=(first,second,size,step,width=disc?637:876,style=font,col=fg)=>{
      label(first,512,y-step/2,width,size,col,style);
      label(second,512,y+step/2,width,size,col,style);
    };
    switch(n){
      case 1:
        label(heading,512,y,disc?672:847,disc?110:158);
        rect(accent,disc?365:330,y+89,disc?294:364,2);
        break;
      case 3:
        two('BARRY','LYNDON',disc?102:169,disc?77:132);
        break;
      case 6:
      case 13:
      case 122:
        turn(510,y,n===6?-.09:-.126,()=>{
          const text=n===13?'Anora':heading,pt=disc?174:245,w=disc?584:829;
          const neon=n===13?'#fe1724':accent;
          c.shadowColor=neon;c.shadowBlur=29;
          label(text,0,0,w,pt,neon);
          c.shadowBlur=15;label(text,0,0,w,pt,neon);
          c.shadowBlur=0;
          c.strokeStyle=n===122?'#274c99':'#4d0c28';c.lineWidth=7;
          c.strokeText(text,0,0,w);c.lineWidth=3;c.strokeStyle=fg;c.strokeText(text,0,0,w);
        });
        break;
      case 7:
        two('NO COUNTRY','FOR OLD MEN',disc?109:164,disc?93:141);
        break;
      case 12:
        label(heading,512,y,disc?667:835,disc?79:106);
        break;
      case 14:{
        const dx=disc?217:303;
        label('WALL',512-dx*1.5,y,dx*2.05,dx*.61,fg,font,'left');
        arc(fg,512+dx*.663,y,dx*.051);
        arc(accent,512+dx*1.095,y,dx*.353);
        label('E',512+dx*1.095,y+3,dx*.54,dx*.56,'#fff9e9');
        break;
      }
      case 15:
        two('A N D R E I','R U B L E V',disc?66:95,disc?78:105);
        rect(accent,189,y+1,646,2);
        break;
      case 16:
        two('Au revoir','les enfants',disc?95:141,disc?82:126);
        break;
      case 17:
        turn(512,y,-.047,()=>{
          label('ANATOMY OF',23,disc?-37:-59,disc?566:807,disc?75:105);
          label('A MURDER',-19,disc?39:54,disc?622:879,disc?100:148);
        });
        break;
      case 18:
        label('S A L Ò',512,y-14,disc?612:795,disc?98:148);
        label('OR THE 120 DAYS OF SODOM',512,y+80,disc?627:801,disc?27:34,fg,'mono');
        break;
      case 19:{
        const x=disc?521:691;
        label('THE THIN',x,y-49,disc?379:618,disc?77:108,fg,font,'right');
        rect(accent,x+18,y-127,4,265);
        label('RED LINE',x+36,y+51,disc?274:242,disc?67:91,accent,font,'left');
        break;
      }
      case 20:
        turn(512,y,-.078,()=>{
          label('SHORT',disc?-31:-118,-34,disc?539:619,disc?108:155);
          label('CUTS',disc?63:154,disc?62:92,disc?432:568,disc?115:174,accent);
        });
        break;
      case 22:
        label(heading,512,y,disc?663:836,disc?102:166);
        break;
      case 24:
        two('FOR ALL','MANKIND',disc?108:173,disc?90:143);
        break;
      case 25:
        two('THE HUMAN','CONDITION',disc?86:119,disc?76:107);
        break;
      case 28:
        label(heading,512,y,disc?636:849,disc?96:138);
        rect(accent,401,y+82,222,5);
        break;
      case 29:
        label('The Double Life',512,y-34,disc?560:821,disc?79:105);
        label('of Véronique',512,y+51,disc?676:850,disc?108:142,accent,'script');
        break;
      case 31:
        label('THE MOTHER',disc?523:559,y-43,disc?669:783,disc?76:109);
        label('AND THE WHORE',disc?495:455,y+46,disc?632:825,disc?73:106);
        break;
      case 57:
        label('Ingmar Bergman’s',512,y-56,disc?628:869,disc?62:91);
        label('Cinema',512,y+(disc?36:59),disc?594:820,disc?137:197);
        break;
      case 94:
        turn(514,y,-.073,()=>{
          label('E S S E N T I A L',0,disc?-59:-91,disc?504:761,disc?54:79,accent);
          label('FELLINI',0,29,disc?644:884,disc?152:224);
        });
        break;
      case 114:
        turn(508,y,-.11,()=>{
          for(const [col,off] of [[accent,7],[fg,0]]){
            label('Pee-wee’s',off,off-47,disc?545:752,disc?112:161,col);
            label('Big Adventure',off,off+56,disc?655:894,disc?85:125,col);
          }
        });
        break;
      case 120:
        for(let j=9;j>=0;j--)fade(j===0?1:.21,()=>label('NETWORK',512,y+j*(disc?13:23),
          (disc?675:911)*(1-j*.082),j===0?(disc?134:197):(disc?82:123)));
        break;
      case 121:
        two('THE RIGHT','STUFF',disc?95:148,disc?81:125);
        break;
      case 123:
        label(heading,512,y,disc?614:908,disc?97:143);
        break;
      default:label(item.title,512,y,disc?630:866,94);
    }
    const top=lower;
    const stock=top?bg:n===7?fg:base;
    const stampColor=top?fg:print;
    wash(stock,top,disc?124:133,disc?214:258);
    if(disc){
      const t=top?135:H-133;
      stamp(511,t-7,41,stampColor);
      label(issue,444,t-5,158,37,stampColor,'mono','right');
      label(format,579,t-5,170,30,stampColor,'heavy','left');
    }else{
      const t=top?85:H-84;
      stamp(89,t,40,stampColor);
      label(issue,151,t+1,193,42,stampColor,'mono','left');
      label(year,569,t,323,34,stampColor,'mono');
      label(format,965,t,201,30,stampColor,'heavy','right');
      rect(stampColor,52,t+(top?67:-67),915,2);
    }
  }
  // Sparse, deterministic fibre in the ink. No per-pixel readback or new
  // offscreen canvas, so this also works with a GLTF ImageBitmap on mobile.
  for(let pass=0;pass<2;pass++){
    c.fillStyle=pass?'#fff8e81c':'#17120e1a';
    for(let i=0;i<3400;i++)c.fillRect(rand()*1024,rand()*H,1+rand()*3,1+rand()*1.3);
  }
  c.restore();
}
