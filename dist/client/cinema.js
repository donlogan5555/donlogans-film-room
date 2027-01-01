// A small on-air programme uses the official player for unscored dialogue and action.
// Full scenes from the catalogue are external YouTube links.
import {initWall} from './wall.js?v=03340582a8a3';
import {roomSound,localStereo} from './acoustics.js?v=03340582a8a3';
import {clips} from './scenes.js';
import {discFor,discStatus,canPlay,broadcast} from './disc-program.js';
import {drawProfile} from './letterboxd.js';
import {films} from './disc-scenes.js';
const hrefFor=id=>'https://www.youtube.com/watch?v='+id;
const viewsFor=n=>(Math.floor(n/100000)/10).toLocaleString('en-US')+'M+ views';
const studio=clips.map(c=>({
  ...c, title:c.film, sub:c.scene, href:hrefFor(c.id), viewsLabel:viewsFor(c.views)
}));
function caseClips(q,target){
 target.replaceChildren();target.hidden=!q.href;
 if(!q.href)return;
 const a=document.createElement('a'),label=document.createElement('strong'),caption=document.createElement('small');
 a.href=q.href;a.target='_blank';a.rel='noopener noreferrer';
 label.textContent=q.scene+' ↗';
 caption.textContent=q.kind==='search'?'Search YouTube · No direct clip':q.provider==='TCM'?'Related videos · TCM (US)':(q.channel||'Scene')+' · '+(q.provider||'YouTube');
 a.title=q.title+' · '+q.scene;
 a.append(label,caption);target.append(a);
}
export function initCinema({T,scene,eye,renderer,canvas,el,redraw,resetViewer}){
 const onAir=broadcast;
 const unavailableHere=new Set();
 let screen;
 scene.traverse(o=>{if(o.isMesh && (o.material?.name==='mountains'||/^Night.programme/i.test(o.name)))screen=o});
 const original=screen?.material.map;
 const mini=document.createElement('div');
 mini.id='tvDock';mini.className='glass';
 mini.innerHTML='<button id="tvName" title="Open the TV player (T)"><span></span><strong></strong></button><button id="tvPlay"></button><button id="tvSound">Sound on</button><button id="tvNext" title="Next clip (N)" aria-label="Next clip">Next <kbd>N</kbd></button>';
 document.body.append(mini);
 const direct=document.createElement('a');
 direct.id='tvDirect';direct.target='_blank';direct.rel='noopener noreferrer';direct.textContent='YouTube ↗';
 el('tvSound').after(direct);direct.hidden=true;
 const volume=document.createElement('input');
 volume.type='range';volume.min=0;volume.max=100;volume.step=1;volume.value=68;
 volume.id='tvVolume';volume.setAttribute('aria-label','TV volume');
 el('tvSound').after(volume);
 const modal=document.createElement('dialog');modal.id='tvRoom';modal.setAttribute('aria-labelledby','screenTitle');
 modal.innerHTML='<div class="tv-top"><h2 id="screenTitle">Screening room</h2><button id="tvExit">Back to room <kbd>Esc</kbd></button></div>'+
 '<div class="tv-grid"><div class="tv-left"><div id="tvScreen"><video id="projection" playsinline muted controls preload="auto"></video><div id="tvSlate" hidden><a id="openScene" target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a></div></div>'+
 '<div class="tv-caption"><span id="clipCount"></span><h3 id="clipName"></h3><p id="tvNotice" role="status"></p></div>'+
 '<div class="tv-actions"><button id="clipPrev">Previous <kbd>B</kbd></button><button id="clipPlay">Play</button><button id="clipSound">Sound on</button><button id="clipNext">Next clip <kbd>N</kbd></button><button id="clipFull">Full screen</button></div></div>'+
 '<div class="tv-right"><div id="tvTabs"></div><div id="tvList"></div><div id="tvCredit"><p>Select a scene and choose Watch in room. Press M for sound. Links open separately.</p></div><div class="tv-upload"><button id="tvFile">Add your clips</button><input type="file" id="clipInput" accept="video/*" multiple hidden><p>Your files stay on this device for this visit.</p></div></div></div>';
 document.body.append(modal);
 const video=el('projection'),player=el('tvScreen');
 video.defaultMuted=true;video.muted=true;video.volume=.5;
 const sample=roomSound(T,eye,screen),stereo=localStereo(video);
 let localLevel=.5,output=.5,localGain=1;
 function localMix(dt=0){
   const {gain,pan}=modal.open?{gain:1,pan:0}:sample();
   localGain=dt>0?localGain+(gain-localGain)*(1-Math.exp(-dt/.19)):gain;
   stereo.move(pan);
   const v=localLevel*localGain;
   if(Math.abs(output-v)>.0006||v===0||localGain===1){
     output=v;
     if(video.volume!==v)video.volume=v;
   }
 }
 function startStereo(){if(mode==='own')stereo.activate()}
 window.addEventListener('pointerdown',startStereo,true);
 window.addEventListener('keydown',startStereo,true);
 // Keep one player in fullscreen across source changes. The native iOS player is a fallback.
 const fullControls=document.createElement('div');fullControls.id='fullControls';
 fullControls.innerHTML='<button id="fullPrev" title="Previous clip (B)">Previous <kbd>B</kbd></button><button id="fullNext" title="Next clip (N)">Next <kbd>N</kbd></button><button id="fullExit">Exit fullscreen</button>';
 player.append(fullControls);
 const own=[];
 const assigned=new Map(),urls=new Set();
 let inspected=null,loaded=null;
 let idle=true,lastGood=null;
 const isDisc=()=>!!loaded&&playlist.length===1&&playlist[0]===loaded;
 let mode='wall',playlist=[],index=0,blocked=false;
 const covers=new Map();
 function sleeve(n){
   if(covers.has(n))return covers.get(n);
   const item=scene.getObjectByName('case'+('00'+n).slice(-3));let cover;
   item?.traverse(node=>{if(node.isMesh&&/front/i.test(node.material.name))cover=node.material.map?.image});
   if(cover)covers.set(n,cover);
   return cover;
 }
 const content=document.createElement('canvas');content.width=1280;content.height=584;
 const ctx=content.getContext('2d',{alpha:false});
 const texture=new T.CanvasTexture(content);texture.colorSpace=T.SRGBColorSpace;
 texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
 if(screen){
   // GLTF images have an upper-left origin. Fit the original crop to a new 2.19:1 frame.
   const g=screen.geometry=screen.geometry.clone(),uv=g.attributes.uv;
   let minU=1,minV=1,maxU=0,maxV=0;
   for(let i=0;i<uv.count;i++){minU=Math.min(minU,uv.getX(i));maxU=Math.max(maxU,uv.getX(i));minV=Math.min(minV,uv.getY(i));maxV=Math.max(maxV,uv.getY(i))}
   texture.flipY=false;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-minU)/(maxU-minU),(uv.getY(i)-minV)/(maxV-minV));
   uv.needsUpdate=true;screen.material.map=texture;screen.material.needsUpdate=true;
 }
 function still(){
   if(idle){
     drawProfile(ctx);
     el('tvSlate').style.backgroundImage='url('+content.toDataURL('image/jpeg',.91)+')';
     texture.needsUpdate=true;redraw();return;
   }
   const q=playlist[index],art=original?.image;ctx.fillStyle='#06121b';ctx.fillRect(0,0,1280,584);
   if(art){const height=art.width*584/1280;ctx.drawImage(art,0,(art.height-height)*.48,art.width,height,0,0,1280,584)}
   if(q?.href||isDisc()){
    const cover=sleeve(q.caseNumber);
    const g=ctx.createLinearGradient(0,0,1190,530);g.addColorStop(0,'#0b141ef8');g.addColorStop(.52,'#07141de7');g.addColorStop(1,'#192534a5');ctx.fillStyle=g;ctx.fillRect(0,0,1280,584);
    ctx.textAlign='left';ctx.fillStyle='#f4c489';ctx.font='bold 22px sans-serif';ctx.fillText(isDisc()?'D I S C     /     '+q.year+'     ·     '+(failed?'UNAVAILABLE':'READY'):(mode==='wall'?'O N   A I R     /     ':'Y O U T U B E    /    P O P U L A R    S C E N E S     /     ')+String(index+1).padStart(2,'0'),85,106);
    ctx.fillStyle='#fff5e4';ctx.font='74px Georgia, serif';
    if(ctx.measureText(q.title).width>765){
      const words=q.title.split(' '),lines=['',''];
      let i=0;ctx.font='58px Georgia, serif';
      for(const word of words){
       if(!i && ctx.measureText((lines[0]+' '+word).trim()).width>680)i=1;
       lines[i]+=(lines[i]?' ':'')+word;
      }
      ctx.fillText(lines[0],82,210,723);ctx.fillText(lines[1],82,277,723);
    }else ctx.fillText(q.title,82,252,721);
    ctx.font='32px sans-serif';ctx.fillStyle='#f7f4ed';ctx.fillText(q.scene,85,351,705);
    ctx.font='24px sans-serif';ctx.fillStyle='#f6ca89';ctx.fillText(isDisc()?(failed?'Clip unavailable · Try again or add your own':'T   Screening room'):'T   Screening room        N   Next clip',85,488,717);
    if(cover){ctx.save();ctx.shadowBlur=46;ctx.shadowColor='#000c';ctx.shadowOffsetY=16;ctx.drawImage(cover,860,76,342,433);ctx.restore()}
    el('tvSlate').style.backgroundImage='url('+content.toDataURL('image/jpeg',.91)+')';
    if(mode==='wall'&&!failed){
      ctx.fillStyle='#030405';ctx.fillRect(0,0,1280,584);
    }
   }
   texture.needsUpdate=true;redraw();
 }
 let generation=0,frameId=null,watchdog=null,lastFrame=0,lastTime=-1;
 function paint(){
   if(mode!=='own'||video.readyState<2||!video.videoWidth)return;
   const r=Math.min(1280/video.videoWidth,584/video.videoHeight),w=r*video.videoWidth,h=r*video.videoHeight;
   ctx.fillStyle='#020406';ctx.fillRect(0,0,1280,584);
   ctx.drawImage(video,(1280-w)/2,(584-h)/2,w,h);
   lastTime=video.currentTime;texture.needsUpdate=true;redraw();
 }
 function stopFrames(){
  if(frameId!==null)video.cancelVideoFrameCallback?.(frameId);
  clearInterval(watchdog);watchdog=null;frameId=null;
 }
 function startFrames(){
  stopFrames();
  if(video.paused||mode==='studio')return;
  const token=generation;
  function frame(){
    if(token!==generation||video.paused)return;
    lastFrame=performance.now();paint();
    frameId=video.requestVideoFrameCallback(frame);
  }
  if(video.requestVideoFrameCallback)frameId=video.requestVideoFrameCallback(frame);
  // Some browsers stop delivering decoded-frame callbacks when the dialog is closed.
  watchdog=setInterval(()=>{
    if(token!==generation||video.paused||document.hidden||lastTime===video.currentTime)return;
    if(!video.requestVideoFrameCallback||performance.now()-lastFrame>125)paint();
  },42);
 }
 const unavailable='This clip cannot play in this browser. Try the next clip or add an MP4.';
 function playbackNotice(){
  if(isDisc())return discStatus(loaded);
  return mode==='wall'?playlist[index].channel+' · Watch on the TV when you return to the room.':'';
 }
 async function listen(){
  if(mode==='studio')return;
  const token=generation;
  try{await video.play()}
  catch(e){
   if(token!==generation||e.name==='AbortError')return;
   blocked=!video.error&&e.name!=='NotSupportedError';
   el('tvNotice').textContent=blocked?'Press Play to start this clip.':unavailable;
  }
  if(token===generation)sync();
 }
 const soundButtons=[el('tvSound'),el('clipSound'),el('caseSound')];
 function syncSound(){
   if(idle){el('clipSound').hidden=true;return}
   const quiet=mode==='wall'?silent:video.muted||video.volume===0;
   volume.hidden=mode==='studio'||failed;
   volume.value=quiet?0:mode==='wall'?level:Math.round(localLevel*100);
   volume.title=quiet?'TV muted · M for sound':'TV volume · '+volume.value+'%';
   for(const b of soundButtons){
     b.hidden=mode==='studio';
     b.textContent=quiet?'Sound on':'Mute';
     b.title=(quiet?'Unmute TV':'Mute TV')+' (M)';
   }
 }
 function toggleSound(){
   audioChosen=true;
   if(mode==='wall'){silent=!silent;wall.mute(silent);if(!silent&&(blocked||!running))watchWall();sync();return}
   if(mode==='studio')return;
   const quiet=mode==='wall'?silent:video.muted||video.volume===0;
   if(quiet&&video.volume===0){localLevel=.5;localMix()}
   video.muted=silent=!quiet;
   if(quiet&&blocked)listen();
   syncSound();
 }
 volume.oninput=()=>{
   audioChosen=true;
   const v=Number(volume.value);
   if(mode==='wall'){
     if(v>0)level=v;
     silent=v===0;wall.setVolume(v);
     if(v>0&&blocked)watchWall();
   }else if(mode==='own'){if(v>0)localLevel=v/100;localMix();video.muted=silent=v===0}
   syncSound();
 };
 for(const b of soundButtons)b.onclick=toggleSound;
 video.addEventListener('volumechange',()=>{
   if(mode==='own'&&Math.abs(video.volume-output)>.001){
     localLevel=output=video.volume;
   }
   syncSound();
 });
 function syncCase(){
  const q=playlist[index];
  const show=!idle&&mode!=='studio'&&q&&!failed;
  el('casePlayback').hidden=!show;
  if(!show)return;
  const playing=mode==='wall'?running:!video.paused;
  const state=blocked?'Press Play on the TV':playing?'Now playing':mode==='wall'&&wall.wantsPlay()?'Loading':'Paused';
  const status=state+' · '+q.title;
  if(el('caseStatus').textContent!==status)el('caseStatus').textContent=status;
 }
 function sync(){
  mini.hidden=idle;
  syncCase();
  const q=playlist[index];if(!q)return;
  if(idle){
    video.hidden=true;el('tvSlate').hidden=false;
    el('clipCount').textContent='DonLogan’s Film Room';
    el('clipName').textContent='Pick a film to play on the TV';
    el('tvNotice').textContent='Choose a clip here or pick up a case in the room.';
    for(const id of ['clipPrev','clipPlay','clipNext','clipSound','clipFull','openScene','tvCredit'])el(id).hidden=true;
    for(const b of el('tvList').children)b.setAttribute('aria-pressed','false');
    return;
  }
  el('openScene').hidden=false;
  const link=mode==='studio',live=mode==='wall',active=live?running:!video.paused&&!video.error,txt=link?'Open':active?'Pause':live&&failed?'Retry':video.error?'Retry':'Play';
  syncSound();
  el('tvPlay').textContent=txt;el('tvPlay').title=link?'View scene information':txt+' (K)';
  mini.classList.toggle('needs-play',blocked||failed||!!video.error);
  direct.hidden=!(live&&failed||isDisc()&&link);
  if(q.href){direct.href=q.href;direct.textContent=q.kind==='search'?'Search ↗':(q.provider||'YouTube')+' ↗'}
  el('tvPlay').hidden=isDisc()&&link;
  el('tvNext').hidden=isDisc();
  el('clipNext').hidden=el('clipPrev').hidden=el('fullPrev').hidden=el('fullNext').hidden=isDisc();
  el('tvName').title=q.title+' · '+(isDisc()?discStatus(q):'Screening room (T)');
  if(failed&&live)el('tvSound').hidden=true;
  if(live&&!inView&&!failed&&!running&&!blocked&&wall.wantsPlay()){el('tvPlay').textContent='Loading';el('tvPlay').title='Loading this clip'}
  el('clipPlay').hidden=link;el('clipPlay').textContent=txt+'  ·  K';el('clipFull').hidden=link||live;
  if(live){el('clipPlay').textContent=failed?'Retry in room':'Watch in room';el('clipSound').hidden=failed}
  el('tvName').querySelector('span').textContent=link?'TV · YouTube':live?(failed?'TV · Unavailable':blocked?'TV · Press play':'On air · '+(index+1)+'/'+playlist.length):'TV · Local';
  if(isDisc())el('tvName').querySelector('span').textContent=failed?'Clip unavailable':blocked?'Press Play':active?'Now playing':'Disc · '+q.year;
  el('tvName').querySelector('strong').textContent=q.title;
  el('clipName').textContent=q.title;el('clipCount').textContent=(index+1)+' / '+playlist.length+'   ·   '+q.sub;
  el('tvSlate').hidden=!q.href;video.hidden=!!q.href;el('tvCredit').hidden=mode!=='wall';
  if(q.href){
    const site=q.provider||'YouTube';
    el('openScene').href=q.href;
    el('openScene').textContent=q.kind==='search'?'Search YouTube ↗':q.provider==='TCM'?'Related videos on TCM ↗':'Watch on '+site+' ↗';
    el('openScene').setAttribute('aria-label',(q.kind==='search'?'Search for ':'Watch ' )+q.title+' — '+q.scene+' on '+site+' in a new tab');
  }
  for(const [i,b] of Array.from(el('tvList').children).entries())b.setAttribute('aria-pressed',String(i===index));
 }
 function choose(i,auto=true){
   wall.stop();idle=failed=running=inView=false;

   if(!playlist.length)return;
   index=(i+playlist.length)%playlist.length;
   const q=playlist[index];generation++;stopFrames();lastTime=-1;lastFrame=0;blocked=false;video.pause();
   el('tvNotice').textContent=isDisc()?discStatus(q):mode==='studio'?q.channel+'   ·   '+q.viewsLabel+'   ·   Opens on YouTube in a new tab.':playbackNotice();
   video.hidden=!!q.href;
   still();
   video.removeAttribute('src');video.load();
   if(mode==='wall')wall.load(q,silent,{background:true,loop:true});
   else if(mode==='own'){video.loop=true;video.muted=silent;video.src=q.src;video.load();localMix();if(auto)listen()}
   sync();
   const list=el('tvList'),row=list.children[index];
   if(row&&modal.open){
     const delta=row.getBoundingClientRect().top-list.getBoundingClientRect().top;
     if(delta<0)list.scrollTop+=delta;
     else if(delta+row.offsetHeight>list.clientHeight)list.scrollTop+=delta+row.offsetHeight-list.clientHeight;
   }
 }
 function showList(kind,startIndex=0,standby=false){
  if(kind==='disc'&&!loaded)return;
  mode=kind==='disc'?(loaded.kind==='local'?'own':loaded.kind==='wall'?'wall':'studio'):kind;
  playlist=kind==='disc'?[loaded]:kind==='studio'?studio:kind==='wall'?onAir:own;index=0;
  const tabs=el('tvTabs');tabs.replaceChildren();
  const names=[...(loaded?[['disc','Disc']]:[]),['wall','Clips · '+onAir.length],['studio','Links · '+studio.length],...(own.length?[['own','Your clips']]:[])];
  for(const [id,name] of names){
    const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',String(id===kind));
    b.onclick=()=>{if(id!==kind)showList(id)};tabs.append(b)
  }
  el('tvList').replaceChildren(...playlist.map((q,k)=>{
    const b=document.createElement('button');
    const n=document.createElement('span');n.textContent=(k+1+'').padStart(2,'0');
    const label=document.createElement('strong');label.textContent=q.title;
    const sub=document.createElement('small');sub.textContent=q.sub;
    b.append(n,label,sub);
    if(q.viewsLabel){
      const count=document.createElement('em');
      count.textContent=q.viewsLabel.replace(' views','');count.title=q.viewsLabel;
      b.append(count);b.title=q.title+' • '+q.scene+' • '+q.channel;
    }
    b.onclick=()=>choose(k);return b
  }));
  if(standby){still();sync()}else choose(startIndex);
 }
 function open(){

  if(modal.open||el('explore').hidden||document.querySelector('dialog[open]'))return;
  if(document.pointerLockElement)document.exitPointerLock();
  document.body.classList.add('cinema-open');modal.showModal();sync();
  const row=el('tvList').children[index];
  if(row)el('tvList').scrollTop=row.offsetTop-el('tvList').children[0].offsetTop;
 }
 function leaveFullscreen(){
  if(document.fullscreenElement===player||document.fullscreenElement===video)document.exitFullscreen()?.catch(()=>{});
  else if(video.webkitDisplayingFullscreen)video.webkitExitFullscreen?.();
 }
 function close(){leaveFullscreen();if(modal.open)modal.close();document.body.classList.remove('cinema-open');canvas.focus();redraw()}
 modal.onclose=()=>{if(modal.open)return;document.body.classList.remove('cinema-open');canvas.focus();redraw()};
 modal.onclick=e=>{if(e.target===modal)close()};
 el('tvButton').onclick=el('tvName').onclick=open;el('tvExit').onclick=close;
 function watchWall(){
  const watchHere=modal.open;
  if(watchHere)close();
  // Resuming a case's background clip must leave a visitor where they are.
  if((watchHere||!isDisc())&&!el('explore').hidden&&!inView&&!wall.wantsPlay())resetViewer();
  if(failed)choose(index);
  blocked=false;wall.step(true);wall.play();
 }
 function toggle(){
  if(mode==='wall'){if(running&&!modal.open)wall.pause();else watchWall();sync();return}
  if(mode==='studio'){open();return}
  if(video.error)choose(index);else if(video.paused)listen();else video.pause()
 }
 el('tvPlay').onclick=el('clipPlay').onclick=toggle;
 el('clipNext').onclick=el('tvNext').onclick=el('fullNext').onclick=()=>choose(index+1);
 el('clipPrev').onclick=el('fullPrev').onclick=()=>choose(index-1);
 el('fullExit').onclick=leaveFullscreen;
 el('clipFull').onclick=async()=>{
  try{
   if(player.requestFullscreen&&document.fullscreenEnabled)await player.requestFullscreen();
   else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();
   else if(video.requestFullscreen)await video.requestFullscreen();
   else throw Error();
  }catch{el('tvNotice').textContent='Use the full-screen control on the video.'}
 };
 el('tvFile').onclick=()=>el('clipInput').click();
 el('clipInput').onchange=e=>{
   const first=own.length,selection=Array.from(e.target.files||[]);
   e.target.value='';
   if(!selection.length)return;
   for(const f of selection){
    if(!f.size||!(/^video\//i.test(f.type)||(!f.type&&/\.(mp4|m4v|webm|mov|ogv|ogg|mkv)$/i.test(f.name))))continue;
    own.push({title:f.name.replace(/\.[^.]+$/,'')||f.name,sub:'Local file',src:URL.createObjectURL(f)});
   }
   if(first===own.length){el('tvNotice').textContent='Choose a video file such as MP4 or WebM.';return}
   showList('own',first);
 };
 window.addEventListener('pagehide',e=>{if(!e.persisted){stopFrames();for(const clip of own)URL.revokeObjectURL(clip.src)}});
 video.addEventListener('loadeddata',()=>{paint()});
 video.addEventListener('seeked',paint);
 function rememberPlaying(){
   lastGood={q:playlist[index],list:isDisc()?'disc':mode,index};
 }
 video.addEventListener('playing',()=>{if(mode==='own'&&!video.paused){rememberPlaying();blocked=false;el('tvNotice').textContent=playbackNotice();paint();startFrames()}sync()});
 video.addEventListener('pause',()=>{if(video.paused)stopFrames();sync()});
 function recoverSelection(){
   // A provider may reject an otherwise valid clip. Only fall back to
   // something that actually started, never to an unrelated title.
   const prior=lastGood;lastGood=null;
   if(inspected?.position===loaded.position)hint.textContent='This clip could not play here. Try the link or add your own clip.';
   if(loaded.kind==='local'&&assigned.get(loaded.position)?.src===loaded.src){
     if(prior?.q.src&&prior.q.position===loaded.position&&prior.q.src!==loaded.src){
       assigned.set(loaded.position,{src:prior.q.src,name:prior.q.sub});
     }else assigned.delete(loaded.position);
   }
   if(prior&&prior.q!==loaded&&(!prior.q.id||!unavailableHere.has(prior.q.id))){
     loaded=prior.list==='disc'?prior.q:null;
     showList(prior.list,prior.index);return;
   }
   generation++;wall.stop();stopFrames();video.pause();video.removeAttribute('src');video.load();
   loaded=null;idle=true;failed=running=blocked=inView=false;showList('wall',0,true);
 }
 video.addEventListener('ended',()=>{if(mode==='own'&&video.ended){video.currentTime=0;listen()}});
 video.addEventListener('error',()=>{if(mode==='own'&&video.error&&video.getAttribute('src')){
   if(isDisc()){recoverSelection();return}
   failed=true;stopFrames();el('tvNotice').textContent=unavailable;still();sync();
 }});
 window.addEventListener('keydown',e=>{
   if(document.body.dataset.away)return;
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target?.matches?.('input,select,textarea,[contenteditable="true"]'))return;
   const key=e.code||'Key'+String(e.key).toUpperCase();
   const inCase=!el('inspect').hidden;
   if(!modal.open&&document.querySelector('dialog[open]')&&!el('reader')?.open)return;
   if((idle||(!modal.open&&el('explore').hidden&&!inCase))&&key!=='KeyT')return;
   if(!modal.open&&el('explore').hidden&&(!inCase||!['KeyM','KeyK'].includes(key)))return;
   const f={KeyT:modal.open?close:open,KeyM:mode!=='studio'?toggleSound:null,KeyN:isDisc()?null:()=>choose(index+1),KeyB:isDisc()?null:()=>choose(index-1),KeyK:mode!=='studio'?toggle:null}[key];
   if(f){e.stopImmediatePropagation();e.preventDefault();f()}
 },true);
 // Quiet walkthroughs start muted before any player is created. The visitor
 // can still turn sound on, and no setting carries over to the regular URL.
 let silent=true,running=false,failed=false,inView=false,level=68;
 let audioChosen=new URLSearchParams(location.search).get('muted')==='1';
 const wall=initWall({T,eye,screen,canvas,
   onPlay(){if(mode!=='wall'||idle)return;rememberPlaying();unavailableHere.delete(playlist[index].id);running=true;failed=blocked=false;sync()},
   onMute(muted){if(mode==='wall'){silent=muted;audioChosen=true;sync()}},
   onVolume(value){if(mode==='wall'){level=value;syncSound()}},
   onPause(){running=false;sync()},
   onBlocked(){blocked=true;running=false;sync()},
   onEnd(){if(mode==='wall'&&!idle)choose(index)},
   onError(code){
     if(mode!=='wall')return;
     console.warn('TV clip unavailable',playlist[index].title,code);
     unavailableHere.add(playlist[index].id);
     if(isDisc()){recoverSelection();return}
     running=blocked=inView=false;failed=true;sync();
     el('tvNotice').textContent='This scene could not play here. Retry or use the YouTube link.';still();
   }
 });
 el('explore').appendChild(mini);showList('wall',0,true);
 const openPopular=()=>{
   if(location.hash!=='#tv'||el('explore').hidden)return;
   if(mode!=='studio'||isDisc())showList('studio');
   open();
 };
 window.addEventListener('hashchange',openPopular);
 if(location.hash==='#tv')requestAnimationFrame(openPopular);
 const assign=el('assignClip'),file=el('discFile'),hint=el('discHint');
 function describeDisc(item,position=item.films[0].position){
   const q=discFor(item,position,assigned);
   inspected={item,position:q.position};
   assign.textContent=q.kind==='local'?'Replace disc clip':'Add a clip for this film';
   hint.textContent=unavailableHere.has(q.id)?'This clip failed to play here. Retry or follow the scene link.':discStatus(q);
   caseClips(q,el('caseClips'));
   el('insertDisc').title='Watch on TV · '+q.title+' (I)';
   el('insertDisc').hidden=!canPlay(q);
   if(canPlay(q)){
     if(!audioChosen){silent=false;audioChosen=true}
     // Rereading a sleeve or selecting the current disc keeps its playhead.
     if(!isDisc()||loaded.position!==q.position||loaded.src!==q.src||failed){
       loaded=q;showList('disc');
     }
   }
   syncCase();
 }
 assign.onclick=()=>file.click();
 file.onchange=()=>{
   const f=file.files?.[0];file.value='';
   if(!f||!inspected)return;
   if(!f.size||(!f.type.startsWith('video/')&&!/\.(mp4|m4v|webm|ogg|ogv|mov)$/i.test(f.name))){hint.textContent='Choose a playable video file.';return}
   const {item,position}=inspected;
   const clip={name:f.name,src:URL.createObjectURL(f)};
   urls.add(clip.src);
   assigned.set(position,clip);
   describeDisc(item,position);
 };
 window.addEventListener('pagehide',e=>{if(!e.persisted)for(const url of urls)URL.revokeObjectURL(url)});
 let resumeOwn=false;
 return {
   idle:()=>idle,
   availability(n){
     if(assigned.has(Number(n)))return 'local';
     const q=films[Number(n)];
     if(q?.kind==='wall'&&unavailableHere.has(q.id))return 'failed';
     return null;
   },
   describeDisc,
   prepareDisc(){
     // Seating is a camera move. Keep the existing playhead through it.
     if(!isDisc()||loaded.position!==inspected.position)describeDisc(inspected.item,inspected.position);
     if(blocked||!running&&mode==='wall'&&!wall.wantsPlay())wall.play();
     if(mode==='own'&&video.paused)listen();
   },
   playDisc(entry,cancel){
     sync();
   },
   tick(dt,away=false){
     if(away){
       wall.step(false);
       if(mode==='own'&&!video.paused){resumeOwn=true;video.pause()}
       return;
     }
     if(resumeOwn){resumeOwn=false;if(mode==='own')listen()}
     if(mode==='own')localMix(dt);
     if(!idle&&mode==='wall'&&!failed){
       const visible=wall.step(!modal.open);
       if(visible!==inView){inView=visible;sync()}
     }
   },
   playing(){return running||(mode==='own'&&!video.paused&&!video.ended&&!video.error)}
 }
}
