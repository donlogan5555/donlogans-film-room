// Live visitors only. Private session identifiers never go to another browser.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const respond=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
// Keep the original visitor table. Each area's X range fits in a disjoint
// 64-unit interval. Older clients and existing apartment rows use interval 0.
const interval=64;
// A yaw is always in [-3.15,3.15]. Disjoint bands in the existing REAL
// column persist a 16-bit jump counter and one bit for standing on a seat.
// Existing rows leave the extra bit clear.
const yawBand=8,seatBit=65536;
function validPoint(zone,x,z){
  if(!Number.isInteger(zone)||zone<0||zone>9)return false;
  if(zone===0)return Math.abs(x)<=8.8&&z>=-6.2&&z<=9.6;
  if(zone===1)return Math.abs(x)<=3.5&&Math.abs(z)<=6;
  if(zone===2)return x>=-21&&x<=16&&z>=-24&&z<=1;
  return Math.abs(x)<=30&&Math.abs(z)<=50;
}
async function visit(req,db){
  const origin=req.headers.get('origin');
  if(req.method!=='POST') return respond({error:'POST only'},405);
  if(origin && origin!==new URL(req.url).origin) return respond({error:'Same origin only'},403);
  if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return respond({error:'JSON required'},415);
  if(Number(req.headers.get('content-length'))>500)return respond({error:'Too long'},413);
  let v;
  try{
    const read=req.body.getReader();let bytes=0, text='';const decoder=new TextDecoder();
    while(true){
      const {done,value}=await read.read();if(done)break;
      bytes+=value.length;if(bytes>500){await read.cancel();return respond({error:'Too long'},413)}
      text+=decoder.decode(value,{stream:true});
    }
    v=JSON.parse(text+decoder.decode());
  }catch{return respond({error:'Bad input'},400)}
  if(!v||typeof v.id!=='string'||!uuid.test(v.id))return respond({error:'Bad session'},400);
  const {id,badge,x,z,yaw,zone=0,hop=0,onTop=false}=v;
  const time=Date.now(),cut=time-10500;
  if(v.leave===true){
    await db.prepare('DELETE FROM visitors WHERE session=? OR seen<?').bind(id,cut).run();
    return respond({players:[]});
  }
  if(typeof badge!=='string'||!/^[0-9a-f]{8}$/.test(badge)||![x,z,yaw].every(Number.isFinite)||
     !validPoint(zone,x,z)||Math.abs(yaw)>3.15||!Number.isInteger(hop)||hop<0||hop>=seatBit||
     typeof onTop!=='boolean'||(onTop&&zone!==0&&zone!==2&&zone!==3&&zone<7))return respond({error:'Bad coordinates'},400);
  const encodedYaw=yaw+(hop+(onTop?seatBit:0))*yawBand;
  const results=await db.batch([
    db.prepare('DELETE FROM visitors WHERE seen<?').bind(cut),
    db.prepare(`INSERT OR IGNORE INTO visitors(session,badge,x,z,yaw,seen)
      SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM visitors)<12 OR EXISTS(SELECT 1 FROM visitors WHERE session=?)
      ON CONFLICT(session) DO UPDATE SET x=excluded.x,z=excluded.z,yaw=excluded.yaw,seen=excluded.seen WHERE visitors.seen<=? AND visitors.badge=excluded.badge`).bind(id,badge,x+zone*interval,z,encodedYaw,time,id,time-220),
    db.prepare('SELECT (session=?) AS me,badge,x,z,yaw FROM visitors WHERE seen>=? LIMIT 12').bind(id,cut)
  ]);
  const rows=results[2].results;
  if(!rows.some(r=>r.me))return respond({error:'No slot'},409);
  const players=[];
  for(const p of rows){
    if(Math.round(p.x/interval)!==zone)continue;
    const localX=+(p.x-zone*interval).toFixed(3);
    if(!validPoint(zone,localX,p.z))continue;
    const band=Math.round(p.yaw/yawBand),yaw=+(p.yaw-band*yawBand).toFixed(9);
    players.push({id:p.me?id:'guest-'+p.badge,badge:p.badge,zone,x:localX,z:p.z,yaw,
      hop:band%seatBit,onTop:band>=seatBit?true:undefined});
  }
  return respond({players,count:rows.length});
}
export default {
 async fetch(req,env){
   const path=new URL(req.url).pathname;
   if(path==='/api/room'){
     try{return await visit(req,env.DB)}catch{return respond({error:'Room offline'},503)}
   }
   if(env.ASSETS?.fetch)return env.ASSETS.fetch(req);
   return new Response('Not found',{status:404});
 }
};
