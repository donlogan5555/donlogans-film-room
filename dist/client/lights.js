// The floor, rug and coffee table each have a different height. Bake small
// pools of reflected light onto these surfaces once, including contact shadows.
// Positions are in metres in the exported Blender room.
export function initLights({T,scene,redraw}){
  const fades=[], sleeves=[], seen=new Set();
  function fade(object,property,cinema){
    const original=object[property];
    fades.push(t=>{object[property]=original*(1+(cinema-1)*t)});
  }
  if(scene.environment)fade(scene,'environmentIntensity',.18);
  scene.traverse(o=>{
    if(!o.visible)return;
    if(o.isLight){
      // Seated lighting comes from the TV, the city and the candles only.
      if(o.isHemisphereLight)fade(o,'intensity',.095);
      if(o.isDirectionalLight)fade(o,'intensity',o.position.x<0?.225:0);
      if(o.isPointLight){
        const screen=o.color.b>o.color.r;
        if(!screen)fade(o,'intensity',0);
      }
      return;
    }
    if(!o.isMesh)return;
    const m=o.material;
    if(!m||seen.has(m)||m.name==='mountains'||m.name==='shanghai')return;
    seen.add(m);
    if(o.userData.caseId&&m.emissiveMap){
      // Full-size sleeves can share their shelf material with the separate
      // inspection stage. Restore the exact original as soon as they move.
      const node=scene.getObjectByName(o.userData.caseId);
      if(node)sleeves.push({node,home:node.parent,m,base:m.emissiveIntensity});
    }else if(m.isMeshStandardMaterial&&m.emissive.getHex()){
      const part=m.name;
      const level=part==='Linear • 2400K'||part==='Amber glass'?0:
        part==='LED • Ice'?.32:part==='Candle flame'?1:/^program/.test(part)?.10:.18;
      fade(m,'emissiveIntensity',level);
    }else if(m.isMeshBasicMaterial&&m.transparent&&m.blending===T.AdditiveBlending){
      // Warm highlights already in the room follow the lamps they belong to.
      if(m.color.r>m.color.b&&o.name!=='Candle glow')fade(m,'opacity',0);
    }
  });

  // A soft pool map replaces a separate dynamic light for every downlight.
  // All overlays are translucent, depth-tested and excluded from picking.
  function surface(name,x,y,z,w,d,pixels,falloff,paint){
    const c=document.createElement('canvas');
    c.width=pixels;c.height=Math.max(64,Math.round(pixels*d/w));
    const ctx=c.getContext('2d');
    if(!ctx)return;
    ctx.setTransform(c.width/w,0,0,c.height/d,(.5-x/w)*c.width,(.5-z/d)*c.height);
    const pool=(px,pz,rx,rz,rgb,alpha,core=.04)=>{
      ctx.save();ctx.translate(px,pz);ctx.scale(rx,rz);
      const g=ctx.createRadialGradient(0,0,core,0,0,1);
      for(const [s,a] of [[0,1],[.24,.7],[.53,.29],[.78,.068],[1,0]]){
        g.addColorStop(s,'rgba('+rgb+','+(alpha*a)+')');
      }
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    };
    paint(pool);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.002});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,d),material);
    mesh.name=name;mesh.rotation.x=-Math.PI*.5;mesh.position.set(x,y,z);
    mesh.renderOrder=1;mesh.matrixAutoUpdate=false;mesh.updateMatrix();
    scene.add(mesh);
    mesh.raycast=()=>{};
    if(falloff!==1)fade(material,'opacity',falloff);
    return mesh;
  }
  const gold='255,183,99',warm='255,218,168',blue='133,178,238',dark='12,8,7';
  // Aim a pair of diffused washes at the sign behind the cast reel lights.
  if([...seen].some(m=>m.name==='Atelier | Amber opal')){
    for(const x of [-3.394,3.394]){
      const wash=surface('Reel glow',x,2.304,9.509,1.38,2.36,192,.08,pool=>{
        pool(x,9.509,.686,1.13,gold,.28,.12);
        pool(x,9.509,.55,.56,warm,.32,.46);
      });
      if(wash){wash.rotation.set(0,Math.PI,0);wash.updateMatrix()}
    }
  }
  surface('Brass pendant reflections',0,1.333,7.202,6.77,1.25,512,0,pool=>{
    for(const x of [-2.478,-1.233,0,1.233,2.478]){
      pool(x,7.18,.97,.61,gold,.18);
      pool(x,7.18,.39,.46,warm,.12);
    }
  });
  surface('Downlight reflections',0,.004,1.4,17.75,16.73,768,0,pool=>{
    for(const s of [-1,1]){
      for(const z of [-5.55,-3.10,-.65,1.80,4.25,6.70,8.8]){
        pool(s*7.36,z,1.64,1.42,gold,.095);
        pool(s*7.36,z,.42,.95,warm,.042);
      }
      // Plinth LEDs and the tiny pools below the brass gallery uprights.
      pool(s*5.88,-6.265,2.72,.65,gold,.18,.32);
      for(const x of [3.46,8.30])pool(s*x,-6.20,.22,.49,gold,.20);
    }
    for(const x of [-2.48,-1.23,0,1.23,2.48])pool(x,6.62,.96,1.16,gold,.16);
    for(const z of [-2.84,-.94,.97,2.87])pool(8.15,z,.96,1.15,warm,.095);
  });
  surface('City and screen spill',0,.006,1.4,17.75,16.73,768,.91,pool=>{
    for(const z of [-6.10,-4.11,-1.91,.29,2.49,4.69,6.89,8.89]){
      pool(-8.74,z,3.65,1.18,blue,.125);
      pool(-8.74,z,2.19,.69,'189,204,247',.065);
    }
    pool(0,-5.75,3.83,3.52,blue,.073);
    pool(0,-5.48,2.66,.84,'161,191,242',.05);
    for(const x of [-2.48,-1.23,0,1.23,2.48])pool(x,6.13,.43,.42,dark,.65,.42);
    for(const [x,z] of [[-8.2,-4.43],[8.12,7.4],[-7.96,7.48]])pool(x,z,.63,.5,dark,.7,.39);
    pool(4.39,.21,1.14,1.17,dark,.57,.33);
  });
  surface('Upholstery contact',.28,.046,-.20,7.99,5.78,512,1,pool=>{
    for(const x of [-2.21,-1.15,-.095,.962,2.02])pool(x,1.455,.97,.96,dark,.62,.47);
    pool(-2.21,.26,.92,1.45,dark,.71,.43);
    for(const x of [-3.365,3.159])pool(x,1.472,.6,.58,dark,.79,.38);
    pool(.12,-.57,1.46,.69,dark,.53,.51);
    pool(4.04,.21,1.16,1.22,dark,.56,.30);
  });
  surface('Candle reflections',.12,.506,-.57,2.28,.97,256,.68,pool=>{
    pool(-.39,-.56,.48,.30,dark,.79,.57);
    pool(.25,-.68,.34,.32,dark,.62,.38);
    for(const [x,z] of [[.65,-.64],[.83,-.567],[1.01,-.746]]){
      pool(x,z,.25,.29,gold,.32);
      pool(x,z,.099,.098,dark,.71,.48);
    }
  });

  let dimmed=0;
  redraw();
  return function updateLights(dt,seated){
    // Retain a low, warm glow from the shaded lamps around the room.
    const target=seated ? .94 : 0;
    const moving=dimmed!==target;
    if(moving){
      // Exponential easing also permits reversing halfway through a fade.
      dimmed+=(target-dimmed)*(1-Math.exp(-Math.max(0,dt)*(seated?3.8:5.5)));
      if(Math.abs(dimmed-target)<.002)dimmed=target;
      for(const apply of fades)apply(dimmed);
      redraw();
    }
    // A sleeve leaving its shelf is rendered under its own neutral lights.
    if(moving||dimmed)for(const {node,home,m,base} of sleeves){
      const amount=node.parent===home?1-.87*dimmed:1;
      m.emissiveIntensity=base*amount;
    }
  };
}
