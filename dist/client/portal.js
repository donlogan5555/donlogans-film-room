import {addHoppers} from './hoppers.js';
import {addDistrict} from './district.js?v=dbe10d7d87d8';
import {boulevard} from './boulevard.js?v=dbe10d7d87d8';
import {addTraffic} from './night-traffic.js';
import {addPedestrians} from './pedestrians.js';

// The window is a real aperture. Render a second, off-axis view through its
// edges, with a fixed street in world space independent of the room camera.
const cols=481, rows=271;
const originalWidth=7.47,extension=1.20,width=originalWidth+2*extension,height=originalWidth*9/16;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Work on the individual GLB pieces before static meshes are merged.
// Leave the room corners, full-length ledge and sconces where they are.
export function fitOpening(room){
  const glass=room.getObjectByName('Cinema_Street');
  if(!glass)return;
  glass.scale.x=width/originalWidth;
  room.traverse(o=>{
    if(!o.isMesh||o.position.x>-8.6)return;
    const n=o.name.replace(/[._]?\d+$/,'').replaceAll(' ','_');
    const side=Math.sign(o.position.z-glass.position.z);
    const offset=Math.abs(o.position.z-glass.position.z);
    if(n==='Inlay'||n==='Steel_window')o.position.z+=side*extension;
    if(n==='Teal_velvet_folds'){
      // Gather the velvet a little tighter, preserving its rounded pleats.
      o.position.z=glass.position.z+side*(3.727+extension+(offset-3.727)*.72);
    }
    if(n==='Side_return'||n==='Smoked_walnut'){
      const [start,end]=n==='Side_return'?[4.188,8.452]:[4.377,8.263];
      const scale=1-extension/(end-start);
      o.scale.z*=scale;
      o.position.z=glass.position.z+side*(end-(end-offset)*scale);
    }
  });
}

// In the Blender file x runs along the counter, and the doors lie at y=0.
// Convert each world-space vertex into the apartment's coordinate system.
// The camera moves freely; UVs stay fixed on the walls, ledges and pavement.
const unit=1.12, tile45=unit*Math.SQRT1_2;
function outsidePoint(T,u,v,z){
  return new T.Vector3(-2.95+(u-v-1)*tile45, -11.86+z*unit, -24.55+(u+v-12)*tile45);
}
function cityBlock(T,data){
  const [n,m]=new Uint32Array(data,0,2);
  if(data.byteLength!==8+n*12+m*4||!n||!m||m%3)throw Error('Invalid cinema block');
  const xyz=new Float32Array(data,8,n*3),idx=new Uint32Array(data,8+12*n,m);
  const uv=new Float32Array(2*n),depth=new Float32Array(n);
  for(let j=0;j<n;j++){
    const i=j*3,u=xyz[i],v=-xyz[i+1],z=xyz[i+2];
    uv[2*j]=(1800+120*(u-v))/3840;
    uv[2*j+1]=(700+60*(u+v)-60*Math.sqrt(6)*z)/2160;
    depth[j]=38-Math.sqrt(3/8)*(u+v)-.5*z;
    xyz[i]=-2.95+(u-v-1)*tile45;
    xyz[i+1]=-11.86+z*unit;
    xyz[i+2]=-24.55+(u+v-12)*tile45;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  geo.setAttribute('sourceDistance',new T.BufferAttribute(depth,1));
  geo.setIndex(new T.BufferAttribute(idx,1));
  geo.computeBoundingSphere();
  return geo;
}

function casement(T,scene){
  const mat=color=>new T.MeshStandardMaterial({color,roughness:.43,metalness:.45});
  const black=mat(0x17232a),bronze=mat(0xaa8052),steel=mat(0x34444a);
  const box=new T.BoxGeometry(1,1,1);
  const rail=(x,y,z,w,h,d,material)=>{
    const m=new T.Mesh(box,material);
    m.position.set(-8.995+z,2.125+y,1.4-x);m.scale.set(d,h,w);scene.add(m);
  };
  // Recessed jambs and small glazing bars, with a clear central pane.
  const jamb=width/2-.97;
  for(const x of [-jamb,jamb]){
    rail(x,0,.078,.058,3.97,.158,black);
    rail(x,0,.161,.013,3.97,.013,bronze);
    rail(x-.028,0,.11,.009,3.97,.085,steel);
  }
  rail(0,1.525,.067,width-.22,.048,.128,black);
  rail(0,1.502,.133,width-.22,.008,.006,bronze);
  rail(0,-1.894,.135,width-.21,.077,.34,steel);
  rail(0,-1.853,.278,width-.20,.008,.022,bronze);
}

function rain(T,city){
  // Street-side rain and a few close drops catching the neon on the glass.
  let seed=173;
  const next=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const points=new Float32Array(650*6);
  for(let i=0;i<points.length;i+=6){
    const x=next()*26-13,y=next()*17-8.5,z=-next()*9-.4,len=.035+next()*.115;
    points.set([x,y,z,x+.14*len,y+len,z],i);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(points,3));
  const streaks=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0x9ecde7,transparent:true,opacity:.115,depthWrite:false}));
  city.add(streaks);
  const canvas=document.createElement('canvas');canvas.width=Math.round(1152*width/height);canvas.height=1152;
  const c=canvas.getContext('2d');
  for(let i=0;i<2400;i++){
    const x=next()*canvas.width,y=next()*1152;
    if(Math.abs(x-canvas.width/2)<canvas.width*.36&&y>170&&next()<.90)continue;
    const r=.45+next()**3*2.85;
    c.fillStyle='rgba(5,12,20,.32)';c.beginPath();c.ellipse(x,y,r,r*1.33,0,0,Math.PI*2);c.fill();
    c.fillStyle='rgba(209,232,255,.5)';c.beginPath();c.ellipse(x-.22*r,y+.55*r,.68*r,.35*r,-.23,0,Math.PI*2);c.fill();
    if(r>3&&next()>.46){const n=next()*82+15;c.fillStyle='rgba(179,211,249,.055)';c.fillRect(x-.65,y-n,1.3,n)}
  }
  const reflection=c.createLinearGradient(0,0,0,1152);
  reflection.addColorStop(0,'rgba(248,199,140,.085)');reflection.addColorStop(.22,'rgba(141,185,221,.012)');
  reflection.addColorStop(.56,'rgba(0,0,0,0)');reflection.addColorStop(1,'rgba(72,123,157,.027)');
  c.fillStyle=reflection;c.fillRect(0,0,canvas.width,1152);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const sheet=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.73,depthWrite:false}));
  sheet.name='Window droplets';sheet.position.z=-.005;sheet.renderOrder=10;city.add(sheet);
  return t=>{
    for(let i=0;i<points.length;i+=6){
      const y=points[i+1],len=points[i+4]-y;
      const v=((y+8.5-(t*(3+len*10))%17+17)%17)-8.5;
      points[i+1]=v;points[i+4]=v+len;
    }
    geometry.attributes.position.needsUpdate=true;
  };
}

