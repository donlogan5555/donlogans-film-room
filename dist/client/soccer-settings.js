const storageKey='dinkdonk.fc.controls.v1';
const keys={
  Mouse0:'LMB',Mouse1:'MMB',Mouse2:'RMB',ControlLeft:'Ctrl',ControlRight:'R Ctrl',
  ShiftLeft:'Shift',ShiftRight:'R Shift',AltLeft:'Alt',AltRight:'R Alt',
  ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',
  Backquote:'`',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',
  Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/'
};
const fullNames={Mouse0:'Left click',Mouse1:'Middle click',Mouse2:'Right click',
  ArrowUp:'Up arrow',ArrowDown:'Down arrow',ArrowLeft:'Left arrow',ArrowRight:'Right arrow'};
const pads=['A / Cross','B / Circle','X / Square','Y / Triangle','LB / L1','RB / R1','LT / L2','RT / R2',
  'View / Share','Menu / Options','LS / L3','RS / R3','D-pad up','D-pad down','D-pad left','D-pad right','Guide / PS'];
export const keyName=code=>code?(keys[code]||code.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ')):'—';
export const padName=code=>code?(pads[Number(code.slice(1))]||'Button '+code.slice(1)):'—';
const nameOf=(kind,code)=>kind==='pad'?padName(code):fullNames[code]||keyName(code);
const allowedKey=code=>typeof code==='string'&&/^(Mouse[0-2]|Key[A-GI-Z]|Digit\d|Arrow(Left|Right|Up|Down)|(Control|Shift|Alt)(Left|Right)|Space|Enter|Numpad\w+|F([1-9]|1\d|2[0-4])|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Comma|Period|Slash|CapsLock|PageUp|PageDown|Home|End|Insert|Intl\w+)$/.test(code);
const sensitivity=value=>Number.isFinite(value)?Math.max(.2,Math.min(3,Math.round(value*100)/100)):1;

// Ignore buttons held when the player opens the prompt. Some browsers expose
// a controller only after the first press, so keep polling if none are listed.
function pressedButtons(){
  const down=new Map();
  try{
    for(const pad of navigator.getGamepads()){
      pad?.buttons.forEach((button,i)=>{
        if(button.pressed||button.value>.5)down.set(pad.index+'-'+i,'B'+i);
      });
    }
  }catch{return null} // The browser may block controller access for embedded games.
  return down;
}

export function createSettings({actions,pause,resume}){
  let saved;
  try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
  const state={
    sensitivity:sensitivity(saved?.sensitivity),invert:saved?.invert===true,
    focusBall:saved?.focusBall!==false,classic:saved?.classic===true,bindings:{}
  };
  const {bindings}=state;
  function preset(classic){
    state.classic=classic;
    for(const {id,key,old,pad} of actions)bindings[id]={key:classic?old:key,pad};
  }
  function bind(action,kind,code){
    // Keeper overrides are scoped to the penalty area. They can reuse an
    // outfield button without taking it away from the rest of the team.
    const conflict=code&&actions.find(a=>a!==action&&bindings[a.id][kind]===code&&
      (action.group==='Goalkeeper')===(a.group==='Goalkeeper'));
    if(conflict)bindings[conflict.id][kind]='';
    bindings[action.id][kind]=code;
    return conflict;
  }
  preset(state.classic);
  for(const action of actions){
    const entry=saved?.bindings?.[action.id];
    if(entry?.key===''||allowedKey(entry?.key))bind(action,'key',entry.key);
    if(typeof entry?.pad==='string'&&/^(B(0|[1-9]\d?))?$/.test(entry.pad))bind(action,'pad',entry.pad);
  }

  let dialog,body,prompt,status,listen,frame;
  const buttons=[];
  const get=id=>dialog.querySelector('#fc'+id);
  function save(message=''){
    try{localStorage.setItem(storageKey,JSON.stringify(state))}
    catch{message+=' Changes apply only until you reload.'}
    status.textContent=message||'Saved in this browser.';
  }
  function render(){
    get('Sensitivity').value=state.sensitivity;
    get('Multiplier').textContent=state.sensitivity.toFixed(2)+'×';
    get('Invert').checked=state.invert;
    get('FocusBall').checked=state.focusBall;
    for(const {button,action,kind} of buttons){
      const code=bindings[action.id][kind];
      button.textContent=nameOf(kind,code);
      button.setAttribute('aria-label',action.label+', '+(kind==='pad'?'controller':'keyboard or mouse')+', '+(code?button.textContent:'unassigned'));
    }
    const custom=actions.some(({id,key,old,pad})=>bindings[id].key!==(state.classic?old:key)||bindings[id].pad!==pad);
    get('Standard').setAttribute('aria-pressed',!state.classic);
    get('Classic').setAttribute('aria-pressed',state.classic);
    get('Custom').hidden=!custom;
    const combo=(a,b,join)=>{
      const pairs=['key','pad'].filter(kind=>bindings[a]?.[kind]&&bindings[b]?.[kind]);
      return pairs.map(kind=>nameOf(kind,bindings[a][kind])+join+nameOf(kind,bindings[b][kind])).join('  ·  ')||'Assign both actions';
    };
    get('Dash').textContent=combo('jockey','jump',' + ');
    get('Long').textContent=combo('sprint','dribble',' + ');
    get('Header').textContent=combo('jump','kick',' → ');
  }
  function finish(code){
    if(!listen)return;
    const {button,action,kind}=listen;
    listen=null;
    if(frame!=null)cancelAnimationFrame(frame);
    frame=null;
    prompt.hidden=true;
    body.inert=false;
    if(code!=null){
      const previous=bind(action,kind,code);
      render();
      save(action.label+(code?' · '+nameOf(kind,code):' cleared')+(previous?' · Removed from '+previous.label:''));
    }
    button.focus({preventScroll:true});
  }
  function capture(entry){
    const gamepad=entry.kind==='pad';
    listen=entry;
    get('BindTitle').textContent=entry.action.label;
    const hint=get('BindHint');
    hint.textContent=gamepad?'Connect your controller and press a button.':'Press a key or click a mouse button.';
    prompt.hidden=false;
    body.inert=true;
    prompt.focus();
    if(gamepad){
      const held=pressedButtons();
      function poll(){
        if(!listen||listen!==entry)return;
        const down=pressedButtons();
        if(!down){hint.textContent='This browser can’t read a controller here.';return}
        for(const [id,code] of down)if(!held.has(id)){finish(code);return}
        for(const id of held.keys())if(!down.has(id))held.delete(id);
        frame=requestAnimationFrame(poll);
      }
      if(held)frame=requestAnimationFrame(poll);
      else hint.textContent='This browser can’t read a controller here.';
    }
  }
  function keydown(e){
    e.stopPropagation();
    if(e.code==='Escape'){
      e.preventDefault();
      if(!e.repeat)listen?finish():dialog.close();
      return;
    }
    if(!listen||e.code==='Tab'||(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code)))return;
    e.preventDefault();
    if(e.repeat)return;
    if(e.code==='Backspace'||e.code==='Delete'){finish('');return}
    if(listen.kind==='pad')return;
    if(allowedKey(e.code))finish(e.code);
    else get('BindHint').textContent=e.code==='KeyH'?'H takes you home. Choose another key.':'Choose another key or mouse button.';
  }
  function build(){
    dialog=document.createElement('dialog');
    dialog.id='fcSettings';
    dialog.setAttribute('aria-labelledby','fcSettingsTitle');
    dialog.innerHTML=`
      <div id="fcSetup">
        <div class="fc-setup-top">
          <div><b>Dink Donk FC</b><h2 id="fcSettingsTitle">Controls</h2></div>
          <button id="fcReset">Reset all</button><button id="fcDone" autofocus>Done</button>
        </div>
        <div class="fc-setup-columns">
          <div class="fc-options">
            <h3>Layout <span id="fcCustom">Custom</span></h3>
            <div class="fc-presets"><button id="fcStandard">Standard</button><button id="fcClassic">Classic</button></div>
            <p>Some keys and controller buttons are estimates. Classic restores the original Dink Donk FC keys.</p>
            <h3>Camera</h3>
            <label for="fcSensitivity">Aim sensitivity <output id="fcMultiplier" for="fcSensitivity"></output></label>
            <input id="fcSensitivity" type="range" min="0.2" max="3" step="0.01">
            <label><input id="fcInvert" type="checkbox">Invert vertical aim</label>
            <label><input id="fcFocusBall" type="checkbox">Track the ball while jockeying</label>
            <details id="fcPlayTips">
              <summary>How to play</summary>
              <p>Hold Kick for power. Aim low for a pass or high for a lob. Move sideways for curl, strongest near half power. Hold Lock camera to adjust spin without turning. Use Touch to cancel. On a controller, move with the left stick and aim with the right.</p>
              <p>On touch, push the stick all the way to sprint. Slide up on Kick for height or sideways for curl. Tap More for skills.</p>
              <dl>
                <dt>Dash</dt><dd id="fcDash"></dd>
                <dt>Long dribble</dt><dd id="fcLong"></dd>
                <dt>Header</dt><dd id="fcHeader"></dd>
              </dl>
              <p>Keeper controls take priority inside your own box. Jockey and jump together for a close save there. H takes you home.</p>
            </details>
          </div>
          <div class="fc-bindings">
            <table aria-label="Action bindings">
              <thead><tr><th scope="col">Action</th><th scope="col">Key / Mouse</th><th scope="col">Xbox / PlayStation</th></tr></thead>
            </table>
          </div>
        </div>
        <div class="fc-setup-note">Select a binding to change it. <span id="fcSaved" role="status"></span></div>
      </div>
      <div id="fcBindPrompt" hidden tabindex="-1" role="group" aria-labelledby="fcBindTitle" aria-describedby="fcBindHint">
        <div>
          <h2 id="fcBindTitle"></h2><p id="fcBindHint" role="status"></p>
          <button id="fcClear">Clear binding</button><button id="fcCancel">Cancel</button>
          <p>Delete clears this binding. Esc cancels.</p>
        </div>
      </div>`;
    document.body.append(dialog);
    body=get('Setup');prompt=get('BindPrompt');status=get('Saved');
    get('PlayTips').open=matchMedia('(min-width:760px)').matches;
    const table=dialog.querySelector('table');
    const groups=new Map();
    for(const action of actions){
      if(!groups.has(action.group)){
        const group=document.createElement('tbody');
        group.innerHTML='<tr><th scope="rowgroup" colspan="3"></th></tr>';
        group.querySelector('th').textContent=action.group;
        groups.set(action.group,group);table.append(group);
      }
      const row=document.createElement('tr');
      row.innerHTML='<th scope="row"></th><td><button></button></td><td><button></button></td>';
      row.querySelector('th').textContent=action.label;
      row.querySelectorAll('button').forEach((button,i)=>{
        const entry={button,action,kind:i?'pad':'key'};
        buttons.push(entry);
        button.onclick=()=>capture(entry);
      });
      groups.get(action.group).append(row);
    }
    get('Done').onclick=()=>dialog.close();
    get('Cancel').onclick=()=>finish();
    get('Clear').onclick=()=>finish('');
    for(const id of ['Standard','Classic','Reset'])get(id).onclick=()=>{
      if(id==='Reset')Object.assign(state,{sensitivity:1,invert:false,focusBall:true});
      preset(id==='Classic');render();
      save(id==='Reset'?'All settings reset.':id+' bindings restored.');
    };
    get('Sensitivity').oninput=e=>{
      state.sensitivity=sensitivity(Number(e.target.value));
      get('Multiplier').textContent=state.sensitivity.toFixed(2)+'×';
      save();
    };
    get('Invert').onchange=e=>{state.invert=e.target.checked;save()};
    get('FocusBall').onchange=e=>{state.focusBall=e.target.checked;save()};
    dialog.addEventListener('keydown',keydown);
    dialog.addEventListener('keyup',e=>e.stopPropagation());
    dialog.addEventListener('contextmenu',e=>e.preventDefault());
    dialog.addEventListener('pointerdown',e=>{
      if(listen?.kind!=='key'||e.pointerType!=='mouse'||e.target.closest('button')||e.button>2)return;
      e.preventDefault();finish('Mouse'+e.button);
    });
    dialog.addEventListener('cancel',e=>{if(listen){e.preventDefault();finish()}});
    dialog.addEventListener('close',()=>{finish();resume()});
  }
  return {
    open(){
      if(dialog?.open)return;
      if(!dialog)build();
      pause();render();status.textContent='';
      dialog.showModal();
    },
    dismiss(){if(dialog?.open&&!listen)dialog.close()},
    get visible(){return !!dialog?.open},
    get bindings(){return bindings},
    get sensitivity(){return state.sensitivity},
    get invert(){return state.invert},
    get focusBall(){return state.focusBall},
    get classic(){return state.classic}
  };
}
