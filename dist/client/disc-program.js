import {films,rotation,extras} from './disc-scenes.js';

// Every button resolves against the list entry. A package can contain many titles.
// Validate both identity and time bounds before allowing any player to start.
export function discFor(item,position,assigned=new Map()){
  const f=item?.films.find(f=>Number(f.position)===Number(position));
  if(!f)throw Error('Choose a film from this case.');
  const n=Number(f.position),record=films[n],num=Number(item.id.slice(4));
  const ok=record&&record.position===n&&record.title===f.title&&String(record.year)===String(f.year)&&record.caseNumber===num;
  const base={title:f.title,year:f.year,position:n,caseNumber:num};
  const file=assigned.get(n);
  if(file?.src)return {...base,src:file.src,sub:file.name,kind:'local',scene:'Your clip'};
  const valid=ok&&['link','search','wall'].includes(record.kind)&&(record.kind!=='wall'||
   (/^[\w-]{11}$/.test(record.id)&&record.href==='https://www.youtube.com/watch?v='+record.id&&
     record.start>=0&&record.end>record.start&&record.end-record.start<=90));
  if(valid)return {...record,sub:record.scene};
  return {...base,scene:'Scene unavailable',sub:'No verified clip',kind:'search',
    href:'https://www.youtube.com/results?search_query='+encodeURIComponent(f.title+' '+f.year+' scene')};
}
export const broadcast=[...rotation.map(p=>films[p]),...extras].map(q=>({...q,sub:q.scene}));
// Rotate the opening title on repeat visits. Only a numeric counter is saved.
// The disc selection and played titles are never written to storage.
export function programme(random=Math.random){
  const groups=new Map();
  for(const clip of broadcast){
    if(!groups.has(clip.position))groups.set(clip.position,[]);
    groups.get(clip.position).push(clip);
  }
  const titles=[...groups.keys()];
  let start=Math.floor(random()*titles.length);
  try{
    const key='donlogan.nextOpening',saved=localStorage.getItem(key);
    if(saved!==null&&/^\d{1,3}$/.test(saved))start=Number(saved)%titles.length;
    localStorage.setItem(key,String((start+1)%titles.length));
  }catch{}
  const order=[];
  const draw=xs=>xs.splice(Math.floor(random()*xs.length),1)[0];
  function add(position){order.push(draw(groups.get(position)))}
  add(titles.splice(start,1)[0]);
  // Every film gets a turn before any of its bonus scenes.
  while(titles.length)add(draw(titles));
  // Scheduling the most numerous remaining title first keeps the end varied.
  const tail=()=>{
    if(order.length===broadcast.length)return order.at(-1).position!==order[0].position;
    const options=[...groups.keys()].filter(p=>groups.get(p).length&&p!==order.at(-1).position);
    options.sort((a,b)=>groups.get(b).length-groups.get(a).length);
    for(const p of options){
      add(p);
      if(tail())return true;
      groups.get(p).push(order.pop());
    }
    return false;
  };
  if(!tail())for(const remaining of groups.values())order.push(...remaining);
  return order;
}
export function canPlay(q){return q?.kind==='wall'||q?.kind==='local'}
export function discStatus(q){
  if(q.kind==='local')return 'Your clip · '+q.sub;
  if(q.kind==='wall')return 'Plays on the TV · '+q.scene+' · '+(q.end-q.start)+' s';
  if(q.provider==='TCM')return 'No in-room clip. Find this scene under Related Videos on TCM (US).';
  if(q.kind==='link')return 'No in-room clip. This scene opens on '+(q.provider||'YouTube')+'.';
  return 'No verified scene available. Search YouTube or add a clip.';
}
