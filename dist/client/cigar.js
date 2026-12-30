// Paper Moon. Draw each piece of ephemera in local paper coordinates.
const serif = 'Georgia, "Times New Roman", serif';
const heavy = '"Arial Black", Impact, Arial, sans-serif';
const script = '"Segoe Script", "Snell Roundhand", "Brush Script MT", cursive';
const tau = Math.PI * 2;

export function drawCigar(c, item, face, cover) {
  const H = c.canvas.height;
  const brown = '#402b20', black = '#201f18', pine = '#344833', red = '#ab3720';
  const cream = '#fff1c7', gold = '#ebbc62', navy = '#222f3a';
  let seed = 1241;
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  function at(x, y, deg, fn) {
    c.save(); c.translate(x, y); c.rotate(deg * Math.PI / 180); fn(); c.restore();
  }
  function rect(col, x, y, w, h) {
    c.fillStyle = col; c.fillRect(x, y, w, h);
  }
  function border(col, width, x, y, w, h) {
    c.strokeStyle = col; c.lineWidth = width; c.strokeRect(x, y, w, h);
  }
  function art(col, data, width = 0) {
    const p = new Path2D(data);
    if (width) { c.lineWidth = width; c.strokeStyle = col; c.stroke(p); }
    else { c.fillStyle = col; c.fill(p); }
  }
  function oval(col, x, y, a, b = a, width = 0) {
    c.beginPath(); c.ellipse(x,y,a,b,0,0,tau);
    if (width) { c.strokeStyle = col; c.lineWidth = width; c.stroke(); }
    else { c.fillStyle = col; c.fill(); }
  }
  function ink(col, str, x, y, size, max, font = serif, weight = 'bold') {
    c.fillStyle = col; c.font = weight + ' ' + size + 'px ' + font;
    c.fillText(str, x, y, max);
  }
  function blend(x1, y1, x2, y2, ...colors) {
    const g = c.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((col,i) => g.addColorStop(i/(colors.length-1),col));
    return g;
  }
  function stock(col,x,y,w,h) {
    c.save(); c.shadowColor = '#23100680'; c.shadowOffsetY = 9;
    c.shadowOffsetX = 4; c.shadowBlur = 15; rect(col,x,y,w,h); c.restore();
    border('#4b2d192d',2,x+1,y+1,w-2,h-2);
  }
  function star(x,y,r,col){
    at(x,y,0,()=>{
      c.scale(r,r);
      art(col,'M0 -1Q.11 -.1 .86 0Q.1 .11 0 1Q-.1 .1 -.86 0Q-.11 -.1 0 -1');
    });
  }
  function rosette(x,y,r,col,center) {
    at(x,y,0,()=>{
      for(let n=0;n<32;n++){
        c.rotate(tau/32); oval(col,0,r*.45,r*.17,r*.55,1.8);
      }
      oval(col,0,0,r*.73); oval(center,0,0,r*.65);
      oval(col,0,0,r*.59,r*.59,2);
      star(0,0,r*.54,col);
    });
  }

  // The round O's and wedge-shaped counters carry through at shelf scale.
  function title(col) {
    art(col,'M0 0H31a20 20 0 0 1 0 40H23V52H0Z M41 52L66 0H75L101 52H78L74 42H61L57 52Z M99 0H130a20 20 0 0 1 0 40H122V52H99Z M153 0H191V15H174V19H188V32H174V37H191V52H153Z M195 0H224Q245 0 245 19Q245 30 236 34L250 52H223L217 41V52H195Z');
    art(col,'M0 61L31 87L62 61V118H0Z M187 61L222 86V62H249V118H187Z');
    oval(col,94,90,29); oval(col,155,90,29);
  }
  function ticket(second) {
    const tone = second ? '#b13e24' : black;
    const trim = second ? '#974324' : pine;
    const paper = second ? '#e2ab6b' : '#ddd9a9';
    at(second?393:430,second?797:754,second?19:-9,()=>{
      stock(paper,-225,-105,450,210);
      for(const x of [-225,225]) for(let i=0;i<15;i++)
        oval('#65412b88',x,-99+i*14,3.9);
      border(trim,2,-215,-97,430,194);
      border(trim,1,-207,-90,414,180);
      c.setLineDash([5,5]); art(trim,'M-150 -97V97',2); c.setLineDash([]);
      at(-168,0,-90,()=>ink(trim,'ADMIT ONE',0,0,20,147,heavy));
      at(-190,0,-90,()=>ink(trim,'Nº  1241',0,0,16,137,'monospace'));
      at(-131,-78,0,()=>{c.scale(1.29,1.29); title(tone);});
    });
  }
  function ledger() {
    rect(blend(0,0,970,930,'#d8ac82','#f2d7b2','#dcb491'),0,0,1024,1024);
    for(let y=310;y<1090;y+=57) rect('#81564699',0,y,1024,1.6);
    for(const x of [224,232,853,860,953])rect('#b54f4488',x,372,2,729);
    rect('#edcca6',0,372,1024,98);
    rect(brown,0,370,1024,3); rect(brown,0,467,1024,3);
    ink(brown,'THE   CRITERION   COLLECTION',766,425,19,327,'Arial, sans-serif');
    const rows=['St. Joseph','Road expenses','One bible','Topeka, Kansas','Gasoline','Paid in full'];
    rows.forEach((str,i)=>{
      const y=531+i*57;
      at(727,y,-3+i%2,()=>ink('#4b3f49b0',str,0,0,36,225,script,'italic'));
      ink('#4b3f4999',['—','1.70','5.00','—',' .65','—'][i],906,y,28,80,script,'italic');
    });
    // A fictional engraved rail voucher peeking through the desk clutter.
    at(245,471,-6,()=>{
      stock('#d3c99b',-251,-704,490,1408);
      border(pine,9,-233,-683,454,1366); border(pine,3,-218,-668,424,1336);
      for(let i=0;i<112;i++){
        const y=-666+i*12;
        oval('#36513588',161,y,33,13,1.8); oval('#36513588',-180,y,28,11,1.8);
      }
      rect(pine,104,-650,44,1300);
      at(136,0,90,()=>ink(cream,'M I S S O U R I     •     K A N S A S     •     P A C I F I C',0,0,28,883));
      for(let y=-470;y<520;y+=5) {
        c.beginPath();
        for(let x=-144;x<105;x+=4)c.lineTo(x,y+12*Math.sin(.045*x+y*.008)+3*Math.cos(.161*x-y*.013));
        c.lineWidth=.95;c.strokeStyle='#40583299';c.stroke();
      }
      rosette(119,-327,79,pine,'#c9c494');
      rosette(-12,80,122,'#617051','#d9d5a7');
      rosette(90,456,85,pine,'#d9d5a7');
    });
  }
  function fair() {
    at(794,112,5,()=>{
      stock('#e6bd96',-260,-170,632,393);
      ink(black,'FAIR',-103,30,90,232,heavy,'900');
      ink(black,'FUN',-73,127,105,252,heavy,'900');
    });
    art('#839052','M488 315L682 279L725 233L805 281L934 232L1024 274V366H488Z');
    art('#bb5a35','M746 316Q798 271 828 212Q878 266 933 316V363H746Z');
    art('#ffe7b4','M783 316Q811 268 828 212L813 316V363H783Z M852 316L828 212L891 316V363H852Z');
    art('#af3823','M826 219V172L885 186L832 200V219Z');
    rect('#994327',743,312,196,7);
    oval(cream,604,284,65);oval(red,604,284,60,60,3);
    ink(red,'10¢',604,306,67,94,heavy);
    at(237,268,21,()=>{
      ['Happy','birthday','Addie!'].forEach((s,i)=>ink('#281e18',s,0,i*62-54,53,211,script,'italic bold'));
      art('#281e18','M-91 95Q44 72 123 80',3);
    });
    at(165,560,-8,()=>{
      stock('#ae794d',-10,-209,21,424);
      rect('#f2d09a',-8,-209,11,424);
      oval('#913223',0,217,15,22);oval('#cc6840',-5,220,5,10);
    });
    ticket(false);
  }
  function classifieds() {
    at(722,150,4,()=>{
      stock('#d6bfa1',-463,-350,900,567);
      for(let col=0;col<3;col++){
        const x=-442+286*col;
        rect('#6a4e41',x-7,-240,2,452);
        for(let k=0;k<31;k++){
          const y=-236+k*14;
          if(col===1&&y>18&&y<151)continue;
          for(let i=0;i<10;i++)rect('#564b43aa',x+i*27,y,10+rand()*15,2+rand()*4);
        }
      }
      ink(brown,'BIBLES FOR SALE',-11,57,32,251);
      ink(brown,'Finest Morocco bindings',-11,91,23,236);
      ink(brown,'GOLD LEAF LETTERING',-11,123,18,234);
      oval('#a63227',-8,80,191,90,6); oval('#a6322777',-9,77,199,92,3);
    });
    // Cobalt cut glass bottle, stopper, reflections and die-cut foil label.
    at(320,410,17,()=>{
      const shape='M-99 274L-145 134Q-183 -70 -60 -177V-240H60V-177Q183 -70 145 134L99 274L113 302H-113Z';
      c.save(); c.shadowColor='#33191599';c.shadowBlur=19;c.shadowOffsetX=15;c.shadowOffsetY=13;
      art(blend(-153,0,152,0,'#111439','#20376f','#122145','#213c7d','#0a1236'),shape); c.restore();
      art('#132048',shape,6);
      rect('#d2c6b5',-54,-348,108,153);
      for(let i=-46;i<53;i+=15)rect('#fff2dc77',i,-345,6,147);
      rect('#b2a28e',-54,-249,108,14);
      rect('#112246',-61,-204,122,17);
      art('#95b2dd94','M-126 71Q-136 -80 -47 -160L-72 -114Q-110 -62 -126 71Z M-102 266L-116 177L-82 256Z');
      art('#d1e3ef85','M50 -154Q132 -94 130 -24Q105 -87 50 -154Z');
      const label='M-125 3Q-75 -46 0 -29Q75 -46 125 3V97Q93 127 0 122Q-93 127 -125 97Z';
      art('#e6dec8',label);art('#ae985a',label,5);
      ink(navy,'Evening Star',0,62,48,224,script,'italic bold');
      ink(navy,'P A R F U M',0,99,15,139);
      for(let i=0;i<5;i++)rect('#748baf88',-85,248-i*10,170,3);
    });
    ticket(true);
  }

  function wood() {
    rect(blend(0,0,0,H,'#ad6c3e','#e2aa68','#c08247','#daa566','#a76a3e'),0,0,1024,H);
    for(let i=0;i<1630;i++){
      const y=rand()*H,x=rand()*1200-220;
      c.beginPath();
      for(let j=0;j<20;j++){
        const u=x+j*16;
        c.lineTo(u,y+4*Math.sin(u*.014+y*.03)+2*Math.sin(y*.11-u*.036)+rand()*1.4);
      }
      c.lineWidth=.4+rand()*2;c.strokeStyle=i%4?'#54230a37':'#ffdaa750';c.stroke();
    }
    border('#623117',3,68,68,888,H-136);
    border('#f5cf8f',2,73,73,878,H-146);
    function tape(length){
      rect('#efd7a3',0,0,length,55);
      rect('#892a1d',0,4,length,47);
      border(gold,2,0,9,length,37);
      for(let i=0;i<length;i+=44){
        at(i,27,45,()=>border(gold,1.7,-11,-11,22,22));
        oval(gold,i,27,4);
      }
      const mid=length/2;
      rect(gold,mid-195,1,390,52);
      ink(red,'P A P E R   M O O N',mid,40,36,322,heavy,'900');
      for(const x of [mid-195,mid+195])rosette(x,27,26,brown,gold);
    }
    tape(1024);at(1024,H,180,()=>tape(1024));
    at(1024,0,90,()=>tape(H));at(0,H,-90,()=>tape(H));
  }

  // Seated figure in the cut-paper language of an old fairground backdrop.
  function addie(){
    // Stockings and two-tone lace-up boots.
    art('#574b3f','M293 395L359 408L352 499L314 500Z M395 387L441 401L443 509L399 506Z');
    art('#d1bca0','M313 409L328 413L334 482L326 483Z M403 410L415 412V493H405Z');
    art('#261f1c','M310 480H357L365 527Q364 545 337 544L260 540Q243 526 269 512L306 501Z M396 488H446L454 538Q446 553 422 554H354Q333 543 349 531L389 511Z');
    art('#e2d5ba','M268 525L307 511L322 529H264Z M356 539L391 521L405 541H350Z');
    // Loose jacket and breeches.
    art('#2a2826','M332 223L375 174L461 204L505 347L521 391L490 421L451 413L446 448L382 445L372 400L350 438L287 424L266 338Z');
    art('#7d6b55','M288 320L394 283L429 350L477 361L467 404L451 411L436 427L391 422L375 373L352 415L299 402L278 354Z');
    art('#cbbb99','M288 326L367 298L366 313L297 342Z M380 358L423 377L417 394Z');
    art('#ab9472','M339 228L380 191L461 212L496 346L395 328Z');
    art('#ede1c4','M368 211L404 230L456 197L438 275Z');
    art('#483c34','M393 241L411 232L429 249L414 258L443 310L432 324L399 268Z');
    art('#605447','M447 234Q483 249 471 284L431 350L329 341L334 309L411 307Z');
    art('#c9b28c','M434 258L412 309L338 312L336 325L420 316Z');
    art('#cda782','M335 315Q289 296 272 314L252 342L270 359L279 337L330 346Z');
    art('#241e19','M371 122L399 125L435 171L442 212L400 230L357 200Z');
    // Use the jacket portrait only inside its profile so the collar meets the coat.
    if(cover && cover.width){
      c.save();
      c.clip(new Path2D('M316 125L332 94L395 68L460 87L461 205L405 226L357 204L337 181L324 170L331 154L337 136Z'));
      c.drawImage(cover,.725*cover.width,.259*cover.height,.252*cover.width,.205*cover.height,312,69,152,161);
      c.restore();
    } else {
      art('#d5b58e','M341 126H407V197L358 205L339 180L322 170Z');
      oval(black,349,150,5);
    }
    art('#332f2a','M303 126Q353 63 427 71L458 100L443 134L328 137Z');
    art('#a99175','M309 121Q379 70 413 78L442 100L422 103L379 100Z');
    art('#dfc18d','M317 122L390 94L353 117Z');
    art('#e1d2ad','M319 134L447 119',4);
  }
  function photo(){
    stock('#f5e5c6',-24,-26,828,683);
    rect(blend(0,0,0,584,'#1e2530','#314050','#68727a'),0,0,780,584);
    for(let i=0;i<93;i++){
      const x=rand()*759+10,y=rand()*380+20;
      if(i%6) oval('#e4dfc4',x,y,rand()*2+.6);
      else star(x,y,6+rand()*12,'#f2e9cf');
    }
    for(let j=0;j<3;j++)for(let i=0;i<12;i++){
      // The last row of clouds must stay within the souvenir photo.
      const x=rand()*780,y=493+j*34+rand()*Math.min(39,90-j*34);
      oval(['#8f958f','#b7b6a8','#d1cbb7'][j],x,y,Math.min(x,780-x,rand()*170+37),Math.min(584-y,45+rand()*11));
    }
    const moon='M110 271Q238 444 424 390Q539 358 565 304Q527 287 554 260L541 251L552 240L517 235Q566 199 554 175Q548 90 455 29Q725 97 690 320Q651 508 435 502Q204 509 110 271Z';
    art(blend(410,68,648,502,'#fff4ce','#fff9db','#e4d0a1','#e2c499'),moon);
    art('#fceaba',moon,6);
    art('#9d7f58','M678 245Q703 421 514 478Q656 419 678 245Z M571 254Q602 274 621 250Q616 289 571 254Z');
    art('#473a2e','M563 193Q578 175 609 181Q591 209 563 193Z M566 174Q591 151 617 173Q587 163 566 174Z M549 253Q577 260 606 242Q577 269 549 253Z');
    oval(cream,577,190,4);
    addie();
    border('#463f34',2,0,0,780,584);
    ink(brown,'S O U V E N I R    O F    T H E    F A I R',390,628,23,600);
    star(66,619,13,brown); star(714,619,13,brown);
  }
  function insert(){
    // Torn ledger and a ticket stub under the white edge of the snapshot.
    at(490,757,7,()=>{
      stock('#e6c595',-343,-458,686,916);
      for(let i=0;i<24;i++) rect('#88665398',-325,-371+34*i,650,1.5);
      ink('#433428','Moses Pray',-102,398,54,362,script,'italic');
      ink(red,'P A I D',204,398,38,135,heavy);border(red,4,118,345,164,70);
    });
    at(611,949,-11,()=>{
      stock('#d5b66d',-257,-106,514,212);
      border(brown,4,-245,-94,490,188);ink(brown,'TWO FOR THE PRICE OF ONE',0,61,22,455);
    });
    at(104,380,-3.5,photo);
    at(512,192,0,()=>{
      const plaque='M-400 -49Q-331 -36 -295 -79Q0 -124 295 -79Q331 -36 400 -49L365 0L400 58Q342 44 299 84Q0 112 -299 84Q-342 44 -400 58L-365 0Z';
      art('#612619',plaque);art('#522918',plaque,12);art(gold,plaque,5);
      ink(gold,'P A P E R   M O O N',0,-43,28,402);
      ink('#2c160f','C I G A R S',0,61,106,558);
      ink(cream,'C I G A R S',0,55,106,558);
      for(const x of [-320,320])rosette(x,5,39,gold,brown);
    });
  }
  c.save();
  c.textAlign='center'; c.textBaseline='alphabetic';
  if(face==='disc' || face==='second'){
    ledger();
    if(face==='disc')fair(); else classifieds();
  }else{
    wood();
    if(face==='insert')insert();
  }
  // Fine paper tooth and a few heavier flecks of lost ink.
  for(const col of ['#211b1450','#fff2ce54']){
    c.fillStyle=col;
    for(let i=0;i<4700;i++) c.fillRect(rand()*1024,rand()*H,1+rand()*3,.4+rand()*1.9);
  }
  c.restore();
}
