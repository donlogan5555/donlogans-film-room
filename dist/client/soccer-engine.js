// Metres, seconds, +Y up. The simulation runs at a fixed rate both in the
// worker and on the client. There is no wall clock or random generator here.
export const BALL_RADIUS = .16;
const R = BALL_RADIUS, H = 1/120, sideLine = 9.5, endLine = 15;
const mouth = 2.5, bar = 2.3, depth = 1.6, body = .32;
const limit = (x,a,b) => Math.max(a,Math.min(b,x));
const length = Math.hypot;
const attack = team => team === 'red' ? -1 : 1;
const opposite = team => team === 'red' ? 'blue' : 'red';
const keeperInArea = (p,i) => i%3===2&&Math.abs(p.x)<=5.42&&-attack(p.team)*p.z>=10.2;
const isKick = action => action==='kick'||action==='pass'||action==='chip';
function unit(x,z,ax=0,az=-1){
  const d=length(x,z);
  return d>.0001 ? [x/d,z/d] : [ax,az];
}

function kickoff(s,team){
  s.phase='kickoff';s.timer=.72;s.goal=null;s.kickoff=team;
  s.owner=s.last=null;s.ownerTime=0;
  s.ball={x:0,y:R,z:0,vx:0,vy:0,vz:0,spin:0,lock:0};
  s.players.forEach((p,i)=>{
    const dir=attack(p.team),role=i%3;
    const x=role===1?dir*3.45:0;
    const z=-dir*(role===2?11.65:role===1?4.95:p.team===team?.69:3.55);
    Object.assign(p,{x,y:0,z,vx:0,vy:0,vz:0,ax:0,az:dir,
      kick:0,tackle:0,dive:0,diveX:0,header:0,skill:0,stun:0,cooldown:0,step:0,touch:0,
      call:0,poke:0,pokeCooldown:0,slideCooldown:0,poked:false,dash:0,save:0,roulette:0,turn:0,
      hold:0,pickupCooldown:0,stamina:1,exhausted:false,rushing:false,pending:null,input:null,age:0});
  });
}

export function createMatch(team='red'){
  const s={time:0,tick:0,remainder:0,score:{red:0,blue:0},
    players:Array.from({length:6},(_,i)=>({team:i<3?'red':'blue',human:false,seq:0}))};
  kickoff(s,team);
  return s;
}

export function assignPlayer(state,index,human=true){
  const p=state.players[index];
  if(!p)return;
  if(p.hold)dropBall(state,p);
  p.human=!!human;p.seq=0;p.input=p.pending=null;p.age=0;p.call=0;
  if(!p.human){p.stamina=1;p.exhausted=p.rushing=false}
  return p;
}

// Commands are edge-triggered. A caller may keep transmitting an action
// until its sequence number is echoed, without kicking or jumping twice.
function command(p,c){
  const x=c.x||0,z=c.z||0,m=Math.max(1,length(x,z));
  const facing=unit(x,z,p.ax,p.az);
  const [ax,az]=unit(c.ax||0,c.az||0,...facing);
  const curve=limit(c.curve||0,-1,1);
  const sprint=!!c.sprint,jockey=!!c.jockey,rush=!!c.rush;
  p.input={x:x/m,z:z/m,ax,az,curve,sprint,jockey,rush};
  p.age=0;
  if(c.action&&c.seq>p.seq){
    p.seq=c.seq;
    if(c.action==='call'){p.call=1.6;return}
    // Capture modifiers and touch direction on the press, even when the
    // player lets go before the next physics step or the ball arrives.
    const touch=c.action==='dribble'||c.action==='rainbow';
    const [tx,tz]=touch?unit(x,z,ax,az):[ax,az];
    p.pending={action:c.action,ax:tx,az:tz,curve,power:limit(c.power??.72,0,1),ttl:.23,
      sprint:sprint||rush,jockey,manual:!!c.manual,loft:c.loft==null?null:limit(c.loft,0,1)};
  }
}

function possess(s,index){
  if(s.owner!==index){s.owner=index;s.ownerTime=0}
  if(index!==null)s.last=index;
}

