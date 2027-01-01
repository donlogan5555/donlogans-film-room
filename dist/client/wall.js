import {roomSound} from './acoustics.js?v=ece37fbba9cb';
// The native player remains a separate, interactive iframe. It is never sampled
// by WebGL. The only external script is the official YouTube IFrame Player API.
const width=960,height=540;
let apiPromise;
function playerAPI(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(apiPromise)return apiPromise;
  apiPromise=new Promise((resolve,reject)=>{
    const prior=window.onYouTubeIframeAPIReady;
    const script=document.createElement('script');
    let done=false;
    function finish(){
      if(done)return;
      done=true;
      clearTimeout(timer);
      if(window.onYouTubeIframeAPIReady===ready)window.onYouTubeIframeAPIReady=prior;
      script.onerror=null;
      if(window.YT?.Player)resolve(window.YT);
      else{script.remove();reject(new Error('api-unavailable'))}
    }
    function ready(){
      try{prior?.()}finally{finish()}
    }
    const timer=setTimeout(finish,7000);
    window.onYouTubeIframeAPIReady=ready;
    script.async=true;
    script.src='https://www.youtube.com/iframe_api';
    script.onerror=finish;
    document.head.append(script);
  }).catch(error=>{apiPromise=null;throw error});
  return apiPromise;
}

// Load the official API as visitors enter the passage. Do not launch a
// player until the auditorium is visible.
export function warmProjector(){
  if(typeof HTMLIFrameElement!=='undefined')playerAPI().catch(()=>{});
}

function projection({T,eye,screen,canvas}){
  if(!screen?.geometry)return ()=>null;
  const geom=screen.geometry;
  if(!geom.boundingBox)geom.computeBoundingBox();
  const {min,max}=geom.boundingBox;
  const cx=(min.x+max.x)/2,cy=(min.y+max.y)/2,cz=(min.z+max.z)/2;
  const w=Math.min(max.x-min.x,(max.y-min.y)*width/height)/2,h=w*height/width;
  const corners=[[-w,h],[w,h],[w,-h],[-w,-h]].map(([x,y])=>new T.Vector4(cx+x,cy+y,cz,1));
  const matrix=new T.Matrix4(),prev=new T.Matrix4(),point=new T.Vector4();
  let bounds='',result=null;
  return ()=>{
    if(!screen.visible)return null;
    screen.updateWorldMatrix(true,false);
    eye.updateMatrixWorld();
    matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(screen.matrixWorld);
    const rect=canvas.getBoundingClientRect();
    const viewport=window.visualViewport;
    const left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0;
    const right=left+(viewport?.width||innerWidth),bottom=top+(viewport?.height||innerHeight);
    const key=[rect.left,rect.top,rect.width,rect.height,left,top,right,bottom].join('/');
    if(bounds===key&&matrix.equals(prev))return result;
    prev.copy(matrix);bounds=key;result=null;
    // Project in homogeneous coordinates. Retain each corner's W so the
    // browser can clip the TV naturally even when a corner is behind us.
    const p=corners.map(c=>{
      point.copy(c).applyMatrix4(matrix);
      return {x:(rect.left+rect.width/2)*point.w+point.x*rect.width/2,
              y:(rect.top+rect.height/2)*point.w-point.y*rect.height/2,w:point.w};
    });
    const [a,b,,d]=p;
    if(p.every(v=>v.w<=0)||p.every(v=>v.x<=left*v.w)||p.every(v=>v.x>=right*v.w)||
       p.every(v=>v.y<=top*v.w)||p.every(v=>v.y>=bottom*v.w))return null;
    const norm=Math.max(...p.map(v=>v.w));
    const axis=(v,n)=>[(v.x-a.x)/(norm*n),(v.y-a.y)/(norm*n),0,(v.w-a.w)/(norm*n)];
    const values=[...axis(b,width),...axis(d,height),0,0,1,0,a.x/norm,a.y/norm,0,a.w/norm];
    return result='matrix3d('+values.join(',')+')';
  };
}