export function createPortal({T,eye,scene,renderer,glass,still,redraw}){
  const city=new T.Scene(),view=new T.PerspectiveCamera(60,16/9,.016,180);
  city.background=new T.Color(0x0e182a);
  casement(T,scene);
  const district=addDistrict(T,city),drops=rain(T,city);
  const stage=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
    map:still,side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true
  }));
  stage.name='Lobby and Street · Cinema Workshop';
  stage.visible=false;stage.renderOrder=-2;city.add(stage);
  let moveGuests=null,poster,modelReady=false;
  const redrawFrame=()=>{changed=true;redraw()};
  boulevard(T,city,redrawFrame,(u,v,z)=>outsidePoint(T,u,v,z).toArray());
  const traffic=addTraffic(T,city);
  const pedestrians=addPedestrians(T,city,redrawFrame);
  new T.TextureLoader().load('./streetscape.jpg',t=>{
    t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4;poster=t;marquee.material.map=t;marquee.visible=true;redrawFrame();
  });
  // The bulbs and lettering are smaller than one pixel in the distance.
  // Preserve their continuous glow on the outward face of the sign.
  const sign=new T.BufferGeometry(),points=[],coords=[];
  for(const [u,z] of [[3.48,3.61],[12.78,3.61],[12.78,5.94],[3.48,5.94]]){
    const p=outsidePoint(T,u,-.48,z);
    points.push(p.x,p.y,p.z);
    coords.push((1800+120*(u+.585))/3840,(700+60*(u-.585)-60*Math.sqrt(6)*z)/2160);
  }
  sign.setAttribute('position',new T.Float32BufferAttribute(points,3));
  sign.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  sign.setIndex([0,1,2,2,3,0]);
  const marquee=new T.Mesh(sign,new T.MeshBasicMaterial({map:still,side:T.DoubleSide}));
  marquee.visible=false;
  marquee.material.color.setScalar(1.36);
  city.add(marquee);
  // Reject light projected through an intervening wall. The depth sample
  // here only controls shading, the silhouettes are actual Blender triangles.
  let pending;
  const ensure=()=>pending??=Promise.all(['block.bin','cinema-depth.bin'].map(async file=>{
    const r=await fetch('./'+file,{signal:AbortSignal.timeout?.(20000)});
    if(!r.ok)throw Error(file);return r.arrayBuffer();
  })).then(([block,b])=>{
    if(b.byteLength!==cols*rows*4)throw Error('Depth grid size');
    const depth=new T.DataTexture(new Float32Array(b),cols,rows,T.RedFormat,T.FloatType);
    depth.needsUpdate=true;
    stage.geometry.dispose();stage.geometry=cityBlock(T,block);
    stage.material.onBeforeCompile=shader=>{
      shader.uniforms.distances={value:depth};
      shader.vertexShader='attribute float sourceDistance; varying float vDist; varying vec3 blockPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDist=sourceDistance;blockPos=position;');
      shader.fragmentShader='uniform sampler2D distances; varying float vDist; varying vec3 blockPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        // Stop at the pavement. The lane and cabs are now real geometry.
        // Cropped buildings on the edge of the old projection otherwise jut
        // through the surrounding 3D stores and pavement from oblique angles.
        vec2 lot = (blockPos.zz + 24.55 + vec2(1.,-1.) * (blockPos.xx+2.95)) / 1.58391919 + vec2(6.5,5.5);
        if(lot.x < -.92 || lot.x > 13.14 || lot.y < -1.0 || lot.y > 10.58 || blockPos.z > -16.91)discard;
        vec2 st=vMapUv;
        float edge=min(st.x,1.0-st.x);
        float border=min(edge,min(st.y,1.0-st.y));
        if(border<=0.0)discard;
        float nearD=texture2D(distances,st).r;
        float shadow=nearD>0.0&&vDist>0.0?smoothstep(.27,1.12,vDist-nearD):0.;
        // The flexible auditorium leaves are drawn over the recess in the mesh.
        if(st.y>.206&&st.y<.7&&st.x>.55&&abs(st.y-(.889*st.x-.294))<.065)shadow=0.;
        float glow=smoothstep(.001,.08,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)));
        outgoingLight=mix(outgoingLight*1.16, vec3(.013,.009,.018)+outgoingLight*.095,shadow*.96);
        if(lot.y>9.0 && blockPos.y < -11.62)outgoingLight += vec3(.021,.015,.043);
        diffuseColor.a*=mix(smoothstep(0.0,.058,border),1.,glow);
        // Feather the wet foreground into the adjoining stretch of asphalt.
        diffuseColor.a*=1.-smoothstep(.961,1.,st.y);
        #include <opaque_fragment>
      `);
    };
    stage.visible=modelReady=true;stage.material.needsUpdate=true;
    moveGuests=addHoppers(T,city,(u,v,z=0)=>outsidePoint(T,u,v,z),unit,redrawFrame);
    redrawFrame();
  }).catch(error=>{pending=null;throw error});
  ensure().catch(error=>console.warn('Cinema geometry unavailable',error));
  const low=(navigator.deviceMemory||8)<4||matchMedia('(pointer:coarse)').matches;
  // Reproject the live city camera through just the pixels covered by
  // the window. Walking right up to the glass no longer magnifies a few
  // texels from a full-window render. Both lenses always share a frustum.
  const target=new T.WebGLRenderTarget(8,8,{colorSpace:T.SRGBColorSpace,depthBuffer:true});
  const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2);
  const projectCity=shader=>{
    shader.vertexShader='varying vec4 glassClip;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nglassClip=gl_Position;');
    shader.fragmentShader='varying vec4 glassClip;\n'+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor *= texture2D(map,glassClip.xy/glassClip.w*.5+.5);');
  };
  let changed=true,stamp='',lastTime=0,priorFrame=0,elapsed=0;
  const dims=new T.Vector2();
  const update=(map,frame,street=false)=>{
    if(!modelReady)return;
    if(glass.material.map!==target.texture){
      // The still image keeps its original UVs until the first 3D frame.
      glass.material.onBeforeCompile=projectCity;
      glass.material.customProgramCacheKey=()=> 'apartment-glass-1';
      glass.material.map=target.texture;glass.material.needsUpdate=true;
    }
    if(frame<0&&poster)map=poster;
    const x=1.4-eye.position.z,y=eye.position.y-2.125,z=8.995+eye.position.x;
    if(!street&&z<.025)return;
    renderer.getDrawingBufferSize(dims);
    const now=performance.now()*.001;
    // Stay in step with the 24 fps cinema. Keep the street alive even on a
    // connection that hasn't delivered the background film yet.
    const cityFrame=frame<0?Math.floor(now*24):frame;
    const id=[street,x,y,z,eye.quaternion.x,eye.quaternion.y,eye.quaternion.z,eye.zoom,eye.fov,dims.x,dims.y,cityFrame].join('/');
    if(!changed&&id===stamp&&map===stage.material.map)return;
    changed=false;stamp=id;
    if(map!==stage.material.map){stage.material.map=map;stage.material.needsUpdate=true}
    if(frame<0)redraw();
    // Preserve the 32s traffic signals through the 48s cinema loop.
    if(frame>=0){
      if(priorFrame-frame>24*24)elapsed+=48;
      priorFrame=frame;
    }
    const streetTime=frame<0?now:elapsed+frame/24;
    pedestrians(streetTime);traffic(streetTime);
    drops(Math.min(.06,now-lastTime));lastTime=now;district?.(now);moveGuests?.(streetTime);
    if(street){redraw();return}
    const factor=Math.min(low?1.08:1.42,Math.sqrt((low?1600000:4200000)/(dims.x*dims.y)));
    target.setSize(Math.ceil(dims.x*factor),Math.ceil(dims.y*factor));
    view.position.set(x,y,z);view.quaternion.copy(turn).multiply(eye.quaternion);
    view.aspect=eye.aspect;view.fov=eye.fov;view.zoom=eye.zoom;
    view.updateProjectionMatrix();
    const active=renderer.getRenderTarget();
    renderer.setRenderTarget(target);renderer.clear();renderer.render(city,view);renderer.setRenderTarget(active);
  };
  return Object.assign(update,{city,ensure,ready:()=>modelReady});
}