function strike(s,i,action,ax,az,power){
  const p=s.players[i],b=s.ball,a=p.pending;
  let speed=10+power*15,up=1.1+power*2.15;
  if(action==='kick'&&a.loft!=null){
    // Trade pace for height. A level hit rolls from first contact.
    up=a.loft*(3.5+6.5*power);speed*=1-.24*a.loft*a.loft;
  }else if(action==='pass'){
    // Lead a team-mate in the requested cone. Empty space still permits a
    // through ball, including when the receiver starts behind the passer.
    let best=.54;
    speed=9.5+power*4;up=a.manual?0:.52;
    if(!a.manual)for(const mate of s.players){
      if(mate.team!==p.team||mate===p||a.receiver!=null&&s.players[a.receiver]!==mate)continue;
      const dx=mate.x-b.x,dz=mate.z-b.z,d=length(dx,dz);
      if(d<1)continue;
      const score=(dx*a.ax+dz*a.az)/d-d*.007;
      if(score<=best)continue;
      best=score;speed=limit(4.5+.62*d,6.8,17);
      const t=Math.min(.72,d/speed*.85);
      [ax,az]=unit(dx+mate.vx*t,dz+mate.vz*t,ax,az);
    }
  }else if(action==='chip'){
    speed=7+power*8.5;up=5.2+power*3.7;
  }else if(action==='tackle'){
    speed=p.poke?4.4:5.9;up=p.poke ? .35 : .95;
  }else if(action==='header'){
    speed=power?13.8+6.2*power:8.4;up=power?-2.65:-.75;
    p.header=.3;
  }
  const cross=p.vx*az-p.vz*ax;
  b.vx=ax*speed;b.vz=az*speed;b.vy=up;
  const bend=p.pending?.curve||0;
  const natural=cross*.48+((b.x-p.x)*az-(b.z-p.z)*ax)*1.4;
  // Positive input bends right relative to the shot, in either half.
  // A controlled, half-power strike gives the most spin.
  const spin=7-4.5*(power-.5)**2;
  b.spin=action==='kick'?limit(natural*(1-Math.abs(bend))-bend*spin,-7,7):
    action==='chip'?-bend*3.1:0;
  b.lock=action==='tackle'?.11:.24;
  p.ax=ax;p.az=az;p.pending=null;
  if(action!=='tackle'){p.kick=.26;p.cooldown=.24}
  possess(s,null);s.last=i;
}

// A touch sends the ball into space. The player has to run onto it and
// opponents are free to take it, even while the touching foot recovers.
function takeTouch(s,i,ax,az,speed,up=0){
  const p=s.players[i],b=s.ball;
  b.vx=ax*speed;b.vz=az*speed;b.vy=up;b.spin=0;b.lock=.16;
  p.touch=.16;possess(s,null);s.last=i;
}

function carryBall(s,p){
  Object.assign(s.ball,{x:p.x+p.ax*.44,y:1.12,z:limit(p.z+p.az*.44,-endLine+R,endLine-R),
    vx:0,vy:0,vz:0,spin:0,lock:0});
}

function dropBall(s,p){
  p.hold=0;p.pickupCooldown=1.25;p.pending=null;
  takeTouch(s,s.owner,p.ax,p.az,1.7);
}

// One player pursues the predicted intercept. Other players open passing
// lanes and cover the goal instead of all six following the ball.
function chase(s,base){
  const b=s.ball,goal=base===0?15:-15;
  let winner=base,best=Infinity;
  for(let i=base;i<base+3;i++){
    const p=s.players[i];
    const bias=i===base+2&&Math.abs(b.z-goal)>5.8?7:0;
    const d=length(p.x-b.x-.2*b.vx,p.z-b.z-.2*b.vz)+bias+p.stun*8;
    if(d<best){winner=i;best=d}
  }
  return winner;
}

