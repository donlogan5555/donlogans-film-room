import {createPortal} from './portal.js?v=03340582a8a3';

// One city clock drives both the apartment window and the walkable street.
export function initOutside({T,scene,eye,renderer,redraw}){
 const video=document.createElement('video');
 video.playsInline=true;video.muted=video.defaultMuted=video.loop=true;
 video.disablePictureInPicture=true;
 const windowMesh=scene.getObjectByName('Cinema_Street')||scene.getObjectByName('Cinema Street');
 let glass=windowMesh;
 if(!glass?.isMesh)scene.traverse(o=>{if(o.material?.name==='cinema-street')glass=o});
 const still=glass?.material?.map;
 const portal=still&&createPortal({T,scene,eye,renderer,glass,still,redraw});
 let frameTime=-1,texture=null,source=0;
 const mp4=video.canPlayType('video/mp4; codecs="avc1.640032"');
 const sources=mp4||!video.canPlayType('video/webm; codecs="vp9"')?
  ['./street.mp4','./street.webm']:['./street.webm','./street.mp4'];
 const frustum=new T.Frustum(),matrix=new T.Matrix4();
 const inView=()=>frustum.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)).intersectsObject(glass);

 let active=true;
 function play(){
   if(active&&!document.hidden&&video.paused&&!video.error)video.play()?.catch(()=>{});
 }
 video.addEventListener('error',()=>{
   texture?.dispose();texture=null;frameTime=-1;
   if(++source<sources.length){video.src=sources[source];play()}
   redraw();
 });
 video.addEventListener('loadeddata',()=>{
   if(!texture&&still){
     texture=new T.VideoTexture(video);
     texture.colorSpace=T.SRGBColorSpace;texture.flipY=still.flipY;
     texture.needsUpdate=true;
   }
   play();redraw();
 });
 addEventListener('pointerdown',play,true);
 addEventListener('keydown',play,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();else play()});
 video.src=sources[0];play();
 function step(street=false){
   if(!portal||(!street&&!inView()))return;
   const ready=texture&&video.readyState>=2;
   const next=ready?Math.floor(video.currentTime*24):-1;
   if(ready&&frameTime!==next){
     frameTime=next;texture.needsUpdate=true;redraw();
   }
   portal(ready?texture:still,next,street);
 }
 return Object.assign(step,{city:portal?.city,ready:portal?.ready,ensure:portal?.ensure,setActive(on){active=on;if(on)play();else video.pause()}});
}
