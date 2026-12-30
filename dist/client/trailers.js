// Published theatrical previews. Let the official player handle captions,
// connection speed, user controls and ad playback.
const previews=[
 ['Dune: Part Two','_YUzQa_1RCE'],
 ['Barbie','pBk4NYhWNMM'],
 ['Oppenheimer','bK6ldnjE3Y0'],
 ['Top Gun: Maverick','giXco2jaZ_4'],
 ['The Batman','mqqft2x_Aa4'],
 ['Spider-Man: Across the Spider-Verse','UUqUZ7uumqE'],
 ['Everything Everywhere All at Once','wxN1T1uxQ2g'],
 ['Interstellar','2LqzF5WauAw']
];
export function trailerReel(random=Math.random){
 let pile=[],previous;
 return ()=>{
   if(!pile.length){
     pile=previews.slice();
     for(let i=pile.length-1;i>0;i--){
       const j=Math.floor(random()*(i+1));
       [pile[i],pile[j]]=[pile[j],pile[i]];
     }
     if(previous===pile.at(-1))pile.reverse();
   }
   previous=pile.pop();
   const [title,id]=previous;
   return {title,id,start:4,end:155,scene:'Coming attractions',trailer:true};
 };
}