function bot(s,i,chaser){
  const p=s.players[i],b=s.ball,dir=attack(p.team),base=i<3?0:3;
  const goalie=i===base+2,own=s.players[s.owner]?.team===p.team;
  const t=s.time,dist=length(b.x-p.x,b.z-p.z);
  let x,z,ax=b.x-p.x,az=b.z-p.z,action='',power=.7,sprint=false,receiver=null;
  if(s.owner===i){
    const range=endLine-dir*p.z;
    const far=s.players[base===0?5:2];
    const corner=far.x>.22?-1:far.x<-.22?1:Math.sin(t*1.7+i)<0?-1:1;
    const target=corner*(1.66+.34*Math.sin(t*.91+i));
    x=target*1.6;z=dir*14;
    ax=target-b.x;az=dir*15.1-b.z;
    let pressure=Infinity;
    for(const q of s.players)if(q.team!==p.team)
      pressure=Math.min(pressure,length(q.x-p.x,q.z-p.z));
    const mate=s.players[base+(i===base?1:0)];
    let nearest=14;
    for(let j=base;j<base+3;j++){
      const q=s.players[j];
      if(!q.human||!q.call)continue;
      const d=length(q.x-b.x,q.z-b.z);
      if(d>1&&d<nearest){nearest=d;receiver=j}
    }
    if(s.ownerTime>.12&&receiver!==null){
      const q=s.players[receiver];action='pass';ax=q.x-b.x;az=q.z-b.z;
    }else if(s.ownerTime>.18&&range<10.6&&Math.abs(p.x)<7.7){
      action='kick';power=.71+.18*Math.sin(t*3)**2;
    }else if(s.ownerTime>.2&&(goalie||pressure<2.4)&&dir*(mate.z-p.z)>-.5){
      action='pass';ax=mate.x-b.x;az=mate.z-b.z;
    }else if(pressure<3&&range>9){
      x=p.x>0?5.6:-5.6;
    }
    sprint=range>11&&pressure>2;
  }else if(!own&&chaser===i){
    const lead=Math.min(.32,.04+dist*.045);
    x=b.x+lead*b.vx;z=b.z+lead*b.vz;sprint=dist>2.2;
    if(s.owner!==null&&dist<1.15&&p.cooldown<=0)action='tackle';
    else if(b.y>1.8&&dist<1.65&&b.vy<1.2)action='jump';
  }else if(goalie){
    x=limit(b.x*.34+b.vx*.085,-2.12,2.12);
    z=-dir*limit(12.55-dir*b.z*.18,10,13.65);
  }else{
    const wing=b.x>0?-1:1;
    x=(i===base?wing:-dir)*(3.85+.55*Math.sin(t+i));
    z=own?limit(b.z+dir*4.6,-12.1,12.1):limit(b.z-dir*4,-10.9,10.9);
    if(own&&i===base+1)x=wing*4.4;
  }
  x=limit(x,-9.12,9.12);z=limit(z,-14.62,14.62);
  const dx=x-p.x,dz=z-p.z,d=Math.max(.88,length(dx,dz));
  [ax,az]=unit(ax,az,0,dir);
  if(action&&!p.pending&&p.cooldown<=0)p.pending={action,power,ax,az,receiver,ttl:.1};
  return {x:dx/d,z:dz/d,ax,az,sprint};
}

function spend(p,cost){
  if(p.exhausted||p.stamina<cost)return false;
  p.stamina-=cost;
  return true;
}

