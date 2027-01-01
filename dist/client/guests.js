import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {jumpPeak,jumpSeconds,cushion} from './jump.js?v=09928aa912d0';
import {seats} from './disc.js';

// One private session per page. Only the separate, short colour badge is displayed.
function randomHex(n){
  return Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
}
function session(){
  if(crypto.randomUUID)return crypto.randomUUID();
  const s=randomHex(16);
  return [s.slice(0,8),s.slice(8,12),'4'+s.slice(13,16),
    (8+(parseInt(s[16],16)&3)).toString(16)+s.slice(17,20),s.slice(20)].join('-');
}
const palette=[
  ['#277e78','#f6bc59'],['#b24a39','#7ddacf'],['#3b5992','#ffc676'],
  ['#8c4868','#efab84'],['#c0772c','#98dbd9'],['#467258','#ffc6af']
];
const number=badge=>String(parseInt(badge,16)%1000).padStart(3,'0');
const colour=badge=>Math.floor(parseInt(badge,16)/1000)%palette.length;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Seated poses use eye coordinates. A visitor standing on a cushion can
// share the same coordinates, so check the support flag before matching.
const poses=[
  {anchor:seats.couch,yaw:0,drop:.155,forward:.18},
  {anchor:seats.chair,yaw:.81,drop:.10,forward:.32},
  {anchor:seats.recline,yaw:0,drop:.018,forward:.566,recline:true}
];
const hip=.728,neck=1.285;
function seatPose(area,p){
  if(area.zone===0)return poses.find(({anchor})=>Math.hypot(p.x-anchor.x,p.z-anchor.z)<.02);
  if(area.zone<7)return;
  // Match only the millimetre coordinates sent by position(), never an aisle.
  const anchor=area.seats?.find(s=>Math.abs(p.x-s.x)<=.0005&&Math.abs(p.z-s.z)<=.0005);
  if(!anchor)return;
  // The cushion is .490 m above its tier. The jacket hem starts at .674
  // above the root, which sits .006 above the carpet.
  return {anchor,yaw:0,drop:.19,forward:.07,
    pitch:Math.atan2(3.74-anchor.y,Math.hypot(anchor.x-.65,anchor.z))};
}

