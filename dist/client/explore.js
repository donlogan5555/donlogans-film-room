import {createStride} from './stride.js?v=03340582a8a3';
import {directions} from './walkgrid.js?v=03340582a8a3';
import {createStairwell} from './stairwell.js?v=03340582a8a3';
import {createStreet} from './streetwalk.js?v=03340582a8a3';
import {doorway,passage} from './doors.js?v=03340582a8a3';
import {createProjection} from './show.js?v=03340582a8a3';
import {seatAudience} from './audience.js?v=03340582a8a3';
import {warmProjector} from './wall.js?v=03340582a8a3';

const pi=Math.PI, distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=t=>Math.min(1,Math.max(0,t)),ease=t=>clamp(t)**2*(3-2*clamp(t));
const turn=(from,to,t)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*t;
const offset=(d,l)=>({x:d.x+l*Math.sin(d.yaw),z:d.z+l*Math.cos(d.yaw)});
const flat=()=>0;
export function createTrip({T,scene,eye,viewer,el,canvas,stepOutside,clear,top,flash,redraw,prepare,halt,faceBar,releaseLook}){
 const p=eye.position,nav=el('excursion'),fade=el('doorFade'),heading=document.querySelector('#identity h1');
 const far=eye.far,tip=el('target'),areaList=[],loads=new Map();
 let zone=0,area,journey=null,transition=null,chair=null,glide=null,shown,snacks=false,show,street,lobby,aud;
 const cinemaName='Dink Donk Cinemas',homeName='DonLogan’s Film Room';
 const clubName='Dink Donk Chess Club',inScreen=()=>zone>=7&&zone<=9;
 let club,boards,field,football,position;
 const fieldName='Dink Donk FC';
 const snack={label:'Free popcorn + drink',snack:true};
 const screen={label:'Choose a film',screen:true};
 function decorate(a,door,title,to,exit,label,style){
   const d=doorway(T,a.group||a.scene,door,title,style);
   a.doors.push(Object.assign(d,{to,exit,label,door:true}));return d;
 }
 function add(id,obj,eyeHeight,bounds){
   const a=areaList[id]=Object.assign({...obj,portals:obj.doors},{eyeHeight:obj.eyeHeight||eyeHeight,height:obj.height||flat,bounds,doors:[],stride:createStride(obj)});
   return a;
 }
 area=add(0,{scene,clear,top},1.78,[-9,-6.5,9,10,.22]);
 decorate(area,{x:-5.86,z:9.39,y:0,yaw:pi},'STAIRS',1,0,'Open the stairwell');
 function load(id){
   if(id>=7&&id<=9)id=7;
   if(areaList[id])return Promise.resolve(areaList[id]);
   if(loads.has(id))return loads.get(id);
   const promise=build(id).catch(e=>{loads.delete(id);throw e});
   loads.set(id,promise);return promise;
 }
 async function build(id){
   if(id===1){
     const a=add(1,createStairwell(T),1.78,[-3.1,-5.5,3.1,5.5,.16]);
     decorate(a,a.top,'FILM ROOM',0,0,'Return to the film room',{trim:false});
     decorate(a,a.bottom,'STREET',2,0,'Open the street door',{trim:false});
   }else if(id===2){
     const city=stepOutside.city;
     if(!city)throw Error('Window unavailable');
     await stepOutside.ensure?.();
     for(let i=0;i<140&&!stepOutside.ready();i++)await new Promise(r=>setTimeout(r,100));
     if(!stepOutside.ready())throw Error('Street still loading');
     street=add(id,{scene:city,...createStreet(T,city)},1.43,[-20,-23,16,0,.23]);
     decorate(street,street.door,'APARTMENTS',1,1,'Enter the apartments',{street:true,trim:false});
     decorate(street,{...street.cinema,x:-3.48,z:-19.27,width:2.23,height:2.2},'CINEMA',3,0,'Enter Dink Donk Cinemas',{red:true,trim:false});
     decorate(street,street.chess,'CHESS CLUB',10,0,'Enter the chess club',{street:true,trim:false});
     decorate(street,street.pitch,fieldName,11,0,'Enter Dink Donk FC',{street:true,trim:false});
   }else if(id===11){
     const [{createPitch},{createSoccer}]=await Promise.all([import('./soccer-pitch.js?v=03340582a8a3'),import('./soccer.js?v=03340582a8a3')]);
     field=add(11,createPitch(T,redraw),1.55,[-12.3,-14.5,-9.5,14.5,.16]);
     decorate(field,field.portals[0],'STREET',2,3,'Return to Cinema Row',{street:true});
     football=createSoccer({T,scene:field.scene,updateScore:field.updateScore,eye,viewer,canvas,flash,halt,releaseLook,changed:buttons});
   }else if(id===10){
     const [{createChessRoom},{createClub}]=await Promise.all([import('./chess-room.js?v=03340582a8a3'),import('./chess.js?v=03340582a8a3')]);
     club=add(10,createChessRoom(T,redraw,clubName),1.7,[-5,-6,5,6,.15]);
     decorate(club,club.portals[0],'STREET',2,2,'Return to Cinema Row',{street:true});
     boards=createClub({name:clubName,update:(i,fen,status)=>{club.updateTable(i,fen,status);redraw()}});
   }else if(id===3){
     const {createLobby}=await import('./lobby.js?v=03340582a8a3');
     lobby=add(3,await createLobby(T,redraw),1.06,[0,0,14,10,.125]);
     decorate(lobby,lobby.entry,'STREET',2,1,'Go outside',{trim:false,street:true});
     lobby.portals.forEach((d,i)=>decorate(lobby,d,'SCREEN 0'+(i+1),4+i,0,'Enter Screen '+(i+1),{trim:false,red:true}));
   }else if(id<=6){
     const a=add(id,passage(T,id-3),1.67,[-2,-4,2,4,.18]);
     decorate(a,a.entry,'LOBBY',3,id-3,'Return to the lobby',{red:true});
     decorate(a,a.door,'SCREEN 0'+(id-3),id+3,0,'Enter auditorium '+(id-3),{red:true});
   }else{
     if(!aud){
       const {createAuditorium}=await import('./auditorium.js?v=03340582a8a3');
       const data=await createAuditorium(T);
       aud=add(7,data,1.78,[-10,-2,11,20,.115]);
       if(typeof HTMLCanvasElement!=='undefined'){
         seatAudience(T,aud).then(draw=>{aud.drawAudience=draw;redraw()})
           .catch(e=>console.warn('Unable to load the audience',e));
       }
       decorate(aud,aud.door,'EXIT',4,1,'Return to the passage',{red:true});
       areaList[8]=areaList[9]=aud;
       show=createProjection({T,eye,canvas,aud,redraw,flash,chooseSeat:takeSeat,refresh:buttons});
     }
   }
   return areaList[id];
 }
 function preload(n){load(n).catch(e=>console.warn('Can retry at the door',e))}
 function menu(name,fn,accent=false){
   const btn=document.createElement('button');btn.type='button';btn.textContent=name;
   if(accent)btn.className='lead';btn.onclick=fn;nav.append(btn);
 }
 function buttons(){
   nav.replaceChildren();
   if(transition)return;
   if(journey){menu('Stop walking',cancel);return}
   const go=(name,i,lead=false)=>menu(name,()=>use(area.doors[i]),lead);
   if(zone===0){menu('Cinema ↗',()=>{faceBar();use(area.doors[0])});return}
   if(zone===1){
     go('Street ↓',1,true);go('Film room ↑',0);
   }else if(zone===2){
     go('Walk to cinema',1,true);go('Chess club',2);go('3v3 Soccer',3);go('Apartments',0);
   }else if(zone===11){
     if(football.playing)return;
     menu('Join red',()=>football.join('red',position),true);
     menu('Join blue',()=>football.join('blue',position));
     menu(position==='keeper'?'Role · Keeper':position==='outfield'?'Role · Outfield':'Role · Any',()=>{
       position=position==='keeper'?'outfield':position==='outfield'?undefined:'keeper';buttons();
     });
     menu('Controls',football.openControls);menu('Invite',football.invite);go('Street',0);
   }else if(zone===10){
     club.tables.forEach((t,i)=>menu('Table '+(i+1),()=>use(tableAction(i)),i===0));
     go('Street',0);
   }else if(zone===3){
     menu(snacks?'Refill':'Free snacks',()=>use(snack),true);
     for(let i=1;i<=3;i++)go('Screen '+i,i);
     go('Outside',0);
   }else if(zone<=6){
     go('Screen '+(zone-3),1,true);go('Lobby',0);
   }else{
     menu('Choose film',program,true);menu(chair?'Stand up':'Seats',seat);
     if(show?.selected()){
       menu(show.playLabel(),()=>playback('KeyK'));
       menu(show.muted()?'Unmute':'Mute',()=>playback('KeyM'),show.muted());
       if(show.local())menu('Audio',show.soundSettings);
       if(show.trailer())menu('Next trailer',show.skip);
     }
     go('Exit',0);
   }
   if(snacks&&zone>=3){
     const b=document.createElement('span');b.className='combo';b.title='Popcorn and a drink';b.textContent='🍿 🥤';nav.append(b);
   }
 }
 function status(){
   tip.hidden=true;shown=null;
   const body=document.body;
   if(zone){body.dataset.away=String(zone);el('tips').hidden=true}
   else delete body.dataset.away;
   boards?.active(zone===10);
   football?.active(zone===11);
   heading.textContent=zone===11?fieldName:zone===10?clubName:[homeName,'The stairwell','Cinema Row',cinemaName][zone]||'Screen 0'+(zone>6?zone-6:zone-3);
   eye.far=zone===2||zone===11?180:far;eye.updateProjectionMatrix();
   stepOutside.setActive?.(zone===0||zone===2);
   if(street){
     street.group.visible=zone===2;
     const glass=street.scene.getObjectByName('Window droplets');if(glass)glass.visible=zone!==2;
   }
   buttons();redraw();
 }
 function home(){
   if(!zone&&!journey&&!transition)return;
   halt();transition?.door.open(0);transition?.entry?.open(0);fade.hidden=true;transition=journey=chair=glide=null;
   if(inScreen()){show.leave();setZoom(1)}
   zone=0;area=areaList[0];area.stride.reset();snacks=false;snack.label='Free popcorn + drink';status();
 }
 function look(yaw,pitch,t=1){
   viewer.yaw=turn(viewer.yaw,yaw,t);viewer.pitch+=(pitch-viewer.pitch)*t;redraw();
 }
 function ground(){p.y=area.height(p.x,p.z)+area.eyeHeight}
 function spawn(tr){
   const {door:d}=tr;d.open(0);
   if(inScreen())show.leave();
   if(d.to<3){snacks=false;snack.label='Free popcorn + drink'}
   zone=d.to;area=areaList[zone];area.stride.reset();
   const entry=area.doors[d.exit],q=offset(entry,zone===3?1.05:1.36);
   tr.entry=entry;tr.dest=q;entry.open(1);
   p.x=q.x;p.z=q.z;ground();tr.to=p.clone();
   const pitch=zone===11?.075:zone===10?-.10:[-.08,d.exit?.13:-.34,.005,-.10][zone]??(zone>6?-.035:-.095);
   let yaw=entry.yaw+pi;
   if(inScreen()){
     yaw=-.27;aud.doors[0].to=zone-3;aud.setRoom(zone-6);show.enter(zone-6);
   }
   if(zone===3&&d.exit===0)yaw=.28;
   if(zone===2&&d.exit===0)yaw=.13;
   if(zone===0)yaw=-.41;
   look(yaw,pitch);
   tr.angle=yaw;tr.pitch=pitch;
   if(zone===1)preload(2);
   if(zone===2)preload(3);
   if(zone===3)preload(7);
   if(zone>=4&&zone<=6&&d.to>3&&d.exit===0)warmProjector();
   status();
 }
 function animateDoor(dt){
   const tr=transition,d=tr.door;
   tr.t+=dt;
   let t=tr.t,shade=0;
   if(!tr.entry){
     const open=ease(t/.54);d.open(open);
     look(d.yaw,-.047,1-Math.exp(-dt*10));
     const q=offset(d,.17),v=ease((t-.26)/.56);
     p.x=tr.from.x+(q.x-tr.from.x)*v;p.z=tr.from.z+(q.z-tr.from.z)*v;
     p.y=tr.from.y+(d.y+area.eyeHeight-tr.from.y)*v;
     shade=ease((t-.5)/.26);
     if(t>.77&&tr.ready){spawn(tr);tr.t=0;shade=1}
     else if(t>1.05&&!tr.ready)fade.textContent='Opening '+d.title.toLowerCase()+'…';
   }else{
     const u=ease(t/.53),at=offset(tr.entry,.19);
     p.x=at.x+(tr.to.x-at.x)*u;p.z=at.z+(tr.to.z-at.z)*u;p.y=tr.to.y;
     tr.entry.open(1-ease((t-.16)/.38));shade=1-ease(t/.4);
     if(t>=.55){
       tr.entry.open(0);transition=null;fade.hidden=true;halt();buttons();
       if(zone===10)flash('Choose a table to play, watch, or solve puzzles.');
       if(zone===3&&d.exit===0)flash('Free popcorn and a drink at the counter');
     }
   }
   fade.style.opacity=String(shade);redraw();
 }
 function begin(d){
   const tr=transition={door:d,t:0,from:p.clone()};
   fade.textContent='';fade.hidden=false;fade.style.opacity='0';tip.hidden=true;
   area.stride.reset();halt();buttons();
   load(d.to).then(()=>tr.ready=true).catch(e=>{
     if(transition!==tr)return;
     console.warn(e);p.copy(tr.from);d.open(0);fade.hidden=true;transition=null;
     flash('Couldn’t open this room. Try the door again.');buttons();redraw();
   });
 }
 // Size the physical screen for the chosen seat. Use all four corners since
 // the nearer edge fills more space when sitting to one side of the aisle.
 function seatFraming(s){
   const q=aud.screen.position,{width,height}=aud.screen.geometry.parameters;
   const yaw=Math.atan2(s.x-q.x,s.z-q.z),pitch=Math.atan2(q.y-s.y,Math.hypot(s.x-q.x,s.z-q.z));
   const inverse=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ')).invert();
   let x=0,y=0;
   for(const dx of [-.5,.5])for(const dy of [-.5,.5]){
     const v=q.clone().sub(s);v.x+=dx*width;v.y+=dy*height;
     v.applyQuaternion(inverse);
     x=Math.max(x,Math.abs(v.x/v.z));y=Math.max(y,Math.abs(v.y/v.z));
   }
   return {x,y,yaw,pitch};
 }
 function setZoom(z){
   if(eye.zoom===z)return;
   eye.zoom=z;eye.updateProjectionMatrix();redraw();
 }
 let framing;
 function fitPicture(k=1){
   const lens=Math.tan(eye.fov*pi/360),height=canvas.clientHeight||innerHeight;
   const room=height<480?.43:height<650?.56:.68;
   const target=Math.min(1,lens*eye.aspect*.92/framing.x,lens*room/framing.y);
   setZoom(1+(target-1)*k);
 }
 function stand(){
   if(!chair)return;
   const q=chair.foot||chair.aisle;
   chair=null;glide=null;setZoom(1);p.x=q.x;p.z=q.z;ground();area.stride.reset();buttons();redraw();
 }
 function cancel(){
   if(journey){journey=null;area.stride.reset();buttons();redraw()}
   if(transition)return;
   stand();
 }
 function guide(point,finish,steer=true){
   stand();area.stride.reset();halt();
   // On a bank, step down to the walkway in front of the nearest seat.
   // Navigation beyond that point still uses the normal floor-only grid.
   let start=p;
   if(inScreen()&&area.top(p.x,p.z)!=null){
     const seat=area.seats.reduce((a,b)=>distance(b,p)<distance(a,p)?b:a);
     start=seat.foot;
   }else if(typeof area.top==='function'&&area.top(p.x,p.z)!=null){
     start=area.stride.stepOff(p,point,area.top);
     if(!start){flash('Step down onto the floor first.');return}
   }
   let route=directions(area,start,point);
   if(!route.length){flash('Move closer to an open aisle.');return}
   if(zone===1&&steer&&p.x*point.x<0&&p.z<-2.7&&point.z<-2.7){
     const keys=[...area.waypoints];if(p.x>0)keys.reverse();
     route=[...keys.slice(1,-1),point];
   }
   if(start!==p)route.unshift({...start,fromY:p.y,length:distance(p,start)});
   journey={route,finish,steer};buttons();
 }
 function takeSeat(s){
   if(transition||!inScreen())return;
   if(chair===s)return;
   guide(s.foot||s.aisle,()=>{
     chair=s;framing=seatFraming(s);glide={from:p.clone(),t:0};buttons();
   });
 }
 function getSnack(){
   snacks=true;snack.label='Refill popcorn + drink';buttons();flash('Popcorn and a drink are yours. Enjoy the show!');
 }
 function atCounter(){
   return zone===3&&p.x>5.3&&p.x<11.9&&p.z>=4&&p.z<=6.12;
 }
 function use(action){
   if(transition||football?.playing||football?.joining||!action)return;
   if(action.door){
     if(zone===0)prepare();
     preload(action.to);
     const q=offset(action,zone===3?.97:1.29);
     guide(q,()=>begin(action));
   }else if(action.table){
     const t=club.tables[action.table-1];
     guide(t.stand,()=>atBoard(action.table));
   }else if(action.snack){
     if(atCounter())getSnack();
     else guide(lobby.snack,()=>{look(0,-.14);getSnack()});
   }else if(action.seat)takeSeat(action.seat);
   else if(action.screen)program();
 }
 function tableAction(i){return {label:'Play or watch · Table '+(i+1),table:i+1}}
 function atBoard(n){
   halt();releaseLook?.();if(document.pointerLockElement)document.exitPointerLock();
   look(0,-.6);tip.hidden=true;boards.open(n);
 }
 // Start on the same pavement used when leaving the building. Wait for the
 // geometry before the first frame, including on shared-room links.
 async function startStreet(){
   try{
     await load(2);
   }catch(error){
     console.warn('Street unavailable at startup',error);
     flash('The street could not load. You can still explore the film room.');
     return;
   }
   if(zone||transition||journey)return;
   prepare();zone=2;area=street;area.stride.reset();
   const spot=offset(street.doors[0],eye.aspect<.9?1.36:1.6);
   p.x=spot.x;p.z=spot.z;ground();look(-.095,.08);
   eye.rotation.set(viewer.pitch,viewer.yaw,0,'YXZ');
   status();
 }
 async function invite(n){
   if(zone||journey||transition)return;
   try{
     await load(10);
     if(zone||journey||transition||document.querySelector('dialog[open]'))return;
     prepare();zone=10;area=club;area.stride.reset();
     const {x,z}=n?club.tables[n-1].stand:offset(club.doors[0],1.36);
     p.x=x;p.z=z;ground();look(0,-.10);status();
     if(n)atBoard(n);else flash('Choose a table to play, watch, or solve puzzles.');
     const link=new URL(location.href);link.searchParams.delete('chess');history.replaceState(history.state,'',link);
   }catch(e){console.warn(e);flash('Could not open the board. Try the club on Cinema Row.')}
 }
 async function soccerInvite(){
   try{
     await load(11);
     if(zone||journey||transition)return;
     prepare();zone=11;area=field;area.stride.reset();
     const q=offset(field.doors[0],1.36);
     p.x=q.x;p.z=q.z;ground();look(-pi/2,.075);
     eye.rotation.set(viewer.pitch,viewer.yaw,0,'YXZ');status();
     const link=new URL(location.href);link.searchParams.delete('soccer');history.replaceState(history.state,'',link);
   }catch(e){console.warn(e);flash('Could not open the pitch. Try the entrance on Cinema Row.');await startStreet()}
 }
 function near(){
   if(football?.playing)return;
   if(transition||journey||chair)return;
   if(atCounter())return snack;
   if(zone===10){
     const i=club.tables.findIndex(t=>distance(t,p)<1.62);
     if(i>=0)return tableAction(i);
   }
   const d=area.doors.find(a=>distance(a,p)<(zone===3?1.4:2.1)&&Math.cos(viewer.yaw-a.yaw)>-.3);
   if(d)return d;
 }
 const v=new T.Vector3(),bounds=new T.Box3();
 function target(ray){
   if(football?.playing)return;
   if(transition||journey)return;
   for(const d of area.doors){
     if(zone===2&&d.to===11&&p.x>-11.95&&p.z+(d.z-p.z)*(p.x+11.95)/(p.x-d.x)>-9.4)continue;
     if(zone===1&&p.x*d.x<0&&p.z<3.1)continue;
     if(zone===3&&d.to>=4&&p.z>=4&&p.x>5.35)continue;
     if(ray.intersectObject(d.target,false).length)return d;
   }
   if(zone===3){
     // From above, only aim at the physical counter. Leave floor taps free.
     const above=atCounter()&&p.y>1.61;
     bounds.min.set(5.22,.04,3.34);
     bounds.max.set(11.62,above?.8:1.61,above?4.614:4.68);
     if((p.z>=4.56||atCounter())&&ray.ray.intersectsBox(bounds))return snack;
   }
   if(zone===10){
     let best=Infinity,choice;
     club.tables.forEach(({x,z},i)=>{
       bounds.min.set(x-1.2,.01,z-.58);bounds.max.set(x+1.2,1.16,z+.58);
       if(ray.ray.intersectBox(bounds,v)&&p.distanceTo(v)<best){best=p.distanceTo(v);choice=tableAction(i)}
     });
     return choice;
   }
   if(inScreen()){
     if(ray.intersectObject(aud.screen,false).length&&!show?.selected())return screen;
     let best=Infinity,picked;
     for(const s of aud.seats){
       bounds.min.set(s.x-.32,s.y-1.05,s.z-.32);bounds.max.set(s.x+.32,s.y+.045,s.z+.3);
       if(ray.ray.intersectBox(bounds,v)&&s!==chair&&p.distanceTo(v)<best){
          best=p.distanceTo(v);picked=s;
       }
     }
     if(picked&&best>.12)return {seat:picked,label:'Sit in '+picked.row+picked.number};
   }
 }
 function activate(ray){
   const action=ray?(target(ray)||near()):shown;
   if(action)use(action);else if(inScreen())seat();
 }
 function click(ray){
   if(football?.playing||football?.joining)return;
   if(transition)return;
   if(journey)cancel();
   if(ray.ray.direction.y>-.03)return;
   // Intersect elevated treads as well as level floors without raycasting a million faces.
   const origin=ray.ray.origin,dir=ray.ray.direction;
   for(let t=.1;t<42;t+=.043){
     const x=origin.x+dir.x*t,z=origin.z+dir.z*t;
     if(origin.y+dir.y*t<=area.height(x,z)){
       if(area.clear(x,z,.225))guide({x,z},null,false);
       return;
     }
   }
 }
 function walk(dt,f,r,sprint,pace){
   if(football?.playing)return;
   if(transition){animateDoor(dt);return}
   if((f||r)&&(chair||journey))cancel();
   if(chair){
     if(glide){
       glide.t+=dt;
       const k=ease(glide.t/.46);
       p.lerpVectors(glide.from,chair,k);
       look(framing.yaw,framing.pitch,k>=1?1:1-Math.exp(-dt*12));
       fitPicture(k);
       if(k>=1)glide=null;
     }else fitPicture();
     return;
   }
   const speed=(zone===3?1.92:zone===2?3.52:2.9)*pace;
   if(journey){
     const {route,finish,steer}=journey;
     const next=route[0],d=distance(p,next);
     // Even a tap from the last few centimeters of a ledge needs time to descend.
     const paceOff=next.stepOff?Math.min(speed*1.2,next.length/.26):speed*1.2;
     const u=Math.min(1,dt*paceOff/Math.max(d,.00001));
     if(steer&&d>.018){
       const slope=(area.height(next.x,next.z)-area.height(p.x,p.z))/d;
       look(Math.atan2(p.x-next.x,p.z-next.z),Math.max(-.445,Math.min(.16,slope*.71-.09)),1-Math.exp(-dt*7.5));
     }
     p.x+=(next.x-p.x)*u;p.z+=(next.z-p.z)*u;ground();
     if(next.length)p.y+=(next.fromY-p.y)*ease(d*(1-u)/next.length);
     redraw();
     if(u===1){
       route.shift();if(!route.length){journey=null;buttons();finish?.()}
     }
   }else{
     const supported=typeof area.top==='function'&&area.top(p.x,p.z)!=null;
     area.stride.step(p,viewer.yaw,f,r,sprint,dt,speed,p.y-area.eyeHeight);
     if(!supported)ground();
   }
 }
 function seat(){if(inScreen()&&!transition)chair?stand():show.seats()}
 function playback(code){if(inScreen()&&!transition)show.toggle(code)}
 function program(){if(inScreen()&&!transition)show.program()}
 // Let the picture take priority while seated, preserving touch and keyboard controls.
 let lastInput=0,dimmed=false;
 function controls(hidden){
   if(hidden===dimmed)return;
   dimmed=hidden;document.body.classList.toggle('watchingFilm',hidden);
 }
 function reveal(event){
   if(dimmed&&event.type==='pointerdown'&&event.target===canvas)event.stopPropagation();
   lastInput=performance.now();controls(false);
 }
 for(const name of ['pointermove','pointerdown','keydown','focusin'])document.addEventListener(name,reveal,true);
 function step(dt){
   const watching=chair&&!glide&&show?.playing()&&!document.querySelector('dialog[open]');
   if(!watching)lastInput=performance.now();
   controls(!!watching&&performance.now()-lastInput>3500);
   if(zone===3){
     const values=lobby.step(performance.now()/1000);
     if(Array.isArray(values))lobby.doors.forEach((d,i)=>{if(d!==transition?.door&&d!==transition?.entry)d.open(values[i]||0)});
     redraw();
   }
   if(zone===10)club.step();
   if(zone===11){football.step(dt);field.step(dt,eye);redraw()}
   area.fadeCrowd?.(eye);
   if(inScreen()){
     show.step(dt);
     if(aud.drawAudience?.(zone-6,performance.now()/1000,chair,show.dim(),show.playing()))redraw();
   }
 }
 buttons();
 return {startStreet,invite,soccerInvite,get playingSoccer(){return !!football?.playing},use,activate,target,near,home,cancel,step,walk,click,seat,playback,program,prompt:a=>shown=a,
   locationInfo:()=>({zone:football?.playing?12:zone,scene:area.scene,height:area.height,eyeHeight:area.eyeHeight,seats:area.seats,top:typeof area.top==='function'?area.top:undefined}),
   get canJump(){return !football?.playing&&!transition&&!chair&&!journey},
   get zone(){return zone},get away(){return zone!==0},get moving(){return !!(transition||journey)},
   get scene(){return area.scene},get doors(){return area.doors}};
}

