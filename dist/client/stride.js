// The room supplies the same floor clearance test used by click-to-walk.
// Velocity stays in camera space so turning never leaves a sideways drift.
export function createStride({clear,furniture=[],rounds=[]}){
  const radius=.225;
  let ahead=0,side=0,accF=0,accR=0,feet=-Infinity;
  function reset(){ahead=side=accF=accR=0}
  function free(x,z){return clear(x,z,radius,feet)}

  // Test a point just inside the contact. A circle against a rectangle has
  // rounded corners, so both furniture types give a continuous slide normal.
  function normal(x,z,fromX,fromZ){
    for(const [cx,cz,r] of rounds){
      const dx=x-cx,dz=z-cz,limit=r+radius;
      if(dx*dx+dz*dz<=limit*limit&&Math.hypot(fromX-cx,fromZ-cz)>=limit-1e-7)return [dx,dz];
    }
    for(const [left,right,back,front] of furniture){
      const dx=x-Math.max(left,Math.min(x,right));
      const dz=z-Math.max(back,Math.min(z,front));
      if(dx*dx+dz*dz>radius*radius)continue;
      // Ignore shapes already underfoot. Sliding should follow the first
      // new obstacle, even where the bar overlaps a stool's footprint.
      if(Math.hypot(Math.max(left-fromX,0,fromX-right),Math.max(back-fromZ,0,fromZ-front))>=radius-1e-7)return [dx,dz];
    }
  }
  function move(p,dx,dz){
    let x=p.x,z=p.z;
    // A step can meet a second surface after sliding along the first.
    for(let pass=0;pass<3&&dx*dx+dz*dz>1e-12;pass++){
      if(free(x+dx,z+dz)){x+=dx;z+=dz;break}
      // Advance to the surface, instead of rejecting a whole frame of travel.
      let lo=0,hi=1;
      for(let i=0;i<8;i++){
        const mid=(lo+hi)*.5;
        if(free(x+mid*dx,z+mid*dz))lo=mid;
        else hi=mid;
      }
      const hit=normal(x+hi*dx,z+hi*dz,x,z);
      x+=lo*dx;z+=lo*dz;
      dx*=1-lo;dz*=1-lo;
      if(hit){
        const [nx,nz]=hit;
        const inward=dx*nx+dz*nz;
        if(inward<0){
          const projection=inward/(nx*nx+nz*nz);
          dx-=nx*projection;dz-=nz*projection;
          continue;
        }
      }
      // Room limits, including the inset corners, are axis-aligned.
      if(dx&&free(x+dx,z))dz=0;
      else if(dz&&free(x,z+dz))dx=0;
      else break;
    }
    p.x=x;p.z=z;
  }
  function step(p,yaw,forward,right,sprint,dt,walkingSpeed=3.12,elevation=-Infinity){
    feet=elevation;
    if(!(dt>0))return;
    dt=Math.min(.2,dt);
    const input=Math.hypot(forward,right);
    if(!input&&!ahead&&!side)return;
    const speed=walkingSpeed*(sprint?1.75:1)/Math.max(1,input);
    const targetF=forward*speed,targetR=right*speed;
    // Integrate braking to the instant a reversal reaches zero, then use
    // a critically damped response for starts, steering and pace changes.
    // Both velocity and distance are analytic, independent of frame rate.
    const alignment=targetF*ahead+targetR*side;
    const brakeRate=input?90:66;
    const brake=!input?dt:alignment<0?Math.min(dt,Math.log1p(-alignment/(targetF*targetF+targetR*targetR))/brakeRate):0;
    const decay=Math.exp(-brakeRate*brake);
    let distanceF=targetF*brake+(ahead-targetF)*(1-decay)/brakeRate;
    let distanceR=targetR*brake+(side-targetR)*(1-decay)/brakeRate;
    if(brake){
      ahead=targetF+(ahead-targetF)*decay;
      side=targetR+(side-targetR)*decay;
      accF=accR=0;
    }
    const t=dt-brake;
    if(t>0){
      const k=60,e=Math.exp(-k*t),a=(1-e)/k,b=(a-t*e)/k;
      const f=ahead-targetF,r=side-targetR;
      const df=k*f+(accF*f<0?accF:0),dr=k*r+(accR*r<0?accR:0);
      distanceF+=targetF*t+f*a+df*b;
      distanceR+=targetR*t+r*a+dr*b;
      ahead=targetF+(f+t*df)*e;
      side=targetR+(r+t*dr)*e;
      accF=(df-k*(f+t*df))*e;
      accR=(dr-k*(r+t*dr))*e;
    }
    if(!input&&Math.hypot(ahead,side)<.012)reset();
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const count=Math.max(1,Math.ceil(Math.hypot(distanceF,distanceR)/.032));
    const dx=(c*distanceR-s*distanceF)/count;
    const dz=-(c*distanceF+s*distanceR)/count;
    for(let i=0;i<count;i++)move(p,dx,dz);
  }
  // Find the shortest clear descent biased toward the destination. The
  // ordinary navigation grid remains floor-only after this first segment.
  function stepOff(start,end,top){
    const aim=Math.atan2(end.z-start.z,end.x-start.x);
    let best=Infinity,exit;
    for(let j=0;j<24;j++){
      const a=aim+j*Math.PI/12;
      let feet=top(start.x,start.z);
      for(let d=.05;d<=2.4;d+=.05){
        const x=start.x+d*Math.cos(a),z=start.z+d*Math.sin(a);
        if(!clear(x,z,.225,feet))break;
        const y=top(x,z);
        if(y===null){
          const cost=d+.55*Math.hypot(end.x-x,end.z-z);
          if(cost<best){best=cost;exit={x,z,stepOff:true}}
          break;
        }
        feet=y;
      }
    }
    return exit;
  }
  return {reset,step,stepOff};
}
