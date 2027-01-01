import {connectPitch} from './soccer-link.js?v=3e365d8bac50';
import {createSquads} from './soccer-cast.js?v=3e365d8bac50';

const pi=Math.PI;
const labels=['9','7','1'];
const cap=(n,min,max)=>Math.min(max,Math.max(min,n));
const set=(el,t)=>{if(el.textContent!==t)el.textContent=t};

export function createSoccer({T,scene,eye,viewer,canvas,updateScore,flash,halt,releaseLook,changed}){
  const cast=createSquads(T,scene);
  const hud=document.createElement('section');hud.id='football';hud.hidden=true;
  hud.setAttribute('aria-label','Dink Donk FC match');
  hud.innerHTML=`
    <div class="fc-score">
      <div class="fc-result"><b>RED</b><strong id="fcRed">0</strong><small>3 v 3</small><strong id="fcBlue">0</strong><b>BLUE</b></div>
      <span id="fcLive" role="status"></span>
    </div>
    <div class="fc-game">
      <div class="fc-menu"><button id="fcLeave">Leave pitch</button><button id="fcInvite">Invite</button></div>
      <canvas id="fcMap" width="202" height="316" aria-label="Field radar"></canvas>
      <div id="fcBanner" hidden></div>
      <div id="fcCharge" hidden><i></i></div>
      <div class="fc-guide">WASD move · Shift sprint · C mouse look · F face ball · V/B turn<br>
      Hold left or J to shoot · Right click or K pass · E tackle · R cut · Q chip · Space jump · Z/X curl</div>
      <div class="fc-touch">
        <button data-play="face">Face ball</button><button data-play="jump">Jump</button>
        <button data-play="skill">Cut</button><button data-play="chip">Chip</button>
        <button data-play="tackle">Tackle</button><button data-play="pass">Pass</button>
        <button data-play="kick">Shoot</button>
      </div>
    </div>`;
  document.body.append(hud);
  const get=id=>hud.querySelector('#fc'+id);
  const red=get('Red'),blue=get('Blue'),status=get('Live'),banner=get('Banner');
  const tackle=hud.querySelector('[data-play="tackle"]');
  const meter=get('Charge'),fill=meter.querySelector('i'),map=get('Map'),ctx=map.getContext('2d');
  let yaw=0,tilt=.058,saved=null,f=0,r=0,sprint=false,charge=null,drag=null,score='',attack=0,flashTime=0;
  let shotPointer=null,bend=0;
  const held=new Set(),link=connectPitch({onSeat,notice:flash});
  const playing=()=>link.seat!==null;
  const focused=()=>playing()&&!document.querySelector('dialog[open]');
  const invite=async()=>{
    if(link.local){flash('This practice is offline. Leave and rejoin to invite friends.');return}
    const url=new URL(location.href);url.search='?soccer=1';url.hash='';
    try{await navigator.clipboard.writeText(url.href);flash('Pitch link copied. Friends can join either team.')}
    catch{window.prompt('Copy the shared pitch link',url.href)}
  };
  function reset(){
    held.clear();drag=charge=shotPointer=null;bend=0;meter.hidden=true;
    sprint=false;f=r=viewer.stickX=viewer.stickY=0;
  }
  function onSeat(seat){
    halt();reset();releaseLook?.();
    if(document.pointerLockElement===canvas)document.exitPointerLock();
    document.body.classList.toggle('playingFootball',seat!==null);
    if(seat!==null){
      saved={yaw:viewer.yaw,pitch:viewer.pitch,p:eye.position.clone(),zoom:eye.zoom};
      yaw=attack=seat<3?0:pi;tilt=.058;flashTime=performance.now()+2600;
      canvas.focus({preventScroll:true});
    }else if(saved){
      viewer.yaw=saved.yaw;viewer.pitch=saved.pitch;eye.position.copy(saved.p);
      eye.zoom=saved.zoom;eye.updateProjectionMatrix();saved=null;
      eye.rotation.set(viewer.pitch,viewer.yaw,0,'YXZ');eye.updateMatrixWorld();
    }
    changed();
  }
  get('Leave').onclick=link.leave;get('Invite').onclick=invite;
  const curve=()=>bend||(Number(held.has('KeyX'))-Number(held.has('KeyZ')));
  const aim=()=>({ax:-Math.sin(yaw),az:-Math.cos(yaw)});
  const power=()=>cap(.24+(performance.now()-charge)/940,.24,1);
  function act(name,down){
    if(!focused())return;
    if(name==='kick'){
      if(down&&charge===null)charge=performance.now();
      if(!down&&charge!==null){
        link.send(name,{...aim(),power:power(),curve:curve()});charge=null;
      }
    }else if(down&&name==='face'){
      const {players,ball}=link.state,p=players[link.seat];
      yaw=Math.hypot(p.x-ball.x,p.z-ball.z)<1.25?attack:Math.atan2(p.x-ball.x,p.z-ball.z);
    }else if(down){
      link.send(name,{...aim(),power:name==='chip'?.53:.78,curve:curve()});
    }
  }
  const keys={KeyQ:'chip',KeyE:'tackle',KeyR:'skill',Space:'jump',KeyF:'face',KeyJ:'kick',KeyK:'pass'};
  window.addEventListener('keydown',e=>{
    if(!focused()||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.code==='Escape'){e.preventDefault();link.leave();return}
    if(e.code==='KeyC'&&!e.repeat){
      if(document.pointerLockElement===canvas)document.exitPointerLock();
      else try{canvas.requestPointerLock?.()?.catch(()=>flash('Drag to aim.'))}catch{flash('Drag to aim.')}
    }
    held.add(e.code);
    if(keys[e.code]){e.preventDefault();if(!e.repeat)act(keys[e.code],true)}
  });
  window.addEventListener('keyup',e=>{
    held.delete(e.code);if(keys[e.code])act(keys[e.code],false);
  });
  window.addEventListener('blur',reset);
  window.addEventListener('pagehide',()=>{if(playing()||link.joining)link.leave()});
  function rotate(dx,dy){
    yaw-=dx*.005;tilt=cap(tilt+dy*.002,-.055,.27);
  }
  // Capture only on the match canvas, so navigation, TV and chess restore
  // their normal gestures immediately after leaving a game.
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','contextmenu','wheel','dblclick']){
    canvas.addEventListener(type,e=>{
      if(!focused())return;
      e.stopImmediatePropagation();e.preventDefault();
      const mouse=e.pointerType==='mouse',locked=document.pointerLockElement===canvas;
      if(type==='pointerdown'){
        if(mouse&&e.button===2){act('pass',true);return}
        if(drag)return;
        if(!locked)canvas.setPointerCapture?.(e.pointerId);
        const shoots=mouse&&e.button===0&&!e.altKey;
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,shoots};
        if(shoots)act('kick',true);
      }else if(type==='pointermove'&&!locked&&drag?.id===e.pointerId){
        rotate(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
      }else if(drag?.id===e.pointerId&&['pointerup','pointercancel','lostpointercapture'].includes(type)){
        if(drag.shoots){
          if(type==='pointerup')act('kick',false);else charge=null;
        }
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
    const name=button.dataset.play;
    button.onpointerdown=e=>{
      e.preventDefault();
      if(name==='kick'){
        if(shotPointer)return;
        shotPointer={id:e.pointerId,x:e.clientX};bend=0;
      }
      button.setPointerCapture(e.pointerId);act(name,true);
    };
    button.onpointermove=e=>{
      if(name==='kick'&&shotPointer?.id===e.pointerId){
        const x=e.clientX-shotPointer.x;
        bend=cap(Math.sign(x)*Math.max(0,Math.abs(x)-10)/42,-1,1);
      }
    };
    button.onpointerup=e=>{
      e.preventDefault();
      if(name==='kick'&&shotPointer?.id===e.pointerId){
        act(name,false);shotPointer=null;bend=0;
      }
    };
    button.onpointercancel=button.onlostpointercapture=e=>{
      if(name==='kick'&&shotPointer?.id===e.pointerId){charge=shotPointer=null;bend=0}
    };
    button.onclick=e=>{if(!e.detail){act(name,true);act(name,false)}};
  }
  function radar(s,seat){
    if(!ctx)return;
    const d=seat<3?1:-1;
    ctx.clearRect(0,0,202,316);ctx.save();ctx.translate(101,158);ctx.scale(9.7*d,9.7*d);
    ctx.strokeStyle='#edfaf4ac';ctx.lineWidth=.15;ctx.strokeRect(-9.5,-15,19,30);
    ctx.beginPath();ctx.moveTo(-9.5,0);ctx.lineTo(9.5,0);ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,3,0,2*pi);ctx.stroke();
    for(const i of [-1,1]){ctx.fillStyle=i===1?'#ff5169':'#389cff';ctx.fillRect(-2.5,15*i,5,.9*i)}
    for(const [i,p] of [...s.players,s.ball].entries()){
      ctx.fillStyle=i===6?'#ffffff':i===seat?'#ffe267':i<3?'#ff5169':'#389cff';
      ctx.beginPath();ctx.arc(p.x,p.z,i===6?.46:.77,0,2*pi);ctx.fill();
      ctx.strokeStyle='#050e1e';ctx.lineWidth=.15;ctx.stroke();
      if(i===seat){
        ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-yaw);ctx.beginPath();ctx.moveTo(0,-2.2);ctx.lineTo(.5,-1);ctx.lineTo(-.5,-1);ctx.fill();ctx.restore();
      }
    }
    ctx.restore();
  }
  function step(dt){
    const seat=link.seat;
    if(seat!==null)yaw+=dt*2.3*(Number(held.has('KeyV'))-Number(held.has('KeyB')));
    const {ax,az}=aim(),m=Math.max(1,Math.hypot(f,r));
    const input={x:(ax*f-az*r)/m,z:(az*f+ax*r)/m,ax,az,sprint:sprint||Math.hypot(viewer.stickX,viewer.stickY)>.93};
    link.advance(dt,input);
    const s=link.state,p=cast.draw(s,seat,yaw,dt);
    const a=s.score.red,b=s.score.blue,players=s.players.filter(p=>p.human).length;
    if(score!==a+'-'+b){score=a+'-'+b;set(red,String(a));set(blue,String(b));updateScore(a,b)}
    const keeper=seat!==null&&seat%3===2;
    const side=seat===null?'':(seat<3?'Red ':'Blue ')+(keeper?'GK':labels[seat%3]);
    const live=link.local?'Offline practice':link.joining?'Joining…':link.slow?'Reconnecting…':!players?'Open pitch':players+' / 6 players';
    set(status,[side,live,!link.joining&&!link.slow&&players<6?(6-players)+' bot'+(players===5?'':'s'):''].filter(Boolean).join(' · '));
    if(!p)return;
    set(tackle,keeper&&Math.abs(p.x)<=5.42&&p.z*(seat<3?1:-1)>=10.2?'Dive':'Tackle');
    const portrait=eye.aspect<.9;
    const zoom=portrait?.84:1;
    if(eye.zoom!==zoom){eye.zoom=zoom;eye.updateProjectionMatrix()}
    const back=portrait?6.25:5.1,h=portrait?4.8:4.1;
    const shoulder=portrait?.67:.96;
    eye.position.set(p.x-ax*back-az*shoulder,h+p.y*.28,p.z-az*back+ax*shoulder);
    viewer.yaw=yaw;viewer.pitch=-Math.atan2(h-.54,back+2.45)-tilt;
    eye.rotation.set(viewer.pitch,yaw,0,'YXZ');eye.updateMatrixWorld();
    const message=s.phase==='goal'?(s.goal==='red'?'RED':'BLUE')+' GOAL':s.phase==='kickoff'?'KICK OFF':
      performance.now()<flashTime?(keeper?'Move sideways + tackle to dive':seat<3?'Attack the blue goal':'Attack the red goal'):'';
    banner.hidden=!message;set(banner,message);
    meter.hidden=charge===null;
    if(charge!==null){fill.style.transform='scaleX('+power()+')';meter.dataset.bend=curve()<0?'left':curve()>0?'right':''}
    radar(s,seat);
  }
  return {step,invite,join:link.join,active(v){hud.hidden=!v;link.active(v)},
    move(forward,right,fast){f=forward;r=right;sprint=fast},get playing(){return playing()},get joining(){return link.joining}};
}
