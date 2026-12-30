// Camera and multiplayer avatars share the timing and scale of each jump.
// Heights are in apartment units. Scale once for the current space.
export function jumpPeak(zone,base=0,z=0){
  if(zone===0){
    // The bar sits by a low soffit. Keep the high chair jump in the lounge.
    return Math.min(1.5,(z>5?2.39:2.68)-base);
  }
  if(zone===2){
    // Open plaza and bench backs have headroom. Ease down under the marquee.
    const t=Math.max(0,Math.min(1,(z+14)/5));
    return .82+.65*t*t*(3-2*t);
  }
  if(zone===3)return 1.27;
  return zone>=7?1.2:.82;
}
export const jumpSeconds=.78;
export const cushion=(gap,band)=>gap>0&&gap<band?gap*.82*(1-gap/band)**2:0;

function surface(area,p){
  return (area.top?.(p.x,p.z)??area.height(p.x,p.z))+area.eyeHeight;
}
export function createHops(){
  let air=null,buffer=0,momentum=0,boost=0,count=0;
  function start(area,p){
    const peak=jumpPeak(area.zone,p.y-area.eyeHeight,p.z)*area.eyeHeight/1.78;
    air={origin:p.y,t:0,peak,fall:false,zone:area.zone};
    buffer=0;count=(count+1)&65535;
  }
  function press(area,p){
    // A late tap can time the next takeoff without adding an impulse midair.
    if(air)buffer=.115;
    else start(area,p);
  }
  function reset(area,p){
    if(air&&area&&area.zone===air.zone)p.y=surface(area,p);
    air=null;buffer=momentum=boost=0;
  }
  function step(dt,area,p,held,moving){
    const floor=surface(area,p);
    // Ramp the chained-hop bonus across a few frames, even on release.
    boost+=(momentum-boost)*(1-Math.exp(-22*dt));
    if(!momentum&&boost<.0001)boost=0;
    if(!air){
      if(p.y>floor+.001){
        // Walking off an edge starts at zero vertical speed.
        air={origin:p.y,peak:jumpPeak(area.zone,p.y-area.eyeHeight,p.z)*area.eyeHeight/1.78,t:0,fall:true,zone:area.zone};
      }else{
        p.y=floor;
        if(held||buffer>0)start(area,p);
        else {momentum=0;return}
      }
    }
    if(!moving)momentum=0;
    air.t+=dt;
    buffer=Math.max(0,buffer-dt);
    const u=air.t/jumpSeconds;
    const rise=4*air.peak*u*((air.fall?0:1)-u);
    let y=air.origin+rise;
    if(y<=floor&&dt>0){
      p.y=floor;
      if(held||buffer>0){
        if(moving)momentum=Math.min(.25,momentum+.085);
        start(area,p);
      }else {air=null;momentum=0}
      return;
    }
    // Ease the start and end of the arc. Measure descent from the actual
    // landing surface so higher ledges and drops get the same soft stop.
    const rising=!air.fall&&u<.5;
    const gap=rising?rise:y-floor;
    const band=Math.min(air.peak,rising?air.peak:
      air.origin+(air.fall?0:air.peak)-floor);
    const ease=cushion(gap,band);
    // If the destination changes (for example, clearing a backrest)
    // blend out the old landing curve instead of popping back upward.
    air.cushion=rising?ease:Math.max(ease,(air.cushion??0)-dt*2.4);
    y=Math.max(floor,y-air.cushion);
    // Keep a fast downhill jump under the stairwell's pendant.
    p.y=area.zone===1?Math.min(y,floor+1.94):y;
  }
  return {press,reset,step,get active(){return !!air},get speed(){return 1+boost},get count(){return count}};
}
