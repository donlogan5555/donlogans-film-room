// A copper fondue pot with cheese, a fork, and its little burner.
export function fondue(c,x,y,size){
  c.save();c.translate(x,y);c.scale(size,size);
  c.lineCap='round';c.lineJoin='round';c.shadowBlur=6;c.shadowColor='#ff8c32';
  function line(col,w,...pts){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();
    for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.stroke();
  }
  line('#ffb45b',8,-59,-3,59,-3);
  line('#ffda88',8,-34,47,-25,26,25,26,34,47);
  line('#ffeea4',10,-7,44,0,35,7,44);
  c.fillStyle='#cb422a';c.strokeStyle='#ff9951';c.lineWidth=7;
  c.beginPath();c.moveTo(-47,-11);c.lineTo(-34,24);c.lineTo(34,24);c.lineTo(47,-11);c.closePath();c.fill();c.stroke();
  line('#fff5b4',9,-46,-11,46,-11);
  line('#fff5b4',7,-26,-10,-26,2);
  line('#ffd642',6,4,-12,10,-38);
  line('#fffcdf',6,9,-38,48,-62);
  line('#ffb76b',11,33,-53,51,-63);
  c.save();c.translate(9,-38);c.rotate(.3);c.fillStyle='#ffdf75';c.fillRect(-12,-10,24,20);c.restore();
  line('#fffbea',5,-26,-26,-30,-35,-24,-46,-28,-58);
  c.restore();
}

// Reuse the label at all three scales, from the rooftop sign to the takeaway cans.
export function globe(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  c.fillStyle='#fff';c.beginPath();c.arc(0,0,1.08,0,2*Math.PI);c.fill();
  c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.clip();
  c.fillStyle='#ed1234';c.beginPath();c.moveTo(-1,-.03);c.bezierCurveTo(-.23,-.74,.28,.58,1,-.26);
  c.lineTo(1,-1);c.lineTo(-1,-1);c.fill();
  c.fillStyle='#0055c7';c.beginPath();c.moveTo(-1,.25);c.bezierCurveTo(-.26,-.48,.21,.81,1,.03);
  c.lineTo(1,1);c.lineTo(-1,1);c.fill();c.restore();
}
export function can(c,x,y,w,h){
  c.save();c.translate(x,y);c.scale(w/100,h/180);
  const g=c.createLinearGradient(0,0,100,0);
  for(const [p,v] of [[0,'#657993'],[.12,'#c9d5e7'],[.33,'#fff'],[.62,'#d6e2eb'],[.84,'#9aaaba'],[1,'#f9feff']])g.addColorStop(p,v);
  c.fillStyle=g;c.beginPath();c.moveTo(6,1);c.lineTo(94,1);c.lineTo(100,12);c.lineTo(100,165);
  c.lineTo(93,178);c.lineTo(7,178);c.lineTo(0,165);c.lineTo(0,12);c.closePath();c.fill();
  c.fillStyle='#657482';c.fillRect(5,3,90,3);c.fillRect(6,173,88,5);c.fillStyle='#fff';c.fillRect(6,1,88,2);
  globe(c,50,63,37);
  c.fillStyle='#0b276c';c.textAlign='center';c.textBaseline='middle';
  c.font='italic bold 24px Arial';c.fillText('diet',49,116);c.font='italic 900 24px Arial';c.fillText('PEPSI',49,138,89);
  c.fillStyle='#ed1234';c.fillRect(17,153,66,2);
  c.restore();
}
export function lasagna(c,x,y,w,h){
  c.save();c.translate(x,y);c.scale(w/150,h/100);
  const p=(col,...coords)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath();c.fill()};
  c.fillStyle='#ecf6ff';c.beginPath();c.ellipse(74,75,74,23,0,0,Math.PI*2);c.fill();
  for(let i=0;i<9;i++){
    const t=67-i*6,b=i%2;
    p(b?'#aa2c12':'#ffcb66',19,t,104,t+7,104,t+15,19,t+8);
    p(b?'#7e2010':'#ffa839',104,t+7,133,t-9,133,t,104,t+15);
  }
  p('#ffda6e',19,19,50,3,133,10,104,27);
  for(let i=0;i<25;i++){
    c.fillStyle=['#d94213','#f27b1b','#ffee97','#fcab24','#bb340e'][i%5];
    c.beginPath();c.ellipse(44+(i*21%73)-(i%3)*4,10+(i*7%12),5,3,.1,0,Math.PI*2);c.fill();
  }
  for(let i=0;i<2;i++){
    c.fillStyle=i?'#52ae54':'#187443';c.beginPath();c.ellipse(64+i*15,11,11,5,i?-.52:.52,0,Math.PI*2);c.fill();
  }
  c.restore();
}