function movePlayer(p,c,i,b,carrying){
  // Stored live pitches may predate these timers and the stamina bar.
  p.stamina??=1;p.hold??=0;
  for(const name of ['kick','tackle','skill','header','stun','cooldown','touch','dive','save',
    'poke','pokeCooldown','slideCooldown','dash','roulette','call','pickupCooldown'])
    p[name]=Math.max(0,(p[name]||0)-H);
  if(!p.dive)p.diveX=0;
  const dir=attack(p.team),keeper=keeperInArea(p,i);
  const jockey=c?.jockey;
  const a=p.pending;
  if(a){
    a.ttl-=H;
    if(a.ttl<0||p.hold&&a.action!=='pickup'&&!isKick(a.action))p.pending=null;
    else if(p.cooldown<=0&&p.stun<=0&&p.y===0){
      if(a.action==='jump'){
        p.pending=null;p.poke=0;
        if(!a.jockey){
          p.vy=5.05;
        }else if(keeper){
          p.save=.36;p.cooldown=.68;p.poked=false;
          p.ax=0;p.az=dir;p.vx*=.3;p.vz=dir*3.2;
        }else if(spend(p,a.sprint ? .25 : .2)){
          p.dash=.22;p.cooldown=.46;
          const [dx,dz]=unit(c?.x||0,c?.z||0,a.ax,a.az);
          p.vx=dx*10.1;p.vz=dz*10.1;p.ax=a.ax;p.az=a.az;
        }
      }else if(a.action==='poke'){
        p.pending=null;
        if(!p.pokeCooldown){
          p.poke=.17;p.pokeCooldown=2.5;p.poked=false;p.ax=a.ax;p.az=a.az;
        }
      }else if(a.action==='tackle'||a.action==='dive'){
        p.pending=null;
        // Only the number one in their own painted area may dive. A
        // lateral movement wins over aim; standing still tracks the shot.
        if(keeper){
          const side=Math.abs(c?.x)>.12?c.x:Math.abs(a.ax)>.2?a.ax:b.x+.12*b.vx-p.x;
          p.cooldown=.94;p.poke=0;p.poked=false;p.dive=.42;p.diveX=Math.sign(side)||-dir;
          p.vx=p.diveX*7.5;p.vy=1.8;p.vz=dir*1.35;p.ax=0;p.az=dir;
        }else if(a.action==='tackle'&&(!p.human||!p.slideCooldown)){
          p.cooldown=.94;p.poke=0;p.poked=false;
          if(p.human)p.slideCooldown=6;
          p.tackle=.31;p.vx=a.ax*8.6;p.vz=a.az*8.6;p.ax=a.ax;p.az=a.az;
        }
      }else if(a.action==='fake'){
        p.kick=.23;p.pending=null;
      }else if(a.action==='roulette'||a.action==='skill'){
        const spin=a.action==='roulette';
        p.pending=null;
        if(!spin||spend(p,.23)){
          const side=Math.sign(a.curve)||Math.sign(c.z*a.ax-c.x*a.az)||1;
          const forward=spin?7:4.6,lateral=side*(spin?4:7.3);
          if(spin){p.roulette=.5;p.cooldown=.7;p.turn=side}
          else {p.skill=.275;p.cooldown=.66}
          p.vx=a.ax*forward-a.az*lateral;p.vz=a.az*forward+a.ax*lateral;
          p.ax=a.ax;p.az=a.az;p.poke=0;
        }
      }
    }
  }
  if(p.y>0||p.vy>0){
    p.vy-=13.2*H;p.y+=p.vy*H;
    if(p.y<=0)p.y=p.vy=0;
  }
  const free=!p.tackle&&!p.skill&&!p.dive&&!p.save&&!p.dash&&!p.roulette&&p.stun<=0;
  const running=free&&!jockey&&!p.hold&&!p.exhausted&&(c?.rush||c?.sprint)&&(c.x||c.z);
  p.rushing=!!(running&&c.rush);
  if(p.human){
    const drain=p.rushing ? (carrying ? .39 : .31) : (carrying ? .16 : .13);
    const recovery=p.dash||p.roulette ? 0 : (c?.x||c?.z) ? .14 : .23;
    p.stamina=limit(p.stamina+(running?-drain:recovery)*H,0,1);
    if(!p.stamina)p.exhausted=true;
    if(p.stamina>=.24)p.exhausted=false;
  }
  if(free){
    if(!p.poke&&c){
      if(jockey&&!carrying)[p.ax,p.az]=unit(b.x-p.x,b.z-p.z,c.ax,c.az);
      else {p.ax=c.ax;p.az=c.az}
    }
    const speed=jockey?3.35:p.rushing?8.7:running?7.35:5.24;
    const dx=(c?.x||0)*speed-p.vx,dz=(c?.z||0)*speed-p.vz;
    const accel=p.y>0?8:c?.x||c?.z?24:32;
    const k=Math.min(1,accel*H/Math.max(1e-6,length(dx,dz)));
    p.vx+=dx*k;p.vz+=dz*k;
  }else{
    if(p.roulette){
      const turn=p.turn*4*Math.PI*H,x=p.ax;
      p.ax=x*Math.cos(turn)-p.az*Math.sin(turn);
      p.az=p.az*Math.cos(turn)+x*Math.sin(turn);
    }
    const drag=p.dive||p.save?1-3.3*H:p.skill||p.dash?1-2*H:p.roulette?1-H:p.tackle?1-2.8*H:1-8*H;
    p.vx*=drag;p.vz*=drag;
  }
  p.x+=p.vx*H;p.z+=p.vz*H;
  p.step=(p.step+length(p.vx,p.vz)*H*3.3)%(Math.PI*2);
}

