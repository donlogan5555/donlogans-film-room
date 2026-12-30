// Crown, lower colour, height of the colour break, and relief landmarks.
// Each landmark gives the centre and radius in image space, then its lift.
const profiles={
  ComfyCat:['#ff995c','#ca623b',.91,[.61,.59,.21,.13,.07],[.19,.13,.09,.1,.04],[.84,.12,.08,.1,.04]],
  ComfyDog:['#41933b','#26592e',.89,[.72,.53,.18,.15,.092],[.42,.35,.1,.1,.024]],
  ComfyFerret:['#6c96ff','#475abc',.86,[.84,.7,.16,.15,.079],[.48,.5,.16,.15,.034]],
  ComfyBuddy:['#3983e9','#2757ae',.79,[.52,.59,.22,.22,.057]],
  pepeSmug:['#5c9940','#1661ed',.78,[.56,.36,.13,.13,.065],[.76,.32,.11,.12,.063],[.61,.59,.26,.12,.044]],
  nathanPEPE:['#458608','#456816',.93,[.36,.4,.19,.13,.049],[.71,.4,.17,.13,.046],[.51,.74,.3,.1,.052]],
  KEK:['#638d3e','#3162bd',.96,[.38,.38,.2,.12,.057],[.67,.29,.14,.12,.05],[.64,.68,.25,.21,.068]],
  OhNo:['#b08b6c','#75503e',.84,[.52,.58,.15,.14,.084],[.7,.45,.14,.16,.04],[.38,.45,.14,.16,.04]],
  YeeSmug:['#99a05d','#735284',.78,[.32,.41,.13,.14,.068],[.48,.44,.11,.14,.065],[.25,.6,.22,.13,.069]],
  YEE:['#ffb41a','#3153d2',.89,[.39,.65,.21,.14,.085],[.49,.33,.19,.12,.04]],
  nathanYee:['#979556','#5b6242',.92,[.36,.62,.19,.17,.085],[.52,.36,.23,.14,.042]],
  LUPUS:['#715041','#bd7560',.63,[.66,.52,.09,.16,.088],[.53,.37,.2,.1,.044]],
  PEEKSTINY:['#3967a0','#82b9ed',.64,[.49,.66,.23,.16,.068]],
  CHEERSTINY:['#385e91','#85b4e2',.54,[.59,.52,.23,.16,.063]],
  FeelsBirthdayMan:['#47a7bd','#598f3e',.37,[.52,.53,.23,.12,.06],[.62,.72,.22,.11,.049]],
  wcat:['#d0b187','#483f44',.57,[.35,.42,.16,.13,.066]],
  peepoHug:['#c34c3b','#648b46',.36,[.21,.59,.15,.18,.055],[.74,.55,.18,.17,.067]],
  pepoComfy:['#b42833','#668e51',.24,[.56,.35,.17,.13,.052],[.71,.54,.21,.11,.044]]
};

