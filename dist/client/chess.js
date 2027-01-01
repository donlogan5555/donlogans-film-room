import {Chess} from './chess-rules.js?v=03340582a8a3';
import {icon,pieces,pieceSets} from './chess-pieces.js?v=03340582a8a3';
import {exercises,createPractice} from './chess-practice.js?v=03340582a8a3';

const color=c=>c==='w'?'White':'Black',other=c=>c==='w'?'b':'w';
const esc=s=>String(s).replace(/[&<>"]/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[t]));
const number=i=>String(i).padStart(2,'0');
const clockName=m=>m?m+' min':'Untimed';
const btn=(id,text,strong=false)=>`<button type="button" data-do="${id}" class="${strong?'strong':''}">${text}</button>`;
const row=(...b)=>'<div class="cc-row">'+b.join('')+'</div>';
const note=s=>'<p>'+s+'</p>';
const modeNames={live:'Live',solo:'Computer',study:'Puzzles',ranks:'Ratings'};

// Count what is actually on the board, even for spectators joining mid-game.
// Promotions change the inventory without counting as a captured pawn.
const value={p:1,n:3,b:3,r:5,q:9};
export function material(board,moves,puzzle=false){
  const stock={p:8,n:2,b:2,r:2,q:1};
  const lost={w:{...stock},b:{...stock}};
  let balance=0;
  for(const p of board.flat()){
    if(!p||p.type==='k')continue;
    balance+=(p.color==='w'?1:-1)*value[p.type];
    lost[p.color][p.type]--;
  }
  if(puzzle){
    // No history before a puzzle's starting position. Show only the imbalance.
    for(const type of Object.keys(value)){
      const delta=lost.w[type]-lost.b[type];
      lost.w[type]=Math.max(0,delta);
      lost.b[type]=Math.max(0,-delta);
    }
  }else{
    moves.forEach((m,i)=>{
      if(!m.promotion)return;
      const side=lost[i%2?'b':'w'];
      side.p--;side[m.promotion]++;
    });
  }
  return {w:{icons:lost.b,lead:Math.max(0,balance)},b:{icons:lost.w,lead:Math.max(0,-balance)}};
}
function materialRow(side,{icons,lead},puzzle,style){
  const groups=[],labels=[];
  for(const [type,count] of Object.entries(icons)){
    if(count<=0)continue;
    groups.push('<span class="cc-stack">'+icon(type,other(side),style).repeat(count)+'</span>');
    labels.push(count+' '+pieces[type]+(count===1?'':'s'));
  }
  if(!groups.length&&!lead)return '';
  const label=[labels.length?(puzzle?'Extra pieces · ':'Captured · ')+labels.join(', '):'',
    lead?color(side)+' leads by '+lead+' material point'+(lead===1?'':'s'):''].filter(Boolean).join('. ');
  return `<div class="cc-material" role="img" aria-label="${label}" title="${label}">${groups.join('')}${lead?'<b>+'+lead+'</b>':''}</div>`;
}
function guest(){
  const key='filmroom.chess.guest.v1',fresh=crypto.randomUUID();
  try{
    const saved=localStorage.getItem(key);
    if(saved&&/^[a-f0-9-]{36}$/.test(saved))return saved;
    localStorage.setItem(key,fresh);
  }catch{}
  return fresh;
}

export function createClub({name,update}){
  const id=guest(),dialog=document.createElement('dialog');
  const styleKey='filmroom.chess.pieces.v1';
  let style='classic';
  try{
    const saved=localStorage.getItem(styleKey);
    if(Object.hasOwn(pieceSets,saved))style=saved;
  }catch{}
  const piece=(type,side)=>icon(type,side,style);
  const setLabel=()=>piece('n','w')+'<span>Pieces</span>';
  dialog.id='chessClub';dialog.setAttribute('aria-label',name);
  dialog.innerHTML=`
    <div class="cc-head"><div class="crest">${icon('n','w','regal')}</div><div class="cc-name">${esc(name)}<small></small></div>
      <button type="button" class="cc-pick-set" data-do="pieces" aria-label="Choose piece set" aria-expanded="false" aria-controls="pieceSets" title="Choose piece set">${setLabel()}</button>
      <button type="button" data-do="close" title="Back to the club (Esc)" aria-label="Back to the club" autofocus>×</button></div>
    <div id="pieceSets" class="cc-choices" role="group" aria-label="Piece sets" hidden>
      ${Object.entries(pieceSets).map(([key,label])=>`<button type="button" data-do="set-${key}" aria-pressed="${key===style}">
        <span class="cc-sample">${icon('k','w',key)}${icon('n','b',key)}${icon('p','w',key)}</span>${label}</button>`).join('')}
    </div>
    <div class="cc-main">
      <section class="cc-match">
        <div class="cc-player" id="farPlayer"></div>
        <div class="cc-surface">
          <div class="cc-board" aria-label="Chessboard"></div>
          <div class="cc-promote" hidden></div>
          <div class="cc-drag" hidden></div>
        </div>
        <div class="cc-player" id="nearPlayer"></div>
      </section>
      <section class="cc-panel">
        <nav aria-label="Play modes">${Object.keys(modeNames).map(k=>btn(k,modeNames[k])).join('')}</nav>
        <div class="cc-state" role="status"></div>
        <div class="cc-detail"></div>
        <div class="cc-notice" aria-live="polite"></div>
        <div class="cc-scroll"></div>
        <footer>${btn('flip','⇅ &nbsp; Flip board')}${btn('invite','Invite a friend ↗')}</footer>
      </section>
    </div>`;
  document.body.append(dialog);
  const $=s=>dialog.querySelector(s),board=$('.cc-board'),promote=$('.cc-promote'),ghost=$('.cc-drag');
  const cache=new Map(),drawn=new Map();
  let table=1,mode='live',game=new Chess(),flipped=false,selection,targets=[],drag,promotion,question;
  let active=false,poller,ticker,busy=false,loading=false,online=true,me,leaders=[],lastList=0;
  let worker,computer=null,level=2,human='w',soloActive=false,soloMinutes=0,soloStart,soloTimes,flag;
  let minutes=0,study=0,ply=0,hint=false,solved=new Set(),noticeTimer,movePending;
  const practice=createPractice(),chooser=$('#pieceSets'),styleButton=$('.cc-pick-set');
  let advanceTimer;
  function toggleSets(open,focus=false){
    chooser.hidden=!open;
    styleButton.setAttribute('aria-expanded',String(open));
    if(focus)(open?chooser.querySelector('[aria-pressed=true]'):styleButton)?.focus({preventScroll:true});
  }
  function applySet(next){
    if(!Object.hasOwn(pieceSets,next)||drag)return;
    style=next;
    try{localStorage.setItem(styleKey,style)}catch{}
    for(const b of chooser.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.do==='set-'+style));
    styleButton.innerHTML=setLabel();
    toggleSets(false,true);
    draw();players();
    if(promotion)showPromotion();
  }
  const live=()=>cache.get(table);
  // chess.js replays every move to produce verbose history. Share the result
  // between the capture strip, board highlights and move list for this turn.
  let replay;
  function localMoves(){
    const fen=game.fen();
    if(replay?.game!==game||replay.fen!==fen)replay={game,fen,moves:game.history({verbose:true})};
    return replay.moves;
  }
  const mySide=()=>mode==='solo'?human:mode==='study'?exercises[study].fen.split(' ')[1]:live()?.you;
  const isPublic=()=>mode==='live'||mode==='ranks';
  const gtime=()=>performance.now();
  function message(s,ms=3800){
    clearTimeout(noticeTimer);$('.cc-notice').textContent=s;
    if(s)noticeTimer=setTimeout(()=>$('.cc-notice').textContent='',ms);
  }
  function canMove(){
    if(game.turn()!==mySide()||promotion)return false;
    if(question)return false;
    if(mode==='live')return online&&!busy&&live()?.status==='playing';
    if(mode==='study')return ply<exercises[study].line.length;
    return mode==='solo'&&soloActive&&!flag&&!game.isGameOver();
  }
  function updateScene(i){
    const t=cache.get(i);
    if(!t)return;
    const local=dialog.open&&table===i&&!isPublic()&&!t.seats.w&&!t.seats.b;
    const fen=local?game.fen():t.fen;
    const label=local?(mode==='solo'?'Practice':'Puzzle'):t.status==='playing'?'Live':t.status==='ended'?'Finished':t.seats.w||t.seats.b?'Join':'Open';
    if(drawn.get(i)===fen+label)return;
    update(i-1,fen,label);drawn.set(i,fen+label);
  }
  function receive(t){
    const prev=cache.get(t.table);
    if(prev&&prev.version>t.version)return;
    cache.set(t.table,{...t,at:gtime()});
    updateScene(t.table);
    if(t.table!==table||!dialog.open||!isPublic())return;
    if(t.version!==prev?.version||t.you!==prev?.you){
      if(prev?.you!==t.you&&t.you)flipped=t.you==='b';
      if(t.fen!==prev?.fen||t.status!==prev?.status||t.you!==prev?.you){
        game=new Chess(t.fen);resetPick();question=null;
      }
      render();
    }
  }
  async function request(action,extra={}){
    const poll=action==='state'||action==='list';
    if(poll&&(loading||busy))return;
    if(!poll&&busy)return;
    if(poll)loading=true;else busy=true;
    const n=table,wasOnline=online;
    try{
      const body={id,action,...(action==='list'?{}:{table:n}),...extra};
      if(!poll&&action!=='leave')body.version=live()?.version;
      const r=await fetch('/api/chess',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8500)});
      if(!r.ok&&r.status!==409)throw Error('Offline');
      const data=await r.json();
      online=true;
      if(data.tables){
        lastList=gtime();me=data.me;leaders=data.leaders;
        data.tables.forEach(receive);
        if(dialog.open&&mode==='ranks')render();
      }else receive(data);
      if(data.error)message(data.error);
      if(!wasOnline&&dialog.open)render();
    }catch(e){
      online=false;
      if(dialog.open&&isPublic()){
        message('Reconnecting to live tables. Computer and puzzles still work.',8500);render();
      }
      console.warn('Club connection',e.message);
    }finally{
      if(poll)loading=false;
      else{
        busy=false;movePending=null;
        if(dialog.open&&mode==='live'){render();if(live()?.status==='ended')lastList=-20000}
      }
    }
  }
  function poll(){
    clearTimeout(poller);if(!active)return;
    const fast=dialog.open&&isPublic()&&mode!=='ranks';
    request(!lastList||gtime()-lastList>10000||!fast?'list':'state');
    poller=setTimeout(poll,fast?(live()?.minutes===1?850:1450):8500);
  }
  function resetPick(){
    selection=drag=promotion=null;targets=[];ghost.hidden=true;promote.hidden=true;
  }
  function draw(){
    const recent=movePending||(isPublic()?live()?.moves:localMoves())?.at(-1);
    const check=game.inCheck(),arr=game.board().flat();let html='';
    for(let i=0;i<64;i++){
      const j=flipped?63-i:i,x=j%8,y=Math.floor(j/8),sq='abcdefgh'[x]+(8-y),p=arr[j];
      const target=targets.find(m=>m.to===sq);
      const cls=[(x+y)%2?'dark':'light',recent&&(sq===recent.from||sq===recent.to)?'last':'',
        sq===selection?'chosen':'',target?(target.isCapture()||target.isEnPassant()?'take':'dot'):'',
        p?.type==='k'&&p.color===game.turn()&&check?'check':''].join(' ');
      const label=sq+(p?' '+color(p.color)+' '+pieces[p.type]:'');
      html+=`<button class="${cls}" data-square="${sq}" aria-label="${label}" type="button">
        ${p?piece(p.type,p.color):''}${i%8===0?'<i>'+sq[1]+'</i>':''}${i>=56?'<b>'+sq[0]+'</b>':''}</button>`;
    }
    const focus=document.activeElement?.dataset?.square;
    board.innerHTML=html;
    if(focus)board.querySelector('[data-square="'+focus+'"]')?.focus({preventScroll:true});
  }
  function pick(sq){
    selection=selection===sq?null:sq;
    targets=selection?game.moves({square:selection,verbose:true}):[];draw();
  }
  function showPromotion(){
    promote.hidden=false;
    promote.innerHTML='<span>Promote to</span>'+['q','r','b','n'].map(p=>btn('promote-'+p,piece(p,mySide())+pieces[p])).join('')+btn('cancel','Cancel');
    promote.querySelector('button').focus();
  }
  function choose(to){
    if(!canMove())return;
    const target=targets.find(m=>m.to===to);
    if(!target){pick(game.get(to)?.color===mySide()?to:null);return}
    const from=selection;resetPick();
    if(target.promotion){
      promotion={from,to};showPromotion();return;
    }
    move({from,to});
  }
  board.addEventListener('pointerdown',e=>{
    const sq=e.target.closest('[data-square]')?.dataset.square;
    if(!sq||!canMove()||e.button||!e.isPrimary)return;
    e.preventDefault();board.setPointerCapture(e.pointerId);
    const p=game.get(sq),own=p?.color===mySide(),same=selection===sq;
    if(own&&!same)pick(sq);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,sq,p,own,same};
  });
  board.onpointermove=e=>{
    if(!drag?.own||drag.id!==e.pointerId)return;
    if(!drag.moving&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
    if(!drag.moving){
      drag.moving=true;ghost.innerHTML=piece(drag.p.type,drag.p.color);ghost.hidden=false;
      board.querySelector('[data-square="'+drag.sq+'"]').classList.add('moving');
    }
    const rect=board.getBoundingClientRect();
    ghost.style.left=(e.clientX-rect.left)+'px';ghost.style.top=(e.clientY-rect.top)+'px';
  };
  board.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const d=drag;drag=null;ghost.hidden=true;
    const sq=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-square]')?.dataset.square;
    if(!sq||d.moving&&d.sq===sq){draw();return}
    if(d.own&&!d.same&&d.sq===sq)return;
    choose(sq);
  };
  board.onpointercancel=()=>{drag=null;ghost.hidden=true;draw()};
  board.onclick=e=>{const sq=e.target.closest('[data-square]')?.dataset.square;if(sq&&e.detail===0)choose(sq)};

  function stopBot(){
    worker?.terminate();worker=null;clearTimeout(computer);computer=null;
    clearTimeout(advanceTimer);advanceTimer=null;
  }
  function think(){
    if(!soloActive||game.turn()===human||game.isGameOver()||flag)return;
    const fen=game.fen();
    const play=m=>{
      if(mode!=='solo'||!soloActive||game.fen()!==fen||flag)return;
      stopBot();
      if(!m)m=game.moves({verbose:true})[0];
      computer=setTimeout(()=>move(m),260);
    };
    try{
      worker=new Worker(new URL('./chess-bot.js?v=03340582a8a3',import.meta.url),{type:'module'});
      worker.onmessage=e=>play(e.data);
      worker.onerror=()=>play(null);
      worker.postMessage({fen,level});
      computer=setTimeout(()=>play(null),4700);
    }catch{play(null)}
  }
  function move(m){
    if(mode==='live'){
      movePending=m;
      // Show a legal move immediately. The server confirms the new position.
      game.move(m);draw();players();request('move',m).then(()=>{
        if(dialog.open&&mode==='live'&&live()){game=new Chess(live().fen);render()}
      });return;
    }
    if(mode==='study'){
      const puzzle=exercises[study];
      const played=game.move(m);
      if(played.san!==puzzle.line[ply]){
        game.undo();practice.miss();render();message('Try a different move. A hint is available.');return;
      }
      ply++;hint=false;message('');
      if(ply===puzzle.line.length){
        solved.add(study);practice.win();
        advanceTimer=setTimeout(()=>{
          if(dialog.open&&mode==='study'&&ply===puzzle.line.length)switchTo('study','next');
        },1800);
      }
      else computer=setTimeout(()=>{
        game.move(puzzle.line[ply++]);render();
      },570);
      render();return;
    }
    if(mode==='solo'&&!flag&&soloActive){
      if(soloTimes){
        const c=game.turn();
        soloTimes[c]-=gtime()-soloStart;
        if(soloTimes[c]<=0){flag=c;render();return}
        soloStart=gtime();
      }
      game.move(m);render();think();
    }
  }
  function refreshClocks(){
    const t=live(),solo=mode==='solo',times=solo?soloTimes:mode==='study'?null:t?.clocks;
    if(!times)return;
    for(const c of ['w','b']){
      let ms=times[c];
      if(solo?soloActive&&!game.isGameOver()&&!flag&&c===game.turn():t.status==='playing'&&c===t.turn)
        ms-=gtime()-(solo?soloStart:t.at);
      if(solo&&ms<=0&&!flag){soloTimes[c]=0;flag=c;stopBot();render();return}
      const time=$('time[data-color="'+c+'"]');
      if(!time)continue;
      const n=Math.ceil(Math.max(0,ms)/1000);
      time.textContent=number(Math.floor(n/60))+':'+number(n%60);time.classList.toggle('low',n<20);
    }
  }
  function players(){
    // A live board starts from the confirmed position and may include one
    // local move while the server confirms it.
    const moves=isPublic()?(live()?.moves||[]).concat(localMoves()):localMoves();
    const tally=material(game.board(),moves,mode==='study');
    for(const [side,el] of [[flipped?'b':'w',$('#nearPlayer')],[flipped?'w':'b',$('#farPlayer')]]){
      const p=live()?.players[side],own=mySide()===side;
      const who=isPublic()?(p?esc(p.name)+(own?' · You':''):'Open seat'):
        mode==='study'?(own?'You':'Puzzle'):(own?'You':['','Club rookie','Club regular','Club master'][level]);
      const rating=p&&isPublic()?' · '+p.rating:'';
      const current=side===game.turn()&&(isPublic()?live()?.status==='playing':!flag&&!game.isGameOver());
      el.classList.toggle('turn',current);
      el.innerHTML=piece('k',side)+`<div class="cc-identity"><span>${who}</span><small>${color(side)}${rating}</small></div>`+
        materialRow(side,tally[side],mode==='study',style)+`<time data-color="${side}"></time>`;
    }
    refreshClocks();
  }
  function history(moves){
    if(!moves?.length)return '';
    const black=mode==='study'&&mySide()==='b';
    const seq=black?[null,...moves]:moves;
    return '<ol class="cc-log">'+seq.map((m,i)=>i%2?'':`<li><span>${1+i/2}.</span><b>${esc(m?.san||'…')}</b><b>${esc(seq[i+1]?.san||'')}</b></li>`).join('')+'</ol>';
  }
  function clockSelect(secs){
    return `<label>Time per side<select id="cc-time">${[0,1,3,5,10,15,30].map(m=>`<option value="${m}" ${secs===m?'selected':''}>${clockName(m)}</option>`).join('')}</select></label>`;
  }
  function livePanel(t){
    if(!t)return [online?'Connecting…':'Tables offline',note('You can still play the computer or solve a puzzle.')];
    const side=t.you,open=!t.seats.w&&!t.seats.b;
    if(t.status==='waiting'){
      if(side)return ['Waiting for a player',note('You have '+color(side)+' · '+clockName(t.minutes)+'. Share this table link or wait for a visitor.')+
        row(btn('invite','Copy table link',true),btn('leave','Leave seat'))];
      const free=['w','b'].filter(c=>!t.seats[c]);
      return [open?'Choose your side':'Join the game',
        (open?clockSelect(minutes):note('One seat available · '+clockName(t.minutes)))+
        row(...free.map(c=>btn('join-'+c,'Play '+color(c),true)))+
        note('Public table. Anyone with the link can join or watch.')];
    }
    const log=history(t.moves);
    if(t.status==='ended'){
      const change=side&&t.change?t.change[side]:null;
      const result=(t.winner?color(t.winner)+' wins':'Draw')+' · '+esc(t.reason);
      return [result,(change!=null?note('Rating '+(change>0?'+':'')+change):'')+
        (side?row(t.rematch===side?'Rematch offered':btn('rematch',t.rematch?'Accept rematch':'Rematch',true),btn('leave','Leave seat')):
        note('Choose another table in the club while the players decide on a rematch.')),log];
    }
    const turn=t.turn===side?'Your move':color(t.turn)+' to move';
    const label=(side?'':'Watching · ')+turn+(game.inCheck()?' · Check':'');
    const draw=t.offer?(t.offer===side?'Draw offered':btn('accept','Accept draw',true)+btn('decline','Decline')):btn('offer','Offer draw');
    return [label,side?row(draw,btn('resign','Resign')):note('Live spectator · '+clockName(t.minutes)),log];
  }
  function soloPanel(){
    if(!soloActive)return ['Play the computer',
      `<label>Opponent<select id="cc-level">${['Rookie','Regular','Master'].map((l,i)=>`<option value="${i+1}" ${i+1===level?'selected':''}>${l}</option>`).join('')}</select></label>`+
      clockSelect(soloMinutes)+row(btn('start-w','Play White',true),btn('start-b','Play Black',true))+note('Practice games stay on this device. They don’t affect your rating.')];
    const over=flag||game.isGameOver();
    let status=game.turn()===human?'Your move':'Computer thinking…';
    if(over)status=flag?color(other(flag))+' wins on time':game.isCheckmate()?color(other(game.turn()))+' wins · Mate':game.isStalemate()?'Stalemate':'Draw';
    else if(game.inCheck())status+=' · Check';
    return [status,row(btn('restart','New game',!!over),localMoves().length&&!flag?btn('undo','Take back'):''),history(localMoves())];
  }
  function studyPanel(){
    const t=exercises[study],won=ply===t.line.length;
    const waiting=!won&&ply%2===1;
    const stats=`<div class="cc-streak" title="Solve on the first try. Skips and incorrect moves break your streak."><span>Streak <b>${practice.streak}</b></span><span>Best <b>${practice.best}</b></span></div>`;
    const goal=t.line.length-ply===1?'Find checkmate in one move.':'Find a forced mate in two moves.';
    return [won?'Solved · '+solved.size+' / '+exercises.length:waiting?'Opponent’s reply…':color(mySide())+' to play',
      stats+note(won?'Checkmate! Next puzzle coming up…':waiting?'There’s just one legal reply.':goal+(hint?' '+t.hints[ply/2]:''))+
      row(won||waiting?'':btn('hint',hint?'Hide hint':'Hint'),btn('retry','Restart'),btn('next',won?'Next puzzle':'Skip',true)),
      history(localMoves())];
  }
  function ranksPanel(){
    const p=me;
    return ['Club standings',p?note(esc(p.name)+' · '+p.rating+'<br>'+p.wins+' wins · '+p.draws+' draws · '+p.losses+' losses'):'',
      (leaders.length?'<ol class="cc-log">'+leaders.map((g,i)=>`<li><span>${i+1}</span><b>${esc(g.name)}</b><strong>${g.rating}</strong></li>`).join('')+'</ol>':note('The first rated finish will open the leaderboard.'))+
      note('Casual Elo starts at 1200 on this browser. Live games count once both sides have made two moves.')];
  }
  function render(){
    if(!dialog.open)return;
    $('.cc-name small').textContent='Table '+number(table)+'  /  '+(mode==='live'?clockName(live()?.minutes||minutes):modeNames[mode]);
    for(const b of dialog.querySelectorAll('nav button'))b.setAttribute('aria-pressed',b.dataset.do===mode);
    $('footer [data-do=invite]').hidden=!isPublic();
    const [title,actions,scroll]=question?[
      question==='resign'?'Resign this game?':'Leave this game?',
      note(mode==='live'?'Your opponent will win.':'This practice game will end.')+row(btn('confirm','Confirm',true),btn('cancel','Cancel'))
    ]:mode==='ranks'?ranksPanel():mode==='live'?livePanel(live()):mode==='solo'?soloPanel():studyPanel();
    $('.cc-state').textContent=title;$('.cc-detail').innerHTML=actions;
    const box=$('.cc-scroll');box.innerHTML=scroll||'';
    if(mode!=='ranks')box.scrollTop=box.scrollHeight;
    if(!drag)draw();players();updateScene(table);
  }

  function switchTo(next,puzzleAction){
    stopBot();resetPick();question=null;message('');mode=next;
    if(mode==='study')study=practice.start(puzzleAction);
    flag=null;soloActive=false;soloTimes=null;hint=false;ply=0;
    game=mode==='study'?new Chess(exercises[study].fen):isPublic()&&live()?new Chess(live().fen):new Chess();
    flipped=mySide()==='b';render();
    if(active&&isPublic()){lastList=0;poll()}
  }
  function solo(){
    stopBot();resetPick();game=new Chess();soloActive=true;flipped=human==='b';flag=null;
    soloStart=gtime();soloTimes=soloMinutes?{w:soloMinutes*60000,b:soloMinutes*60000}:null;
    render();think();
  }
  async function link(){
    const url=new URL(location.pathname,location.origin);
    url.searchParams.set('chess',table);
    try{await navigator.clipboard.writeText(url.href);message('Table '+table+' link copied.')}
    catch{
      const field=document.createElement('input');field.readOnly=true;field.value=url.href;
      field.setAttribute('aria-label','Copy invite link');message('Copy the link below',15000);
      $('.cc-notice').append(field);field.focus();field.select();
    }
  }
  function leave(){
    stopBot();toggleSets(false);question=null;dialog.close();clearInterval(ticker);updateScene(table);
    if(mode==='live'&&live()?.you)request('leave');
    poll();
  }
  function action(a){
    if(a==='pieces'){if(!drag)toggleSets(chooser.hidden,true);return}
    if(a?.startsWith('set-')){applySet(a.slice(4));return}
    if(busy||!a)return;
    if(!chooser.hidden)toggleSets(false);
    if(a==='cancel'){question=null;resetPick();render();return}
    if(a==='close'&&(question||promotion)){action('cancel');return}
    if(a==='close'||a==='resign'){
      if(mode==='live'&&live()?.you&&live().status==='playing'||mode==='solo'&&soloActive&&!flag&&!game.isGameOver()){
        if(mode==='ranks')switchTo('live');
        question=a;render();
      }else leave();
      return;
    }
    if(a==='confirm'){
      const choice=question;question=null;
      if(choice==='close')leave();
      else if(choice==='resign')request('resign');
      else if(choice)switchTo(choice);
      return;
    }
    if(a==='invite'){link();return}
    if(a==='flip'){resetPick();flipped=!flipped;players();draw();return}
    if(a in modeNames){
      if(mode===a)return;
      if(mode==='live'&&live()?.you&&a!=='live'){
        message('Leave your live seat before switching modes.');return;
      }
      if(mode==='solo'&&soloActive&&!game.isGameOver()&&!flag){question=a;render();return}
      switchTo(a);return;
    }
    if(a.startsWith('promote-')&&promotion){
      const m={...promotion,promotion:a.slice(-1)};resetPick();move(m);return;
    }
    if(a.startsWith('join-')){request('join',{color:a.slice(-1),minutes:live()?.seats.w||live()?.seats.b?live().minutes:minutes});return}
    if(a.startsWith('start-')){human=a.slice(-1);solo();return}
    if(a==='undo'){
      stopBot();resetPick();game.undo();if(game.turn()!==human)game.undo();soloStart=gtime();render();think();return;
    }
    if(a==='restart'){
      if(!flag&&!game.isGameOver()){question='solo';render()}else switchTo('solo');
      return;
    }
    if(a==='hint'){hint=!hint;render();return}
    if(mode==='study'&&(a==='next'||a==='retry')){switchTo('study',a);return}
    if(['offer','decline','accept','leave','rematch'].includes(a))request(a);
  }
  dialog.addEventListener('click',e=>action(e.target.closest('[data-do]')?.dataset.do));
  dialog.addEventListener('cancel',e=>{
    e.preventDefault();
    if(!chooser.hidden)toggleSets(false,true);else action('close');
  });
  dialog.addEventListener('change',e=>{
    const n=Number(e.target.value);
    if(e.target.id==='cc-level')level=n;
    if(e.target.id==='cc-time'){
      if(mode==='solo')soloMinutes=n;else minutes=n;
      render();
    }
  });
  return {
    active(v){
      if(v===active)return;
      active=v;if(active){lastList=0;poll()}
      else{if(dialog.open)leave();clearTimeout(poller)}
    },
    open(n){
      if(dialog.open||!active)return;
      table=n;dialog.showModal();
      switchTo('live');
      ticker=setInterval(refreshClocks,200);
    }
  };
}