function separate(players){
  for(let i=0;i<players.length;i++){
    const p=players[i];
    for(let j=i+1;j<players.length;j++){
      const q=players[j],dx=q.x-p.x,dz=q.z-p.z;
      if(Math.abs(dx)>2*body||Math.abs(dz)>2*body)continue;
      const d=length(dx,dz),overlap=2*body-d;
      if(overlap<=0)continue;
      const x=d?dx/d:1,z=d?dz/d:0;
      const impulse=Math.max(0,(p.vx-q.vx)*x+(p.vz-q.vz)*z)*.52;
      p.x-=x*overlap*.5;p.z-=z*overlap*.5;q.x+=x*overlap*.5;q.z+=z*overlap*.5;
      p.vx-=x*impulse;p.vz-=z*impulse;q.vx+=x*impulse;q.vz+=z*impulse;
    }
    const x=limit(p.x,-sideLine+body,sideLine-body),z=limit(p.z,-endLine+body,endLine-body);
    if(x!==p.x)p.vx=0;
    if(z!==p.z)p.vz=0;
    p.x=x;p.z=z;
  }
}

function contact(s){
  const b=s.ball,players=s.players;
  let owner=players[s.owner];
  if(owner?.hold){
    const a=owner.pending;
    carryBall(s,owner);
    if((owner.hold-=H)<=0||!keeperInArea(owner,s.owner)||a?.action==='pickup'){
      dropBall(s,owner);
    }else if(isKick(a?.action)){
      owner.hold=0;owner.pickupCooldown=1.25;
      strike(s,s.owner,a.action,a.ax,a.az,a.power);
    }
    return;
  }
  if(owner&&(owner.y>.2||b.y>.6||length(b.x-owner.x,b.z-owner.z)>1.18)){
    possess(s,null);owner=null;
  }
  let closest=.79,receiver=null;
  for(let i=0;i<players.length;i++){
    const p=players[i],dx=b.x-p.x,dz=b.z-p.z;
    if(Math.abs(dx)>1.48||Math.abs(dz)>1.26||p.stun>0||b.lock>0&&s.last===i)continue;
    if((p.dive||p.save)&&!p.poked){
      // Reach is a one-sided capsule from the torso to the extended gloves.
      // A short save spreads both hands and stays in front of goal.
      const dir=attack(p.team),hand=p.save?Math.sign(dx):p.diveX,side=dx*hand;
      const reach=p.save ? .38 : .98*Math.sin(Math.PI*p.dive/.42);
      const gap=side-limit(side,0,reach);
      if(b.y<1.82+p.y&&dz*dir>-.25&&length(gap,dz*dir-.15)<.49){
        const speed=length(b.vx,b.vz);
        b.vx=hand*limit(speed*.42,2.6,9.2);
        b.vz=dir*limit(speed*.56,4.7,13);b.vy=1.8+speed*.07;
        b.spin=-hand*.7;b.lock=.24;p.poked=true;
        possess(s,null);s.last=i;return;
      }
    }
    const d=length(dx,dz),height=b.y-p.y;
    const approach=d?(dx*p.ax+dz*p.az)/d:1;
    const challenge=p.poke?d<.99&&approach>.18:p.tackle>.065&&d<1.13&&approach>-.1;
    if(!p.poked&&challenge&&height<.67&&!(owner?.skill>.13)){
      p.poked=true;
      if(owner&&owner!==p&&owner.team!==p.team)owner.stun=p.poke ? .08 : .22;
      strike(s,i,'tackle',p.ax,p.az,0);return;
    }
    const a=p.pending;
    if(a?.action==='pickup'&&keeperInArea(p,i)&&!p.pickupCooldown&&p.y===0&&!p.cooldown&&
      (!owner||owner===p)&&d<1.02&&height<1.7&&length(b.vx,b.vz)<11){
      p.pending=null;p.hold=6;p.poke=0;possess(s,i);carryBall(s,p);return;
    }
    if((a?.action==='dribble'||a?.action==='rainbow')&&!p.cooldown&&p.y===0&&
      height<.8&&d<1&&(!owner||owner===p||d<.68)){
      p.pending=null;
      if(a.action==='rainbow'){
        if(!spend(p,a.sprint ? .46 : .34))continue;
        takeTouch(s,i,a.ax,a.az,3.5+1.7*a.power,5.25+2.2*a.power);
        p.kick=.26;p.cooldown=.28;
      }else{
        takeTouch(s,i,a.ax,a.az,a.sprint&&!p.exhausted?8.4:4.5);
      }
      return;
    }
    if(a?.action==='kick'&&p.y>.075&&p.cooldown<=0&&d<1.04&&height>.86&&height<2.15){
      strike(s,i,'header',a.ax,a.az,Math.max(.1,a.power));return;
    }
    if(a&&p.cooldown<=0&&d<1.17&&height<=1.1&&height>-.2&&
      isKick(a.action)&&
      (!owner||owner===p||d<.55)){
      strike(s,i,a.action,a.ax,a.az,a.power);return;
    }
    if(p.y>.42&&d<.59&&height>=1.05&&height<1.96&&p.cooldown<=0){
      strike(s,i,'header',p.ax,p.az,0);return;
    }
    if(!owner&&height<.46&&height>-.07&&d<closest&&p.y<.16&&
      length(b.vx-p.vx,b.vz-p.vz)<8.3&&Math.abs(b.vy)<3.5){
      receiver=i;closest=d;
    }
  }
  if(receiver!==null){
    possess(s,receiver);owner=players[receiver];owner.touch=.14;
  }
  if(owner){
    // A dribble is a sequence of soft foot contacts. The ball keeps its
    // velocity through an abrupt turn, and can escape the player's reach.
    s.ownerTime+=H;
    if(owner.rushing){
      const [tx,tz]=unit(owner.input.x,owner.input.z);
      takeTouch(s,s.owner,tx,tz,9.55);return;
    }
    const close=owner.input?.jockey&&!owner.roulette&&!owner.skill;
    const speed=length(owner.vx,owner.vz);
    const [ex,ez]=!close&&speed>.95?unit(owner.vx,owner.vz):[owner.ax,owner.az];
    const reach=close ? .43 : .49+speed*.023+.055*Math.sin(2*owner.step);
    const dx=owner.vx+(owner.x+ex*reach-b.x)*12-b.vx;
    const dz=owner.vz+(owner.z+ez*reach-b.z)*12-b.vz;
    const f=Math.min(1,(owner.skill||owner.roulette||close?82:42)*H/Math.max(.001,length(dx,dz)));
    b.vx+=dx*f;b.vz+=dz*f;b.vy*=.8;b.spin*=.94;
  }
  // Deflect loose balls off shins and bodies, including defensive blocks.
  for(let i=0;i<players.length;i++){
    const p=players[i];
    if(p===owner||p.stun>0||s.last===i&&b.lock>0||b.y<p.y||b.y>p.y+1.79)continue;
    const dx=b.x-p.x,dz=b.z-p.z;
    const radius=p.input?.jockey&&p.y===0&&b.y<1.1 ? .59 : .44;
    if(Math.abs(dx)>radius||Math.abs(dz)>radius)continue;
    const d=length(dx,dz);
    if(d>=radius)continue;
    const nx=d?dx/d:p.ax,nz=d?dz/d:p.az;
    const v=(b.vx-p.vx)*nx+(b.vz-p.vz)*nz;
    b.x=p.x+nx*radius;b.z=p.z+nz*radius;
    if(v<0){
      b.vx-=1.45*v*nx;b.vz-=1.45*v*nz;
      possess(s,null);s.last=i;b.lock=.045;
    }
  }
}

