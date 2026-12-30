// One indexed, vertex-painted mesh per concession. Profiles use millimetres
// from the bottom of the cup, with +Y up and the artwork facing -Z and +Z.
export function makeTreats(T){
  const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
  const cream=0xfff4d4, white=0xfffdf5, red=0xed302b, gold=0xffbc42, ink=0x193649;
  const pos=[],norm=[],rgb=[],indices=[],color=new T.Color();
  function vertex(x,y,z,nx,ny,nz,tint,value=1){
    pos.push(x*.001,y*.001,z*.001);
    const length=Math.hypot(nx,ny,nz);
    norm.push(nx/length,ny/length,nz/length);
    color.setHex(tint).multiplyScalar(value).toArray(rgb,rgb.length);
    return pos.length/3-1;
  }
  function finish(name,roughness){
    const geometry=new T.BufferGeometry();
    geometry.name=name;
    for(const [key,values] of [['position',pos],['normal',norm],['color',rgb]]){
      geometry.setAttribute(key,new T.Float32BufferAttribute(values,3));
      values.length=0;
    }
    geometry.setIndex(indices);
    indices.length=0;
    geometry.computeBoundingSphere();
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness});
    return {geometry,material};
  }

  // Revolve each section separately to keep ink edges sharp and normals
  // continuous around the cup. Each entry ends a band of the given colour.
  function lathe(profile,n=24){
    for(let j=1;j<profile.length;j++){
      const [r,y]=profile[j-1],[s,h,paint]=profile[j];
      for(let i=0;i<n;i++){
        const tint=typeof paint==='function'?paint(i):paint;
        function point(k,radius,height){
          const a=tau*k/n,x=sin(a),z=cos(a);
          return vertex(radius*x,height,radius*z,(h-y)*x,r-s,(h-y)*z,tint);
        }
        const a=point(i,r,y),b=point(i+1,s,h);
        if(r)indices.push(a,point(i+1,r,y),b);
        if(s)indices.push(a,b,point(i,s,h));
      }
    }
  }
  lathe([[0,0],[70,0,cream],[72,2,cream],[73,9,red],[73.5,12,gold],
    [97,179,i=>i%2?cream:red],[97.6,183,gold],[98,186,red],
    [101,187,0xf2d4a4],[102,190,cream],[101,194,white],[98,195,cream],
    [95,193,0xeeb979],[94,188,0xd78532],[56,210,0xe99d39],[0,222,gold]],20);

  // Matched gold star seals on the striped paper.
  for(const side of [0,Math.PI]){
    function seal(radius,relief,tint,star=false){
      const n=star?10:20;
      function point(i,size,depth){
        const angle=tau*i/n,y=99+size*cos(angle),a=side-size*sin(angle)/86;
        const r=73.5+(y-12)*23.5/167+depth;
        return vertex(r*sin(a),y,r*cos(a),sin(a),-.14,cos(a),tint);
      }
      const center=point(0,0,relief+4);
      const edge=i=>point(i,star&&i%2?radius*.49:radius,relief);
      let previous=edge(0);
      for(let i=1;i<=n;i++){
        const next=edge(i);
        indices.push(center,previous,next);
        previous=next;
      }
    }
    seal(42,1,gold);
    seal(37,3,ink);
    seal(30,6,gold,true);
  }

  // Cluster irregular lobes around a toasted centre. Reuse a 12-vertex
  // icosahedron, shading each underside into the shadow between kernels.
  let seed=8295;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ico=new T.IcosahedronGeometry(1,0);
  const points=[],faces=[];
  for(let i=0;i<ico.attributes.position.count;i++){
    const p=new T.Vector3().fromBufferAttribute(ico.attributes.position,i);
    let index=points.findIndex(q=>q.equals(p));
    if(index<0)index=points.push(p)-1;
    faces.push(index);
  }
  ico.dispose();
  function puff(x,y,z,size,tint){
    const start=pos.length/3,a=random()*tau;
    for(const p of points){
      const dx=p.x*cos(a)+p.z*sin(a),dz=p.z*cos(a)-p.x*sin(a);
      const r=size*(.85+random()*.3);
      vertex(x+r*dx,y+r*p.y,z+r*dz,dx,p.y,dz,tint,.75+.25*p.y);
    }
    for(const i of faces)indices.push(start+i);
  }
  const butter=[0xffeba7,0xfff2bf,0xffd476,0xfff8d4,0xffe28d];
  for(const [radius,count] of [[82,19],[54,13],[27,7],[0,1]]){
    for(let i=0;i<count;i++){
      const angle=tau*(i+random()*.3)/count+radius;
      const x=radius*sin(angle),z=radius*cos(angle);
      const y=231-.0048*radius*radius+random()*9;
      puff(x,y,z,15,0xf6b844);
      const spin=random()*tau;
      for(let lobe=0;lobe<3;lobe++){
        const a=spin+lobe*tau/3,offset=7+5*random();
        puff(x+sin(a)*offset,y+random()*9,z+cos(a)*offset,10+random()*5,
          butter[Math.floor(random()*butter.length)]);
      }
    }
  }
  const popcorn=finish('Matinee popcorn',.83);

  // Vintage fountain cup. Its printed waves follow the taper, so the
  // colours meet exactly even when viewed from the next seat.
  lathe([[0,0],[46,0,cream],[48,3,white],[48.4,7,white]]);
  const bands=[[7,0],[72,1,0x155576],[78,1,cream],[101,1,red],
    [109,1,cream],[116,1,gold],[182,0,0x269ead]];
  for(let j=1;j<bands.length;j++){
    function edge(i,k){
      const a=tau*i/24,[height,wave]=bands[k];
      const y=height+wave*(21*sin(2*a)+5*sin(4*a+.3));
      const r=48.4+(y-7)*.1;
      return vertex(r*sin(a),y,r*cos(a),sin(a),-.1,cos(a),bands[j][2]);
    }
    let a=edge(0,j-1),d=edge(0,j);
    for(let i=1;i<=24;i++){
      const b=edge(i,j-1),c=edge(i,j);
      indices.push(a,b,c,a,c,d);
      a=b;d=c;
    }
  }
  lathe([[65.9,182],[69,183,0xe1d3be],[70,186,white],[70,191,cream],
    [68,193,white],[62,193,white],[59,199,0xd7dfe0],[56,200,white],
    [49,200,white],[46,197,0xb6c7d4],[13,197,white],[10,199,cream],
    [7,199,0x978778],[0,199,0x564d4a]]);
  // Striped straw and a recessed opening at the tip.
  lathe([[0,198],[7,198,cream],[7,199,cream]],10);
  for(let i=0;i<10;i++){
    const tint=i<5?red:white;
    function straw(j,k){
      const a=(i+k+j)*tau/10;
      return vertex(7*sin(a),199+j*91/20,7*cos(a),sin(a),0,cos(a),tint);
    }
    let a=straw(0,0),b=straw(0,1);
    for(let j=1;j<=20;j++){
      const d=straw(j,0),c=straw(j,1);
      indices.push(a,b,c,a,c,d);
      a=d;b=c;
    }
  }
  lathe([[7,290],[5.4,290,white],[5.4,284,0x87413a],[0,284,0x361e22]],10);
  return {popcorn,drink:finish('Fountain soda',.6)};
}
