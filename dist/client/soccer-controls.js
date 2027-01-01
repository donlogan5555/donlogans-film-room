import {createSettings,keyName,padName} from './soccer-settings.js?v=03340582a8a3';

const group=(group,rows)=>rows.map(([id,label,key,pad='',old=''])=>({group,id,label,key,pad,old}));
export const actions=[
  ...group('Movement',[
    ['forward','Forward','KeyW','','KeyW'],['left','Left','KeyA','','KeyA'],
    ['back','Back','KeyS','','KeyS'],['right','Right','KeyD','','KeyD'],
    ['sprint','Sprint · hold','ShiftLeft','B5','ShiftLeft'],
    ['rush','Rush past ball · hold','Space','B10'],['jump','Jump','KeyF','B0','Space'],
    ['jockey','Jockey / block · hold','ControlLeft','B4'],
  ]),
  ...group('Ball',[
    ['kick','Kick · hold for power','Mouse0','B7','Mouse0'],
    ['dribble','Touch / cancel kick','Mouse2','B6'],
    ['call','Call / celebrate','KeyE','B3'],
    ['pass','Assisted pass','Mouse1','B13','Mouse2'],
    ['low','Manual ground pass','KeyL'],['chip','Chip','KeyT','','KeyQ'],
    ['curlL','Curl left · hold','KeyZ','','KeyZ'],['curlR','Curl right · hold','KeyX','','KeyX'],
    ['shootKey','Alternate kick','KeyJ','','KeyJ'],['passKey','Alternate pass','KeyK','','KeyK'],
  ]),
  ...group('Defending',[
    ['poke','Standing tackle','KeyQ','B2'],['tackle','Slide tackle','KeyR','B1','KeyE'],
  ]),
  ...group('Skills',[
    ['fake','Fake shot','KeyG'],['skill','Lane change','Digit1','B14','KeyR'],
    ['rainbow','Rainbow · hold for height','Digit2','B12'],['roulette','Roulette','Digit3','B15'],
  ]),
  ...group('Goalkeeper',[
    ['keeperJump','Keeper jump','KeyF','B0','Space'],['dive','Dive','Space','B10'],['pickup','Pick up / drop','KeyQ','B2'],
  ]),
  ...group('Camera',[
    ['lock','Lock camera · hold','AltLeft','B8'],['face','Face ball','KeyY','B11','KeyF'],
    ['menu','Open controls (also Esc)','','B9'],['look','Mouse look','KeyC','','KeyC'],['turnL','Turn left','KeyV','','KeyV'],['turnR','Turn right','KeyB','','KeyB'],
  ]),
];

const clamp=(x,lo=-1,hi=1)=>Math.min(hi,Math.max(lo,x));
const isPad=code=>/^B\d+$/.test(code);
const aliases={ArrowUp:'KeyW',ArrowLeft:'KeyA',ArrowDown:'KeyS',ArrowRight:'KeyD',ShiftRight:'ShiftLeft',ControlRight:'ControlLeft',AltRight:'AltLeft'};
const substitutes={keeperJump:'jump',shootKey:'kick',passKey:'pass'};
const continuous=new Set(['forward','left','right','back','turnL','turnR','curlL','curlR','rush','jockey','sprint','lock']);
function stick(x=0,y=0){
  const r=Math.hypot(x,y);
  if(r<=.16)return [0,0];
  const scale=Math.min(1,(r-.16)/.84)/r;
  return [x*scale,y*scale];
}

