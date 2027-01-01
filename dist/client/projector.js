import {companion} from './companion.js?v=03340582a8a3';
import {readMkvAudio} from './mkv-info.js?v=03340582a8a3';
import {roomSound,localStereo} from './acoustics.js?v=03340582a8a3';

// Public poster art is the same sheet used by the street. File references and
// playback positions exist only in memory, and never enter guest messages.
const posters=['The Matrix','They Live','Suspiria','Yi Yi','Decision to Leave','Double Indemnity','Eephus','The Death of Stalin','The Great Beauty','Out of Sight','Under the Silver Lake','All About Eve'];
const normal=s=>s.toLowerCase().replace(/\W|_/g,'');
export function matchFilm(filename){
 const key=normal(filename);
 return posters.find(title=>key.includes(normal(title)))||
   filename.replace(/\.[^.]+$/,'').replace(/[._]+/g,' ').trim().slice(0,90);
}
function clock(value){
 const n=Math.max(0,Math.floor(value||0)),m=Math.floor(n/60);
 return (m>=60?Math.floor(m/60)+':':'')+String(m%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
}
export function localProjector({T,eye,screen,redraw,flash,report,isQuiet,choose,onMuted}){
 const files=[],copies=new Map(),art=screen.material.map,sample=roomSound(T,eye,screen);
 // Fit the picture within a black 16:9 screen, hiding the wall behind the bars.
 let backing;
 if(screen.geometry&&screen.add){
   backing=new T.Mesh(screen.geometry,new T.MeshBasicMaterial({color:0x000000}));
   backing.position.z=-.005;backing.visible=false;screen.add(backing);
 }
 const wrap=document.createElement('div');
 wrap.id='reelBar';wrap.hidden=true;
 wrap.innerHTML='<span></span><input type="range" min="0" step="1" value="0" aria-label="Movie position"><output></output>';
 document.body.append(wrap);
 const seek=wrap.querySelector('input'),time=wrap.querySelector('output'),name=wrap.querySelector('span');
 const picker=document.createElement('input');picker.type='file';picker.multiple=true;
 picker.accept='video/*,.mp4,.m4v,.mov,.mkv,.webm,.ogv,.avi';picker.hidden=true;
 document.body.append(picker);
 const audioFile=document.createElement('input');audioFile.type='file';audioFile.hidden=true;
 audioFile.accept='audio/*,.m4a,.aac,.mp3,.wav,.ogg,.flac';document.body.append(audioFile);
 let requested='',run,level=.92,spatial=false;
 function setTrack(a,file){
   if(a!==run||!a)return;
   a.companion?.close();a.companion=null;
   a.item.track=file;
   if(file){
     a.companion=companion(a.video,file,err=>{
       if(a!==run)return;
       setTrack(a,null);
       flash(err?.name==='NotAllowedError'?'Select the audio again while the movie is playing.':'This soundtrack could not play. Try an AAC, M4A or MP3 track.');
     });
   }
   a.sound(isQuiet());a.companion?.activate();
 }
 function openTrack(){
   const a=run;audioFile.value='';
   audioFile.onchange=()=>{
     if(a!==run||!audioFile.files?.length)return;
     setTrack(a,audioFile.files[0]);
     flash('Separate audio linked to this movie. Press M to toggle sound.');
     audioFile.value='';
   };
   audioFile.click();
 }
 function open(title=''){requested=title;picker.value='';picker.click()}
 picker.onchange=()=>{
   const selected=Array.from(picker.files||[]).filter(f=>f.size&&(/\.(mp4|mov|mkv|webm|m4v|ogv|avi)$/i.test(f.name)||f.type.startsWith('video/')));
   if(!selected.length){flash('Choose a movie file from your device.');return}
   const loaded=selected.map(file=>{
     const title=matchFilm(file.name)||file.name;
     const copy=(copies.get(title)||0)+1;
     copies.set(title,copy);
     const item={file,title,copy,scene:'Local movie',resume:0};
     files.push(item);return item;
   });
   choose(loaded.find(f=>f.title===requested)||loaded[0]);
   picker.value='';
 };
 const label=item=>copies.get(item.title)>1?item.copy+' · '+item.title:item.title;
 function list(parent,search){
   const q=normal(search);
   const available=posters.filter(t=>!copies.has(t)).map(title=>({title}));
   for(const item of [...files,...available]){
     const {title,file}=item;
     if(q&&!normal(title).includes(q)&&!(file&&normal(file.name).includes(q)))continue;
     const b=document.createElement('button'),print=document.createElement('i'),text=document.createElement('strong');
     const pos=posters.indexOf(title);b.type='button';b.className='print';
     if(pos>=0)print.style.backgroundPosition=(pos%3*50)+'% '+Math.floor(pos/3)*100/3+'%';
     else {print.style.backgroundImage='none';print.textContent='▶'}
     const info=document.createElement('small');
     info.textContent=file?'Play file':'Choose file';
     text.textContent=label(item);b.append(print,text,info);
     if(file)b.title=file.name;
     b.onclick=()=>file?choose(item):open(title);
     parent.append(b);
   }
 }
 function sync(){
   if(!run)return;
   const v=run.video;
   if(!Number.isFinite(v.duration)||!v.duration)return;
   seek.max=v.duration;seek.value=v.currentTime;
   time.textContent=clock(v.currentTime)+' / '+clock(v.duration);
   run.item.resume=v.ended?0:v.currentTime;
 }
 seek.oninput=()=>{if(run)run.video.currentTime=+seek.value};
 seek.onchange=()=>seek.blur();
 seek.onkeydown=e=>e.stopPropagation();
 function close(){
   if(!run)return;
   sync();const {video:v,url,material,stereo}=run;
   run.companion?.close();run=undefined;wrap.hidden=true;
   v.pause();stereo?.close();v.removeAttribute('src');v.load();URL.revokeObjectURL(url);
   material?.dispose();screen.scale.set(1,1,1);
   if(backing)backing.visible=false;
   screen.material.map=art;screen.material.color.setHex(0xffffff);
   screen.material.needsUpdate=true;redraw();
 }
 function start(item,paused=false){
   close();
   const v=document.createElement('video');
   v.playsInline=true;v.disablePictureInPicture=true;v.defaultMuted=v.muted=isQuiet();
   // Native playback is the default. Never send a surround track through
   // a second audio graph unless the viewer requests directional sound.
   const a=run={item,video:v,url:URL.createObjectURL(item.file),stereo:spatial?localStereo(v):null};
   if(/\.mkv$/i.test(item.file.name)&&!item.codecs){
     readMkvAudio(item.file).then(c=>item.codecs=c);
   }
   a.quiet=v.muted;
   function setLevel(gain){
     const volume=level*(.56+.44*gain);
     a.companion?.mix(a.quiet,volume);
     try{if(Math.abs(v.volume-volume)>.005)v.volume=volume}catch{}
   }
   a.mix=()=>setLevel(sample().gain);
   a.sound=muted=>{
     a.quiet=muted;v.defaultMuted=v.muted=!!a.companion||muted;
     a.mix();if(!muted)a.stereo?.activate();
     if(!muted)a.companion?.activate();
     onMuted?.(muted);
   };
   const on=(event,fn)=>v.addEventListener(event,()=>{if(run===a)fn()});
   const fail=()=>{
     if(run!==a)return;
     close();report('format');
     flash('Movie not supported here. Choose an H.264 MP4 with AAC audio.');
   };
   on('error',fail);
   on('loadedmetadata',()=>{
     if(!v.videoWidth||!v.videoHeight)return fail();
     if(item.resume>0&&item.resume<v.duration-1)v.currentTime=item.resume;
     sync();
   });
   on('loadeddata',()=>{
     if(!a.material){
       const ratio=v.videoWidth/v.videoHeight/(16/9);
       const x=Math.min(1,ratio),y=Math.min(1,1/ratio);
       screen.scale.set(x,y,1);
       if(backing){backing.scale.set(1/x,1/y,1);backing.visible=ratio!==1}
       const t=a.material=new T.VideoTexture(v);
       t.colorSpace=T.SRGBColorSpace;
       screen.material.map=t;screen.material.needsUpdate=true;
       wrap.hidden=false;name.textContent=label(item);
     }
     redraw();
   });
   on('playing',()=>{a.checkAt=v.currentTime+1.5;report('playing')});
   on('timeupdate',()=>{
     sync();
     if(!a.warned&&v.currentTime>a.checkAt&&!v.paused&&!v.muted&&audioState()==='missing'){
       a.warned=true;flash('No playable audio detected. Open Audio for help with this file.');
     }
   });on('seeked',()=>{sync();redraw()});
   on('pause',()=>{report('paused');redraw()});
   on('ended',()=>{sync();report('paused')});
   v.src=a.url;if(item.track)setTrack(a,item.track);a.mix();
   a.play=()=>{
     if(!v.muted)a.stereo?.activate();
     v.play().catch(e=>{
       if(run!==a||e.name==='AbortError')return;
       if(e.name!=='NotAllowedError')return fail();
       if(!v.muted){
         a.sound(true);flash('Your browser muted this movie. Tap Unmute or press M to hear it.');
         a.play();
       }else{
         report('blocked');flash('Tap Play to start the movie.');
       }
     });
   };
   if(paused){v.preload='auto';v.load();report('paused')}else a.play();
 }
 function audioState(){
   const v=run?.video;
   if(!v||v.readyState<2)return 'loading';
   if(run.companion)return 'linked';
   if(v.webkitAudioDecodedByteCount>0||v.mozHasAudio===true||v.audioTracks?.length)return 'present';
   // Some engines do not expose track/decoder metrics. In that case we
   // cannot distinguish unsupported audio from a muted device.
   if(v.mozHasAudio===false||v.audioTracks?.length===0||
      (v.currentTime>1.5&&v.webkitAudioDecodedByteCount===0))return 'missing';
   return 'unknown';
 }
 document.addEventListener('visibilitychange',()=>{
   if(!run)return;
   if(document.hidden){run.resume=!run.video.paused;run.video.pause()}
   else if(run.resume){run.resume=false;run.play()}
 });
 return {open,list,start,close,active:()=>!!run,
   audioState,openTrack,unlink:()=>setTrack(run,null),codecs:()=>run?.item.codecs||[],level:()=>level,spatial:()=>spatial,
   setLevel(value){
     level=Math.max(.01,Math.min(1,value));run?.mix();
   },
   switchOutput(){
     if(!run)return;
     const {item,video}=run;
     spatial=!spatial;
     // A media element cannot be detached from a Web Audio source. Create
     // a clean element at the same time to switch back to browser playback.
     start(item,video.paused);
   },
   mute(flag){
     if(!run)return;
     const a=run;
     a.sound(flag);
     if(!flag&&a.video.paused&&!a.video.ended)a.play();
   },
   toggle(){if(run)run.video.paused?run.play():run.video.pause()},
   tick(){
     if(!run)return;
     const {video:v,stereo}=run;
     if(!v.paused&&v.readyState>=2){
       if(run.frame!==v.currentTime){run.frame=v.currentTime;redraw()}
       run.mix();
       if(!v.muted&&stereo)stereo.move(sample().pan);
     }
   }
 };
}

