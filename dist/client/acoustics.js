// The TV is fixed in the room. Its mesh origin may be outside the picture.
export function roomSound(T,eye,screen){
 const neutral=()=>({gain:1,pan:0});
 if(!T?.Vector3||!eye||!screen)return neutral;
 let centre,listener,right;
 try{
  centre=new T.Vector3();listener=new T.Vector3();right=new T.Vector3();
  const g=screen.geometry;
  if(g&&!g.boundingBox)g.computeBoundingBox?.();
  if(g?.boundingBox?.getCenter&&screen.localToWorld){
   g.boundingBox.getCenter(centre);screen.localToWorld(centre);
  }else if(screen.getWorldPosition)screen.getWorldPosition(centre);
  else if(screen.position)centre.copy(screen.position);
  else return neutral;
 }catch{return neutral}
 return function sample(){
  if(eye.getWorldPosition)eye.getWorldPosition(listener);
  else if(eye.position)listener.copy(eye.position);
  else return neutral();
  const dx=centre.x-listener.x,dy=centre.y-listener.y,dz=centre.z-listener.z;
  const distance=Math.hypot(dx,dy,dz);
  if(!Number.isFinite(distance))return neutral();
  // A flat listening area around the seats, then a smooth drop to half at 13.5 m.
  const d=Math.max(0,distance-4)/9.5;
  const gain=1/Math.sqrt(1+3*d*d);
  if(eye.matrixWorld?.elements)right.setFromMatrixColumn(eye.matrixWorld,0).normalize();
  else if(eye.quaternion)right.set(1,0,0).applyQuaternion(eye.quaternion);
  else return {gain,pan:0};
  const lateral=dx*right.x+dy*right.y+dz*right.z;
  const pan=.45*lateral/Math.max(1,distance);
  return {gain,pan:Number.isFinite(pan)?pan:0};
 };
}

// Only local media can be routed through this graph. Keep the video element's
// native volume and mute controls, and reuse one source across clip changes.
export function localStereo(video){
 let context,panner,source,disabled=false,target=0,last=NaN;
 function move(pan){
  target=Number.isFinite(pan)?Math.max(-1,Math.min(1,pan)):0;
  if(!panner||disabled||Math.abs(target-last)<.001)return;
  panner.pan.setTargetAtTime(target,context.currentTime,.075);
  last=target;
 }
 function connect(){
  if(disabled||source||context.state!=='running')return;
  try{
   // Do not redirect the element until a working output path exists.
   panner=context.createStereoPanner();
   if(!panner.pan?.setTargetAtTime)throw new Error('Stereo automation unavailable');
   panner.connect(context.destination);
   move(target);
   source=context.createMediaElementSource(video);
   source.connect(panner);
  }catch{
   disabled=true;
   if(source)source.connect(context.destination);
   else context.close?.()?.catch?.(()=>{});
  }
 }
 function activate(){
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio||!video||disabled)return;
  try{
   context??=new Audio();
   if(context.state==='running')connect();
   else context.resume().then(connect).catch(()=>{});
  }catch{
   // Keep native playback if Web Audio is unavailable or blocked.
  }
 }
 // The apartment TV reuses its graph. Each projector video has its own lifetime.
 function close(){
  disabled=true;
  source?.disconnect();
  panner?.disconnect();
  if(context&&context.state!=='closed')context.close?.()?.catch?.(()=>{});
  source=panner=context=undefined;
 }
 return {activate,move,close};
}
