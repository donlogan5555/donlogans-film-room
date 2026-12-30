// Cinema Workshop orthographic stage, in the 3840 by 2160 camera space.
const clamp=x=>Math.min(1,Math.max(0,x));
export const smooth=x=>(x=clamp(x),x*x*(3-2*x));
export const mix=(x,y,k)=>x+(y-x)*k;
export const at=(u,v)=>[1800+120*(u-v),700+60*(u+v)];
export function route(i){
  const cab=i%2===0, n=i>>1, x=[1396,1476,1356][n],u=(x-1800)/240+(x/2+348)/120;
  const lane=cab?6:7.4, bar=[8.2,6.6,9.8,8.2,6.6,9.8][i],screen=[2,1,3,2,1,3][i],door=[0,4.8,8.2,11.2][screen];
  const end=27.3+(door-3.82)*.91;
  const points=[...(cab?[[0,u-.09,10.61],[.42,u,10.4],[1.03,u+.15,9.85],[3.1,9.56,9.73]]:[[0,13.72,9.7],[2.9,10.33,9.7]]),
    [3.74,9.84,9],[4.97,9.84,7.4],...(cab?[[5.85,9.84,6]]:[]),[9.36,4.85,lane],[11,4.85,lane],[11+(lane-5.35)*.83,4.85,5.15],
    [14.94,bar,5.12],[15.25,bar,5.05],[18.65,bar,5.05],[19.25,bar-.2,6.09],
    [22.8,4.85,6.06],[23.69,4.72,4.54],[24.5,3.82,4.47],[27.3,3.82,1.39],[end,door,1.39],
    [end+.92,door,.47],[end+1.6,door,-.36]];
  return {i,start:5.8+i*8,cab,bar,lane,screen,door,points,end};
}
export const routes=Array.from({length:6},(_,i)=>route(i));
export function pose(r,age){
  const p=r.points;let j=1;
  while(j<p.length-1&&age>p[j][0])j++;
  const [t0,u0,v0]=p[j-1],[t1,u1,v1]=p[j],frac=clamp((age-t0)/(t1-t0));
  const k=frac*.86+smooth(frac)*.14;
  const u=mix(u0,u1,k),v=mix(v0,v1,k),[x,y]=at(u,v);
  return {x,y,u,v,move:u0!==u1||v0!==v1,dir:Math.sign(u1-v1-u0+v0)|| (age<11?-1:1)};
}
// Camera operators keep the ride, the transaction, and the threshold in frame.
export const cutStart=1.75,cutEnd=39.5;
export function tracking(t){
  const r=routes[0],age=t-r.start;
  const track=[...Array(11)].map((_,i)=>pose(r,age+(i-5)*.135));
  let x=track.reduce((s,p)=>s+p.x,0)/11,y=track.reduce((s,p)=>s+p.y,0)/11-88;
  const cab=1-smooth((t-5.65)/1.9),ticket=smooth((age-8)/1.4)*(1-smooth((age-10.5)/1.6)),snack=smooth((age-13)/2.1)*(1-smooth((age-18.2)/1.7));
  const approach=smooth((age-28)/3);
  const shift=Math.max(0,5-t),q=Math.min(1,shift/2.85);
  const carX=1360-352*(shift>2.85?shift-1.425:2.85*q*q*q*(1-q/2));
  x=mix(x,carX+109,cab)-94*ticket+100*snack+62*approach;
  y=mix(y,carX/2+1094,cab)-34*ticket-55*snack;
  const w=1264+235*cab-258*snack-119*ticket-56*approach;
  return [Math.max(w/2,Math.min(3840-w/2,x)),Math.min(2160-w*9/32,y),w];
}