function frameContact(b,axis,center,end){
  const dx=b[axis]-center,dz=b.z-end,d=length(dx,dz),r=R+.065;
  if(d>=r)return;
  const nx=d?dx/d:0,nz=d?dz/d:-Math.sign(end),v='v'+axis;
  const normal=b[v]*nx+b.vz*nz;
  b[axis]=center+nx*r;b.z=end+nz*r;
  if(normal<0){b[v]-=normal*nx*1.72;b.vz-=normal*nz*1.72}
}

function wall(b,axis,bound,elasticity){
  if(Math.abs(b[axis])<=bound)return;
  const sign=Math.sign(b[axis]),v='v'+axis;
  b[axis]=sign*bound;
  if(sign*b[v]>0)b[v]*=-elasticity;
  b.spin*=-.5;
}

function ballStep(s){
  const b=s.ball;
  b.lock=Math.max(0,b.lock-H);
  const v=length(b.vx,b.vz),ground=b.y<=R+.001&&b.vy<=0;
  const loss=ground?1.52+.065*v+.012*v*v:.014*v*v;
  const drag=v?Math.max(0,1-H*loss/v):0;
  const curve=b.spin*(ground?.028:.091)*H;
  const x=b.vx;
  b.vx=drag?(x+b.vz*curve)*drag:0;b.vz=drag?(b.vz-x*curve)*drag:0;
  b.spin*=1-(ground?1.65:.46)*H;
  b.vy-=H*(9.81+.014*Math.abs(b.vy)*b.vy);
  b.x+=b.vx*H;b.z+=b.vz*H;b.y+=b.vy*H;
  if(b.y<=R){
    b.y=R;
    if(b.vy<-.89){b.vy*=-.57;b.vx*=.925;b.vz*=.925;b.spin*=.8}
    else b.vy=0;
  }
  const bounce=b.y>1.2?.34:.76;
  wall(b,'x',sideLine-R,bounce);
  if(Math.abs(b.z)<endLine-R-.07)return;
  const sign=Math.sign(b.z);
  if(b.y<bar+.08)frameContact(b,'x',b.x<0?-mouth:mouth,sign*endLine);
  if(Math.abs(b.x)<mouth+.08)frameContact(b,'y',bar,sign*endLine);
  if(s.phase==='goal'){
    wall(b,'z',endLine+depth-R,.18);wall(b,'x',mouth-R,.18);
    if(b.y>bar-R){b.y=bar-R;b.vy=-Math.abs(b.vy)*.18}
  }else if(Math.abs(b.x)>mouth-R||b.y>bar-R){
    wall(b,'z',endLine-R,bounce);
  }else if(Math.abs(b.z)>=endLine+R){
    const team=sign<0?'red':'blue';
    s.score[team]++;s.phase='goal';s.timer=2.35;s.goal=team;
    possess(s,null);
    b.vx*=.58;b.vy*=.6;b.vz*=.62;
  }
}

