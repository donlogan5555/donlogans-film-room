import {Chess} from './chess-rules.js?v=09928aa912d0';

// The first two are a game fragment and an opening exercise. The miniatures
// are composed positions. Store SAN so checks and captures are validated too.
function after(line){
  const game=new Chess();
  for(const move of line.split(' '))game.move(move);
  return game.fen();
}
export const exercises=[
  {name:'Six moves · xQc',fen:after('e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 c3 Qf6 Nxc6'),
   goal:'Play Black. Find the finish from PogChamps.',hint:'Your bishop is guarding f2.',line:['Qxf2#'],
   lesson:'The bishop protects the queen. White’s king has no escape.'},
  {name:'Witty Alien · Invasion',fen:after('e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6'),
   goal:'Play the knight sacrifice that starts the Alien Gambit, then develop the other knight and give check.',
   hint:'Ignore the pawn on h6. Attack f7, then play via f3.',line:['Nxf7','Kxf7','Nf3','e6','Ne5+'],
   lesson:'The king is exposed. A fun gamble, though Black can defend.'},
  {name:'Levy · The sacrifice',fen:'r5k1/5ppp/3R4/8/8/8/5PPP/3Q2K1 w - - 0 1',
   goal:'White to mate in two. Make the rook move first.',hint:'Force the defender to take on d8.',
   line:['Rd8+','Rxd8','Qxd8#'],lesson:'The queen follows the rook up the open file for a back-rank mate.'},
  {name:'Jynxzi · Double trouble',fen:'2q3k1/8/8/5N2/8/8/8/7K w - - 0 1',
   goal:'Fork the king and queen, then win the queen.',hint:'Look for a knight check on the seventh rank.',
   line:['Ne7+','Kf7','Nxc8'],lesson:'Black had to move the king, leaving the queen behind.'},
  {name:'Last seat',fen:'6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1',goal:'White to mate in one.',
   hint:'The corner is crowded. Jump over the pawns.',line:['Nf7#'],lesson:'A smothered mate. The king’s own pieces seal its escape.'},
  {name:'Closing time',fen:'6k1/5ppp/8/8/8/8/1R3PPP/6K1 w - - 0 1',goal:'Close the back rank for White.',
   hint:'Take the rook to the eighth rank.',line:['Rb8#'],lesson:'Without a flight square, the king is trapped behind its pawns.'}
];