// Small painted figurines. Each colourway shares a single geometry per articulated part.
function cast(T){
  const indoors=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
  // Exterior and cinema sets use baked colours. Keep the painted figures
  // legible even in a passage with no scene lights.
  const outside=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  outside.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      vec3 key=normalize(vec3(-.35,.8,.58));
      vColor.rgb*=.48+.62*max(0.,dot(normalize(normalMatrix*normal),key));
    `);
  };
  const sets=new Map();
  function costume(i){
    if(sets.has(i))return sets.get(i);
    const [coat,trim]=palette[i], wood='#edb27e', ink='#202a36', cream='#f8e4bf';
    let parts=[];
    function place(g,c,x,y,z,w=1,h=1,d=1,tilt=0){
      g.scale(w,h,d).rotateZ(tilt).translate(x,y,z);
      const rgb=new T.Color(c), count=g.attributes.position.count;
      const colors=new Float32Array(count*3);
      for(let j=0;j<count;j++)rgb.toArray(colors,j*3);
      g.setAttribute('color',new T.BufferAttribute(colors,3));
      parts.push(g);
    }
    function round(c,...v){place(new T.SphereGeometry(1,16,12),c,...v)}
    function lathe(c,p,x,y,z,depth=1){
      const profile=p.map(([r,h])=>new T.Vector2(r,h));
      place(new T.LatheGeometry(profile,24),c,x,y,z,1,1,depth);
    }
    function join(){
      const g=mergeGeometries(parts);
      parts.forEach(p=>p.dispose());parts=[];
      return g;
    }
    // Curved, lined jacket, corduroy collar, two rows of brass snaps.
    lathe(coat,[[0,0],[.206,0],[.227,.025],[.23,.08],[.193,.41],[.192,.48],[.171,.54],[.11,.57],[0,.57]],0,.674,0,.84);
    lathe(ink,[[.22,0],[.231,.009],[.231,.024],[.225,.028]],0,.712,0,.84);
    for(const y of [.82,.936,1.052]){
      for(const side of [-1,1])round('#ecb25d',side*.054,y,-.18+(y-.82)*.10,.016,.016,.013);
    }
    // Rolled scarf and a small woven tag.
    lathe(trim,[[0,0],[.157,0],[.196,.024],[.198,.108],[.177,.14],[0,.14]],0,1.16,0,.95);
    round(trim,.128,1.102,-.149,.051,.148,.024,-.14);
    round(cream,.143,1.014,-.168,.036,.013,.006,-.14);
    const body=join();
    round(wood,0,1.437,0,.221,.23,.216);
    for(const side of [-1,1]){
      round(wood,.212*side,1.425,0,.039,.054,.039);
      round('#302926',.081*side,1.431,-.203,.016,.024,.012);
    }
    round('#d88855',0,1.398,-.211,.027,.024,.026);
    round(coat,0,1.56,0,.233,.186,.224);
    lathe(coat,[[.214,0],[.244,.013],[.245,.074],[.231,.09],[.2,.09]],0,1.501,0,.96);
    lathe(trim,[[.245,0],[.247,.004],[.247,.018],[.245,.02]],0,1.53,0,.96);
    round(trim,0,1.75,0,.052,.05,.052);
    const head=join().translate(0,-neck,0);
    round(coat,0,-.192,0,.078,.265,.09);
    round(wood,0,-.459,0,.06,.08,.064);
    lathe(trim,[[.052,0],[.064,.004],[.067,.045],[.062,.049]],0,-.432,0);
    const sleeve=join();
    lathe(ink,[[0,0],[.084,0],[.09,.17],[.092,.345],[0,.35]],0,-.351,0,1.1);
    round(ink,0,-.351,0,.084,.086,.092);
    const leg=join();
    lathe(ink,[[0,0],[.075,0],[.084,.27],[0,.27]],0,-.27,0,1.1);
    round(cream,0,-.303,-.037,.095,.073,.149);
    round('#875138',0,-.341,-.037,.096,.036,.149);
    const result={body,head,sleeve,leg,shin:join()};
    sets.set(i,result);return result;
  }
  function texture(w,h,paint){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    paint(canvas.getContext('2d'));
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  const shadowMap=texture(64,64,c=>{
    const fade=c.createRadialGradient(32,32,0,32,32,32);
    fade.addColorStop(0,'#1c0f08dc');fade.addColorStop(.42,'#1c0f0888');fade.addColorStop(1,'#1c0f0800');
    c.fillStyle=fade;c.fillRect(0,0,64,64);
  });
  const shade=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});
  const plane=new T.PlaneGeometry(.89,.6);
  function make(badge,zone){
    const uniform=zone>=2?outside:indoors;
    const root=new T.Group(),tone=colour(badge),kit=costume(tone);
    root.name='Guest '+number(badge);
    const feet=new T.Mesh(plane,shade);
    feet.rotation.x=-Math.PI/2;feet.position.y=.004;root.add(feet);
    const figure=new T.Group(),body=new T.Group();
    root.add(figure);figure.add(body);body.add(new T.Mesh(kit.body,uniform));
    const head=new T.Mesh(kit.head,uniform);
    head.position.y=neck;body.add(head);
    const limbs=[];
    for(const side of [-1,1]){
      const arm=new T.Mesh(kit.sleeve,uniform),leg=new T.Mesh(kit.leg,uniform);
      arm.position.set(side*.224,1.165,0);arm.rotation.z=side*.085;
      leg.position.set(side*.099,hip,0);
      const shin=new T.Mesh(kit.shin,uniform);
      shin.position.y=-.351;leg.add(shin);
      body.add(arm);figure.add(leg);limbs.push({side,arm,leg,shin});
    }
    const label=texture(192,64,c=>{
      c.fillStyle='#102325ef';c.beginPath();c.roundRect(0,0,192,64,32);c.fill();
      c.fillStyle=palette[tone][1];c.beginPath();c.arc(36,32,13,0,Math.PI*2);c.fill();
      c.fillStyle='#fff6df';c.font='bold 42px monospace';c.textBaseline='middle';
      c.fillText(number(badge),74,36);
    });
    const sign=new T.Sprite(new T.SpriteMaterial({map:label,depthWrite:false,transparent:true}));
    sign.position.y=1.934;sign.scale.set(.388,.129,1);figure.add(sign);
    return {root,figure,body,head,feet,limbs,sign,phase:0,speed:0,look:0,flight:0,pose:poses[0],dispose(){
      root.removeFromParent();sign.material.dispose();label.dispose();
    }};
  }
  return {make,dispose(){
    for(const kit of sets.values())Object.values(kit).forEach(g=>g.dispose());
    indoors.dispose();outside.dispose();plane.dispose();shade.dispose();shadowMap.dispose();
  }};
}

export function initGuests({T,scene,eye,el,redraw,resetMovement,locationInfo,jumpSeq=()=>0,onTop=()=>false,api='/api/room'}){
  const home={zone:0,scene,eyeHeight:1.78};
  const here=()=>locationInfo?.()??home;
  const supportsTops=zone=>zone===0||zone===2||zone===3||zone>=7;
  const standingOnTop=zone=>supportsTops(zone)&&onTop()===true;
  function floorAt(area,x,z){
    if(area.zone===0)return Math.abs(x-.28)<4.005&&Math.abs(z+.2)<2.905?.042:.006;
    return area.height(x,z)+.006;
  }
  const css=document.createElement('link');
  css.rel='stylesheet';css.href=new URL('./guests.css',import.meta.url).href;
  document.head.append(css);
  const toggle=document.createElement('button');
  toggle.id='joinGuests';toggle.setAttribute('aria-haspopup','dialog');
  toggle.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.4"/><path d="M2.5 20v-1a6.5 5 0 0 1 13 0v1M15 5a3.4 3.4 0 0 1 0 6.5M17 14a5 5 0 0 1 4.5 5v1"/></svg><span></span><b></b>';
  el('tvButton').after(toggle);
  const dialog=document.createElement('dialog');dialog.id='guestDialog';dialog.className='panel';
  dialog.setAttribute('aria-labelledby','guestHeading');
  dialog.innerHTML='<h2 id="guestHeading"></h2><p></p><section class="roomInvite"><strong>Meet in the same space</strong><div>Everyone chooses Join room, then walks to the same area or numbered screen. Movies play separately on each device.</div><button type="button" id="copyRoom">Copy invite link</button><input id="inviteLink" aria-label="Room invite link" readonly hidden><span id="inviteStatus" role="status"></span></section><div class="row"><button id="guestBack">Stay solo</button><button id="guestAccept">Join room</button></div>';
  const notice=document.createElement('div');
  notice.id='guestNotice';notice.className='glass';notice.hidden=true;notice.setAttribute('role','status');
  document.body.append(dialog,notice);
  const peers=new Map(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let id,badge,troupe,joined=false,confirmed=false,statusTimer,inFlight,updateTimer,last,lastAt=0,failures=0;
  let occupants=1;
  const privacy='Visitors in the same area of this public room can see your avatar’s position and which way it faces. Your badge is random.';
  function tell(msg){
    clearTimeout(statusTimer);notice.textContent=msg;notice.hidden=false;
    statusTimer=setTimeout(()=>notice.hidden=true,6500);
  }
  function refresh(){
    const count=occupants;
    const label=!joined?'Join friends':failures?'Reconnecting':confirmed?'In room':'Joining';
    const title=joined?label+' · '+count+' including you · Leave room':'Join friends in a public room';
    toggle.title=title;toggle.setAttribute('aria-label',title);
    toggle.dataset.joined=String(joined);
    toggle.querySelector('span').textContent=label;
    toggle.querySelector('b').textContent=joined?(confirmed&&!failures?count:'…'):'';
    el('guestHeading').textContent=joined?'Your badge · '+number(badge):'Join friends';
    dialog.querySelector('p').textContent=joined?privacy+' Leave to stop sharing.':privacy+' Join only if you’re comfortable sharing this.';
    el('guestBack').textContent=joined?'Stay in room':'Stay solo';
    el('guestAccept').textContent=joined?'Leave room':'Join room';
  }
  toggle.onclick=()=>{
    if(document.pointerLockElement)document.exitPointerLock();
    resetMovement?.();dialog.showModal();
  };
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  const copyRoom=el('copyRoom'),inviteLink=el('inviteLink'),inviteStatus=el('inviteStatus');
  copyRoom.onclick=async()=>{
    // Do not include settings, case layouts, or any parameters from this visit.
    const link=location.origin+'/#together';
    try{
      await navigator.clipboard.writeText(link);
      inviteStatus.textContent='Link copied';
    }catch{
      inviteLink.hidden=false;inviteLink.value=link;
      inviteLink.focus();inviteLink.select();
      inviteStatus.textContent='Copy the selected link';
    }
  };
  dialog.addEventListener('close',()=>{inviteLink.hidden=true;inviteStatus.textContent=''});
  el('guestBack').onclick=()=>dialog.close();
  el('guestAccept').onclick=()=>{dialog.close();if(joined)leave();else enter()};
  function updatePlayers(players,area){
    const seen=new Set();
    for(const p of players){
      if(seen.size>=11)break;
      if(!p||(p.zone??0)!==area.zone||typeof p.id!=='string'||!p.id||p.id===id||p.id.length>128||
        typeof p.badge!=='string'||!/^[0-9a-f]{8}$/.test(p.badge)||![p.x,p.z,p.yaw].every(Number.isFinite)||
        Math.abs(p.yaw)>3.15||Math.abs(p.x)>30||Math.abs(p.z)>50||
        (area.zone===0&&(Math.abs(p.x)>9||p.z< -6.3||p.z>9.8)))continue;
      seen.add(p.id);
      // Derive height from local geometry. Allow 1 mm for rounded coordinates.
      const standing=p.onTop===true&&supportsTops(area.zone);
      const top=standing?area.top?.(p.x,p.z,.226)??null:null;
      let actor=peers.get(p.id);
      if(!actor||actor.root.parent!==area.scene||actor.zone!==area.zone){
        actor?.dispose();
        troupe??=cast(T);actor=troupe.make(p.badge,area.zone);
        actor.zone=area.zone;
        const scale=area.zone===0?1:area.eyeHeight/1.78;
        actor.root.scale.setScalar(scale);
        actor.root.position.set(p.x,top??floorAt(area,p.x,p.z),p.z);actor.root.rotation.y=p.yaw;
        area.scene.add(actor.root);peers.set(p.id,actor);redraw();
      }
      if(actor.top!==top)actor.easeHeight=true;
      actor.top=top;
      actor.seat=standing?undefined:seatPose(area,p);
      if(actor.root.userData)actor.root.userData.audienceSeat=area.zone>=7?actor.seat?.anchor:null;
      if(actor.seat)actor.pose=actor.seat;
      // A whole jump can fit between polls. Play the latest one once,
      // treating a newly visible guest's first counter as a baseline.
      const hop=Number.isInteger(p.hop)&&p.hop>=0&&p.hop<=65535?p.hop:0;
      if(actor.goal&&hop!==actor.hop&&!actor.seat&&!reduced.matches)actor.flight=1;
      actor.hop=hop;
      actor.goal=p;
    }
    for(const [key,actor] of peers){
      if(!seen.has(key)){actor.dispose();peers.delete(key);redraw()}
    }
  }
  function position(){
    const {x,z}=eye.position,zone=here().zone;
    return {id,badge,zone,x:+x.toFixed(3),z:+z.toFixed(3),yaw:+wrap(eye.rotation.y).toFixed(3),
      hop:jumpSeq()&65535,onTop:standingOnTop(zone)||undefined};
  }
  function send(data,opts){
    return fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
      // Keep the site's origin for POST validation, without the current room URL.
      credentials:'omit',mode:'same-origin',referrerPolicy:'strict-origin',cache:'no-store',...opts});
  }
  function leave(msg='You’re exploring solo.'){
    if(!joined)return;
    joined=false;clearTimeout(updateTimer);
    inFlight?.abort();inFlight=null;
    if(last)send({...last,leave:true},{keepalive:true}).catch(()=>{});
    for(const p of peers.values())p.dispose();
    peers.clear();troupe?.dispose();troupe=null;redraw();
    last=null;occupants=1;refresh();if(msg)tell(msg);
    if(location.hash==='#together'){
      try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
    }
  }
  async function sync(){
    if(!joined||inFlight)return;
    clearTimeout(updateTimer);
    const request=inFlight=new AbortController(),timeout=setTimeout(()=>request.abort(),6500);
    last=position();lastAt=performance.now();
    try{
      const response=await send(last,{signal:request.signal});
      if(request!==inFlight)return;
      if(response.status===409||response.status===429){leave('The room is busy. Try joining again in a moment.');return}
      if(!response.ok)throw Error();
      const data=await response.json();
      if(request!==inFlight)return;
      if(!Array.isArray(data.players))throw Error();
      const area=here();
      if(last.zone===area.zone)updatePlayers(data.players,area);
      occupants=Number.isInteger(data.count)&&data.count>=1&&data.count<=12?data.count:peers.size+1;
      if(!confirmed)tell('Sharing your position in the public room · Badge '+number(badge)+'. Use the visitor count to leave.');
      confirmed=true;failures=0;
    }catch{
      if(request!==inFlight)return;
      if(!confirmed||++failures>=3){
        leave('Couldn’t reach the shared room. You can still explore solo.');return;
      }
    }finally{
      clearTimeout(timeout);
      if(request===inFlight){
        inFlight=null;refresh();
        updateTimer=setTimeout(sync,Math.max(100,1800-(performance.now()-lastAt)));
      }
    }
  }
  function enter(){
    if(joined)return;
    if(!/^https?:$/.test(location.protocol)||navigator.onLine===false||!globalThis.crypto?.getRandomValues){
      tell('Join friends from the online gallery. You can still explore solo.');return;
    }
    id=session();badge=randomHex(4);joined=true;confirmed=false;failures=0;refresh();
    sync();
  }
  addEventListener('pagehide',()=>leave(''));
  refresh();
  const invite=()=>{if(!joined&&location.hash==='#together'&&!dialog.open)toggle.click()};
  window.addEventListener('hashchange',invite);
  invite();
  return function stepGuests(dt,mode){
    if(!joined)return;
    const {x,z}=eye.position,area=here();
    if(last&&!inFlight&&!failures&&performance.now()-lastAt>=600&&
      (last.zone!==area.zone||last.hop!==(jumpSeq()&65535)||!!last.onTop!==standingOnTop(area.zone)||
       Math.hypot(x-last.x,z-last.z)>.001||Math.abs(wrap(eye.rotation.y-last.yaw))>.003))sync();
    const k=1-Math.exp(-6*dt);
    for(const [key,a] of peers){
      const {root,goal,seat,pose}=a,p=root.position;
      if(a.zone!==area.zone||root.parent!==area.scene){
        a.dispose();peers.delete(key);redraw();continue;
      }
      const dx=goal.x-p.x,dz=goal.z-p.z,dist=Math.hypot(dx,dz);
      const turn=wrap((seat?.yaw??goal.yaw)-root.rotation.y);
      // Ease between each seat and its exit, skip long crossings of the room.
      const jump=dist>((seat||a.sit)?2.05:4.1),snap=jump||dist<.002;
      p.x+=dx*(snap?1:k);p.z+=dz*(snap?1:k);
      const instant=jump||a.sit===undefined||reduced.matches;
      // Move the figure and its shadow together as the visitor steps on or
      // off the furniture. Keep ordinary terrain following the floor directly.
      const y=a.top??floorAt(area,p.x,p.z),dy=y-p.y;
      if(instant||Math.abs(dy)<.002)a.easeHeight=false;
      p.y=a.easeHeight?p.y+dy*k:y;
      root.rotation.y+=turn*(instant||Math.abs(turn)<.002?1:k);
      const range=Math.hypot(p.x-x,p.z-z);
      const show=range>.57&&mode!=='inspect'&&(!seat||Math.hypot(goal.x-x,goal.z-z)>.57);
      if(root.visible!==show){root.visible=show;redraw()}
      if(!show){a.sit=undefined;a.flight=0;continue}
      const cinema=pose.pitch!==undefined;
      const scale=Math.min(cinema&&seat?1:1.85,Math.max(.72,range/4.4));
      a.sign.scale.set(.388*scale,.129*scale,1);
      const limit=cinema?1.26:.58;
      const target=seat?1:0,look=seat?T.MathUtils.clamp(wrap(goal.yaw-pose.yaw),-limit,limit):0;
      const twist=look-a.look;
      if(!a.flight&&!dist&&!dy&&Math.abs(turn)<.00001&&!twist&&!a.speed&&a.sit===target)continue;
      a.flight=seat||reduced.matches?0:Math.max(0,a.flight-dt/jumpSeconds);
      const fraction=4*a.flight*(1-a.flight);
      const tuck=fraction-cushion(fraction,1);
      a.sit=instant||Math.abs(target-a.sit)<.002?target:a.sit+(target-a.sit)*k;
      const s=a.sit,r=pose.recline?s*s:0;
      a.speed+=(Math.min(1,snap||seat?0:dist*3)-a.speed)*Math.min(1,dt*11);
      if(instant||a.speed<.01)a.speed=0;
      a.phase+=dt*10;
      const step=Math.sin(a.phase)*a.speed;
      a.figure.position.set(0,jumpPeak(area.zone,a.top??0,p.z)*tuck-pose.drop*s,-pose.forward*s);
      a.feet.position.z=-(pose.forward+.39)*s;
      // Lean from the hips into the pillows. The neck keeps the face aimed
      // up at the screen while the shoulders stay supported by the chaise.
      a.look=instant||Math.abs(twist)<.002?look:a.look+twist*k;
      const lean=1.475*r,back=Math.sin(lean);
      a.body.position.set(0,hip*(1-Math.cos(lean))+Math.abs(step)*.019,-hip*back);
      if(cinema){
        // Legs stay square with the row. Share the turn to the screen between
        // shoulders and neck, and put the badge behind the velvet backrest.
        a.body.rotation.set(0,a.look*.35,0);
        a.head.rotation.set(pose.pitch*s,a.look*.65,0,'YXZ');
        a.sign.position.set(0,1.934-1.09*s,.45*s);
      }else{
        a.body.rotation.set(lean,a.look*(1-r),0);
        a.head.rotation.set(.166*r-lean,a.look*r,0);
        a.sign.position.set(0,1.934-.46*r,(neck-hip)*back+.025*r);
      }
      // Plant the soles on the rug when seated upright. On the chaise the
      // knees relax slightly and the heels rest on the same cushion.
      const knee=hip+(.026-pose.drop)*s-.351*Math.cos(1.52*s);
      for(const {side,leg,shin,arm} of a.limbs){
        arm.rotation.x=.78*(s-r)-.28*r-side*.31*step+.32*tuck;
        leg.rotation.x=1.52*s-.10*r+side*.32*step+.34*tuck;
        leg.position.y=hip+.026*(s-r)+Math.max(0,side*Math.cos(a.phase))*.03*a.speed;
        shin.rotation.x=-1.52*(s-r)+.08*r-.62*tuck;
        shin.scale.y=pose.recline?1:knee/.377;
      }
      redraw();
    }
  };
}