// A closed inflated shell. Clip each triangle of a regular lattice to the
// alpha contour. Adjacent triangles share the same cut point on an edge.
function shell(T,ctx,w,h,landmarks){
  const unit=Math.max(w,h)/28;
  const nx=Math.ceil(w/unit)+2,ny=Math.ceil(h/unit)+2,n=nx*ny;
  const alpha=new Float32Array(n),height=new Float32Array(n);
  const nodes=new Int32Array(n).fill(-1),cuts=new Map();
  const x=[],y=[],rim=[],faces=[];
  const rgba=ctx.getImageData(0,0,w,h).data;
  const px=i=>(i%nx-.5)*unit,py=i=>(Math.floor(i/nx)-.5)*unit;
  // Average a small footprint so the soft pixels of the originals don't
  // turn into spikes along the edge.
  for(let i=0;i<n;i++){
    let a=0;
    for(let sy=-1;sy<=1;sy++)for(let sx=-1;sx<=1;sx++){
      const u=Math.floor(px(i)+sx*unit/3),v=Math.floor(py(i)+sy*unit/3);
      if(u>=0&&u<w&&v>=0&&v<h)a+=rgba[4*(u+w*v)+3];
    }
    alpha[i]=a/(9*255)-.42;
  }
  // Ignore stray islands of antialiasing outside the main silhouette.
  const steps=[1,-1,nx,-nx,nx+1,-nx-1],seen=new Uint8Array(n);
  let main=[];
  for(let i=0;i<n;i++){
    if(seen[i]||alpha[i]<=0)continue;
    const queue=[i];seen[i]=1;
    for(let j=0;j<queue.length;j++)for(const step of steps){
      const k=queue[j]+step;
      if(!seen[k]&&alpha[k]>0){seen[k]=1;queue.push(k)}
    }
    if(queue.length>main.length)main=queue;
  }
  if(!main.length)throw Error('Empty emote silhouette');
  for(const i of main){
    nodes[i]=x.length;
    x.push(px(i));y.push(py(i));
  }
  function cut(a,b){
    const key=a*n+b;
    if(cuts.has(key))return cuts.get(key);
    const t=Math.min(.78,Math.max(.22,alpha[a]/(alpha[a]-alpha[b])));
    const id=x.length;
    x.push(px(a)+(px(b)-px(a))*t);y.push(py(a)+(py(b)-py(a))*t);
    cuts.set(key,id);rim[id]=[];
    return id;
  }
  function clip(a,b,c){
    const A=nodes[a],B=nodes[b],C=nodes[c];
    if(A<0&&B<0&&C<0)return;
    if(A>=0&&B>=0&&C>=0){faces.push(A,B,C);return}
    if(A<0||C>=0){clip(b,c,a);return}
    const p=cut(a,c),q=B<0?cut(a,b):cut(b,c);
    rim[p].push(q);rim[q].push(p);
    if(B<0)faces.push(A,q,p);
    else faces.push(A,B,q,A,q,p);
  }
  for(let j=0;j<ny-1;j++)for(let i=j*nx;i<(j+1)*nx-1;i++){
    clip(i,i+nx,i+nx+1);clip(i,i+nx+1,i+1);
  }
  // Solve a membrane with its edge pinned. The square root gives the
  // steep rolled rim of a cushion without a ridge along the middle.
  for(let k=0;k<48;k++)for(const i of main){
    const next=(1+height[i-1]+height[i+1]+height[i-nx]+height[i+nx])*.25;
    height[i]+=1.62*(next-height[i]);
  }
  const peak=Math.max(...height),count=x.length;
  const pos=[],uv=[],colors=[],indices=faces.slice();
  for(let k=0;k<faces.length;k+=3)indices.push(faces[k]+count,faces[k+2]+count,faces[k+1]+count);
  for(const front of [true,false])for(let i=0;i<count;i++){
    const u=x[i]/w,v=y[i]/h;
    const lift=i<main.length?Math.sqrt(height[main[i]]/peak):0;
    let z=front ? .235 : -.30;
    if(front)for(const [cx,cy,rx,ry,depth] of landmarks){
      z+=depth*Math.exp(-(((u-cx)/rx)**2+((v-cy)/ry)**2));
    }
    pos.push(x[i],-y[i],z*lift*Math.max(w,h));
    uv.push((x[i]+(front?0:w+16))/(2*w+16),1-v);
    const shade=(.69+.31*lift)*(.82+.25*(1-v));
    colors.push(shade,shade,shade);
  }
  // Relax the clipped triangles on the curved surface. Treat both sides
  // as welded at the UV seam so the rim has a continuous tangent.
  const adj=Array.from({length:main.length},()=>[]);
  for(let j=0;j<faces.length;j+=3)for(let k=0;k<3;k++){
    const a=faces[j+k],b=faces[j+(k+1)%3];
    if(!rim[a])adj[a].push(b);
  }
  for(let pass=0;pass<4;pass++){
    const prev=pos.slice();
    for(let i=0;i<count*2;i++)for(let d=0;d<3;d++){
      if(d===2&&rim[i%count])continue;
      const neighbors=rim[i%count]||adj[i%count];
      let sum=0;
      for(const j of neighbors)sum+=prev[(j+(i<count?0:count))*3+d];
      pos[i*3+d]=prev[i*3+d]*.56+.44*sum/neighbors.length;
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.center();
  const size=g.boundingBox.getSize(new T.Vector3()),scale=1/Math.max(size.x,size.y);
  g.scale(scale,scale,scale);g.computeVertexNormals();
  const normal=g.attributes.normal;
  for(let i=main.length;i<count;i++){
    const a=new T.Vector3().fromBufferAttribute(normal,i);
    a.add(new T.Vector3().fromBufferAttribute(normal,i+count)).normalize();
    normal.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(i+count,a.x,a.y,a.z);
  }
  return g;
}

export async function sculptCast(T,names){
  const loader=new T.ImageLoader();
  return new Map(await Promise.all([...new Set(names)].map(async name=>{
    const image=await loader.loadAsync(new URL('./hoppers/'+name+'.png',import.meta.url).href);
    const {width:w,height:h}=image;
    const [crown,base,split,...landmarks]=profiles[name]||['#a47e67','#79554d',.78];
    const canvas=document.createElement('canvas');
    canvas.width=w*2+16;canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    const geometry=shell(T,ctx,w,h,landmarks);
    // Continue the main colours beneath translucent outer pixels and
    // around the reverse. The gutter keeps mipmaps clear of face details.
    ctx.globalCompositeOperation='destination-over';
    ctx.fillStyle=crown;ctx.fillRect(0,0,canvas.width,h);
    ctx.globalCompositeOperation='source-over';
    ctx.translate(w+16,0);ctx.scale(w,h);
    ctx.fillStyle=base;ctx.beginPath();
    ctx.moveTo(-.08,split-.13);ctx.quadraticCurveTo(.5,split+.17,1.08,split-.13);
    ctx.lineTo(1.08,1);ctx.lineTo(-.08,1);ctx.fill();
    ctx.lineWidth=.025;ctx.strokeStyle='#3416203b';ctx.stroke();
    if(name.startsWith('Comfy')){
      if(name==='ComfyBuddy'){
        ctx.fillStyle='#ef687f';
        for(const [u,v] of [[.1,.21],[.41,.05],[.78,.23],[.29,.47],[.89,.63],[.57,.73]]){
          ctx.beginPath();ctx.moveTo(u,v+.057);
          ctx.bezierCurveTo(u-.16,v-.044,u-.05,v-.125,u,v-.054);
          ctx.bezierCurveTo(u+.05,v-.125,u+.16,v-.044,u,v+.057);ctx.fill();
        }
      }else{
        // Two darker tufts correspond to the little ears on the outline.
        ctx.fillStyle='#5a193730';
        for(const u of [.18,.84]){
          ctx.beginPath();ctx.ellipse(u,.105,.071,.081,u-.5,0,Math.PI*2);ctx.fill();
        }
      }
      // Fine double stitching follows the turn of the hood.
      for(const [d,width,ink] of [[0,.021,'#220e272e'],[.015,.009,'#ffecd84a']]){
        ctx.beginPath();ctx.moveTo(.5+d,0);ctx.quadraticCurveTo(.42+d,.45,.53+d,1);
        ctx.lineWidth=width;ctx.strokeStyle=ink;ctx.stroke();
      }
    }else if(/pepe|yee|^KEK$/i.test(name)){
      // A few clustered markings on the nape, well away from the eyes.
      for(const [u,v,r] of [[.28,.17,.059],[.22,.27,.043],[.34,.26,.026],[.8,.47,.056],[.75,.56,.033]]){
        ctx.beginPath();ctx.ellipse(u,v,r*.78,r,.55-u*1.8,0,Math.PI*2);
        ctx.fillStyle='#271a2436';ctx.fill();
        ctx.lineWidth=.009;ctx.strokeStyle='#fff5bd38';ctx.stroke();
      }
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const material=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.72,depthWrite:true});
    geometry.name=material.name=name;
    return [name,{geometry,material}];
  })));
}
