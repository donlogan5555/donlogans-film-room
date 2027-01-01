import {trailerReel} from './trailers.js?v=03340582a8a3';
import {localProjector} from './projector.js?v=03340582a8a3';
import {films} from './disc-scenes.js';
import {initWall} from './wall.js?v=03340582a8a3';

const listings=Object.values(films).filter(f=>f.kind==='wall'&&f.id&&Number.isFinite(f.start)&&f.end>f.start)
 .sort((a,b)=>a.title.localeCompare(b.title));
export function createProjection({T,eye,canvas,aud,redraw,flash,chooseSeat,refresh}){
 const {screen}=aud,picks=new Map(),failed=new Set();
 let current=0,state='idle',quiet=true,dim=0,preview=null,misses=0;
 const drawTrailer=trailerReel();
 function nextPreview(){
   if(!current||picks.has(current))return;
   preview=drawTrailer();update('loading');
   wall.step(true);wall.load(preview,quiet,{background:true,trailer:true});
 }
 function trailerFailed(){
   // Don't spin forever on a private network or when embeds are disabled.
   if(++misses<3){nextPreview();return}
   preview=null;misses=0;update('idle');
   flash('Trailers unavailable. Choose film to play a movie from your device.');
 }
 let localQuiet=new URLSearchParams(globalThis.location?.search||'').get('muted')==='1';
 const art=document.createElement('canvas');art.width=1280;art.height=720;
 const ctx=art.getContext('2d'),tex=new T.CanvasTexture(art);
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 screen.material.map=tex;screen.material.color.set(0xffffff);screen.material.needsUpdate=true;
 function card(){
   const q=picks.get(current)||preview,g=ctx.createRadialGradient(640,330,1,640,330,780);
   g.addColorStop(0,['','#81442d','#236565','#754358'][current]||'#71422f');g.addColorStop(1,'#100f19');
   ctx.fillStyle=g;ctx.fillRect(0,0,1280,720);
   ctx.strokeStyle='#dba870';ctx.lineWidth=2;
   for(const r of [24,32])ctx.strokeRect(r,r,1280-r*2,720-r*2);
   ctx.textAlign='center';ctx.fillStyle='#ffda99';
   ctx.font='bold 31px Georgia';ctx.fillText('D I N K    D O N K     •     C I N E M A S',640,157);
   for(let i=-2;i<=2;i++){
     ctx.beginPath();ctx.arc(640+i*36,227,8-Math.abs(i)*1.6,0,2*Math.PI);ctx.fill()
   }
   ctx.fillStyle='#fff0cc';ctx.font='italic 110px Georgia';ctx.fillText(q?.title||'Screen 0'+current,640,393,1115);
   ctx.font='36px Georgia';
   ctx.fillText(q?q.scene:'Choose a movie or an excerpt',640,473,1050);
   ctx.font='bold 24px "Segoe UI",sans-serif';ctx.fillStyle='#efbc86';
   ctx.fillText(({format:'USE AN H.264 MP4 WITH AAC AUDIO',error:'CLIP UNAVAILABLE     /     CHOOSE ANOTHER FILM',blocked:'PRESS PLAY TO START',loading:'THREADING THE PROJECTOR',idle:'SELECT A SEAT     /     CHOOSE FILM'})[state]||'SCREEN 0'+current,640,609);
   tex.needsUpdate=true;redraw();
 }
 function update(next){if(!current)return;state=next;card();refresh()}
 const wall=initWall({T,eye,screen,canvas,screenId:'auditoriumPlayer',
   onPlay:()=>{misses=0;update('playing')},onPause:()=>update('paused'),onEnd:()=>preview?nextPreview():update('paused'),
   onBlocked:()=>update('blocked'),onMute(q){if(!picks.get(current)?.file&&q!==quiet){quiet=q;refresh()}},
   onError(){if(!current)return;if(preview)return trailerFailed();failed.add(picks.get(current)?.id);update('error');flash('This excerpt couldn’t play here. Try another film.')}
 });
 const projector=localProjector({T,eye,screen,redraw,flash,report:update,isQuiet:()=>localQuiet,
   onMuted(muted){if(localQuiet!==muted){localQuiet=muted;refresh()}},
   choose(q){
   if(!current)return;
   if(panel.open)panel.close();
   play(q);
 }});
 function play(q){
   if(!current)return;
   preview=null;misses=0;projector.close();wall.stop();
   picks.set(current,q);update('loading');
   if(q.file)return projector.start(q);
   wall.step(true);wall.load(q,quiet,{background:true,loop:true});
 }
 const panel=document.createElement('dialog');panel.id='programme';
 panel.setAttribute('aria-labelledby','programmeTitle');document.body.append(panel);
 function setup(title){
   if(document.pointerLockElement)document.exitPointerLock();
   panel.innerHTML='<div class="row between"><h2 id="programmeTitle"></h2><button class="icon" aria-label="Close"><svg><use href="#close"/></svg></button></div>';
   panel.querySelector('h2').textContent=title;panel.querySelector('button').onclick=()=>panel.close();
   panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()};
   panel.onclose=()=>{canvas.focus({preventScroll:true});redraw()};
 }
 function item(tag,txt,host=panel){
   const node=document.createElement(tag);node.textContent=txt;host.append(node);return node;
 }
 function program(){
   setup('Screen 0'+current+'  /  Films');
   const source=item('div','');source.className='movieOptions';
   const pick=item('button','Open movie files',source);
   pick.onclick=()=>projector.open();
   item('p','Play from your device. Your files stay private and are available in all three rooms until you reload.',source);
   const trailers=item('button',preview?'Skip to next trailer':'Play trailers',source);
   trailers.onclick=()=>{panel.close();projector.close();picks.delete(current);misses=0;nextPreview()};
   const search=item('input','');search.placeholder='Search films and years';search.type='search';search.setAttribute('aria-label','Search films and years');
   const prints=item('div','');prints.className='posterFiles';
   const h=item('h3','Excerpts from the collection');
   const list=item('div','');list.className='titles';
   function render(){
     prints.replaceChildren();projector.list(prints,search.value);
     list.replaceChildren();
     for(const f of listings){
       if(!(f.title+' '+f.year).toLowerCase().includes(search.value.trim().toLowerCase()))continue;
       const b=item('button','',list);
       item('strong',f.title,b);item('small',f.year+'   ·   '+Math.round(f.end-f.start)+' sec',b);
       item('span',(failed.has(f.id)?'Unavailable here · Retry  /  ':'')+f.scene,b);
       b.onclick=()=>{panel.close();play(f)};
     }
     h.hidden=!list.childElementCount;prints.hidden=!prints.childElementCount;
     if(h.hidden&&prints.hidden)item('p','No matching films',list);
   }
   search.oninput=render;render();panel.showModal();
 }
 function soundSettings(){
   if(!projector.active())return;
   setup('Movie audio');
   const state=projector.audioState();
   const messages={
     loading:'Waiting for the movie to load.',
     linked:'A separate audio file is following the movie.',
     present:'The browser reports an audio track.',
     missing:'No playable soundtrack detected. This file may be silent or use an audio format this browser can’t decode.',
     unknown:'This browser doesn’t report audio track details.'
   };
   item('p',messages[state]);
   const codecs=projector.codecs();
   if(codecs.length)item('p','MKV audio · '+codecs.join(' / '));
   const row=item('div','');row.className='row soundControls';
   const toggle=item('button',localQuiet?'Unmute movie':'Mute movie',row);
   const vol=item('input','',row);
   vol.type='range';vol.min='1';vol.max='100';vol.value=Math.round(projector.level()*100);
   vol.setAttribute('aria-label','Movie volume');
   const level=item('output',vol.value+'%',row);
   toggle.onclick=()=>{
     projector.mute(!localQuiet);toggle.textContent=localQuiet?'Unmute movie':'Mute movie';
   };
   vol.oninput=()=>{
     projector.setLevel(+vol.value/100);level.textContent=vol.value+'%';
     if(localQuiet)toggle.onclick();
   };
   item('h3','Local soundtrack');
   const track=item('button',state==='linked'?'Use original audio':'Open separate audio');
   track.onclick=()=>{panel.close();state==='linked'?projector.unlink():projector.openTrack()};
   item('p','If your MKV plays silently, choose a matching M4A or MP3 file. It stays on your device and follows playback, pauses and seeking.');
   if(state!=='linked'){
   item('h3','Output');
   const route=item('button',projector.spatial()?'Switch to direct sound':'Try directional sound');
   route.onclick=()=>{panel.close();projector.switchOutput()};
   item('p',projector.spatial()?'Directional sound follows the screen. Switch to direct sound if the movie is silent.':'Direct sound uses your browser’s own player. Directional sound pans as you turn.');
   }
   item('h3','Still silent?');
   item('p','Check the browser tab and your output device. If only this movie is silent, try a copy with AAC stereo sound in an MP4. Each visitor plays their own local file.');
   if(codecs.length){
     const tips=item('details','');
     item('summary','Make an audio file with FFmpeg',tips);
     item('p','In the movie folder, replace movie.mkv with your filename. This makes a stereo copy of the first soundtrack and keeps the original movie intact.',tips);
     item('code','ffmpeg -n -i "movie.mkv" -map 0:a:0 -vn -ac 2 -c:a aac -b:a 192k "cinema.m4a"',tips);
     item('p','Then choose Open separate audio and select cinema.m4a.',tips);
   }
   panel.showModal();
 }
 function seats(){
   setup('Screen 0'+current+'  /  Seats');
   item('p','Choose any seat. Emotes in the gold-marked seats will make room for you. Move to stand up.');
   const wrap=item('div','');wrap.className='chart';
   item('div','S C R E E N',wrap).className='beam';
   const rows=new Map();
   for(const s of aud.seats){
     if(!rows.has(s.row)){
       const row=item('div','',wrap);row.className='chairRow';item('b',s.row,row);rows.set(s.row,row)
     }
     const row=rows.get(s.row),b=item('button',s.number,row);
     if(row.lastX!==undefined&&s.x-row.lastX>1.12)b.className='afterAisle';
     if(s.patron)b.setAttribute('data-emote','');
     row.lastX=s.x;b.setAttribute('aria-label','Seat '+s.row+s.number);
     b.onclick=()=>{panel.close();chooseSeat(s)};
   }
   panel.showModal();
 }
 return {
  enter(n){current=n;aud.setDim(0);dim=0;update('idle');if(picks.has(n))play(picks.get(n));else if(typeof HTMLIFrameElement!=='undefined')nextPreview()},
  leave(){current=0;preview=null;misses=0;projector.close();wall.stop();if(panel.open)panel.close()},
  dim:()=>dim,playing:()=>state==='playing',selected:()=>!!preview||picks.has(current),trailer:()=>!!preview,skip:nextPreview,muted:()=>projector.active()?localQuiet:quiet,
  local:projector.active,soundSettings,program,seats,
  toggle(code){
   if(!picks.has(current)&&!preview)return program();
   if(code==='KeyM'){
     if(projector.active())projector.mute(!localQuiet);
     else{quiet=!quiet;wall.mute(quiet);refresh()}
     return;
   }
   if(projector.active())return projector.toggle();
   if(state==='format')return projector.open(picks.get(current).title);
   if(state==='error'||state==='idle')play(picks.get(current));
   else if(state==='playing'||state==='loading'){wall.pause();update('paused')}
   else wall.play();
  },
  playLabel:()=>state==='playing'||state==='loading'?'Pause':state==='format'?'Open file':state==='error'?'Retry':'Play',
  step(dt){
    wall.step(true);projector.tick();
    const target=state==='playing'?.89:0;
    if(Math.abs(dim-target)>.002){dim+=(target-dim)*(1-Math.exp(-dt*2.7));aud.setDim(dim);redraw()}
  }
 };
}