function step(s){
  s.time=++s.tick*H;
  if(s.phase!=='play'){
    s.timer=Math.max(0,s.timer-H);
    if(s.phase==='goal'){
      ballStep(s);
      for(const p of s.players){
        p.vx*=.92;p.vz*=.92;p.y*=.9;p.vy=0;p.call=Math.max(0,(p.call||0)-H);
        p.kick=p.tackle=p.skill=p.header=p.dive=p.diveX=p.save=p.poke=p.dash=p.roulette=0;
      }
      if(!s.timer)kickoff(s,opposite(s.goal));
    }else if(!s.timer)s.phase='play';
    return;
  }
  const red=chase(s,0),blue=chase(s,3);
  for(let i=0;i<6;i++){
    const p=s.players[i];
    if(p.human&&p.input&&(p.age+=H)>.55)p.input=null;
    movePlayer(p,p.human?p.input:bot(s,i,i<3?red:blue),i,s.ball,s.owner===i);
  }
  separate(s.players);
  contact(s);
  if(!s.players[s.owner]?.hold)ballStep(s);
}

// inputs is a sparse array keyed by player index. Omitted players keep
// their last command briefly for prediction between network updates.
export function stepMatch(state,inputs,dt){
  if(!Number.isFinite(dt)||dt<0)return state;
  for(let i=0;i<6;i++)if(inputs?.[i]&&state.players[i].human)command(state.players[i],inputs[i]);
  const n=state.remainder+dt/H,count=Math.floor(n+1e-9);
  state.remainder=n-count;
  for(let k=0;k<count;k++)step(state);
  return state;
}
