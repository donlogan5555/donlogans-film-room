// The movie owns the clock. A local soundtrack may lag while loading or
// seeking, but must never start, pause or reposition the movie itself.
export function companion(video,file,onFail){
  const audio=document.createElement('audio'),url=URL.createObjectURL(file);
  const remove=[];
  let closed=false,waiting=video.readyState<2,serial=0,pending=false;
  audio.preload='auto';
  audio.defaultMuted=audio.muted=true;

  function on(target,event,fn){
    target.addEventListener(event,fn);
    remove.push(()=>target.removeEventListener(event,fn));
  }
  function stop(){
    serial++;pending=false;
    audio.pause();
  }
  function close(){
    if(closed)return;
    closed=true;
    for(const off of remove)off();
    stop();
    audio.removeAttribute('src');
    audio.load();
    URL.revokeObjectURL(url);
  }
  function fail(error){
    if(closed)return;
    close();onFail?.(error);
  }
  function mix(muted,volume){
    if(closed)return;
    const level=Math.max(0,Math.min(1,volume));
    try{if(Math.abs(audio.volume-level)>.001)audio.volume=level}catch{}
    if(audio.muted!==muted)audio.muted=muted;
  }
  function align(force=false){
    const t=video.currentTime;
    if(!Number.isFinite(t))return false;
    // Calling play() at the end of a shorter track would restart it.
    if(Number.isFinite(audio.duration)&&t>=audio.duration){
      if(!audio.paused||pending)stop();
      return false;
    }
    if(audio.playbackRate!==video.playbackRate)audio.playbackRate=video.playbackRate;
    const drift=Math.abs(audio.currentTime-t);
    if(force?drift>.005:!audio.seeking&&drift>.075)audio.currentTime=t;
    return true;
  }
  async function activate(){
    if(closed||video.paused||video.ended||video.seeking||waiting)return;
    const ticket=serial;
    try{
      if(!align(audio.paused)||pending||!audio.paused)return;
      pending=true;
      await audio.play();
    }catch(error){
      if(ticket===serial&&error?.name!=='AbortError')fail(error);
    }finally{
      if(ticket===serial)pending=false;
    }
  }
  function sync(){
    if(closed||video.seeking)return;
    try{align()}catch(error){fail(error)}
  }
  on(video,'play',()=>{if(video.readyState>=2)activate()});
  on(video,'playing',()=>{waiting=false;activate()});
  on(video,'waiting',()=>{waiting=true;stop()});
  for(const event of ['pause','ended','seeking','emptied','error'])on(video,event,stop);
  on(video,'seeked',()=>{
    try{align(true)}catch(error){fail(error)}
    if(video.readyState<2)waiting=true;
    else if(video.readyState>=3)waiting=false;
    activate();
  });
  for(const event of ['timeupdate','ratechange'])on(video,event,sync);
  on(audio,'loadedmetadata',sync);
  on(audio,'playing',sync);
  on(audio,'error',()=>fail(audio.error));
  audio.src=url;
  return {close,mix,activate};
}
