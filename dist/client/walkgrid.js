// Sample the same body radius used by manual movement. The grid is lazy per space.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function directions(area,start,end){
 const {clear}=area,valid=(x,z)=>clear(x,z,.225);
 const line=(a,b)=>{
   const n=Math.max(1,Math.ceil(dist(a,b)/.052));
   for(let k=1;k<=n;k++)if(!valid(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n))return false;
   return true;
 };
 if(!valid(end.x,end.z))return [];
 if(line(start,end))return [end];
 const [xmin,zmin,xmax,zmax,step]=area.bounds||[-12,-8,16,20,.15];
 const W=1+Math.ceil((xmax-xmin)/step),H=1+Math.ceil((zmax-zmin)/step);
 const grid=area.grid??=Array.from({length:W*H},(_,i)=>{
   const x=xmin+(i%W)*step,z=zmin+Math.floor(i/W)*step;return valid(x,z)?{x,z}:null;
 });
 const prev=new Int32Array(grid.length).fill(-1),queue=[];
 // Very narrow gaps (notably the side of a bench beside its planter)
 // may have no grid point inside. Connect to the visible mouth of the
 // gap without relaxing clearance or shrinking the player's radius.
 function seed(radius){
   grid.forEach((p,i)=>{if(p&&dist(p,start)<radius&&line(start,p)){prev[i]=-2;queue.push(i)}});
 }
 seed(step*2);
 if(!queue.length)seed(1.25);
 for(let k=0;k<queue.length;k++){
   const i=queue[k],p=grid[i];
   if(dist(p,end)<Math.max(1.25,step*3)&&line(p,end)){
     const points=[end],result=[];
     for(let j=i;j>=0;j=prev[j])points.push(grid[j]);
     for(let a=start;points.length;){
       const j=points.findIndex(b=>line(a,b));
       if(j<0)return [];
       result.push(a=points[j]);points.length=j;
     }
     return result;
   }
   for(const j of [i-W,i+W,i-1,i+1])
     if(grid[j]&&prev[j]===-1&&dist(grid[j],p)<step*1.1&&line(p,grid[j])){queue.push(j);prev[j]=i}
 }
 return [];
}

