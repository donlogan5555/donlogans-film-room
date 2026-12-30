const storageKey='donlogan.shelves.v1';
const sharePrefix='#shelves=';
const rows=[6,7,5,8,7, 7,7,5,7,7];
const code=id=>Number(id.slice(4)).toString(36).padStart(2,'0');

// The exported catches sit at a common height along each ledge, independent of
// the height of the case above them. Record those slots before applying any edits.
function measure(cases){
  const room=cases.values().next().value.home;
  const trim=room.children.filter(m=>{
    const name=m.userData.name||m.name;
    if(!/^(Catch|Set[ _]name|Nameplate)(?:[._]?\d+)?$/.test(name))return false;
    m.userData.shelfTrim=true;
    return true;
  });
  const pieces=new Map();
  for(const [id,entry] of cases){
    const {x,y}=entry.node.position;
    const near=trim.filter(m=>Math.abs(m.position.x-x)<.0001);
    const stop=near.find(m=>m.name.startsWith('Catch')&&
      Math.abs(m.position.y-(y-entry.size.y/2+.007))<.0001);
    const set=entry.item.films.length>1;
    const label=set?near.find(m=>m.name.startsWith('Set')):null;
    const plate=set?near.find(m=>m.name.startsWith('Nameplate')):null;
    if(!stop||(set&&(!label||!plate)))throw Error('Missing display hardware for '+entry.item.title);
    const base=stop.position.y;
    pieces.set(id,{id,entry,stop,label,plate,x,base,lift:y-base});
  }
  const slots=[...pieces.values()].sort((a,b)=>
    Math.sign(a.x)-Math.sign(b.x)||b.base-a.base||a.x-b.x);
  return {pieces,slots};
}

function arrange(pieces,slots,order){
  for(const [i,id] of order.entries()){
    const {x,base,plate}=slots[i];
    const {entry,stop,label,lift}=pieces.get(id);
    const {node,box,center,size,local}=entry;
    // Preserve each edition's own depth and full dimensions. Both case sizes
    // fit even the eight-wide row. Keep the brass catch aligned with its case.
    node.position.set(x,base+lift,node.position.z);
    stop.position.set(x,base,stop.position.z);
    stop.updateMatrixWorld(true);
    node.updateWorldMatrix(true,true);
    local.copy(node.matrix);
    box.setFromObject(node);
    box.getCenter(center);
    box.getSize(size);

    // Plaques belong to display slots. Their engraved titles belong to sets.
    if(plate)plate.visible=!!label;
    if(label){
      label.visible=!!plate;
      if(plate){
        label.position.x=x;
        label.updateMatrixWorld(true);
      }
    }
  }
}

export function mountShelves({cases,catalog,createEditor,refresh,art,close}){
  const {pieces,slots}=measure(cases);
  const defaults=slots.map(slot=>slot.id);
  const tokens=new Map(defaults.map(id=>[code(id),id]));
  function valid(order){
    if(!Array.isArray(order)||order.length!==defaults.length)return false;
    const ids=new Set(order);
    return defaults.every(id=>ids.has(id));
  }

  function sharedOrder(){
    const {hash}=location;
    if(!hash.startsWith(sharePrefix)||hash.length!==sharePrefix.length+2*defaults.length)return;
    const data=hash.slice(sharePrefix.length);
    const ids=defaults.map((_,i)=>tokens.get(data.slice(i*2,i*2+2)));
    if(valid(ids))return ids;
  }
  function savedOrder(){
    try{
      const ids=JSON.parse(localStorage.getItem(storageKey));
      if(valid(ids))return ids;
    }catch{}
  }
  function linkFor(order){
    const url=new URL(location.href);
    url.hash='shelves='+order.map(code).join('');
    return url.href;
  }

  // Opening a shared room never replaces a visitor's saved arrangement.
  let current=sharedOrder()||savedOrder()||defaults;
  if(current!==defaults)arrange(pieces,slots,current);
  function onSave(order){
    if(!valid(order))return false;
    try{localStorage.setItem(storageKey,JSON.stringify(order))}
    catch{return false}
    current=order.slice();
    arrange(pieces,slots,current);
    if(location.hash.startsWith(sharePrefix)){
      try{
        const url=new URL(location.href);
        url.hash='';
        history.replaceState(history.state,'',url.href);
      }catch{}
    }
    refresh();
    return true;
  }
  const editor=createEditor({rows,catalog,defaults:defaults.slice(),art,onSave,onClose:close,linkFor});
  return {open:()=>editor.open(current.slice()),isOpen:()=>editor.isOpen()};
}
