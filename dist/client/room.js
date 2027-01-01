import {createHops} from './jump.js?v=3e365d8bac50';
import {initCinema} from './cinema.js?v=3e365d8bac50';
import {films as programmes} from './disc-scenes.js';
import {initLights} from './lights.js?v=3e365d8bac50';
import {initOutside} from './outside.js?v=3e365d8bac50';
import {fitOpening} from './portal.js?v=3e365d8bac50';
import {createStride} from './stride.js?v=3e365d8bac50';
import {initReader} from './reader.js';
import {initDisc,discView,seats} from './disc.js';
import {initGuests} from './guests.js?v=3e365d8bac50';
import {createEditor} from './arrange.js';
import {mountShelves} from './shelves.js';
import {mountSign} from './collection-sign.js?v=3e365d8bac50';
import {createTrip} from './explore.js?v=3e365d8bac50';
let trip,discPlayer,cinema,stepGuests,stepLights,stepOutside;
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// The gallery is self-contained. Only the room model and public catalogue load on entry.
const el = id => document.getElementById(id);
const canvas = el('view'), library = el('library'), card = el('card'), help = el('helpModal');
const seating=el('seating');
const mobile = matchMedia('(max-width:760px),(max-height:520px)');
const {clamp,lerp,damp} = T.MathUtils, pi = Math.PI;
const scene = new T.Scene(), eye = new T.PerspectiveCamera(57,1,.024,36);
const stage = new T.Scene(), closeup = new T.PerspectiveCamera(32,1,.008,10);
const shade = new T.Scene(), flat = new T.OrthographicCamera(-1,1,1,-1,0,2);
const tint = new T.MeshBasicMaterial({color:0x0b111a,transparent:true,opacity:.86,depthTest:false});
shade.add(new T.Mesh(new T.PlaneGeometry(2,2),tint));
flat.position.z=1;
const holder = new T.Group();
stage.add(holder);
const cornerPoints=[];
for(const x of [-.5,.5])for(const y of [-.5,.5]){
  cornerPoints.push(x*.63,y,0, x,y,0, x,y,0, x,y*.74,0);
}
const outlineGeometry=new T.BufferGeometry();
outlineGeometry.setAttribute('position',new T.Float32BufferAttribute(cornerPoints,3));
const outline=new T.LineSegments(outlineGeometry,new T.LineBasicMaterial({color:0xffdeb1}));
outline.visible=false;scene.add(outline);
scene.background = new T.Color(0x223733);
const ray = new T.Raycaster(), pointer = new T.Vector2();
const cases = new Map(), pressed = new Set(), touches = new Map();
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const settings=el('settings'), storageKey='donlogan.graphics.v1';
const presets={
  Low:{resolution:70,shadows:0,samples:0},
  Balanced:{resolution:85,shadows:1024,samples:0},
  High:{resolution:100,shadows:2048,samples:2},
  Ultra:{resolution:125,shadows:4096,samples:4}
};
const controls=['resolution','shadows','samples','fov','sensitivity','monitor','pace','invertX','invertY'];
function detected(){
  const mobileDevice=matchMedia('(pointer:coarse)').matches;
  const weak=(navigator.hardwareConcurrency||4)<=4||(navigator.deviceMemory||8)<4;
  const preset=weak?'Low':mobileDevice?'Balanced':'High';
  return {...presets[preset],fov:60,sensitivity:85,monitor:false,pace:100,invertX:false,invertY:false};
}
let quality=detected();
try{
  const saved=JSON.parse(localStorage.getItem(storageKey));
  if(saved&&!Number.isFinite(saved.pace))saved.pace=100;
  if(saved){saved.invertX??=false;saved.invertY??=false}
  if(saved&&controls.every(k=>typeof saved[k]===typeof quality[k]))quality=saved;
}catch{}
let windowKey,screenTarget,frames=0,fpsStart=0,dirty=true,previousAim,previousPose;
const blit=new T.Scene(), output=new T.MeshBasicMaterial({depthTest:false,depthWrite:false});
blit.add(new T.Mesh(new T.PlaneGeometry(2,2),output));
const viewer = {yaw:0,pitch:0,stickX:0,stickY:0};
const pose = {x:0,y:0,zoom:1,panX:0,panY:0};
let renderer, catalog, mode='loading', current=null, hover=null, focus=null, drag, pinch, floorShadow;
let libraryFilter='All', pickedAt=0, dropState, toastTimer, lastTime=0, lastAim=0, dimensions;
const V = (x,y,z) => new T.Vector3(x,y,z);
function light(parent,hex,power,x,y,z){
  const lamp = new T.DirectionalLight(hex,power);
  lamp.position.set(x,y,z);
  parent.add(lamp);
  return lamp;
}
// Compress only highlights, in linear light, before either direct or multisampled output.
// A single exposure curve keeps the lamps warm and protects colour in the brightest fabrics.
function cinemaLight(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight = max(outgoingLight, vec3(0.0));
    float peak = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
    float above = max(peak - 0.61, 0.0);
    float shoulder = 0.61 + 0.385 * (1.0 - exp(-above / 0.385));
    outgoingLight *= min(1.0, shoulder / max(peak, 0.0001));
    outgoingLight = mix(outgoingLight, vec3(shoulder), 0.16 * smoothstep(1.0, 4.25, peak));
    outgoingLight += vec3(0.0018, 0.0021, 0.0030) * (1.0 - min(peak, 1.0));
    #include <opaque_fragment>
  `);
}
// The darker viewing area is fixed in the room, independent of the camera.
// Feather it into the aisles and keep light sources and printed artwork intact.
function loungeLight(shader){
  cinemaLight(shader);
  shader.vertexShader='varying vec2 vRoomXZ;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vRoomXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
    #include <project_vertex>
  `);
  shader.fragmentShader='varying vec2 vRoomXZ;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
    #include <aomap_fragment>
    float seating = smoothstep(-4.8, -0.5, vRoomXZ.y);
    float across = 1.0 - smoothstep(2.45, 4.2 + 1.8 * seating, abs(vRoomXZ.x));
    float lounge = across * (1.0 - smoothstep(1.75, 4.15, vRoomXZ.y));
    reflectedLight.directDiffuse *= 1.0 - 0.43 * lounge;
    reflectedLight.indirectDiffuse *= 1.0 - 0.60 * lounge;
    reflectedLight.indirectSpecular *= 1.0 - 0.46 * lounge;
  `);
}
function reflectedRoom(){
  // A small panorama, prefiltered once by Three, adds wide window and cove highlights to brass.
  if(!renderer.extensions?.has('EXT_color_buffer_float') || (navigator.deviceMemory||8)<4)return;
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d');
  const base=ctx.createLinearGradient(0,0,0,256);
  for(const [k,col] of [[0,'#bea889'],[.27,'#83664c'],[.47,'#3e3e49'],[.55,'#25212a'],[1,'#58483c']])base.addColorStop(k,col);
  ctx.fillStyle=base;ctx.fillRect(0,0,512,256);
  ctx.fillStyle='#ffd593';ctx.fillRect(0,72,512,6);
  for(let i=0;i<7;i++){
    ctx.fillStyle='#c2d9ff';ctx.fillRect(173+i*22,87,19,54);
    ctx.fillStyle='#fff2d8';ctx.fillRect(i*73+26,47,20,9);
  }
  ctx.fillStyle='#91bbec';ctx.fillRect(337,90,91,49);
  ctx.fillStyle='#ffddaf';ctx.fillRect(43,91,98,20);
  const reflection=new T.CanvasTexture(c);
  reflection.colorSpace=T.SRGBColorSpace;
  reflection.mapping=T.EquirectangularReflectionMapping;
  scene.environment=reflection;scene.environmentIntensity=.33;
}
function applyQuality(save=true){
  const max=renderer.capabilities.maxSamples;
  quality.samples=Math.min(max,quality.samples);
  quality.shadows=Math.min(renderer.capabilities.maxTextureSize,quality.shadows);
  for(const k of controls){
    if(typeof quality[k]==='boolean')el(k).checked=quality[k];
    else el(k).value=quality[k];
  }
  for(const b of el('presets').children){
    const q=presets[b.textContent];
    b.setAttribute('aria-pressed',String(q.resolution===quality.resolution&&q.shadows===quality.shadows&&Math.min(max,q.samples)===quality.samples));
  }
  for(const k of ['fov','sensitivity','resolution','pace'])el(k+'Out').textContent=quality[k]+(k==='fov'?'°':'%');
  el('fps').hidden=!quality.monitor;
  const s=windowKey.shadow;
  renderer.shadowMap.enabled=windowKey.castShadow=!!quality.shadows;
  renderer.shadowMap.type=T.PCFShadowMap;
  if(s.mapSize.x!==quality.shadows){
    s.map?.dispose();s.map=null;
    s.mapSize.set(quality.shadows,quality.shadows);
    s.needsUpdate=true;
  }
  if(save){
    try{localStorage.setItem(storageKey,JSON.stringify(quality))}
    catch{el('settingsNote').textContent='Settings apply to this visit. Your browser blocked local storage.'}
  }
  resize();
}
function showSettings(){
  if(trip?.moving)return;
  if(document.pointerLockElement)document.exitPointerLock();
  if(settings.open){settings.close();return}
  resetMovement();settings.showModal();
}
function setupSettings(){
  el('openSettings').onclick=showSettings;
  settings.querySelector('[data-close]').onclick=()=>settings.close();
  for(const option of el('samples').options)option.disabled=+option.value>renderer.capabilities.maxSamples;
  for(const k of controls)el(k).oninput=()=>{
    quality[k]=typeof quality[k]==='boolean'?el(k).checked:+el(k).value;
    applyQuality();
  };
  for(const b of el('presets').children)b.onclick=()=>{Object.assign(quality,presets[b.textContent]);applyQuality()};
  el('resetSettings').onclick=()=>{quality=detected();applyQuality()};
  el('fullscreen').hidden=!document.fullscreenEnabled;
  el('fullscreen').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{el('settingsNote').textContent='Fullscreen is unavailable in this browser window.'}
  };
  document.addEventListener('fullscreenchange',()=>{
    el('fullscreen').lastChild.textContent=document.fullscreenElement?'Windowed':'Fullscreen';
    resize();
  });
  applyQuality(false);
}
function lightRoom(){
  // Shared falloff maps ground the furniture without needing shadow maps for hundreds of props.
  function gradient(line=false){
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d');
    const g=line?ctx.createLinearGradient(0,0,0,128):ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [t,a] of [[0,1],[.3,.66],[.7,.17],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    return new T.CanvasTexture(c);
  }
  const radial=gradient(), line=gradient(true), plane=new T.PlaneGeometry(1,1);
  function halo(x,y,z,w,h,opacity,color=0x160807,map=radial,vertical=false,add=false){
    const mat=new T.MeshBasicMaterial({color,map,opacity,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending});
    const m=new T.Mesh(plane,mat);
    m.position.set(x,y,z);m.scale.set(w,h,1);
    if(!vertical)m.rotation.x=-pi/2;
    scene.add(m);
    return m;
  }
  function contact(x,z,w,d,intensity=.86){
    const y=onRug(x,z)?.044:.008;
    halo(x,y,z,w,d,intensity);
    halo(x,y+.001,z,w*.68,d*.67,intensity*.65);
  }
  contact(-.10,1.48,7.14,2.69);
  contact(-2.2,.22,2.32,3.64);
  contact(.12,-.54,3.71,2.1,.85);
  contact(4.15,.1,2.82,2.96);
  contact(8.57,-.12,1.92,8.36);
  contact(.03,7.18,9.6,3.35);
  for(const x of [-2,-1,0,1,2])contact(x,1.54,2.37,2.04,.62);
  // Reflected screen colour, wall occlusion and warm pools beneath the display cases.
  halo(0,.048,-3.4,8.5,7.21,.067,0x547eae,radial,false,true);
  for(const [x,z] of [[-3.365,1.472],[3.159,1.468]]){
    halo(x,.047,z,2.45,2.4,.16,0xecad68,radial,false,true);
    contact(x,z,1.18,1.21,.94);
    warm(x,1.03,z,.48,2.14,0xffb776);
  }
  for(const x of [-2.478,-1.233,0,1.233,2.478]){
    contact(x,6.13,1.31,1.37,.86);
    halo(x,1.335,7.18,1.88,1.31,.18,0xffb15a,radial,false,true);
  }
  contact(-8.2,-4.43,1.22,1.27);
  for(const [x,z] of [[8.12,7.4],[-7.96,7.48]])contact(x,z,1.88,1.95);
  halo(.795,.507,-.595,1.13,.76,.29,0xffac51,radial,false,true).name='Candle glow';
  halo(0,.014,-6.21,17.8,1.62,.82,0x090710,line);
  halo(0,.014,9.33,17.8,.94,.77,0x100909,line).rotation.z=pi;
  for(const sign of [-1,1]){
    halo(sign*8.47,.012,1.4,16.8,.86,.67,0x140c0b,line).rotation.z=-sign*pi/2;
    halo(sign*8.62,2.4,-6.98,4.8,.55,.74,0x100d0a,line,true).rotation.z=-sign*pi/2;
    const x=sign*5.88;
    halo(x,.025,-6.14,4.94,.83,.65,0x140c0b,line);
    halo(x,.028,-6.07,4.91,1.35,.20,0xffad56,radial,false,true);
    for(let j=0;j<5;j++){
      const y=.849+j*.548;
      halo(x,y,-6.735,4.79,.492,.185,0xfebd7a,line,true,true);
      halo(x,y-.13,-6.729,4.79,.23,.63,0x0a0706,line,true).rotation.z=pi;
    }
    halo(x,3.37,-6.27,4.7,.15,.24,0xffaa59,radial,true,true);
    halo(sign*3.16,2.28,-6.815,1.72,4.93,.17,0x7abcd9,radial,true,true);
    // Keep the wall light off the opening, including the return at the edge.
    if(sign>0)halo(8.72,1.16,1.4,15.7,2.3,.07,0xf1b16f,line,true,true).rotation.set(0,-pi/2,pi);
    else for(const z of [-5.06,7.86])halo(-8.72,1.16,z,2.78,2.3,.07,0xf1b16f,line,true,true).rotation.set(0,pi/2,pi);
    // A gentle ceiling wash over the slatted oak, angled away from the seating area.
    halo(sign*6.26,4.628,1.36,16.26,.99,.16,0xffc482,line,false,true).rotation.set(pi/2,0,-sign*pi/2);
  }
  function warm(x,y,z,power,r,color){
    const spot=new T.PointLight(color,power,r,1.65);
    spot.position.set(x,y,z);scene.add(spot);
  }
  warm(.12,2.49,-4.38,8.2,8.1,0x97bff8);
  warm(5.88,2.20,-4.54,4.95,5.7,0xffd3a1);
  warm(-5.88,2.20,-4.54,4.95,5.7,0xffd3a1);
  warm(6.77,3.18,.32,7.95,6.5,0xffc88c);
  warm(-.14,3.24,7.21,11.45,7.2,0xffcb91);
  warm(-.18,3.63,1.54,2.9,5.15,0xffdbaf);
  floorShadow=halo(0,.03,0,.64,.58,.6);
  floorShadow.visible=false;
}
let seated=null,seatMove=null;
function chooseSeat(){
  resetMovement();
  if(document.pointerLockElement)document.exitPointerLock();
  seating.showModal();
}
function switchPosture(){
  sit(seated==='recline'?'couch':'recline');
}
function setSeat(name){
  seated=name;
  el('seatActions').hidden=el('standUp').hidden=!seated;
  el('posture').hidden=name==='chair';
  const posture=name==='recline'?'Sit up':'Lie down';
  el('posture').querySelector('span').textContent=posture;
  el('posture').title=posture+' (X)';
  el('posture').querySelector('use').setAttribute('href',name==='recline'?'#sofaIcon':'#lieIcon');
  for(const b of seating.querySelectorAll('[data-seat]'))b.setAttribute('aria-pressed',String(b.dataset.seat===name));
  el('target').hidden=true;
  dirty=true;
}
function seatView(){
  return discView(canvas.clientWidth,canvas.clientHeight,eye.fov,seated);
}
function faceScreen(){
  if(!seated)return resetViewer();
  const view=seatView();
  viewer.yaw=view.yaw;viewer.pitch=view.pitch;
  eye.rotation.set(view.pitch,view.yaw,0,'YXZ');dirty=true;
}
function sit(name,fromDisc=false){
  if(trip?.away||trip?.moving)resetViewer();
  if(help.open)help.close();
  if(seating.open)seating.close();
  const changing=seated&&seated!=='chair'&&name!=='chair'&&seated!==name;
  resetMovement();
  setSeat(name);
  const view=seatView();
  // Slide along the couch when changing posture. From elsewhere in the
  // room settle straight into the selected cushion without crossing furniture.
  const at=V(view.x,view.y,view.z);
  seatMove=null;
  if(fromDisc||reduced.matches){
    eye.position.copy(at);eye.zoom=view.zoom;
  }else{
    if(!changing){
      eye.position.copy(at);eye.position.y+=name==='recline' ? .52 : .36;
      eye.zoom=view.zoom*.85;
    }
    seatMove={from:eye.position.clone(),at,zoom:eye.zoom,time:0,changing};
  }
  eye.updateProjectionMatrix();
  faceScreen();
  canvas.focus({preventScroll:true});
}
function stand(){
  if(!seated)return;
  const [x,z]=seats[seated].exit,at=V(x,1.78,z);
  setSeat(null);
  // Start walking immediately on clear floor while the eye rises out of the seat.
  if(!reduced.matches)seatMove={from:eye.position.clone(),at,zoom:eye.zoom,time:0};
  else{seatMove=null;eye.position.copy(at);eye.zoom=1;eye.updateProjectionMatrix()}
  canvas.focus({preventScroll:true});
}
function settleSeat(dt){
  if(!seatMove)return;
  const move=seatMove;
  move.time+=dt;
  const t=clamp(move.time/(move.changing ? .82 : .54),0,1),s=t*t*(3-2*t);
  eye.position.lerpVectors(move.from,move.at,s);
  eye.zoom=lerp(move.zoom,seated?seatView().zoom:1,s);
  eye.updateProjectionMatrix();dirty=true;
  if(t===1)seatMove=null;
}
function leaveSeat(){
  setSeat(null);seatMove=null;eye.zoom=1;eye.updateProjectionMatrix();
}
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if (!renderer || !w || !h) return;
  // Bound multisample memory on high-DPI displays. The menu shows actual render dimensions.
  const cap=quality.samples>=4?6100000:quality.samples?8300000:10000000;
  const pixels=Math.min(Math.min(1.65,devicePixelRatio)*quality.resolution/100,Math.sqrt(cap/(w*h)));
  renderer.setPixelRatio(pixels);
  renderer.setSize(w,h,false);
  if((screenTarget?.samples||0)!==quality.samples){
    screenTarget?.dispose();
    screenTarget=quality.samples?new T.WebGLRenderTarget(canvas.width,canvas.height,{samples:quality.samples,colorSpace:T.SRGBColorSpace}):null;
    output.map=screenTarget?.texture||null;output.needsUpdate=true;
  }
  screenTarget?.setSize(canvas.width,canvas.height);
  el('pixelInfo').textContent=canvas.width+' × '+canvas.height+' px  ·  '+(quality.samples?'Multisample smoothing':'Native edges');
  eye.fov=clamp(quality.fov/Math.min(1,Math.sqrt(w/h)),45,100);
  dirty=true;
  eye.aspect=closeup.aspect=w/h;
  if(seated&&mode!=='disc'&&!seatMove)eye.zoom=seatView().zoom;
  eye.updateProjectionMatrix();
  closeup.updateProjectionMatrix();
  // Frame the physical object in the free space between the controls and the notes.
  const right = mobile.matches ? w : card.getBoundingClientRect().left;
  const top=el('returnCase').parentElement.getBoundingClientRect().bottom || 64;
  const bottom=(!el('insideTools').hidden ? el('insideTools') : mobile.matches ? el('tools') : el('rotateHint')).getBoundingClientRect().top || h-100;
  const field=2*Math.tan(closeup.fov*pi/360);
  dimensions={x:(right-w)*.5,y:(h-top-bottom)*.5,w:right*.83,h:Math.max(70,(bottom-top)*.87),field};
}
function resetViewer(){
  trip?.home();
  resetMovement();
  leaveSeat();
  // Keep the TV centred. In portrait the aisle behind the sofa has
  // enough room for the whole screen without a wide-angle lens.
  const x=eye.aspect>1.23?1.97:0,z=eye.aspect>1.23?-1.77:eye.aspect<.9?2.74:-2.63;
  eye.position.set(x,1.78,z);
  viewer.yaw=Math.atan2(x,6.427+z);viewer.pitch=Math.atan2(.46,Math.hypot(x,6.427+z));
  eye.rotation.set(viewer.pitch,viewer.yaw,0,'YXZ');dirty=true;
}
function faceBar(){
  trip?.home();
  if(help.open)help.close();
  resetMovement();leaveSeat();
  eye.position.set(-2.35,1.78,3.18);
  viewer.yaw=Math.PI-(eye.aspect<.9?.34:.064);viewer.pitch=-.065;
  eye.rotation.set(viewer.pitch,viewer.yaw,0,'YXZ');dirty=true;
  canvas.focus({preventScroll:true});
}
function setupSigns(sign){
  const storage='donlogan.shelf.sign',names=['brass','archive','signature'];
  const row=el('signStyles');
  function apply(i,preview){
    sign.set(i);
    Array.from(row.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    if(!preview)return;
    try{localStorage.setItem(storage,names[i])}catch{}
    settings.close();trip?.home();resetMovement();leaveSeat();
    eye.position.set(-5.88,1.78,eye.aspect<.9?-.8:-3.25);
    viewer.yaw=0;viewer.pitch=eye.aspect<.9?.17:.32;
    eye.rotation.set(viewer.pitch,viewer.yaw,0,'YXZ');dirty=true;canvas.focus({preventScroll:true});
  }
  let choice=new URLSearchParams(location.search).get('sign');
  if(!choice)try{choice=localStorage.getItem(storage)}catch{}
  apply(names.includes(choice)?names.indexOf(choice):1,false);
  Array.from(row.children).forEach((b,i)=>b.onclick=()=>apply(i,true));
}
function visitWindow(){
  trip?.home();
  resetMovement();leaveSeat();
  eye.position.set(-7.68,1.78,.10);
  viewer.yaw=Math.PI/2+.101;viewer.pitch=-.39;
  eye.rotation.set(viewer.pitch,viewer.yaw,0,'YXZ');dirty=true;
  canvas.focus({preventScroll:true});
}
function flash(message){
  clearTimeout(toastTimer);
  el('notify').textContent=message;
  el('notify').hidden=false;
  toastTimer=setTimeout(()=>el('notify').hidden=true,2900);
}
async function start(){
  if(location.protocol==='file:') throw new Error('Open this folder through a local web server to load the 3D room.');
  renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  renderer.autoClear=false;
  renderer.outputColorSpace=T.SRGBColorSpace;
  scene.add(new T.HemisphereLight(0xffefdf,0xc7bfbe,1.13));
  light(scene,0xffe0c4,.81,1,3,5);
  windowKey=light(scene,0xb9cfff,1.24,-11,7.3,2.6);
  reflectedRoom();
  Object.assign(windowKey.shadow.camera,{left:-12,right:12,bottom:-9,top:9,near:.15,far:36});
  windowKey.shadow.camera.updateProjectionMatrix();
  Object.assign(windowKey.shadow,{autoUpdate:false,needsUpdate:true,bias:-.00037,normalBias:.017,radius:2.3});
  setupSettings();
  lightRoom();
  stage.add(new T.HemisphereLight(0xfffaf5,0xe7eafa,1.83));
  light(stage,0xfffaf5,1.32,-1,2.3,4);
  light(stage,0xffe5bb,1.48,2,1,-4);
  const [data,model,trim]=await Promise.all([
    fetch('./catalog.json').then(r=>{if(!r.ok)throw Error('The collection file is missing.');return r.json()}),
    new GLTFLoader().loadAsync('./room.glb',e=>{
      document.querySelector('progress').value=e.total ? e.loaded/e.total*.85 : .42;
      if(e.total && e.loaded===e.total) el('loadingText').textContent='Shelving the collection…';
    }),
    new GLTFLoader().loadAsync('./salon.glb').catch(error=>{
      console.warn('Decorative trim unavailable',error);
      return null;
    })
  ]);
  catalog=data; fitOpening(model.scene);
  if(trim)model.scene.add(trim.scene);
  scene.add(model.scene);scene.updateMatrixWorld(true);
  const aniso=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
  let flame;
  model.scene.traverse(o=>{
    if(o.isLight) o.visible=false;
    if(o.isMesh&&o.material.isMeshStandardMaterial&&!/^case\d+ (front|back|spine)/i.test(o.material.name)){
      if(/^Candlelight/.test(o.name)){
        flame??=o.material.clone();flame.name='Candle flame';o.material=flame;
      }
      o.material.onBeforeCompile=/polymer$|^Carbon$/.test(o.material.name)?cinemaLight:loungeLight;
      if(o.material.name==='Brushed brass')o.material.roughness=.40;
      if(o.material.name==='smoked')o.material.roughness=.43;
    }
    if(o.isMesh && o.material.map) o.material.map.anisotropy=aniso;
    if(o.isMesh && o.material.map && /^(mountains|cinema-street)$/i.test(o.material.name)){
      if(o.material.name==='mountains')tvSurface=o;
      // The projection and the city are luminous images, independent of the room's lamps.
      o.material=new T.MeshBasicMaterial({name:o.material.name,map:o.material.map,side:T.DoubleSide});
    }
  });
  for(const item of catalog){
    const node=model.scene.getObjectByName(item.id);
    if(!node) throw Error('Could not locate '+item.title+' in room.glb. Check that the catalogue and model came from the same folder.');
    const box=new T.Box3().setFromObject(node);
    node.traverse(o=>o.userData.caseId=item.id);
    const center=box.getCenter(V()),size=box.getSize(V());
    const jackets=[];
    node.traverse(o=>{
      if(!o.isMesh||!o.material.map)return;
      const back=/back/i.test(o.material.name);
      // Printed sleeves have a broad satin sheen. Diffuse ink supplies most of the colour,
      // leaving just enough direct response to reveal the tilt without masking fine print.
      const original=o.material;
      original.color.setRGB(.235,.237,.24);
      original.emissiveMap=original.map;
      original.emissive.setRGB(.745,.745,.745);original.emissiveIntensity=1;
      original.roughness=.82;original.metalness=0;
      let shelf=original;
      // A low-memory device sees small previews until a case leaves its shelf.
      if(!back && (quality.resolution<100||mobile.matches) && /front/i.test(original.name)){
        const image=original.map.image;
        const preview=document.createElement('canvas');preview.width=192;preview.height=244;
        const ctx=preview.getContext('2d');
        try{
          ctx.drawImage(image,0,0,preview.width,preview.height);
          const small=new T.CanvasTexture(preview);small.flipY=original.map.flipY;
          small.colorSpace=T.SRGBColorSpace;small.anisotropy=aniso;
          shelf=original.clone();shelf.map=small;if(shelf.emissiveMap)shelf.emissiveMap=small;
        }catch{ /* Keep the authored map if this browser cannot resample the preview. */ }
      }
      if(back||shelf!==original){
        jackets.push({o,original,shelf,back});o.visible=!back;o.material=shelf;
      }
    });
    cases.set(item.id,{item,node,box,center,size,home:node.parent,local:node.matrix.clone(),jackets});
  }
  const shelves=mountShelves({
    cases,catalog,createEditor,art:id=>coverCanvas(id,154,192),
    refresh(){
      expandTargets();
      renderer.shadowMap.needsUpdate=true;
      layer('walk');
      flash('Shelves saved in this browser.');
    },
    close(){if(mode==='library')el('editShelves').focus({preventScroll:true})}
  });
  el('editShelves').onclick=()=>shelves.open();
  expandTargets();
  el('totals').textContent=catalog.reduce((n,d)=>n+d.films.length,0)+' films  ·  '+catalog.length+' cases  ·  '+catalog.filter(d=>d.films.length>1).length+' sets';
  optimizeRoom(model.scene);
  resize(); resetViewer(); bind(); renderLibrary();
  const shared={T,scene,eye,renderer,canvas,el,catalog,redraw:()=>{dirty=true},resetMovement,resetViewer};
  cinema=initCinema({...shared,resetViewer:faceScreen});
  setupSigns(mountSign(T,scene,shared.redraw));
  stepLights=initLights(shared);
  stepOutside=initOutside(shared);
  initReader({...shared,current:()=>current});
  discPlayer=initDisc({...shared,stage,closeup,holder,complete:finishDisc});
  trip=createTrip({...shared,releaseLook:()=>{lookRequest=null;setLook(false)},viewer,stepOutside,flash,clear,top:roomTop,faceBar,prepare(){resetMovement();leaveSeat();outline.visible=false;outline.userData.focus=null},halt(){hops.reset();stride.reset();pressed.clear();stopWalking()}});
  el('loadingText').textContent='Opening Cinema Row…';
  const chess=new URLSearchParams(location.search).get('chess');
  if(chess==='club'||/^[1-4]$/.test(chess))trip.invite(chess==='club'?0:Number(chess));
  else if(new URLSearchParams(location.search).get('soccer')==='1')await trip.soccerInvite();
  else if(location.hash==='#bar')faceBar();
  else if(location.hash!=='#tv')await trip.startStreet();
  stepGuests=initGuests({...shared,jumpSeq:()=>hops.count,locationInfo:()=>trip.locationInfo(),
    onTop:()=>!seated&&!seatMove&&trip.canJump&&trip.locationInfo().top?.(eye.position.x,eye.position.z)!=null});

  document.querySelector('progress').value=1;
  mode='walk'; el('explore').hidden=false;
  tick(performance.now());
  requestAnimationFrame(()=>{
    el('loading').style.pointerEvents='none';
    el('loading').style.opacity=0;
    setTimeout(()=>{el('loading').hidden=true;showLookPrompt()},480);
  });
  setTimeout(()=>{el('tips').style.opacity=0;setTimeout(()=>el('tips').hidden=true,600)},13000);
}
function fail(error){
  console.error(error);
  el('loading').hidden=false;
  document.querySelector('progress').hidden=true;
  el('loadingText').textContent=error.message || 'The room could not load. Try refreshing this page in a WebGL 2 browser.';
}
function optimizeRoom(room){
  // Batch fixed construction by material. Every sleeve remains independently selectable.
  const groups=new Map(), bounds=new T.Box3();
  room.traverse(m=>{
    if(!m.isMesh||m.userData.caseId||m.userData.shelfTrim||m.isSkinnedMesh||m.isInstancedMesh||Array.isArray(m.material))return;
    if(m.material.name==='mountains'||/Night.programme/i.test(m.name))return;
    // The bevel and 2–3 mm gaps in the floor alias under the bar lights.
    // Keep the grain and stagger of each board with a flush, walkable top.
    if(/^Smoked.floorboard/i.test(m.name)){
      const source=m.geometry;
      if(!source.boundingBox)source.computeBoundingBox();
      const b=source.boundingBox;
      const top=new T.PlaneGeometry(b.max.x-b.min.x+.003,b.max.z-b.min.z+.002);
      const uv=top.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));
      m.geometry=top.rotateX(-Math.PI/2).translate(0,b.max.y,0);
      source.dispose();
    }
    const g=m.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    bounds.copy(g.boundingBox).applyMatrix4(m.matrixWorld);
    const size=bounds.getSize(V());
    const emissive=m.material.isMeshBasicMaterial||!!m.material.emissiveMap||(m.material.emissive?.getHex()||0)>0;
    const inside=bounds.min.x>-8.82&&bounds.max.x<8.82&&bounds.max.y<4.47&&bounds.min.z>-6.87&&bounds.max.z<9.7;
    m.castShadow=!emissive&&inside&&size.y>.08&&size.x+size.z>.21;
    m.receiveShadow=!emissive&&size.x+size.y+size.z>.25;
    if(m.children.length||m.material.transparent||m.matrixWorld.determinant()<=0||g.morphAttributes.position)return;
    const key=[m.material.uuid,m.castShadow,m.receiveShadow,!!g.index,...Object.keys(g.attributes).sort()].join('-');
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(m);
  });
  for(const batch of groups.values()){
    if(batch.length<3)continue;
    const first=batch[0];
    const parts=batch.map(m=>m.geometry.clone().applyMatrix4(m.matrixWorld));
    const merged=mergeGeometries(parts);
    if(!merged)continue;
    const fixed=new T.Mesh(merged,first.material);
    fixed.castShadow=first.castShadow;fixed.receiveShadow=first.receiveShadow;
    scene.add(fixed);
    for(const m of batch)m.removeFromParent();
    parts.forEach(g=>g.dispose());
  }
}
// Outline of the furniture on the floor. Keep the viewer's body clear even on diagonals.
const furniture=[[-2.83,2.65,.83,2.09],[-2.76,-1.65,-.7,.9],[-1.05,1.3,-1.1,0],[3.19,4.87,-.73,.96],[8.13,8.90,-3.4,3.19],[-3.44,3.44,6.40,7.90],[-3.1,3.1,-6.3,-5.77],[-4.2,4.2,9.42,9.8]];
const rounds=[[-3.365,1.472,.38],[3.159,1.468,.38],[-8.2,-4.43,.35],[8.12,7.4,.48],[-7.96,7.48,.54],...[-2.478,-1.233,0,1.233,2.478].map(x=>[x,6.13,.28]),
  // The five pendants hang directly above the bar, behind the stools.
  ...[-2.478,-1.233,0,1.233,2.478].map(x=>[x,7.18,.04])];
function onRug(x,z){return Math.abs(x-.28)<4.005&&Math.abs(z+.20)<2.905}
// The circle used for walking also catches a landing at the lip of a seat.
// Side tables with lamps, pendant cords, shelves and the TV remain solid.
function roomTop(x,z,r=.225){
  const overlaps=([a,b,c,d])=>Math.hypot(x-clamp(x,a,b),z-clamp(z,c,d))<=r;
  if(overlaps(furniture[0])||overlaps(furniture[1])){
    if(z>=1.48)return 1.21;
    if(z>.78&&(x< -2.56||x>2.37))return .931;
    return .561;
  }
  if(overlaps(furniture[2]))return .505;
  // Use the chair's local axes so the open corners of its footprint stay free.
  const dx=x-4.02,dz=z-.076,u=.6895*dx-.7243*dz,v=.7243*dx+.6895*dz;
  if(Math.hypot(Math.max(0,Math.abs(u)-.636),v-clamp(v,-.565,.68))<=r){
    if(v>.23)return 1.45;
    return Math.abs(u)>.503?.71:.616;
  }
  // Test the higher stone lip before the stools where their footprints overlap.
  if(overlaps(furniture[5]))return 1.3305;
  for(let i=5;i<10;i++){
    const [cx,cz,rad]=rounds[i];
    if(Math.hypot(x-cx,z-cz)<r+rad)return .912;
  }
  return null;
}
function clear(x,z,r,feet=-Infinity){
  if(Math.abs(x)>8.72-r || z < -6.12+r || z>9.55-r || (Math.abs(x)>8.01-r&&(z<-5.88+r||z>8.78-r))) return false;
  if(rounds.some(([cx,cz,rad],i)=>(i<5||i>=10)&&Math.hypot(x-cx,z-cz)<r+rad))return false;
  if(furniture.some(([a,b,c,d],i)=>i>=4&&i!==5&&Math.hypot(x-clamp(x,a,b),z-clamp(z,c,d))<=r))return false;
  const top=roomTop(x,z,r);
  return top===null||feet>=top-.001;
}
let tvSurface, resumeLook=false, walkGrid, route=[];
const stride=createStride({clear,furniture,rounds});
const plaqueBounds=new T.Box3(V(-1.39,1.33,6.87),V(-.13,1.91,7.01));
// Use broad bounds only as a fast rejection. Test the visible surface so
// empty floor around the angled chair and objects on the table stay usable.
const cushions=[
  ['couch',new T.Box3(V(-2.85,.06,-.72),V(2.68,1.26,2.12))],
  ['chair',new T.Box3(V(3.08,.06,-.85),V(4.97,1.48,1.02))]
];
function solidHit(){
  return ray.intersectObjects(scene.children,true).find(({object:o})=>o.isMesh&&o.visible&&!o.material.transparent);
}
function seatUnderRay(){
  const occupied=seated==='recline'?'couch':seated;
  if(ray.ray.direction.y>=0||!cushions.some(([id,b])=>id!==occupied&&ray.ray.intersectsBox(b)))return;
  const point=solidHit()?.point;
  if(!point||point.y<.08)return;
  for(const [id,box] of cushions){
    if(id===occupied||!box.containsPoint(point))continue;
    if(id==='couch'&&point.z<.76&&point.x> -1.61)continue;
    return id;
  }
}
function landmark(){
  const action=trip?.target(ray);if(action||trip?.away)return action;
  const seat=seatUnderRay();
  if(seat)return seat;
  const {origin,direction}=ray.ray;
  if(direction.z>.05&&origin.z<6.87&&ray.ray.intersectsBox(plaqueBounds))return 'profile';
  if(direction.z<0&&tvSurface&&cinema?.idle?.()&&ray.intersectObject(tvSurface,false).length)return 'tvProfile';
}
function visit(place){
  if(typeof place==='object')return trip?.use(place);
  if(place==='trip')return trip?.activate();
  if(place==='couch')return chooseSeat();
  if(place==='chair')return sit(place);
  if(place==='profile'||(place==='tvProfile'&&cinema?.idle?.())){
    if(document.pointerLockElement)document.exitPointerLock();
    resetMovement();el('profileLink').click();
  }
}
const destination=new T.Mesh(new T.RingGeometry(.104,.136,36),new T.MeshBasicMaterial({color:0xffdc9a,transparent:true,opacity:.96,depthWrite:false}));
destination.rotation.x=-pi/2;
destination.visible=false;
scene.add(destination);
function stopWalking(){
  if(destination.visible)dirty=true;
  destination.visible=false;route=[];
}
const distanceXZ=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function clearLine(a,b){
  const steps=Math.ceil(distanceXZ(a,b)/.055);
  for(let i=1;i<=steps;i++)if(!clear(lerp(a.x,b.x,i/steps),lerp(a.z,b.z,i/steps),.225))return false;
  return true;
}
// Most floor clicks are direct. For a blocked path, find a corridor on a
// 25 cm grid of the room and remove redundant turns wherever the body fits.
function pathTo(start,end){
  if(!clear(end.x,end.z,.225))return [];
  // Leave the furniture by a short downhill line, then plan as usual.
  // Never treat a seat as open floor for a normal walking route.
  const top=roomTop(start.x,start.z);
  if(top!==null){
    const exit=stride.stepOff(start,end,roomTop);
    if(!exit)return [];
    const rest=pathTo(exit,end);
    return rest.length?[exit,...rest]:[];
  }
  if(clearLine(start,end))return [end];
  const W=71;
  walkGrid??=Array.from({length:W*65},(_,i)=>{
    const x=(i%W-35)*.25,z=(Math.floor(i/W)-24)*.25;
    return clear(x,z,.25)?{x,z}:null;
  });
  const from=new Int16Array(walkGrid.length).fill(-1), queue=[];
  walkGrid.forEach((p,i)=>{
    if(p&&distanceXZ(p,start)<.48&&clearLine(start,p)){from[i]=-2;queue.push(i)}
  });
  for(let k=0;k<queue.length;k++){
    const i=queue[k], p=walkGrid[i];
    if(distanceXZ(p,end)<.48&&clearLine(p,end)){
      const steps=[end], result=[];
      for(let j=i;j>=0;j=from[j])steps.push(walkGrid[j]);
      for(let a=start;steps.length;){
        const j=steps.findIndex(b=>clearLine(a,b));
        if(j<0)return [];
        a=steps[j];result.push(a);steps.length=j;
      }
      return result;
    }
    for(const j of [i-W,i+W,i-1,i+1]){
      if(walkGrid[j]&&from[j]===-1){from[j]=i;queue.push(j)}
    }
  }
  return [];
}
function interact(x,y){
  const item=hit(x,y);
  const place=landmark();if(place){visit(place);return}
  if(trip?.away||trip?.moving)return trip.click(ray);
  if(item){inspect(item.item.id);return}
  if(tvSurface&&ray.intersectObject(tvSurface,false).length){
    el('tvButton').click();
    return;
  }
  if(ray.ray.direction.y>-.045)return;
  const floor=solidHit();
  if(!floor||floor.point.y>.065||floor.point.y<-.05)return;
  const exit=seated&&seats[seated].exit;
  const start=exit?V(exit[0],1.78,exit[1]):seatMove?.at||eye.position;
  const path=pathTo(start,floor.point);
  stopWalking();
  if(!path.length){flash('Choose an open spot on the floor.');return}
  stand();stride.reset();route=path;
  const {x:tx,z:tz}=floor.point;
  destination.position.set(tx,onRug(tx,tz)?.055:.012,tz);
  destination.visible=true;dirty=true;
}
const hops=createHops(),jumpTouch=el('jumpTouch');
function launchJump(input='Space'){
  if(seatMove||seated||!trip?.canJump)return;
  pressed.add(input);
  hops.press(trip.locationInfo(),eye.position);
}
function land(){
  if(!hops.active)return;
  hops.reset(trip?.locationInfo(),eye.position);
  dirty=true;
}
function movePlayer(span){
  if(!trip?.canJump||seated||seatMove){
    land();walk(span);return;
  }
  const area=trip.locationInfo(),p=eye.position;
  const held=pressed.has('Space')||pressed.has('touchJump');
  // Check the feet against each edge during the arc, even on a slow frame.
  const steps=hops.active||held||area.top?.(p.x,p.z)!=null?Math.max(1,Math.ceil(span*100)):1;
  const dt=span/steps;
  for(let i=0;i<steps;i++){
    const {x,y,z}=p;
    walk(dt);
    if(!trip.canJump||seatMove||seated)break;
    hops.step(dt,area,p,held,Math.hypot(p.x-x,p.z-z)>.0001);
    if(y!==p.y)dirty=true;
  }
}
function walk(dt){
  const key=(a,b)=>+(pressed.has(a)||pressed.has(b));
  const forward=key('KeyW','ArrowUp')-key('KeyS','ArrowDown')-viewer.stickY;
  const right=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+viewer.stickX;
  if(trip?.away||trip?.moving)return trip.walk(dt,forward,right,pressed.has('ShiftLeft')||pressed.has('ShiftRight'),quality.pace/100*hops.speed);
  if(seated){
    if(!forward&&!right)return;
    stand();
  }
  const p=seatMove?.at||eye.position;
  if(route.length){
    if(forward||right)stopWalking();
    else{
      const goal=route[0], distance=distanceXZ(p,goal);
      const t=distance<.001?1:Math.min(1,dt*2.75*quality.pace/100/distance);
      const x=lerp(p.x,goal.x,t),z=lerp(p.z,goal.z,t);
      if(!clear(x,z,.225,goal.stepOff?p.y-1.78:-Infinity)){stopWalking();return}
      p.set(x,p.y,z);
      if(t===1){route.shift();if(!route.length)stopWalking()}
      return;
    }
  }
  stride.step(p,viewer.yaw,forward,right,pressed.has('ShiftLeft')||pressed.has('ShiftRight'),dt,2.75*quality.pace/100*hops.speed,p.y-1.78);
}
function expandTargets(){
  // Use the artwork first and give adjacent empty shelf space to the closest case.
  for(const entry of cases.values()){
    const {center,box}=entry;
    let nearest=Infinity;
    for(const other of cases.values()){
      if(other===entry||Math.abs(center.y-other.center.y)>.10)continue;
      nearest=Math.min(nearest,Math.abs(center.x-other.center.x));
    }
    const half=Math.min(.465,nearest*.472);
    entry.pick=box.clone();
    entry.pick.min.x=center.x-half;entry.pick.max.x=center.x+half;
    entry.pick.min.y-=.026;entry.pick.max.y+=.026;
  }
}
function hit(x=canvas.clientWidth/2,y=canvas.clientHeight/2){
  pointer.set(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2);
  ray.setFromCamera(pointer,eye);
  if(trip?.away||trip?.moving)return null;
  let candidate=null, near=Infinity;
  const v=new T.Vector3();
  for(const bounds of ['box','pick']){
    for(const entry of cases.values()){
      if(ray.ray.intersectBox(entry[bounds],v)){
        const distance=v.distanceTo(eye.position);
        if(distance<near){candidate=entry;near=distance}
      }
    }
    if(candidate)return candidate;
  }
  return null;
}
function aim(){
  focus=hit();
  const centered=landmark();
  const under=hover && !drag ? hit(hover.x,hover.y) : null;
  const hovered=hover&&!drag?landmark():null;
  const place=hovered||(looking()||(!hover&&centered!=='tvProfile')?centered:null)||trip?.near();
  canvas.style.cursor=drag?.turning||localLook?'none':(under||hovered)?'pointer':'default';
  const found=place?null:under||focus;
  const button=el('target');
  if(outline.userData.focus!==found){
    outline.userData.focus=found;
    outline.visible=!!found;dirty=true;
    if(found){
      outline.position.copy(found.center);
      outline.position.z=found.box.max.z+.007;
      outline.scale.set(found.size.x+.022,found.size.y+.022,1);
    }
  }
  if(typeof place==='object'){
    trip.prompt(place);button.hidden=false;button.dataset.place='trip';
    button.textContent=(matchMedia('(pointer:coarse)').matches?'':'E  ·  ')+place.label;return;
  }
  button.hidden=!found&&!place;
  button.dataset.place=!found&&place?place:'';
  if(!found&&place){
    const action=place==='couch'?'Sit or lie down':place==='chair'?'Sit in the chair':
      place==='tvProfile'?'Follow DonLogan on Letterboxd ↗':'DonLogan’s Letterboxd ↗';
    button.textContent=(looking()?'E  ·  ':'')+action;
  }
  if(found) {
    const label=(found===focus&&!matchMedia('(pointer:coarse)').matches?'E  ·  ':'')+found.item.title+'   ·   '+found.item.format;
    if(button.textContent!==label)button.textContent=label;
    button.dataset.id=found.item.id;
  }
}
function resetMovement(){
  land();stride.reset();
  stopWalking();
  if(localLook)setLook(false);
  if(drag?.turning)canvas.style.cursor='default';
  pressed.clear();touches.clear();drag=pinch=hover=null;
  viewer.stickX=viewer.stickY=0;
  el('joystick').firstElementChild.style.transform='';
}
function layer(next){
  if(document.pointerLockElement)document.exitPointerLock();
  dirty=true;
  outline.visible=false;outline.userData.focus=null;
  mode=next;resetMovement();
  el('inspect').hidden=next!=='inspect';
  el('explore').hidden=next!=='walk';
  document.querySelector('header').hidden=next!=='walk';
  library.hidden=next!=='library';
  el('recover').hidden=next!=='drop';
  if(next==='walk'){canvas.focus({preventScroll:true});el('target').hidden=true}
}
function norm(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'')}
function matches(f,q){return norm(f.title+' '+f.year).includes(q)}
function catalogueArt(id){
  const entry=cases.get(id);
  return entry.thumb??=coverCanvas(id,76,96);
}
function coverCanvas(id,width,height){
  const entry=cases.get(id);
  let image;
  entry.node.traverse(o=>{if(o.isMesh&&/front/i.test(o.material.name))image=o.material.map?.image});
  if(!image)return null;
  const thumb=document.createElement('canvas');thumb.width=width;thumb.height=height;
  thumb.setAttribute('aria-hidden','true');
  try{thumb.getContext('2d').drawImage(image,0,0,width,height)}catch{return null}
  return thumb;
}
function renderLibrary(){
  const q=norm(el('query').value), results=el('results');
  results.replaceChildren();
  const byFilm=libraryFilter==='Plays on TV'||libraryFilter==='No TV clip';
  const singles=el('singlesOnly').getAttribute('aria-pressed')==='true';
  function result(item,film,label){
    const btn=document.createElement('button'),name=document.createElement('strong'),meta=document.createElement('em'),format=document.createElement('small');
    name.textContent=film?.title||item.title;
    meta.textContent=label;format.textContent=item.format;
    const thumb=catalogueArt(item.id);
    if(thumb){
      const copy=document.createElement('canvas');copy.width=thumb.width;copy.height=thumb.height;
      copy.setAttribute('aria-hidden','true');copy.getContext('2d').drawImage(thumb,0,0);btn.append(copy);
    }
    if(film){
      const state=document.createElement('span'),kind=availability(film);
      state.className='availability '+kind;
      state.textContent=statusLabel(kind);
      meta.append('  ·  ',state);
    }
    name.append(meta);btn.append(name,format);
    btn.onclick=()=>inspect(item.id,true,film?.position);
    results.append(btn);
  }
  catalog.forEach(item=>{
    const set=item.films.length>1;
    if(set&&singles)return;
    if(!byFilm&&libraryFilter!=='All' && !(libraryFilter==='Box sets'&&set) && item.format!==libraryFilter && item.label!==libraryFilter) return;
    const matching=item.films.filter(f=>matches(f,q));
    if(q&&!matching.length&&!norm([item.title,item.year,item.label,item.format].join(' ')).includes(q)) return;
    if(byFilm||q&&set&&matching.length){
      for(const film of matching.length?matching:item.films){
        const plays=['wall','local'].includes(availability(film));
        if(byFilm&&plays!==(libraryFilter==='Plays on TV'))continue;
        result(item,film,film.year+(set?' · '+item.title:''));
      }
    }else if(set){
      const count=item.films.filter(f=>['wall','local'].includes(availability(f))).length;
      result(item,null,item.films.length+' films · '+(count?count+' on TV':'No TV clips'));
    }else result(item,item.films[0],item.year+(item.label?' · '+item.label:''));
  });
  const ready=catalog.flatMap(i=>i.films).filter(f=>['wall','local'].includes(availability(f))).length;
  el('totals').textContent=byFilm?results.childElementCount+' matching films  ·  '+libraryFilter:'129 films  ·  66 cases  ·  5 sets  ·  '+ready+' on TV';
  if(singles){
    const available=catalog.filter(item=>item.films.length===1&&['wall','local'].includes(availability(item.films[0]))).length;
    el('totals').textContent=results.childElementCount+' shown  ·  '+available+' of 61 standalone films play on TV';
  }
  if(!results.childElementCount){
    const p=document.createElement('p');
    p.textContent='No films found. Try a different title or filter.';
    results.append(p);
  }
  results.scrollTop=0;
}
function openLibrary(){
  if(mode==='drop') return;
  if(mode==='inspect') restore();
  layer('library');
  renderLibrary();
  if(!matchMedia('(pointer:coarse)').matches){
    el('query').focus({preventScroll:true});el('query').select();
  }
}
function availability(f){
  return cinema?.availability?.(f.position)||programmes[f.position]?.kind||'search';
}
function statusLabel(kind){
  return ({wall:'Plays on TV',local:'Your clip',link:'External only',search:'No clip',failed:'Unavailable'})[kind]||'No clip';
}
function describe(item,fromSearch=false,position){
  el('ordinal').textContent='Case '+String(catalog.indexOf(item)+1).padStart(2,'0')+' / '+catalog.length;
  el('title').textContent=item.title;
  el('metadata').textContent=[item.year,item.format,item.label].filter(Boolean).join('   ·   ');
  const set=item.films.length>1;
  el('contents').hidden=!set;
  el('contentsTitle').textContent='Select a disc · '+item.films.length+' films';
  const query=fromSearch?norm(el('query').value):'';
  const first=item.films.find(f=>f.position===position)||(query&&item.films.find(f=>matches(f,query)))||
    item.films.find(f=>['wall','local'].includes(availability(f)))||item.films[0];
  function select(f){
    cinema.describeDisc(item,f.position);
    el('mobileInfo').lastElementChild.textContent=f.title+'  ·  '+item.format;
    el('discChoice').hidden=!set;
    el('discChoice').textContent='Disc · '+f.title;
    for(const li of el('tracks').children){
      const active=li.dataset.track===String(f.position);
      li.classList.toggle('match',active);
      li.firstChild.setAttribute('aria-pressed',String(active));
    }
  }
  el('tracks').replaceChildren(...item.films.map(f=>{
    const li=document.createElement('li'),year=document.createElement('span'),track=document.createElement('button');
    year.textContent=f.year+' · '+statusLabel(availability(f));year.className='availability '+availability(f);li.dataset.track=f.position;
    track.append(f.title,year);track.onclick=()=>{select(f);if(mobile.matches)card.classList.remove('revealed')};
    li.append(track);return li;
  }));
  select(first);
  const art=['front','back','spine'].filter(k=>item[k]), missing=['front','back','spine'].filter(k=>!item[k]);
  const label=art.length ? 'Packaging image for '+art.join(', ')+'. ' : '';
  el('sourceLine').textContent=label+(missing.join()==='spine'?'Custom spine matched to the jacket.':missing.length?'Gallery artwork for the unverified '+missing.join(', ')+'.':'');
  if(item.id==='case018'){
    const official=document.createElement('a');
    official.href=item.source;official.target='_blank';official.rel='noopener noreferrer';
    official.textContent='Original Criterion cover ↗';
    el('sourceLine').replaceChildren('Type-only sleeve · Gallery back and spine · ',official);
  }
  if(item.id==='case118')el('sourceLine').textContent='Official theatrical and roadshow posters · Retail sleeve unverified';
  el('openSleeve').hidden=item.label!=='Criterion';
  if(item.label==='Criterion'){
    el('sourceLine').append(' Custom disc and interior artwork inspired by this edition.');
  }
  el('notes').textContent=[item.editionStatus,item.notes].filter(Boolean).join(' ');
  if(/^https:\/\//.test(item.source)){
    const a=document.createElement('a');
    a.href=item.source;a.target='_blank';a.rel='noreferrer';a.textContent=item.id==='case118'?'Official film page':'Edition reference';
    el('notes').append(' ',a);
  }
  card.querySelector('details').open=false;card.scrollTop=0;
  const match=el('tracks').querySelector?.('.match');
  el('tracks').scrollTop=match?Math.max(0,match.offsetTop-32):0;
  el('rotateHint').textContent=matchMedia('(pointer:coarse)').matches?'Drag to turn · Tap outside to return':'Drag to turn · Scroll to zoom · Click outside to return';
}
function inspect(id,fromSearch=false,position){
  if(!cases.has(id))return;
  if(current)restore('switch');
  else resumeLook=looking()&&!lookRequest?.held;
  current=cases.get(id);
  el('readBack').hidden=!current.item.back;
  el('readBack').querySelector('span').textContent=id==='case118'?'View poster':'Read back';
  // Browsing the catalogue and adjacent sleeves never moves the visitor.
  layer('inspect');
  for(const {o,original} of current.jackets){o.material=original;o.visible=true}
  card.classList.remove('revealed');
  describe(current.item,fromSearch,position);
  resize();
  // Re-parent the actual Blender model, preserving its authored orientation.
  holder.rotation.set(0,0,0);holder.position.set(0,0,0);holder.scale.setScalar(1);
  holder.attach(current.node);current.node.position.sub(current.center);
  Object.assign(pose,{x:0,y:0,zoom:1,panX:0,panY:0});
  pickedAt=performance.now();
  canvas.style.cursor='grab';
  el('returnCase').focus({preventScroll:true});
}
function updateSleeve(open,face=0){
  const button=el('openSleeve'),pick=el('insideTools');
  button.setAttribute('aria-expanded',String(open));
  button.querySelector('span').textContent=open?'Close case':'Open case';
  pick.hidden=!open;el('rotateHint').hidden=open;
  if(open){
    const two=discPlayer.twin();
    for(const b of pick.children){
      if(b.dataset.face==='2')b.textContent=two?'Disc 1':'Disc';
      if(b.dataset.face==='3')b.hidden=!two;
      b.setAttribute('aria-pressed',String(+b.dataset.face===face));
    }
  }
  dirty=true;
}
function showSleeve(face){
  if(mode!=='inspect'||!current||el('openSleeve').hidden)return;
  const open=face!==null;
  if(open)discPlayer.spread(current,face);
  else discPlayer.fold();
  updateSleeve(open,face);
  Object.assign(pose,{x:0,y:0,zoom:1,panX:0,panY:0});
  holder.rotation.y=T.MathUtils.euclideanModulo(holder.rotation.y+pi,2*pi)-pi;
  resize();
}
function toggleSleeve(){showSleeve(el('insideTools').hidden?0:null)}
function insertDisc(){
  if(mode!=='inspect'||!current||el('insertDisc').hidden)return;
  layer('disc');
  el('stopDisc').hidden=false;
  holder.visible=false;
  cinema.prepareDisc();
  discPlayer.start(current,seated||'couch');
  updateSleeve(false);
}
function finishDisc(cancel=false){
  if(mode!=='disc')return;
  if(cancel)discPlayer.cancel();
  el('stopDisc').hidden=true;
  const entry=current;
  viewer.pitch=eye.rotation.x;viewer.yaw=eye.rotation.y;
  if(!cancel)sit(seated||'couch',true);
  restore();
  cinema.playDisc(entry,cancel);
}
function restore(action){
  if(!current)return;
  discPlayer.release();updateSleeve(false);
  if(dropState){viewer.pitch=dropState.pitch;viewer.yaw=dropState.yaw;dropState=null;floorShadow.visible=false}
  current.home.add(current.node);
  for(const {o,shelf,original,back} of current.jackets){
    o.material=shelf;o.visible=!back;
    original.map.dispose();
    if(original.emissiveMap!==original.map)original.emissiveMap?.dispose();
  }
  current.local.decompose(current.node.position,current.node.quaternion,current.node.scale);
  current.node.updateMatrixWorld(true);
  current=null;
  stage.add(holder);holder.visible=true;
  layer('walk');
  if(action==='resume'&&resumeLook)enableLook();
  if(action!=='switch')resumeLook=false;
}
function switchCase(direction){
  const i=(catalog.indexOf(current.item)+direction+catalog.length)%catalog.length;
  inspect(catalog[i].id);
}
function positionCase(dt,now){
  const {x,y,w,h,field}=dimensions;
  const size=current.size;
  const opened=discPlayer.examine(dt);
  const d=Math.max(size.y*opened.h*canvas.clientHeight/(field*h),size.x*opened.w*canvas.clientHeight/(field*w))+.5*size.z+opened.d;
  if(opened.moving)dirty=true;
  closeup.position.z=d;
  const p=d*field/canvas.clientHeight;
  pose.panX=clamp(pose.panX,-w*.65,w*.65);
  pose.panY=clamp(pose.panY,-h*.65,h*.65);
  holder.position.set((x+pose.panX)*p,(y+pose.panY)*p,0);
  const entry=reduced.matches?1:1-Math.pow(1-clamp((now-pickedAt)/265,0,1),3);
  holder.scale.setScalar((.77+.23*entry)*pose.zoom);
  holder.rotation.order='YXZ';
  const k=reduced.matches?1:1-Math.exp(-dt*23);
  holder.rotation.y=lerp(holder.rotation.y,pose.y,k);
  holder.rotation.x=lerp(holder.rotation.x,pose.x,k);
}
function zoom(factor){
  pose.zoom=clamp(pose.zoom*factor,.55,2.7);
  if(pose.zoom<=1)pose.panX=pose.panY=0;
}
function flip(){pose.y=Math.round(pose.y/pi)*pi+pi;pose.x=0;pose.panX=pose.panY=0}
function drop(){
  if(mode!=='inspect')return;
  const exit=seated&&seats[seated].exit;
  const origin=exit?V(exit[0],1.78,exit[1]):seatMove?.at||eye.position;
  const point=origin.clone();
  const extent=current.size.length()*.5;
  // Prefer the space directly ahead. Near a plant or shelf, set it down beside the obstacle.
  let landingYaw=viewer.yaw,distance=0;
  for(const offset of [0,.38,-.38,.74,-.74,1.18,-1.18,1.57,-1.57]){
    const yaw=viewer.yaw+offset;
    const front=V(-Math.sin(yaw),0,-Math.cos(yaw));
    for(let d=.08;d<=1.25;d+=.04){
      const candidate=origin.clone().addScaledVector(front,d);
      if(!clear(candidate.x,candidate.z,extent))break;
      if(d>distance){point.copy(candidate);landingYaw=yaw;distance=d}
    }
    if(distance>.76)break;
  }
  if(distance<.39){flash('Move back from the furniture to drop this case.');return}
  stand();
  discPlayer.release();updateSleeve(false);
  layer('drop');scene.add(holder);
  point.y=1.28;holder.position.copy(point);holder.scale.setScalar(1);
  const floor=onRug(point.x,point.z)?.042:0;
  floorShadow.position.set(point.x,floor+.002,point.z);floorShadow.visible=true;
  dropState={pitch:viewer.pitch,vy:-.25,age:0,distance,rest:0,yaw:viewer.yaw,landingYaw,start:holder.rotation.y,floor};
  el('recover').focus({preventScroll:true});
}
function fall(dt){
  const s=dropState;
  s.age+=dt;
  const t=1-Math.pow(1-clamp(s.age/.45,0,1),2);
  holder.rotation.set(-t*pi/2,s.yaw+(1-t)*(s.start%(2*pi)),0,'YXZ');
  const floor=(current.size.y*Math.cos(t*pi/2)+current.size.z*Math.sin(t*pi/2))*.5+.004+s.floor;
  floorShadow.material.opacity=.75*(1-clamp(holder.position.y-floor,0,1));
  s.vy-=9.81*dt;holder.position.y+=s.vy*dt;
  if(holder.position.y<=floor){
    holder.position.y=floor;
    s.vy=Math.abs(s.vy)>.58?Math.abs(s.vy)*.29:0;
    if(!s.vy)s.rest+=dt;
  }
  viewer.pitch=damp(viewer.pitch,Math.atan2(holder.position.y-eye.position.y,s.distance),16,dt);
  viewer.yaw=damp(viewer.yaw,s.landingYaw,17,dt);
  if(s.rest>3.2)restore();
}
const inCinema=()=>document.body.classList.contains('cinema-open')||!!el('reader')?.open||!!el('programme')?.open||!!el('chessClub')?.open;
let wasInCinema=false;
function tick(time){
  const elapsed=Math.max(0,(time-lastTime)/1000),dt=Math.min(.05,elapsed);lastTime=time;
  const watching=inCinema()||!!el('guestDialog')?.open;
  if(watching!==wasInCinema){
    resetMovement();dirty=true;wasInCinema=watching;
    outline.visible=false;outline.userData.focus=null;
    if(watching&&document.pointerLockElement)document.exitPointerLock();
  }
  const noJump=!!(seated||seatMove||!trip?.canJump);
  if(jumpTouch.hidden!==noJump)jumpTouch.hidden=noJump;
  if(mode==='disc'){discPlayer.step(dt);dirty=true}
  else if(!watching){
    if(mode==='walk'&&!help.open&&!settings.open&&!seating.open){
      const span=Math.min(.15,elapsed);
      movePlayer(span);
    }
    if(mode==='drop')fall(dt);
    settleSeat(dt);
    // Keep the TV centred during the glide, adding any free-look input
    // to the moving sightline. A visitor can look away at any point.
    if(seatMove?.changing){
      const p=eye.position,view=seatView(),d=p.z+6.427;
      eye.rotation.set(viewer.pitch-view.pitch+Math.atan2(2.24-p.y,Math.hypot(p.x,d)),
        viewer.yaw-view.yaw+Math.atan2(p.x,d),0,'YXZ');
    }else eye.rotation.set(viewer.pitch,viewer.yaw,0,'YXZ');
  }
  eye.updateMatrixWorld();
  stepGuests(dt,mode);
  if(!trip?.away||trip.zone===2)stepOutside?.(trip?.zone===2);
  cinema.tick(dt,trip?.away);
  trip?.step(dt);
  if(el('reader')?.open){requestAnimationFrame(tick);return}
  if(!trip?.away)stepLights(dt,!!seated);

  if(!watching&&!seating.open&&mode==='walk'&&time-lastAim>65){aim();lastAim=time}
  const p=eye.position;
  const nextAim=[p.x,p.z,viewer.yaw,viewer.pitch,mode].join('|');
  const nextPose=mode==='inspect'?Object.values(pose).join('|'):'';
  const settling=mode==='inspect'&&(time-pickedAt<320||Math.abs(holder.rotation.x-pose.x)+Math.abs(holder.rotation.y-pose.y)>.0005);
  if(!quality.monitor&&previousAim===nextAim&&previousPose===nextPose&&!settling&&mode!=='drop'&&!dirty){
    requestAnimationFrame(tick);return;
  }
  previousAim=nextAim;previousPose=nextPose;dirty=false;
  renderer.setRenderTarget(screenTarget||null);
  renderer.clear();renderer.render(trip?.scene||scene,eye);
  if(mode==='inspect'){
    positionCase(dt,time);renderer.render(shade,flat);
    renderer.clearDepth();renderer.render(stage,closeup);
  }
  else if(mode==='disc'){renderer.clearDepth();renderer.render(stage,closeup)}
  if(screenTarget){renderer.setRenderTarget(null);renderer.render(blit,flat)}
  if(quality.monitor){
    frames++;
    if(time-fpsStart>600){
      el('fps').textContent=Math.round(frames*1000/(time-fpsStart))+' FPS';
      frames=0;fpsStart=time;
    }
  }else{frames=0;fpsStart=time}
  requestAnimationFrame(tick);
}

// The camera faces -Z in YXZ order. Positive mouse X turns right and
// negative screen Y looks up. Apply each delta once, independent of FPS.
function turnView(dx,dy,type){
  if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
  const mouse=type==='mouse';
  const speed=(mouse ? .00255 : type==='touch' ? .0055 : .0038)*quality.sensitivity/100;
  if(mouse&&quality.invertX)dx=-dx;
  if(mouse&&quality.invertY)dy=-dy;
  viewer.yaw-=dx*speed;
  viewer.pitch=clamp(viewer.pitch-dy*speed,-1.44,1.44);
}
// Right-button look lasts only until release. Q toggles persistent look.
// A short press can finish before the browser grants pointer lock.
let lookRequest=null,localLook=false,lastLocalPoint=null;
const looking=()=>localLook||document.pointerLockElement===canvas;
let lookPromptDone=false;
function dismissLookPrompt(){
  lookPromptDone=true;
  el('lookPrompt').hidden=true;
}
function showLookPrompt(){
  if(lookPromptDone||!matchMedia('(pointer:fine)').matches||looking())return;
  const modal=document.querySelector('dialog[open]');
  if(modal){modal.addEventListener('close',showLookPrompt,{once:true});return}
  if(mode!=='walk'||(trip?.away&&trip.zone!==2)||trip?.moving||seated||inCinema())return;
  el('lookPrompt').hidden=false;
  setTimeout(dismissLookPrompt,5000);
}
function setLook(active){
  if(active)dismissLookPrompt();
  // Embedded browsers may only allow ordinary pointer movement within the canvas.
  localLook=active&&document.pointerLockElement!==canvas;
  lastLocalPoint=localLook?hover:null;
  touches.clear();hover=drag=pinch=null;lastAim=0;
  if(active)stopWalking();
  if(mode==='walk')canvas.style.cursor=localLook?'none':'default';
  el('mouseLook').setAttribute('aria-pressed',String(active));
  el('mouseLook').title=active?'Release the pointer (Esc)':'Look around without dragging (Q)';
  el('lookKey').textContent=active?(lookRequest?.held?'Hold':'Esc'):'Q';
  el('lookTip').textContent=active?'Aim with the mouse':'Q for mouse look';
  if(localLook)el('lookTip').textContent='Look around · Esc to release';
}
function releaseHeldLook(){
  if(!lookRequest?.held||lookRequest.released)return;
  lookRequest.released=true;
  if(document.pointerLockElement===canvas)document.exitPointerLock();
}
function lookFailed(){
  const requested=lookRequest;lookRequest=null;
  if(!requested||requested.held||requested.released||mode!=='walk'||inCinema()||document.querySelector('dialog[open]'))return;
  setLook(true);
}
function enableLook(held=false){
  if(document.pointerLockElement)return;
  if(lookRequest){
    // A new press can reuse a pending grant after a quick right click.
    if(lookRequest.released)lookRequest={held,released:false};
    return;
  }
  lookRequest={held,released:false};
  if(!canvas.requestPointerLock){lookFailed();return}
  canvas.focus({preventScroll:true});
  try{canvas.requestPointerLock()?.catch(lookFailed)}catch{lookFailed()}
}
function toggleLook(){
  if(localLook)setLook(false);
  else if(document.pointerLockElement===canvas)document.exitPointerLock();
  else if(mode==='walk'&&!inCinema())enableLook();
}
function bind(){
  addEventListener('resize',resize);
  addEventListener('blur',resetMovement);
  addEventListener('blur',releaseHeldLook);
  addEventListener('mouseup',e=>{if(e.button===2)releaseHeldLook()});
  document.addEventListener('focusin',e=>{
    if(e.target.closest?.('dialog[open]')){
      resetMovement();
      if(document.pointerLockElement===canvas)document.exitPointerLock();
    }
  });
  addEventListener('focus',()=>dirty=true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)resetMovement();dirty=true;lastTime=performance.now()});
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    el('loading').hidden=false;
    el('loading').style.opacity=1;
    el('loadingText').textContent='Graphics interrupted. Restoring the room…';
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    el('loading').hidden=true;
    quality={...quality,...presets.Low};
    applyQuality(false);dirty=true;
    flash('Graphics restored at a lower resolution.');
  });
  el('openLibrary').onclick=openLibrary;
  el('query').oninput=renderLibrary;
  el('query').onkeydown=e=>{if(e.key==='Enter')el('results').querySelector('button')?.click()};
  for(const b of el('filters').children) b.onclick=()=>{
    const scope=el('singlesOnly');
    if(b===scope){
      scope.setAttribute('aria-pressed',String(scope.getAttribute('aria-pressed')!=='true'));
      if(libraryFilter==='Box sets'){
        libraryFilter='All';
        for(const other of el('filters').children)if(other!==scope)other.setAttribute('aria-pressed',String(other.textContent==='All'));
      }
      renderLibrary();
      return;
    }
    libraryFilter=b.textContent;
    if(libraryFilter==='All'||libraryFilter==='Box sets')scope.setAttribute('aria-pressed','false');
    for(const other of el('filters').children)if(other!==scope)other.setAttribute('aria-pressed',String(other===b));
    renderLibrary();
  };
  el('homeView').onclick=resetViewer;
  el('toBar').onclick=faceBar;
  el('toCouch').onclick=()=>sit('couch');
  el('toRecline').onclick=()=>sit('recline');
  el('toChair').onclick=()=>sit('chair');
  el('openSeats').onclick=chooseSeat;
  seating.querySelector('[data-close]').onclick=()=>seating.close();
  seating.onclick=e=>{if(e.target===seating)seating.close()};
  for(const b of seating.querySelectorAll('[data-seat]'))b.onclick=()=>sit(b.dataset.seat);
  el('posture').onclick=switchPosture;
  el('standUp').onclick=stand;
  el('mouseLook').onclick=toggleLook;
  el('openHelp').onclick=()=>{if(document.pointerLockElement)document.exitPointerLock();resetMovement();help.showModal()};
  help.querySelector('[data-close]').onclick=()=>help.close();
  library.querySelector('[data-close]').onclick=()=>layer('walk');
  el('target').onclick=()=>el('target').dataset.place?visit(el('target').dataset.place):inspect(el('target').dataset.id);
  el('hideTips').onclick=()=>{el('tips').hidden=true;dismissLookPrompt()};
  el('openSleeve').onclick=toggleSleeve;
  for(const b of el('insideTools').children)b.onclick=()=>showSleeve(+b.dataset.face);
  el('flipCase').onclick=flip;
  el('smaller').onclick=()=>zoom(.83);
  el('bigger').onclick=()=>zoom(1.2);
  el('dropCase').onclick=drop;
  el('insertDisc').onclick=insertDisc;
  el('stopDisc').onclick=()=>finishDisc(true);
  el('returnCase').onclick=el('recover').onclick=()=>restore('resume');
  el('previous').onclick=()=>switchCase(-1);
  el('nextCase').onclick=()=>switchCase(1);
  el('mobileInfo').onclick=()=>card.classList.toggle('revealed');
  addEventListener('keydown',e=>{
    if(inCinema()||help.open||e.metaKey||e.ctrlKey||e.altKey||mode==='loading')return;
    if(mode==='disc'){if(e.key==='Escape')finishDisc(true);return}
    if(!settings.open&&(document.querySelector('dialog[open]')||e.target?.closest?.('input,textarea,select,[contenteditable=true]')))return;
    if(trip?.playingSoccer){
      if(!e.repeat&&e.code==='KeyH'){resetViewer();return}
      if(/^Key[WASD]$|^Arrow|^Shift/.test(e.code)){pressed.add(e.code);e.preventDefault()}
      return;
    }
    if(e.code==='KeyZ'&&mode!=='library'&&mode!=='drop'&&!e.repeat){showSettings();return}
    if(settings.open)return;
    if(e.key==='Escape'){
      stopWalking();trip?.cancel();
      if(looking()){toggleLook();return}
      if(lookRequest){lookRequest.released=true;return}
      e.preventDefault();
      if(mode==='library')layer('walk');
      else if(mode==='walk'&&seated)stand();
      else if(mode==='inspect'&&mobile.matches&&card.classList.contains('revealed'))card.classList.remove('revealed');
      else restore();
      return;
    }
    if(mode==='library'||mode==='drop')return;
    if(mode==='walk'&&e.code==='Space'){
      // Respect keyboard navigation of focused controls and open dialogs.
      if(e.target?.closest?.('button,a,[role="button"]'))return;
      e.preventDefault();
      if(!e.repeat)launchJump();
      return;
    }
    if(mode==='walk'){
      if(/^Key[WASD]$|^Arrow/.test(e.code)){stopWalking();e.preventDefault()}
      pressed.add(e.code);
    }
    if(e.code.startsWith('Arrow') || e.key==='/')e.preventDefault();
    if(e.repeat)return;
    if(mode==='walk'&&(trip?.away||trip?.moving)){
      if(e.key==='?')el('openHelp').click();
      if(e.code==='KeyH')resetViewer();
      if(e.code==='KeyQ')toggleLook();
      if(e.code==='KeyE'){hit();trip.activate(ray)}
      if(e.code==='KeyC')trip.seat();
      if(e.code==='KeyT')trip.program();
      if(e.code==='KeyM'||e.code==='KeyK')trip.playback(e.code);
      return;
    }
    if(e.key==='/'){openLibrary();return}
    if(e.key==='?'){el('openHelp').click();return}
    if(mode==='walk'){
      if(e.code==='KeyC')seated?stand():sit('couch');
      if(e.code==='KeyX')switchPosture();
      if(e.code==='KeyH')resetViewer();
      if(e.code==='KeyV')visitWindow();
      if(e.code==='KeyR')faceBar();
      if(e.code==='KeyQ')toggleLook();
      if(e.code==='KeyE'){const aimed=hit(),place=landmark()||trip?.near();if(place)visit(place);else if(aimed)inspect(aimed.item.id)}
    }else if(mode==='inspect'){
      if(e.code==='KeyE')restore('resume');
      if(e.code==='KeyF')flip();
      if(e.code==='KeyO'&&!e.repeat)toggleSleeve();
      if(e.code==='KeyG')drop();
      if(e.code==='KeyI')insertDisc();
      if(e.key==='+'||e.key==='=')zoom(1.2);
      if(e.key==='-')zoom(.83);
      if(e.key==='ArrowLeft')switchCase(-1);
      if(e.key==='ArrowRight')switchCase(1);
    }
  });
  addEventListener('keyup',e=>pressed.delete(e.code));
  canvas.onwheel=e=>{
    if(inCinema()||mode!=='inspect'||e.ctrlKey)return;
    e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-160,160)*.0018));
  };
  const pos=e=>({x:e.clientX,y:e.clientY});
  const separation=()=>{
    const [a,b]=touches.values();
    return {dist:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};
  };
  canvas.onpointerdown=e=>{
    if(inCinema())return;
    canvas.focus({preventScroll:true});
    if(localLook&&e.pointerType!=='mouse')setLook(false);
    if(localLook){
      lastLocalPoint=pos(e);
      drag={id:e.pointerId,distance:0};
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    if(document.pointerLockElement===canvas){
      if(mode==='walk'&&e.button===0)interact();
      return;
    }
    if(mode==='library'){layer('walk');return}
    if(mode!=='inspect'&&mode!=='walk')return;
    if(mode==='inspect'&&card.classList.contains('revealed')){card.classList.remove('revealed');return}
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,pos(e));
    if(touches.size===2 && mode==='inspect'){pinch=separation();drag=null;return}
    drag={...pos(e),id:e.pointerId,distance:0,pan:e.shiftKey||e.button===2};
    if(mode==='walk'&&e.pointerType==='mouse'&&e.button===2)enableLook(true);
  };
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerleave=()=>{hover=lastLocalPoint=null};
  canvas.onpointermove=e=>{
    if(inCinema())return;
    if(document.pointerLockElement)return;
    if(localLook&&e.pointerType==='mouse'){
      if(lastLocalPoint){
        const dx=e.clientX-lastLocalPoint.x,dy=e.clientY-lastLocalPoint.y;
        if(drag)drag.distance+=Math.hypot(dx,dy);
        turnView(dx,dy,'mouse');
      }
      lastLocalPoint=pos(e);
      return;
    }
    if(e.pointerType==='mouse'&&e.buttons===0&&touches.has(e.pointerId)){
      if(drag?.turning)canvas.style.cursor='default';
      touches.delete(e.pointerId);drag=pinch=null;
    }
    if(e.pointerType==='mouse')hover=pos(e);
    if(!touches.has(e.pointerId))return;
    touches.set(e.pointerId,pos(e));
    if(mode==='inspect'&&touches.size===2&&pinch){
      const next=separation();zoom(next.dist/pinch.dist);
      pose.panX+=next.x-pinch.x;pose.panY-=next.y-pinch.y;
      pinch=next;return;
    }
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(mode==='walk'&&e.pointerType==='mouse'){
      // Keep the original press position until this is a deliberate turn.
      // Micro-movements in a click must never steer the view or start a drag.
      if(!drag.turning){
        if(Math.hypot(dx,dy)<5)return;
        drag.turning=true;stopWalking();canvas.style.cursor='none';
      }
      drag.x=e.clientX;drag.y=e.clientY;
      turnView(dx,dy,'mouse');
      return;
    }
    drag.distance+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY;
    if(mode==='walk'){
      turnView(dx,dy,e.pointerType);
    }else if(mode==='inspect'){
      if(drag.pan){pose.panX+=dx;pose.panY-=dy}
      else{pose.y+=dx*.013;pose.x=clamp(pose.x+dy*.011,-pi/2,pi/2)}
    }
  };
  document.addEventListener('pointerlockerror',lookFailed);
  document.addEventListener('pointerlockchange',()=>{
    const locked=document.pointerLockElement===canvas;
    if(!locked)lookRequest=null;
    if(locked&&(lookRequest?.released||mode!=='walk'||inCinema()||document.querySelector('dialog[open]'))){document.exitPointerLock();return}
    setLook(locked);
  });
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement!==canvas||mode!=='walk'||lookRequest?.released||inCinema())return;
    const dx=e.movementX,dy=e.movementY;
    if(Math.abs(dx)>1600||Math.abs(dy)>1200)return;
    turnView(dx,dy,'mouse');
  });
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
    if(e.type==='pointerup'&&e.button===2)releaseHeldLook();
    if(inCinema())return;
    touches.delete(e.pointerId);pinch=null;
    const click=drag&&drag.id===e.pointerId&&!drag.turning&&drag.distance<7&&e.type==='pointerup';
    if(drag?.turning)canvas.style.cursor='default';
    drag=null;
    // Picking a case changes mode synchronously. Only the next click can put it back.
    if(click&&mode==='walk'&&e.button===0)return localLook?interact():interact(e.clientX,e.clientY);
    if(click&&mode==='inspect'&&e.button===0&&!e.shiftKey&&current){
      pointer.set(2*e.clientX/canvas.clientWidth-1,1-2*e.clientY/canvas.clientHeight);
      ray.setFromCamera(pointer,closeup);
      const face=discPlayer.hit(ray,current);
      if(face===undefined)restore('resume');
      else if(!el('openSleeve').hidden)showSleeve(face);
    }
  };
  jumpTouch.onpointerdown=e=>{
    if(e.button!==0||inCinema()||mode!=='walk'||pressed.has('touchJump'))return;
    e.preventDefault();
    jumpTouch.setPointerCapture(e.pointerId);
    launchJump('touchJump');
  };
  jumpTouch.onpointerup=jumpTouch.onpointercancel=jumpTouch.onlostpointercapture=e=>{
    if(e.type==='lostpointercapture'||jumpTouch.hasPointerCapture(e.pointerId))pressed.delete('touchJump');
  };
  jumpTouch.onclick=e=>{if(!e.detail&&mode==='walk'&&!inCinema()){launchJump('touchJump');pressed.delete('touchJump')}};
  const stick=el('joystick');
  function stickValue(e){
    const rect=stick.getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
    const n=Math.max(Math.hypot(x,y),rect.width*.35);
    viewer.stickX=x/n;viewer.stickY=y/n;
    stick.firstElementChild.style.transform='translate('+viewer.stickX*34+'px,'+viewer.stickY*34+'px)';
  }
  stick.onpointerdown=e=>{
    if(inCinema())return;
    stopWalking();stick.classList.toggle('seatedDrag',!!seated);
    stick.setPointerCapture(e.pointerId);stickValue(e);
  };
  stick.onpointermove=e=>{if(!inCinema()&&stick.hasPointerCapture(e.pointerId))stickValue(e)};
  stick.onlostpointercapture=()=>{
    viewer.stickX=viewer.stickY=0;stick.firstElementChild.style.transform='';
    stick.classList.remove('seatedDrag');
  };
}
start().catch(fail);
