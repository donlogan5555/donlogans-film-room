import {sculptCast} from './sculpt.js?v=3e365d8bac50';
import {makeTreats} from './treats.js?v=3e365d8bac50';

const names=['ComfyCat','ComfyDog','ComfyFerret','pepeSmug','YeeSmug','nathanPEPE',
 'OhNo','ComfyBuddy','KEK','YEE','nathanYee','FeelsBirthdayMan','pepoComfy'];
const pi=Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,k)=>a+(b-a)*k;

// Stable across clients. Leave pairs of seats and whole stretches of
// empty space between groups. Front seats are the least popular.
export function patrons(seats,room){
 let seed=room*92641;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const cast=[];
 let last,side=1,who=-1;
 for(const s of seats){
   const neighbor=last&&last.s.row===s.row&&Math.abs(last.s.x-s.x)<.9;
   const chance=(s.row==='B'?.22:s.row==='I'?.37:.39)+(Math.abs(s.x)<4?.12:0)+[0,.015,-.072,.043][room];
   if(rand()>=chance+(neighbor?.12:0))continue;
   who=(who+1+Math.floor(rand()*(names.length-1)))%names.length;
   const size=.51+rand()*.065;
   const a={s,name:names[who],size,seed:rand()*71,side,prop:rand()<.58?'popcorn':'drink'};
   if(neighbor&&!last.pair){last.pair=1;a.pair=-1;a.talk=last.talk=last.seed}
   cast.push(a);last=a;side*=-1;
 }
 // A late arrival in each room walks down the left stairs into a row.
 const arrival=cast.find(a=>a.s.row==='FGH'[room-1]&&a.s.x>-4.5&&a.s.x<-.5);
 if(arrival)arrival.arrival=true;
 return cast;
}

export async function seatAudience(T,{scene,seats,height},models){
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const cast=models||await sculptCast(T,names),snacks=makeTreats(T);
 const batches=new Map(),group=new T.Group(),pivot=new T.Object3D();
 group.name='Dink Donk regulars';scene.add(group);
 for(const [label,{geometry,material}] of [...cast,...Object.entries(snacks)]){
   const mesh=new T.InstancedMesh(geometry,material,seats.length);
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.frustumCulled=false;
   mesh.name=label;group.add(mesh);batches.set(label,mesh);
   geometry.computeBoundingBox();
 }
 // A broad screen bounce across the fronts and a warm edge along the hoods.
 const key=new T.DirectionalLight(0xffe8d9,1.4),rim=new T.DirectionalLight(0xffbf77,.92);
 key.position.set(-2,4,-7);rim.position.set(4,5,4);group.add(key,rim);
 const occupied=new Set();
 let active,actors=[],clock=0,last=-1;
 function draw(label,x,y,z,yaw,pitch,roll,size){
   const m=batches.get(label);pivot.position.set(x,y,z);
   pivot.rotation.set(pitch,yaw,roll,'YXZ');pivot.scale.setScalar(size);pivot.updateMatrix();
   m.setMatrixAt(m.count++,pivot.matrix);
 }
 function step(n,time,chair,dim,playing){
   if(active!==n){
     active=n;actors=patrons(seats,n);clock=time;last=-1;
     for(const s of seats)s.patron=false;
     for(const a of actors){
       a.s.patron=true;
       const b=batches.get(a.name).geometry.boundingBox;
       a.h=(b.max.y-b.min.y)*a.size/2;
     }
   }
   if(time-last<1/24&&chair===step.chair&&dim===step.dim)return false;
   const changed=last<0||step.chair!==chair||step.dim!==dim;
   last=time;step.chair=chair;step.dim=dim;
   occupied.clear();occupied.add(chair);
   for(const node of scene.children)if(node.userData?.audienceSeat)occupied.add(node.userData.audienceSeat);
   for(const m of batches.values())m.count=0;
   key.intensity=1.4-dim*.84;rim.intensity=.92-dim*.87;
   const age=reduced?10:time-clock;
   // Visitors turn towards each other before the feature, then settle.
   for(const a of actors){
     const {s,seed,h,size,side}=a;
     if(occupied.has(s))continue;
     const t=age+seed,beat=age+(a.talk??seed);
     const smallTalk=(beat%13.9);
     const glance=ease(smallTalk/.7)*ease((3.5-smallTalk)/.68)*(1-.78*dim);
     const lookback=(!reduced&&s.z>=11.5&&((seed|0)%3===0))?ease((6+(seed%5)-age)*.73):0;
     const facing=Math.atan2(.65-s.x,-s.z);
     const bounce=Math.sin(2.6*t),still=reduced?0:1;
     let yaw=facing+(a.pair?-a.pair*1.42*glance:.105*Math.sin(t)) + .055*still*Math.sin(t*.77);
     yaw+=Math.atan2(Math.sin(-.38-yaw),Math.cos(-.38-yaw))*lookback;
     let pitch=-.16+.037*bounce-.19*lookback,roll=.07*Math.sin(t*.85);
     let x=s.x+.014*Math.sin(t),z=s.z-.061,y=s.y-.645+h+.006+.005*bounce;
     let sit=1;
     if(a.arrival&&age<9&&!reduced){
       const walkX=-5.275,walkZ=s.foot.z;
       const down=16.85-walkZ,across=s.x-walkX,total=down+across;
       const path=Math.min(total,age*1.58);
       sit=ease((age-total/1.58)/.55);
       if(sit<1){
         const dx=clamp((path-down+.3)/.6);
         const u=walkX+Math.max(0,path-down),v=16.85-Math.min(path,down);
         const lift=Math.abs(Math.sin(path*4.9))*.145;
         x=mix(u,x,sit);z=mix(v,z,sit);
         y=mix(height(u,v)+h+.007+lift,y,sit)+.18*Math.sin(pi*sit);
         yaw=mix(pi-dx*pi*.5,yaw<0?yaw+2*pi:yaw,sit);
         pitch=mix(-.02,pitch,sit);roll=mix(.13*Math.sin(4.9*path),roll,sit);
       }
     }
     const cycle=t%17,helping=still*ease(cycle/.66)*ease((2.3-cycle)/.73)*(1-.46*dim)*sit;
     // Lean towards the raised cup or tub without adding hands or bodies.
     draw(a.name,x+side*.038*helping,y,z,yaw,pitch+.19*helping,roll-side*.12*helping,size);
     const px=x+side*mix(.267,.13,helping);
     const top=s.y-.557;
     draw(a.prop,px,mix(y-h+.018,top,sit)+.061*helping,z-.105-.124*helping,
       seed,0,side*.25*helping,a.prop==='popcorn'?.9:1);
   }
   for(const m of batches.values())m.instanceMatrix.needsUpdate=true;
   return !reduced||changed;
 }
 return step;
}

