import {createMatch,assignPlayer,stepMatch} from './soccer-engine.js?v=03340582a8a3';

// The match lives on the server. Predict between snapshots, replay only
// unacknowledged button presses and smooth corrections in the render rig.
export function connectPitch({onSeat,notice}){
  let state=createMatch(),id,seat=null,wanted,role,local=false,joining=false,enabled=false,flight=false;
  let failures=0,seq=0,last=0,next=0,epoch=0,queue=[],rtt=0,empty=true;
  async function post(action,input,team,token=id){
    const r=await fetch('/api/soccer',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id:token,action,input,team,role:action==='join'?role:undefined}),keepalive:action==='leave',signal:AbortSignal.timeout(4500)});
    if(!r.ok&&r.status!==409)throw Error('Soccer service '+r.status);
    const data=await r.json();
    if(!data.state?.players||data.state.players.length!==6)throw Error('No match');
    return data;
  }
  function clear(){
    epoch++;queue=[];seq=0;failures=0;local=flight=joining=false;next=last=rtt=0;
    wanted=role=undefined;seat=null;id=crypto.randomUUID();
  }
  function leave(){
    if(wanted&&!local)post('leave').catch(()=>{});
    const playing=seat!==null;
    if(playing&&local)assignPlayer(state,seat,false);
    clear();
    if(playing)onSeat(null);
  }
  function active(value){
    if(value===enabled)return;
    enabled=value;
    if(!value){leave();return}
    clear();empty=true;state=createMatch();
  }
  function join(team,position){
    if(!enabled||seat!==null||joining)return;
    clear();wanted=team;role=position;joining=true;sync(performance.now());
  }
  function send(action,params){
    if(seat===null||queue.length>=4)return;
    queue.push({action,...params,seq:++seq});next=0;
  }
  async function sync(now,input){
    const action=joining?'join':seat!==null?'sync':'watch',token=id,n=epoch;
    flight=true;last=now;
    try{
      const result=await post(action,input,wanted,token);
      if(epoch!==n){
        if(action==='join'&&result.you!==null)post('leave',undefined,undefined,token).catch(()=>{});
        return;
      }
      failures=0;
      const elapsed=performance.now()-now;
      rtt=rtt?.7*rtt+.3*elapsed:elapsed;
      const busy=result.state.players.some(p=>p.human);
      // Empty arenas show a continuous bot exhibition between visitors.
      if(busy||!empty){
        state=result.state;
        stepMatch(state,null,Math.min(.16,rtt*.0005));
      }
      empty=!busy;
      if(result.error||wanted&&result.you==null){
        const messages={'Field full':'Six players on the pitch. Watch until a place opens.',
          'Keeper taken':'Keeper is taken. Switch positions or try the other team.',
          'Outfield full':'Both outfield positions are taken. Try keeper or the other team.',
          'Team full':'That team is full. Try the other team.'};
        leave();notice(messages[result.error]||'Your place expired. Choose a team to rejoin.');
        return;
      }
      if(joining){
        joining=false;seat=result.you;seq=result.seq;
        onSeat(seat);
      }
      queue=queue.filter(q=>q.seq>result.seq);
    }catch(e){
      if(n!==epoch)return;
      failures++;
      if(joining){
        joining=false;local=true;seat=(wanted==='red'?0:3)+(role==='keeper'?2:0);post('leave').catch(()=>{});
        state=createMatch(wanted);assignPlayer(state,seat);onSeat(seat);
        notice('Could not connect. Practise with bots here, or leave and rejoin to retry.');
      }else if(seat!==null&&failures>=4){
        leave();notice('Lost connection. Rejoin to keep playing.');return;
      }
    }finally{
      if(n===epoch){
        flight=false;
        next=Math.max(performance.now()+24,last+(failures?850:queue.length?48:seat!==null?154:empty?1600:440));
      }
    }
  }
  function advance(dt,input){
    const now=performance.now(),all=[];
    // Predict the next edge without waiting for the first one to make
    // a round trip. After a correction, replay only unacknowledged edges.
    if(seat!==null){
      const edge=queue.find(q=>q.seq>state.players[seat].seq);
      all[seat]=edge?{...input,...edge}:input;
    }
    stepMatch(state,all,dt);
    if(local){queue.shift();return}
    if(enabled&&!flight&&now>=next&&!document.hidden)sync(now,seat!==null?{...input,...queue[0]}:undefined);
  }
  return {active,join,leave,send,advance,get seat(){return seat},get state(){return state},
    get local(){return local},get joining(){return joining},get slow(){return !!failures}};
}
