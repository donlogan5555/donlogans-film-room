import {createControls} from './soccer-controls.js?v=03340582a8a3';
import {connectPitch} from './soccer-link.js?v=03340582a8a3';
import {createSquads} from './soccer-cast.js?v=03340582a8a3';

const pi=Math.PI;
const labels=['9','7','1'];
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
      <div class="fc-menu"><button id="fcLeave">Leave pitch</button><button id="fcControls">Controls</button><button id="fcInvite">Invite</button></div>
      <canvas id="fcMap" width="202" height="316" aria-label="Field radar"></canvas>
      <div id="fcBanner" hidden></div>

      <div id="fcEnergy" aria-label="Stamina"><i></i><span></span></div>
      <div id="fcCharge" hidden><div id="fcSpin"><b></b></div><i></i></div>
      <div class="fc-guide"></div>
      <div class="fc-touch" data-more="false">
        <button data-play="face">Face ball</button><button data-play="call">Call</button><button data-play="more">More</button>
        <button data-play="jockey">Jockey</button><button data-play="jump">Jump</button><button data-play="rush">Rush</button>
        <button data-play="poke">Poke</button><button data-play="tackle">Slide</button><button data-play="dribble">Touch</button>
        <button data-play="pass">Pass</button><button data-play="kick">Kick</button>
        <button data-play="skill">Cut</button><button data-play="chip">Chip</button>
        <button data-play="rainbow">Flick</button><button data-play="roulette">Spin</button>
        <button data-play="fake">Fake</button><button data-play="low">Ground</button>
      </div>
    </div>`;
  document.body.append(hud);
  const get=id=>hud.querySelector('#fc'+id);
  const red=get('Red'),blue=get('Blue'),status=get('Live'),banner=get('Banner');
  const tackle=hud.querySelector('[data-play="tackle"]');
  const meter=get('Charge'),fill=meter.querySelector('i'),map=get('Map'),ctx=map.getContext('2d');
  const poke=hud.querySelector('[data-play="poke"]'),guide=hud.querySelector('.fc-guide');
  const energy=get('Energy').querySelector('i'),messageEl=get('Energy').querySelector('span'),dot=get('Spin').querySelector('b');
  let yaw=0,saved=null,score='',flashTime=0;
  const link=connectPitch({onSeat,notice:flash});
  const controls=createControls({link,viewer,canvas,hud,halt,releaseLook,flash});
  const playing=()=>link.seat!==null;
  const invite=async()=>{
    if(link.local){flash('This practice is offline. Leave and rejoin to invite friends.');return}
    const url=new URL(location.href);url.search='?soccer=1';url.hash='';
    try{await navigator.clipboard.writeText(url.href);flash('Pitch link copied. Friends can join either team.')}
    catch{window.prompt('Copy the shared pitch link',url.href)}
  };
  function onSeat(seat){
    controls.seat(seat);
    document.body.classList.toggle('playingFootball',seat!==null);
    if(seat!==null){
      saved={yaw:viewer.yaw,pitch:viewer.pitch,p:eye.position.clone(),zoom:eye.zoom};
      yaw=controls.yaw;flashTime=performance.now()+2600;
      canvas.focus({preventScroll:true});
    }else if(saved){
      viewer.yaw=saved.yaw;viewer.pitch=saved.pitch;eye.position.copy(saved.p);
      eye.zoom=saved.zoom;eye.updateProjectionMatrix();saved=null;
      eye.rotation.set(viewer.pitch,viewer.yaw,0,'YXZ');eye.updateMatrixWorld();
    }
    changed();
  }
  get('Leave').onclick=link.leave;get('Invite').onclick=invite;
  get('Controls').onclick=controls.open;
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
    const input=controls.read(dt),{ax,az}=input;
    yaw=controls.yaw;
    link.advance(dt,input);
    const s=link.state,p=cast.draw(s,seat,yaw,dt);
    const a=s.score.red,b=s.score.blue,players=s.players.filter(p=>p.human).length;
    if(score!==a+'-'+b){score=a+'-'+b;set(red,String(a));set(blue,String(b));updateScore(a,b)}
    const keeper=seat!==null&&seat%3===2;
    const side=seat===null?'':(seat<3?'Red ':'Blue ')+(keeper?'GK':labels[seat%3]);
    const live=link.local?'Offline practice':link.joining?'Joining…':link.slow?'Reconnecting…':!players?'Open pitch':players+' / 6 players';
    set(status,[side,live,!link.joining&&!link.slow&&players<6?(6-players)+' bot'+(players===5?'':'s'):''].filter(Boolean).join(' · '));
    if(!p)return;
    const box=controls.inBox(),key=controls.hint;
    const pokeTime=p.pokeCooldown>0?' '+Math.ceil(p.pokeCooldown)+'s':'';
    const slideTime=p.slideCooldown>0?' '+Math.ceil(p.slideCooldown)+'s':'';
    set(tackle,box?'Dive':'Slide'+slideTime);set(poke,box?(p.hold?'Drop':'Grab'):'Poke'+pokeTime);
    const pass=key('pass'),touch=key('dribble');
    const move=controls.usingPad?'Left stick':['forward','left','back','right'].map(key).join('');
    const line=move+' move  ·  '+key('sprint')+' sprint  ·  '+key('jockey')+' jockey  ·  '+key(box?'keeperJump':'jump')+' jump  ·  '+key('call')+' call  ·  '+(controls.usingPad?'Right stick aim':key('look')+' mouse look');
    const defense=box?key('dive')+' dive  ·  '+key('pickup')+' pick up / drop':
      key('poke')+' poke'+pokeTime+'  ·  '+key('tackle')+' slide'+slideTime+'  ·  '+key('rush')+' rush';
    set(guide,line+'\n'+key('kick')+' hold to kick  ·  '+touch+' touch  ·  '+pass+' pass  ·  '+defense);
    energy.style.transform='scaleX('+p.stamina+')';
    energy.style.background=p.exhausted?'#ff725e':p.stamina<.3?'#ffd464':'#63f4c7';
    set(messageEl,p.hold?'Release in '+Math.ceil(p.hold)+'s':p.exhausted?'Recovering':p.call>0?(s.phase==='goal'?'Celebrating':'Calling for ball'):'');
    const portrait=eye.aspect<.9;
    const zoom=portrait?.84:1;
    if(eye.zoom!==zoom){eye.zoom=zoom;eye.updateProjectionMatrix()}
    const back=portrait?6.25:5.1,h=portrait?4.8:4.1;
    const shoulder=portrait?.67:.96;
    eye.position.set(p.x-ax*back-az*shoulder,h+p.y*.28,p.z-az*back+ax*shoulder);
    viewer.yaw=yaw;viewer.pitch=-Math.atan2(h-.54,back+2.45)-controls.tilt;
    eye.rotation.set(viewer.pitch,yaw,0,'YXZ');eye.updateMatrixWorld();
    const message=s.phase==='goal'?(s.goal==='red'?'RED':'BLUE')+' GOAL':s.phase==='kickoff'?'KICK OFF':
      performance.now()<flashTime?(keeper?'Move sideways + '+key('dive')+' to dive':seat<3?'Attack the blue goal':'Attack the red goal'):'';
    banner.hidden=!message;set(banner,message);
    meter.hidden=controls.power===null;
    if(!meter.hidden){
      fill.style.transform='scaleX('+controls.power+')';
      meter.dataset.bend=controls.curve<0?'left':controls.curve>0?'right':'';
      const x=controls.curve,y=1-controls.loft*2,r=Math.max(1,Math.hypot(x,y));
      dot.style.transform='translate('+x*21/r+'px,'+y*21/r+'px)';
    }
    radar(s,seat);
  }
  return {step,invite,join:link.join,active(v){hud.hidden=!v;link.active(v)},
    openControls:controls.open,get playing(){return playing()},get joining(){return link.joining}};
}
