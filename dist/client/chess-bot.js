import {Chess} from './chess-rules.js?v=09928aa912d0';

const value={p:100,n:315,b:330,r:500,q:920,k:0},mate=30000;
// Each completed depth becomes the fallback if the next one takes too long.
const levels=[
  {depth:1,captures:0,variation:156,ms:100},
  {depth:3,captures:2,variation:26,ms:340},
  {depth:5,captures:4,variation:6,ms:790}
];

// Score in centipawns for the side to move. Favour development and a sheltered
// king in the opening, then bring the king up to help the pawns in the ending.
function evaluate(game){
  let score=0,material=0,kingSafety=0,activeKing=0;
  const rows=game.board(),bishops={w:0,b:0};
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){
    const p=rows[r][f];if(!p)continue;
    const rank=p.color==='w'?7-r:r,sign=p.color===game.turn()?1:-1;
    const center=7-Math.abs(3.5-r)-Math.abs(3.5-f);
    let bonus=0;
    switch(p.type){
      case 'p':
        bonus=rank*rank*2+center*2+(rank>=3&&(f===3||f===4)?12:0)+(rank===6?54:0);
        if(rows[r+(p.color==='w'?-1:1)]?.[f]?.type==='p')bonus-=8;
        break;
      case 'n':bonus=8*center-(rank===0?8:0);break;
      case 'b':bonus=4*center+(++bishops[p.color]===2?24:0);break;
      case 'r':bonus=rank===6?23:0;break;
      case 'q':bonus=2*center;break;
      case 'k':
        kingSafety+=sign*((rank===0&&(f===6||f===2)?32:0)-rank*12);
        activeKing+=sign*center*9;break;
    }
    material+=value[p.type];
    score+=sign*(value[p.type]+bonus);
  }
  return score+(material>2400?kingSafety:activeKing);
}
function priority(m){
  return (m.promotion?value[m.promotion]*10:0)+(m.captured?value[m.captured]*10-value[m.piece]:0);
}
const capturesFirst=(a,b)=>priority(b)-priority(a);
function choose(game,skill){
  if(game.isGameOver())return null;
  const moves=game.moves({verbose:true}).sort(capturesFirst);
  const win=moves.find(m=>m.san.endsWith('#'));
  if(win||moves.length===1)return win||moves[0];
  const deadline=performance.now()+skill.ms;
  let expired=false,nodes=0;
  function search(depth,alpha,beta,ply){
    if((++nodes&31)===0&&performance.now()>=deadline){expired=true;return 0}
    // Use the bundled chess.js legal generator and reversible moves inside
    // the tree. Public verbose moves build SAN and two FENs for every branch.
    let legal=game._moves();
    const check=game.isCheck();
    if(!legal.length)return check?ply-mate:0;
    if(game.isDrawByFiftyMoves()||game.isInsufficientMaterial())return 0;
    if(depth<=0){
      const score=evaluate(game);
      if(depth<=-skill.captures)return score;
      // Resolve exchanges before valuing a capture. A king in check must
      // be allowed every legal escape, including a quiet interposition.
      if(!check){
        if(score>=beta)return score;
        alpha=Math.max(alpha,score);
        legal=legal.filter(m=>m.captured||m.promotion);
      }
    }
    for(const move of legal.sort(capturesFirst)){
      game._makeMove(move);
      const score=-search(depth-1,-beta,-alpha,ply+1);
      game._undoMove();
      if(expired)return 0;
      if(score>=beta)return score;
      alpha=Math.max(alpha,score);
    }
    return alpha;
  }
  const variation=new Map(moves.map(m=>[m,Math.round((Math.random()-.5)*skill.variation)]));
  for(let depth=1;depth<=skill.depth;depth++){
    let best=-Infinity,pick;
    for(const move of moves){
      const noise=variation.get(move);
      game.move(move);
      const score=noise-search(depth-1,-Infinity,noise-best,1);
      game.undo();
      if(expired)return moves[0];
      if(score>best){best=score;pick=move}
    }
    moves.splice(moves.indexOf(pick),1);moves.unshift(pick);
    if(best>mate-100)break;
  }
  return moves[0];
}

self.onmessage=({data})=>{
  if(typeof data?.fen!=='string'){self.postMessage(null);return}
  let game;
  try{game=new Chess(data.fen)}catch{self.postMessage(null);return}
  const move=choose(game,levels[data.level-1]||levels[1]);
  const result=move?{from:move.from,to:move.to}:null;
  if(move?.promotion)result.promotion=move.promotion;
  self.postMessage(result);
};