export function createControls({link,viewer,canvas,hud,halt,releaseLook,flash}){
  let yaw=0,tilt=.058,charge=null,drag=null,bend=0,lift=0,px=0,py=0,usingPad=false;
  let lastPad,waitRelease=false,blocked=new Set();
  const held=new Map(),settings=createSettings({actions,pause,resume});
  const focused=()=>link.seat!==null&&!document.hidden&&!settings.visible&&!document.querySelector('dialog[open]');
  const down=id=>{for(const value of held.values())if(value===id)return 1;return 0};
  const inBox=()=>{
    const i=link.seat,p=link.state.players[i];
    return i!==null&&i%3===2&&Math.abs(p.x)<=5.42&&p.z*(i<3?1:-1)>=10.2;
  };
  const hint=id=>{
    const b=settings.bindings[id];
    return usingPad&&b.pad?padName(b.pad).split(' / ')[0]:keyName(b.key);
  };
  const touch=hud.querySelector('.fc-touch');
  function cancel(){charge=null;bend=lift=0}
  function reset(){
    held.clear();cancel();drag=null;px=py=viewer.stickX=viewer.stickY=0;
    hud.querySelector('#fcCharge').hidden=true;
    showTricks(false);
  }
  function showTricks(open){
    if(!touch)return;
    touch.dataset.more=String(open);
    const button=hud.querySelector('[data-play="more"]');
    button.textContent=open?'Back':'More';
    button.setAttribute('aria-expanded',String(open));
  }
  function pause(){
    halt();reset();releaseLook?.();
    if(document.pointerLockElement===canvas)document.exitPointerLock();
  }
  function resume(){
    reset();lastPad=null;waitRelease=true;
    if(link.seat!==null)canvas.focus({preventScroll:true});
  }
  function seat(i){
    pause();lastPad=null;waitRelease=false;usingPad=false;
    if(i!==null){yaw=i<3?0:Math.PI;tilt=.058}
  }
  function rotate(dx,dy){
    if(down('lock')){
      if(charge){bend=clamp(bend+dx*.012*settings.sensitivity);lift=clamp(lift-dy*.009*settings.sensitivity*(settings.invert?-1:1))}
      return;
    }
    yaw-=dx*.005*settings.sensitivity;
    if(charge?.id==='kick'&&!settings.classic) bend=clamp(bend+dx*.009*settings.sensitivity);
    tilt=clamp(tilt+dy*.002*settings.sensitivity*(settings.invert?-1:1),-.11,.25);
  }
  function face(speed){
    const i=link.seat,{players,ball}=link.state,p=players[i];
    if(!p)return;
    const d=Math.hypot(p.x-ball.x,p.z-ball.z);
    if(speed!=null&&(link.state.owner===i||d<1.25))return;
    const target=d<1.25?(i<3?0:Math.PI):Math.atan2(p.x-ball.x,p.z-ball.z);
    const delta=target-yaw;
    yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(speed==null?1:1-Math.exp(-speed*10));
  }
  const power=()=>charge?clamp(.24+(performance.now()-charge.start)/940,.24,1):null;
  const curve=()=>down('curlR')-down('curlL')||bend;
  const loft=()=>clamp(.32-(tilt-.058)*4.3+lift,0,1);
  function sample(){
    const ax=-Math.sin(yaw),az=-Math.cos(yaw);
    const f=down('forward')-down('back')-viewer.stickY-py,r=down('right')-down('left')+viewer.stickX+px;
    const m=Math.max(1,Math.hypot(f,r));
    return {x:(ax*f-az*r)/m,z:(az*f+ax*r)/m,ax,az,curve:curve(),
      sprint:!!down('sprint')||Math.hypot(viewer.stickX,viewer.stickY)>.93,rush:!!down('rush'),jockey:!!down('jockey')};
  }
  function press(code,id){
    if(!id||held.has(code)||!focused())return;
    usingPad=isPad(code);
    id=substitutes[id]||id;
    held.set(code,id);
    if(continuous.has(id))return;
    if(id==='menu'){settings.open();return}
    if(id==='face'){face();return}
    if(id==='look'){
      if(document.pointerLockElement===canvas)document.exitPointerLock();
      else try{canvas.requestPointerLock?.()?.catch(()=>flash('Drag on the pitch to aim.'))}catch{flash('Drag on the pitch to aim.')}
      return;
    }
    if(id==='more'){
      showTricks(touch.dataset.more!=='true');
      return;
    }
    if(id==='kick'||id==='rainbow'){
      if(!charge)charge={code,id,start:performance.now()};
      return;
    }
    if(id==='dribble'&&charge)id='fake';
    if(id==='fake')cancel();
    link.send(id==='low'?'pass':id,{...sample(),manual:id==='low',power:id==='chip'?.53:.78});
  }
  function release(code,abort=false){
    held.delete(code);
    if(charge?.code!==code)return;
    if(!abort&&focused())link.send(charge.id,{...sample(),power:power(),loft:loft()});
    cancel();
  }
  function binding(code){
    const kind=isPad(code)?'pad':'key';
    const find=(c,gk)=>actions.find(a=>(a.group==='Goalkeeper')===gk&&settings.bindings[a.id][kind]===c)?.id;
    const box=inBox(),override=box&&find(code,true);
    if(override)return override;
    const id=find(code,false)||(aliases[code]&&find(aliases[code],false));
    return box&&id==='jump'?undefined:id;
  }
  window.addEventListener('keydown',e=>{
    if(!focused()||e.metaKey||e.code==='KeyH')return;
    if(e.code==='Escape'){
      e.preventDefault();if(!e.repeat)settings.open();return;
    }
    if(e.target?.tagName==='BUTTON'&&['Enter','Space'].includes(e.code))return;
    const id=binding(e.code);
    if(id){e.preventDefault();if(!e.repeat)press(e.code,id)}
  });
  window.addEventListener('keyup',e=>{
    if(held.has(e.code)){e.preventDefault();release(e.code)}
  });
  window.addEventListener('blur',()=>{if(link.seat!==null){reset();waitRelease=true}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&link.seat!==null)reset()});
  window.addEventListener('pagehide',()=>{if(link.seat!==null||link.joining)link.leave()});

  // Pointer events only report the first mouse button down and last up.
  // A chord such as right-click during a kick must cancel before release.
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','mousedown','mouseup','contextmenu','wheel','dblclick','auxclick']){
    canvas.addEventListener(type,e=>{
      if(!focused())return;
      e.stopImmediatePropagation();e.preventDefault();
      const mouse=e.pointerType==='mouse',locked=document.pointerLockElement===canvas;
      const code='Mouse'+e.button;
      if(type==='mousedown'){
        if(!e.sourceCapabilities?.firesTouchEvents)press(code,binding(code));
      }else if(type==='mouseup')release(code);
      else if(type==='pointerdown'){
        if(mouse)press(code,binding(code));
        if(drag)return;
        if(!locked)canvas.setPointerCapture?.(e.pointerId);
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,mouse};
      }else if(type==='pointermove'&&!locked&&drag?.id===e.pointerId){
        rotate(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
      }else if(drag?.id===e.pointerId&&['pointerup','pointercancel','lostpointercapture'].includes(type)){
        if(drag.mouse)for(const key of [...held.keys()])if(key.startsWith('Mouse'))release(key,type!=='pointerup');
        drag=null;
      }
    },{capture:true,passive:false});
  }
  document.addEventListener('mousemove',e=>{
    if(!focused()||document.pointerLockElement!==canvas)return;
    e.stopImmediatePropagation();
    if(Math.abs(e.movementX)<1000&&Math.abs(e.movementY)<1000)rotate(e.movementX*.65,e.movementY);
  },true);
  for(const button of hud.querySelectorAll('[data-play]')){
    const action=()=>inBox()?({tackle:'dive',poke:'pickup'}[button.dataset.play]||button.dataset.play):button.dataset.play;
    button.onpointerdown=e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId);
      const code='Touch'+e.pointerId;press(code,action());
      if(charge?.code===code){charge.x=e.clientX;charge.y=e.clientY}
    };
    button.onpointermove=e=>{
      if(charge?.code!=='Touch'+e.pointerId)return;
      const x=e.clientX-charge.x;
      bend=clamp(Math.sign(x)*Math.max(0,Math.abs(x)-10)/42);
      lift=clamp((charge.y-e.clientY)/86);
    };
    button.onpointerup=e=>{e.preventDefault();release('Touch'+e.pointerId)};
    button.onpointercancel=button.onlostpointercapture=e=>release('Touch'+e.pointerId,true);
    button.onclick=e=>{if(!e.detail){press('Activate',action());release('Activate')}};
  }

  function poll(dt){
    let pad;
    try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.connected!==false)}catch{}
    const changed=lastPad!==pad?.index;
    if(changed){
      for(const code of [...held.keys()])if(isPad(code))release(code,true);
      lastPad=pad?.index;blocked.clear();px=py=0;usingPad=false;
    }
    if(!pad){waitRelease=false;return}
    [px,py]=stick(...pad.axes);
    const [rx,ry]=stick(pad.axes[2],pad.axes[3]);
    if(px||py||rx||ry)usingPad=true;
    // A single poll can contain both halves of a combo. Apply modifiers
    // before actions regardless of the physical button indices.
    const edges=[];
    for(const [i,b] of pad.buttons.entries()){
      const code='B'+i,active=b.pressed||b.value>.5;
      if(!active){
        blocked.delete(code);
        if(held.has(code))edges.push([code,held.get(code),false]);
      }else if(waitRelease)blocked.add(code);
      else if(!held.has(code)&&!blocked.has(code))edges.push([code,binding(code),true]);
    }
    waitRelease=false;
    for(const [code,id,on] of edges)if(continuous.has(id))on?press(code,id):release(code);
    for(const [code,id,on] of edges)if(on&&['kick','shootKey','rainbow'].includes(id))press(code,id);
    rotate(rx*dt*525,ry*dt*275);
    for(const [code,id,on] of edges)if(on&&!held.has(code))press(code,id);
    for(const [code,,on] of edges)if(!on)release(code);
  }
  let menuHeld=true;
  function read(dt){
    if(settings.visible&&link.seat!==null){
      const code=settings.bindings.menu.pad;
      if(code)try{
        const button=Array.from(navigator.getGamepads()).find(p=>p&&p.connected!==false)?.buttons[Number(code.slice(1))];
        const pressed=!!button&&(button.pressed||button.value>.5);
        if(pressed&&!menuHeld)settings.dismiss();
        menuHeld=pressed;
      }catch{}
    }else menuHeld=true;
    if(!focused())return {x:0,z:0,ax:-Math.sin(yaw),az:-Math.cos(yaw)};
    poll(dt);
    if(!down('lock')){
      yaw+=dt*2.3*(down('turnL')-down('turnR'));
      if(down('jockey')&&settings.focusBall)face(dt);
    }
    return sample();
  }
  return {read,seat,settings,hint,inBox,open:settings.open,get yaw(){return yaw},get tilt(){return tilt},
    get usingPad(){return usingPad},get power(){return power()},get curve(){return curve()},get loft(){return loft()}};
}