export function initWall({T,eye,screen,canvas,screenId='wallPlayer',onError,onPlay,onPause,onEnd,onBlocked,onMute,onVolume}){
  const project=projection({T,eye,screen,canvas});
  const explore=document.getElementById('explore'),loading=document.getElementById('loading');
  let session=null,allowed=true,volume=68;
  const sample=roomSound(T,eye,screen);
  // YouTube exposes scalar volume via the official iframe API. Keep this
  // derived level separate from the visitor's unattenuated volume setting.
  function mix(s,force=false){
    const now=performance.now(),target=sample().gain;
    const dt=Math.max(0,now-(s.lastMix??now));
    if(!force&&dt<45)return;
    s.lastMix=now;
    s.gain=force?target:s.gain+(target-s.gain)*(1-Math.exp(-dt/190));
    const output=Math.max(1,Math.round(volume*s.gain));
    if(force||s.output!==output){
      s.output=output;s.setAt=now;
      s.player.setVolume?.(output);
    }
  }
  function current(s){return !!s&&session===s}
  function clearWatch(s){
    clearTimeout(s.timer);
    s.timer=null;
  }
  function stop(){
    const s=session;
    if(!s)return;
    session=null;
    clearWatch(s);
    try{s.player?.destroy()}catch{}
    s.node?.remove();
  }
  function fail(s,code){
    if(!current(s))return;
    stop();
    onError?.(code);
  }
  function ended(s){
    if(!current(s))return;
    if(s.loop){
      // The time check and the native ended event can report the same boundary.
      // Keep the iframe and request the bounded range again. A plain seek can
      // discard the provider's endSeconds limit.
      if(!s.started)return;
      const now=performance.now();
      s.rapid=(now-s.loopAt<500)?s.rapid+1:0;
      if(s.rapid>=2){fail(s,'repeat-failed');return}
      s.loopAt=now;
      s.restart=true;
      s.started=s.verified=s.pending=s.preroll=false;
      clearWatch(s);
      s.player.mute();
      launch(s);
      return;
    }
    if(s.trailer){
      // Each following trailer can reuse this initialized player.
      s.playing=s.pending=s.started=false;clearWatch(s);onEnd?.();
    }else{stop();onEnd?.()}
  }
  function watch(s,code){
    // Buffering and playing notifications may repeat without a valid frame.
    // Do not keep extending the deadline on a stalled excerpt.
    if(s.timer==null)s.deadline=performance.now()+(s.trailer?5200:8500);
    clearTimeout(s.timer);
    s.timer=setTimeout(()=>{
      if(!current(s))return;
      // A first seek into a long clip can stall. Retry the same bounded
      // request once. Never restart an established loop or a paused clip.
      if(!s.trailer&&s.ready&&s.submitted&&s.wanted&&s.enabled&&!s.everPlayed&&!s.retried){
        clearWatch(s);
        s.retried=true;
        s.verified=s.preroll=s.pending=s.submitted=false;
        launch(s);
      }else fail(s,code);
    },Math.max(0,s.deadline-performance.now()));
  }
  function suspend(s){
    if(s.ready&&s.submitted){
      clearWatch(s);
      if(s.playing||s.pending){
        s.pending=s.preroll=false;
        s.autoPaused=true;
        s.player.pauseVideo();
      }
    }
    if(s.playing){s.playing=false;onPause?.()}
  }
  function setSound(s){
    // A requested keyframe can briefly precede the marked in point. Only
    // restore the listener's requested sound once the excerpt is in range.
    if(!s.started||s.muted||s.resync)s.player.mute();
    else{
      mix(s,true);
      s.player.unMute();
    }
    s.pollSound=performance.now()+850;
  }
  function checkRange(s){
    // Verify the native player too, in case its own controls change the video.
    // Never release sound on an unidentified or stale stream.
    const now=performance.now();
    if(!s.verified||s.preroll||now>=s.nextIdentity){
      let id;
      try{id=new URL(s.player.getVideoUrl()).searchParams.get('v')}catch{}
      if(!id&&!s.started)return;
      if(id!==s.range.videoId){fail(s,'wrong-video');return}
      s.verified=true;s.nextIdentity=now+250;
    }
    const t=s.player.getCurrentTime?.();
    if(!Number.isFinite(t))return;
    // On restart the provider can still report the previous end position
    // during preroll. Wait silently for a valid frame, bounded by watch().
    if(t>=s.range.endSeconds){ended(s);return}
    if(t<s.range.startSeconds){
      if(s.started)fail(s,'outside-excerpt');
      return;
    }
    if(s.preroll){
      clearWatch(s);
      s.preroll=s.pending=false;
      if(!s.started||s.resync){s.started=true;s.resync=false;setSound(s)}
      if(!s.playing){s.everPlayed=s.playing=true;onPlay?.()}
    }
  }
  function launch(s){
    if(!current(s)||!s.enabled||!s.ready||!s.wanted||(s.playing&&!s.restart)||s.pending)return;
    s.pending=true;
    s.resync=s.background&&s.started;
    watch(s,'playback-timeout');
    try{
      setSound(s);
      if(!s.submitted||s.restart){
        s.submitted=true;s.restart=false;
        s.player.loadVideoById(s.range);
      }else s.player.playVideo();
    }catch{fail(s,'playback-failed')}
  }
  function state(s,code){
    if(!current(s)||!s.submitted)return;
    if(code===1){
      if(!s.enabled||document.hidden||!allowed||(!s.wanted&&(s.autoPaused||s.node?.hidden))){
        s.autoPaused=true;s.player.pauseVideo();return
      }
      s.autoPaused=false;s.wanted=s.pending=s.preroll=true;
      watch(s,'excerpt-timeout');
      checkRange(s);
    }else if(code===2){
      if(s.autoPaused){s.autoPaused=false;return}
      clearWatch(s);s.pending=s.preroll=s.wanted=false;
      if(s.playing){s.playing=false;onPause?.()}
    }else if(code===0){
      if(s.trailer&&!s.started)return;
      if(s.loop&&performance.now()-s.loopAt<500&&s.player.getCurrentTime?.()<s.range.endSeconds-.25)return;
      ended(s);
    }else if(code===3&&s.enabled&&s.wanted)watch(s,'buffer-timeout');
  }
  async function mount(s){
    s.mounting=true;
    try{
      const YT=await playerAPI();
      if(!current(s))return;
      if(!s.enabled){s.mounting=false;return}
      const shell=document.createElement('div'),target=document.createElement('div');
      shell.id=screenId;
      shell.style.cssText='position:fixed;left:0;top:0;width:960px;height:540px;transform-origin:0 0;z-index:1;pointer-events:auto;line-height:0';
      shell.hidden=!s.transform;
      shell.style.transform=s.transform||'';
      shell.append(target);
      document.body.append(shell);
      s.node=shell;
      watch(s,'iframe-timeout');
      s.player=new YT.Player(target,{
        width,height,host:'https://www.youtube-nocookie.com',
        playerVars:{autoplay:0,controls:1,playsinline:1,origin:location.origin},
        events:{
          onReady:e=>{
            if(!current(s))return;
            s.player=e.target;s.ready=true;
            clearWatch(s);
            step();launch(s);
          },
          onStateChange:e=>state(s,e.data),
          onError:e=>fail(s,e.data),
          onAutoplayBlocked:()=>{
            if(!current(s)||!s.enabled||!s.wanted)return;
            clearWatch(s);s.pending=s.preroll=s.wanted=false;
            if(s.playing){s.playing=false;onPause?.()}
            onBlocked?.();
          }
        }
      });
      const frame=s.player.getIframe?.();
      if(frame){frame.title='YouTube video player';frame.style.cssText='width:960px;height:540px;border:0;display:block'}
    }catch(e){fail(s,e.message||'player-unavailable')}
  }
  function step(show){
    // Only an explicit boolean changes the host's gate. Browser callbacks
    // and mutation observers must not revive a player during a disc preview.
    if(typeof show==='boolean')allowed=show;
    const s=session;
    if(!s)return false;
    const dialog=document.querySelector('dialog[open]');
    const room=allowed&&!document.hidden&&(!loading||loading.hidden)&&
      !document.body.classList.contains('cinema-open');
    // The seat picker floats over the TV without touching its playback.
    const walk=room&&!explore?.hidden&&(!dialog||dialog.id==='seating');
    const transform=walk?project():null;
    // Only explicitly selected clips may start out of sight or play behind
    // the catalogue, a case or its reader. The picture stays on the TV.
    const browsing=s.background&&room&&(!dialog||['reader','arrange','seating'].includes(dialog.id));
    if(!browsing&&(!walk||(!transform&&!s.submitted))){
      if(s.enabled){
        s.enabled=false;
        if(s.node)s.node.hidden=true;
        suspend(s);
      }
      return false;
    }
    if(s.node)s.node.hidden=!transform;
    if(transform!==s.transform){
      s.transform=transform;
      if(transform&&s.node)s.node.style.transform=transform;
    }
    if(!s.enabled){
      s.enabled=true;
      if(!s.mounting)mount(s);
      else launch(s);
    }
    if((s.playing&&s.started)||s.preroll)checkRange(s);
    if(current(s)&&s.started&&!s.resync&&onMute&&performance.now()>=s.pollSound){
      s.pollSound=performance.now()+250;
      const level=s.player.getVolume?.();
      const muted=level===0||s.player.isMuted?.();
      // A fresh muted iframe can report YouTube's default of 100. Carry
      // the chosen room level into the next disc or unmute action.
      if(muted===false&&Number.isFinite(level)&&level>0&&level!==s.output&&
         !s.muted&&performance.now()-s.setAt>350){
        volume=level;onVolume?.(volume);mix(s,true);
      }
      if(typeof muted==='boolean'&&muted!==s.muted){s.muted=muted;onMute(muted)}
    }
    if(current(s)&&s.started&&!s.muted&&s.playing)mix(s,s.gain==null);
    return current(s)&&!!transform;
  }
  function load({id,start=0,end},muted=true,{background=false,loop=false,trailer=false}={}){
    if(trailer&&session?.trailer&&session.ready&&/^[-_a-zA-Z0-9]{11}$/.test(id)&&start>=0&&end>start){
      const s=session;
      clearWatch(s);s.player.mute();
      s.range={videoId:id,startSeconds:start,endSeconds:end};
      s.muted=!!muted;s.playing=s.started=s.submitted=s.pending=s.preroll=s.verified=false;
      s.autoPaused=false;s.wanted=true;s.nextIdentity=0;
      launch(s);return step();
    }
    stop();
    if(!screen?.geometry||typeof id!=='string'||!/^[-_a-zA-Z0-9]{11}$/.test(id)||
       !Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start){
      onError?.('invalid-excerpt');return false;
    }
    session={range:{videoId:id,startSeconds:start,endSeconds:end},wanted:true,muted:!!muted,
      background:background===true,loop:loop===true,trailer};
    return step();
  }
  function pause(){
    if(!session)return;
    session.wanted=false;suspend(session);
  }
  function play(){
    if(!session)return;
    session.wanted=true;
    step();if(session)launch(session);
  }
  function mute(muted=true){
    const s=session;if(!s)return;
    s.muted=!!muted;
    if(s.ready)setSound(s);
  }
  function setVolume(next){
    if(!Number.isFinite(next))return;
    if(next<=0){mute(true);return}
    volume=Math.min(100,Math.max(1,Math.round(next)));
    mute(false);
  }
  document.addEventListener('visibilitychange',step);
  // A dialog or inspection can stop the room's animation loop between frames.
  // Suspend immediately, even if the next walk-mode tick is a long way off.
  if(typeof MutationObserver!=='undefined'){
    const observer=new MutationObserver(changes=>{
      if(session&&changes.some(c=>c.target===explore||c.target===loading||c.target.tagName==='DIALOG'))step();
    });
    observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});
  }
  window.addEventListener('pagehide',stop);
  return {load,step,pause,play,mute,stop,setVolume,wantsPlay:()=>!!session?.wanted};
}
