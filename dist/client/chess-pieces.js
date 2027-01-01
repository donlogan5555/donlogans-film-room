// Three original sets drawn in an 80-unit square. The same marks scale down
// for the capture strip and up for the piece under the pointer.
export const pieces={p:'pawn',r:'rook',b:'bishop',n:'knight',k:'king',q:'queen'};
export const pieceSets={classic:'Classic',slate:'Slate',regal:'Regal'};
const palette={
  classic:{w:['#fffefa','#22252a','#c8cbd1','#292d33','#ffffff'],b:['#39383d','#13131a','#202027','#f1eee6','#67666e']},
  slate:{w:['#f4f8ff','#142637','#b2c9d5','#1b354c','#ffffff'],b:['#1c344c','#101c30','#112236','#9bdad6','#456784']},
  regal:{w:['#fff0cc','#462820','#deb482','#77421f','#fffbe4'],b:['#58312d','#241519','#321a1e','#ffdc95','#955649']}
};
function draw(type,side,set){
  const [body,edge,shade,detail,light]=palette[set][side];
  const gold=side==='w'?'#e2aa4e':'#dba950';
  const path=(d,fill=body,stroke=edge,width=3.1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const cut=(d,tone=shade)=>path(d,tone,'none',0);
  const line=(d,width=2.9,tone=detail)=>path(d,'none',tone,width);
  const dot=(x,y,r,fill=body,stroke=edge,w=2.7)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  const bead=(x,y,r=4)=>dot(x,y,r)+dot(x-1,y-1,1.2,light,'none',0);
  function classic(){
    const foot=type==='p'
      ?path('M19 65Q19 58 27 58H53Q61 58 61 65L62 69Q62 72 59 72H21Q18 72 18 69Z')+
        cut('M20 68H60V70H20Z')
      :path('M14 65Q15 59 22 58H58Q65 59 66 65L67 70Q67 73 64 73H16Q13 73 13 70Z')+
        cut('M15 68Q47 70 64 65L65 71H15Z')+line('M21 63H59',2.3);
    const collar=path('M24 44Q22 40 27 40H53Q58 40 56 44L54 47H26Z');
    const trunk=path('M28 44H52Q53 53 60 58H20Q27 53 28 44Z')+
      cut('M45 46H51L55 56H49Z');
    let top;
    switch(type){
      case 'p':
        top=path('M31 37C20 27 26 12 40 12S60 27 49 37Q54 37 54 41Q54 44 49 45Q49 53 56 59H24Q31 53 31 45Q26 44 26 41Q26 37 31 37Z')+
          cut('M46 16C56 22 53 33 46 36H38C48 31 48 23 46 16M43 45H47Q47 51 52 57H46Z')+
          line('M31 44H49M32 37H48',2.4)+line('M32 23Q33 19 37 18',3.1,light);
        break;
      case 'r':
        top=path('M16 10H26V19H35V10H45V19H54V10H64V28L56 35V50L62 58H18L24 50V35L16 28Z')+
          cut('M49 33L58 27H62L54 34V51L58 56H50Z')+
          line('M19 28H61M24 35H56M24 50H56',2.6)+line('M29 40V46',3,light);
        break;
      case 'b':
        top=trunk+bead(40,10,5)+path('M40 14C34 19 22 26 23 34Q23 39 29 43H51Q57 39 57 34C58 26 46 19 40 14Z')+
          cut('M47 23Q62 36 48 41H40Q51 35 47 23')+
          line('M50 23L39 34',4.5)+collar;
        break;
      case 'n':
        top=path('M18 59C20 48 34 43 35 32L29 35L21 37L17 43L9 41L7 34L18 18L25 15L23 6Q31 7 36 13C57 11 68 31 63 59Z')+
          cut('M39 15C58 15 65 32 61 57H53C58 31 47 21 39 15')+
          cut('M20 56Q39 43 38 31L43 27Q43 44 29 56Z')+
          line('M40 17Q57 26 53 52',3)+line('M22 25L27 22',3.6)+
          line('M13 35L14 34',2.7)+line('M29 35Q35 33 39 27',2.7);
        break;
      case 'k':
        top=path('M36 22V14H30V8H36V3H44V8H50V14H44V22Z')+
          path('M27 46C25 39 12 34 14 24C16 14 31 15 40 25C49 15 64 14 66 24C68 34 55 39 53 46Z')+
          cut('M60 20Q67 26 59 34L51 42H45Q60 31 60 20Z')+
          line('M40 25V36',3.3)+trunk+collar;
        break;
      case 'q':
        top=trunk+path('M25 44L12 21L29 30L25 13L36 27L40 9L44 27L55 13L51 30L68 21L55 44Z')+
          cut('M49 39L62 27L54 40Z')+line('M25 37Q40 34 55 37',2.3)+
          [[12,20],[25,13],[40,9],[55,13],[68,20]].map(([x,y])=>bead(x,y)).join('')+collar;
        break;
    }
    return top+foot;
  }
  function slate(){
    const foot=type==='p'?path('M20 62H60V71H20Z'):path('M13 61H67V72H13Z');
    let top;
    switch(type){
      case 'p':
        top=dot(40,27,15,body,edge,3.5)+path('M32 42H48L56 62H24Z')+cut('M40 44H47L53 60H40Z');
        break;
      case 'r':
        top=path('M14 12H25V22H34V12H46V22H55V12H66V31L57 38V52L63 61H17L23 52V38L14 31Z')+
          cut('M40 36H56V53L60 59H40Z')+line('M19 31H61M23 52H57',3.5);
        break;
      case 'b':
        top=path('M40 6L61 33L49 48L60 61H20L31 48L19 33Z')+
          cut('M40 10L59 33L47 47H40Z')+line('M54 24L39 38',5)+line('M30 48H50',3.3);
        break;
      case 'n':
        top=path('M15 61L38 35L19 42L9 35L26 14L33 13V5L55 17L65 38V61Z')+
          cut('M38 10L54 18L63 38V59H51L53 35Z')+
          line('M46 23L54 36L52 54',3.3)+line('M26 26L31 23',3.6);
        break;
      case 'k':
        top=path('M35 24V17H28V9H35V4H45V9H52V17H45V24L62 19L68 29L54 50L61 61H19L26 50L12 29L18 19Z')+
          cut('M40 28L61 21L66 29L52 50L58 59H40Z')+
          line('M26 50H54M40 28V41',3.5);
        break;
      case 'q':
        top=path('M18 61L24 51L11 16L31 30L40 8L49 30L69 16L56 51L62 61Z')+
          cut('M40 13L48 33L65 21L54 50L59 59H40Z')+
          line('M24 50H56',3.5)+cut('M40 29L45 36L40 43L35 36Z',detail);
        break;
    }
    return top+foot;
  }
  function regal(){
    const base=type==='p'?'M20 65Q20 60 29 58H51Q60 60 60 65V72H20Z':'M13 65Q15 60 24 57H56Q65 60 67 65V72H13Z';
    const foot=path(base)+line(type==='p'?'M22 66H58':'M15 66H65',2.8,gold);
    const neck=path('M27 42H53Q49 50 60 59H20Q31 50 27 42Z')+
      cut('M43 44H51Q48 51 56 57H47Z')+line('M33 48L31 54',2,light);
    const band=path('M23 40H57L54 46H26Z',gold,edge,2.5);
    let top;
    switch(type){
      case 'p':
        top=path('M25 60Q36 49 32 39C15 20 40 12 40 12C40 12 65 20 48 39Q44 49 55 60Z')+
          cut('M43 16Q57 24 46 38Q43 48 51 58H43L41 36Q49 27 43 16Z')+
          path('M27 37H53L51 43H29Z',gold,edge,2.5);
        break;
      case 'r':
        top=path('M15 13H24V19H34V11H46V19H56V13H65V27L55 34Q51 48 62 59H18Q29 48 25 34L15 27Z')+
          cut('M47 35H53Q50 47 58 57H49Z')+
          path('M18 27H62L56 34H24Z',gold,edge,2.5)+
          cut('M36 51V42Q40 35 44 42V51Z',detail);
        break;
      case 'b':
        top=neck+bead(40,8,4.5)+path('M40 12C34 20 12 28 30 42H50C68 28 46 20 40 12Z')+
          cut('M45 19Q62 32 47 40H41Q52 32 45 19Z')+line('M51 23L39 35',4)+band;
        break;
      case 'n':
        top=path('M18 59Q18 50 30 44Q37 40 37 32L28 36L23 36L17 43L9 39L9 32L22 16L29 14L27 5L37 12C53 9 68 24 66 46L58 41L63 59Z')+
          cut('M42 14C58 16 63 26 64 42L55 36L59 57H47C52 37 50 23 42 14Z')+
          line('M39 16Q55 26 51 50',3,gold)+line('M25 23L29 21',3.2)+
          line('M15 36L16 35',2.4)+line('M18 23L29 35',2.6,gold)+
          line('M29 36Q40 34 41 26',2.7)+line('M25 54H57',3,gold);
        break;
      case 'k':
        top=neck+path('M36 23V15H30V9H36V4H44V9H50V15H44V23Z',gold)+
          path('M28 42C-3 13 30 14 40 24C50 14 83 13 52 42Z')+
          path('M40 17C34 23 26 26 36 41H44C54 26 46 23 40 17Z',body,detail,2.6)+band;
        break;
      case 'q':
        top=neck+path('M26 42L11 18Q33 41 26 13Q36 35 40 8Q44 35 54 13Q47 41 69 18L54 42Z')+
          [[11,17],[26,12],[40,8],[54,12],[69,17]].map(([x,y])=>dot(x,y,4,gold)).join('')+
          cut('M40 27L45 33L40 39L35 33Z',detail)+band;
        break;
    }
    return top+foot;
  }
  const mark=set==='classic'?classic():set==='slate'?slate():regal();
  return '<svg class="man '+side+'" data-set="'+set+'" viewBox="0 0 80 80" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round">'+mark+'</g></svg>';
}
const marks=new Map();
export function icon(type,side,set='classic'){
  const key=set+side+type;
  if(!marks.has(key))marks.set(key,draw(type,side,set));
  return marks.get(key);
}
