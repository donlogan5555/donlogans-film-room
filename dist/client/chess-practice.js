// Positions from locally generated legal games. Each has a unique shortest mate.
export const exercises=[
  ["r1qk4/n4Q2/8/3p4/PnpP1PR1/8/2R1B3/4K3 w - - 1 43",["Rg8#"],["Try the rook on g4."]],
  ["8/8/4k1p1/1Q2N1B1/pP3PqP/P5n1/5K2/R6R w - - 7 46",["Qd7#"],["Try the queen on b5."]],
  ["1nb1n3/1r2q2k/6R1/4Pr2/2P3p1/pP1RQ3/6P1/4KB2 w - - 4 35",["Qh6#"],["Try the queen on e3."]],
  ["8/pQ6/4Pk1p/8/1P1PPK1p/3r4/8/8 w - - 5 50",["Qf7#"],["Try the queen on b7."]],
  ["r5n1/2pQ4/pbP2kr1/1p5p/5P2/3P4/PP1NN1P1/R1B1KB1R w KQ - 0 24",["Ne4#"],["Try the knight on d2."]],
  ["r3r3/1pP2p1Q/4Pk2/2pb2p1/3P4/p3B2B/7P/2KR4 w - - 1 33",["Qxf7#"],["Try the queen on h7."]],
  ["6k1/1b1nn1P1/r7/1pPp1QpR/pP3p2/5Pq1/PB1NK1P1/1R3BN1 w - - 1 31",["Rh8#"],["Try the rook on h5."]],
  ["rn2k2r/5ppp/p7/5nB1/1p1Q3P/3P4/PP1KP3/3R1B1q w kq - 1 23",["Qd8#"],["Try the queen on d4."]],
  ["2k1rbn1/6pr/p1P1p3/5bPp/4p2P/1Q2BP2/PPP5/R2R3K w - - 2 25",["Qb7#"],["Try the queen on b3."]],
  ["8/8/3B4/1P3k1P/3Q2p1/1P3P2/P1K5/5BNR w - - 3 38",["Qe5#"],["Try the queen on d4."]],
  ["4r2r/5p1p/4pk2/p6P/P2q3p/6Q1/RP1B4/3K3b w - - 0 29",["Qg5#"],["Try the queen on g3."]],
  ["rn3bn1/3bp2Q/1p3k2/3p3P/p2P2p1/5Pq1/PPP2RP1/RNB3K1 w - - 1 20",["Qg6#"],["Try the queen on h7."]],
  ["2kr1b1r/1pnb1npp/1P6/3P1pP1/P1QN1p1P/1Np5/5B2/2KR1B1R w - - 5 29",["Qxc7#"],["Try the queen on c4."]],
  ["rn1qkb1r/1p2n3/2ppQp1p/p5p1/2PP3N/1P1B4/P5PP/RNB1K2R w KQkq - 1 13",["Bg6#"],["Try the bishop on d3."]],
  ["rn4k1/1pp2bpp/7P/p2PQ3/7P/3P1P2/P3N3/RNB1KB2 w Q - 1 22",["Qxg7#"],["Try the queen on e5."]],
  ["8/1p1Q4/1k1Nn1pp/p1p2b2/2P1p1q1/1P2B1P1/PR3P2/4KR2 w - - 9 35",["Qxb7#"],["Try the queen on d7."]],
  ["7N/5B2/5P2/1P6/k1N5/P4P1p/2R4P/1R4K1 w - - 0 53",["Rb4#"],["Try the rook on b1."]],
  ["2k5/1pr4p/3Q1p1B/1p3P2/2pP3r/P1P5/5K2/R3R3 w - - 1 39",["Re8#"],["Try the rook on e1."]],
  ["2b4k/6rr/1p4Q1/pBp2p1p/P1P4P/1PB2K1P/2N5/R5NR w - - 1 32",["Qe8#"],["Try the queen on g6."]],
  ["rn1r3k/p7/4pPQp/1p1p2p1/1p6/5PP1/P4B1P/RN2KBNR w KQ - 4 19",["Qg7#"],["Try the queen on g6."]],
  ["7k/Q7/1p6/8/3r1b1p/3B3P/3N2p1/2KR4 w - - 1 37",["Qh7#"],["Try the queen on a7."]],
  ["7B/4Q3/2k5/P2p4/7p/5NP1/1P2K2P/R4R2 w - - 1 37",["Nd4#"],["Try the knight on f3."]],
  ["3bk1r1/q3n1pp/2P5/1B6/N3N3/1P1n2p1/P5K1/R4R2 w - - 0 32",["Nd6#"],["Try the knight on e4."]],
  ["rn1q4/1p2b2p/3kbp2/1Q6/2p5/2pP1P2/PPP1N1PP/R1BQ1RK1 w - - 0 16",["Bf4#"],["Try the bishop on c1."]],
  ["rnbqkb1r/p3pn1p/2p5/3pNp1B/1p2P3/2NPB3/PPP2PPP/R3K2R w KQkq - 1 10",["Bxf7#"],["Try the bishop on h5."]],
  ["5b2/p4qp1/5pkr/Q4n1p/b1P1p2P/P3P3/2N2RPK/8 w - - 2 33",["Qxf5#"],["Try the queen on a5."]],
  ["rn2k2r/p2bbp1p/3p2p1/1p1P2B1/1P1P2P1/1P3P2/4Q2P/RN2K1NR w KQq - 1 19",["Qxe7#"],["Try the queen on e2."]],
  ["rn3bnr/pp1Pkpp1/4p3/7p/2P2PbP/8/P3P1P1/RNBQKBNR w KQ - 1 10",["d8=Q#"],["Try the pawn on d7."]],
  ["5Q2/2k5/p1pNP3/8/1p6/1P2QN2/4K3/5B2 w - - 1 42",["Qa7#"],["Try the queen on e3."]],
  ["8/6pr/3P2k1/P3Pp1p/5P1P/1Q1N3P/P3P3/2R1KB1R w K - 1 31",["Qe6#"],["Try the queen on b3."]],
  ["1n1k2r1/R6p/3N4/5bp1/1Bp1p2q/8/1PPQ1P1P/4KB1R w K - 4 27",["Ba5#"],["Try the bishop on b4."]],
  ["4k1n1/3n4/P1QP4/4bR2/5Np1/q1P3p1/3NK1P1/5B2 w - - 1 40",["Qc8#"],["Try the queen on c6."]],
  ["2b1k1n1/7p/p2p1P2/2p5/4q2p/1K6/3R3P/q7 b - - 1 39",["Qea4#"],["Try the queen on e4."]],
  ["2k4r/K3R2p/2q2p2/3p2P1/3n1r2/7P/8/8 b - - 1 46",["Nb5#"],["Try the knight on d4."]],
  ["5Rnr/3k3p/8/r3Pp2/2pP3P/7P/P1K5/4q1N1 b - - 0 28",["Rxa2#"],["Try the rook on a5."]],
  ["r1b3k1/3n3p/1p1r4/1Q6/6p1/3p4/1K6/3q4 b - - 1 47",["Qc2#"],["Try the queen on d1."]],
  ["r5k1/p6p/1p2np2/2pr4/1PK4p/5qp1/N7/R1B5 b - - 2 48",["Qd3#"],["Try the queen on f3."]],
  ["2kr1b1r/ppp4p/3q1n2/1b2p1p1/3P1pP1/PPP2P2/R3p2P/1NB2RK1 b - - 0 16",["exf1=Q#"],["Try the pawn on e2."]],
  ["2b1qrk1/3n1p2/1pB4p/PP1P1P2/2Rp3b/5p2/3K3P/1NB4R b - - 1 23",["Qe2#"],["Try the queen on e8."]],
  ["r4knr/1b6/3p4/1p3P1P/p2p1P1R/3N4/q1PBQ3/2K1R1N1 b - - 1 27",["Qa1#"],["Try the queen on a2."]],
  ["2b2rk1/2p1n3/p3pp2/P5p1/1qpbN3/3n1R1P/4K3/3N4 b - - 1 33",["Qe1#"],["Try the queen on b4."]],
  ["3k1br1/p4pp1/n1P2P2/3r3p/p2PNq2/P1P5/4b2P/6KB b - - 4 35",["Qf1#"],["Try the queen on f4."]],
  ["6k1/8/8/1P1n2Pp/p4b2/P3q2b/1B6/3K4 b - - 3 50",["Qd2#"],["Try the queen on e3."]],
  ["2r2nk1/p5pp/Pp6/8/2p5/1r6/3q4/7K b - - 20 48",["Rb1#"],["Try the rook on b3."]],
  ["3r1b2/pk6/3p2p1/1P4q1/n3n3/1p1B3K/7P/3R4 b - - 17 48",["Nf2#"],["Try the knight on e4."]],
  ["r1bqk2r/pp1pb2p/8/2p1nP2/1PP1P3/4nP1p/PB1NB2P/R3K2R b Kkq - 0 20",["Bh4#"],["Try the bishop on e7."]],
  ["2k1r2r/3bn3/5n1p/1P2p3/2P1Pbq1/P2q2N1/5K1R/8 b - - 1 39",["Qgxg3#"],["Try the queen on g4."]],
  ["r1bk2nr/p3b1pp/5n2/1B1p1PP1/2P3P1/4pK2/PPq5/RNN4R b - - 0 18",["Qf2#"],["Try the queen on c2."]],
  ["rn2k1nr/pp6/3q1p2/1Pb1p1p1/P2p4/3P3b/2P2P1P/RN1qB1K1 b kq - 1 16",["Qxe1#"],["Try the queen on d1."]],
  ["rn5r/p2k4/2p3P1/1bP1bR1p/pP5K/P2pq3/R7/8 b - - 15 46",["Qg3#"],["Try the queen on e3."]],
  ["3r4/p4k2/1pn1R3/4n1bN/8/2P3PP/2K5/q7 b - - 0 40",["Qa2#"],["Try the queen on a1."]],
  ["2kr1bnr/7p/5P2/p7/P2P3P/1P1q1pP1/5P2/2K5 b - - 0 33",["Ba3#"],["Try the bishop on f8."]],
  ["rnb2rk1/pp1p2p1/6n1/1BPp3p/Q1P1p2P/3p1NP1/P4K2/7q b - - 0 21",["Rxf3#"],["Try the rook on f8."]],
  ["r2qkbnr/pppb3p/4p1p1/2PpPP2/3n1P2/8/PP1B3P/RN1QKBNR b KQkq - 0 9",["Qh4#"],["Try the queen on d8."]],
  ["6k1/2pb1p2/3b2p1/7p/q3r2P/3Kp1P1/P7/1N2R3 b - - 5 40",["Qc4#"],["Try the queen on a4."]],
  ["r1b2b2/p3k3/2q2nP1/2P1p1r1/1BN1R3/3pP3/P6P/2R4K b - - 8 31",["Qxe4#"],["Try the queen on c6."]],
  ["8/7k/7P/1pp1rp1P/3b4/K7/3r4/8 b - - 4 44",["Re3#"],["Try the rook on e5."]],
  ["r1br1bk1/1p3p2/1PB4p/p1P3p1/P3Qpn1/2P4q/3B1P2/RN3RK1 b - - 2 22",["Qh2#"],["Try the queen on h3."]],
  ["2bn1rk1/1p3p2/6pP/1rpBP2p/2K4P/q7/3B3R/8 b - - 4 33",["Qb3#"],["Try the queen on a3."]],
  ["rn5r/2p1q1k1/8/pP1p3p/Rb1P4/1P1K3N/7P/1N1R4 b - - 3 25",["Qe4#"],["Try the queen on e7."]],
  ["r1b3k1/8/1P2p3/pP1p4/R7/K1b5/4q3/8 b - - 2 49",["Qb2#"],["Try the queen on e2."]],
  ["3b1nk1/1p3rpp/3Q1P2/3p3P/PP1B4/q2P1P2/P1KR4/4rBNR b - - 2 31",["Rc1#"],["Try the rook on e1."]],
  ["5b2/3b4/rp1P1kr1/p3p1pp/P1p1q3/1PB4p/8/3R2KR b - - 1 35",["Qg2#"],["Try the queen on e4."]],
  ["Qn1kr3/3b3p/6pn/1p3p2/5P1N/2N3P1/p4q2/R2K1B2 b - - 0 28",["Re1#"],["Try the rook on e8."]],
  ["r3kb1r/p2b4/2Q1p3/p2p2Bn/3NP2N/8/P1P3PP/R4RK1 w q - 2 24",["Qxa8+","Bc8","Qxc8#"],["Try the queen on c6.","Try the queen on a8."]],
  ["r2qk3/p1p1br2/b1P2p2/P7/2ppQP2/6R1/1P2NKP1/RNB2B2 w q - 3 26",["Rg8+","Rf8","Qg6#"],["Try the rook on g3.","Try the queen on e4."]],
  ["5Q2/2qr2Pp/p3k3/2p2p2/1nP2p2/1P2n3/P2NB1P1/R1K4R w - - 6 32",["Rh6+","Ke5","Qf6#"],["Try the rook on h1.","Try the queen on f8."]],
  ["r4k2/pp6/2n1Q3/5N1p/4P2P/8/P1PB1P2/b5K1 w - - 1 38",["Bh6+","Bg7","Bxg7#"],["Try the bishop on d2.","Try the bishop on h6."]],
  ["1nbb1k2/3p4/rp1P1n2/p1p3Q1/P1P5/3B1N1r/1P1N1PRP/R1B1K3 w Q - 1 24",["Qg7+","Ke8","Bg6#"],["Try the queen on g5.","Try the bishop on d3."]],
  ["5b1r/pp1Pn1p1/6k1/4Q1N1/1q2N2p/6PP/PPr2P2/R1B2RK1 w - - 4 19",["Qe6+","Kh5","g4#"],["Try the queen on e5.","Try the pawn on g3."]],
  ["8/p1n1k3/4P3/P1r5/8/p1BQ2RP/3N2K1/3b4 w - - 0 48",["Qd7+","Kf8","Qf7#"],["Try the queen on d3.","Try the queen on d7."]],
  ["rnr3k1/pbb2p1p/2p2p2/1p1np1B1/7P/3P1NQ1/PPP3P1/R4K1R w - - 0 22",["Bh6+","Kh8","Qg7#"],["Try the bishop on g5.","Try the queen on g3."]],
  ["r5kr/3b3p/4pQ1n/2bpPp1B/ppPp1P2/1P1n1N1P/P2N4/1RB2K1R w - - 2 25",["Rg1+","Ng4","Qf7#"],["Try the rook on h1.","Try the queen on f6."]],
  ["rn3b2/p7/3P1k2/6r1/1pB1KNp1/1Pp5/P7/R2QR3 w - - 3 31",["Qd4+","Re5+","Qxe5#"],["Try the queen on d1.","Try the queen on d4."]],
  ["7k/2r3pp/4P3/2p5/3p2bP/1Q6/8/2K2B2 w - - 1 44",["Qb8+","Rc8","Qxc8#"],["Try the queen on b3.","Try the queen on b8."]],
  ["r2q3r/p3p1k1/1p3n1b/1BP2Q2/5N2/PP1p4/2PB1PP1/RN3RK1 w - - 0 18",["Qg6+","Kf8","Ne6#"],["Try the queen on f5.","Try the knight on f4."]],
  ["rn2k3/p3n3/2pRb2r/5pp1/2pQ2p1/PPB1P3/4N2P/2K2B1R w q - 4 23",["Rd8+","Kf7","Qg7#"],["Try the rook on d6.","Try the queen on d4."]],
  ["r1bqkb1r/p1ppp1p1/n6p/1p2P2n/2P5/P2P1Q2/1P5P/RNB1KBNR w KQkq - 1 9",["Qxh5+","g6","Qxg6#"],["Try the queen on f3.","Try the queen on h5."]],
  ["rnbqkb1r/p3p1p1/5p1n/1p1pN3/3P1Pp1/3BP3/PPP4P/RNB1K2R w KQkq - 0 10",["Bg6+","Nf7","Bxf7#"],["Try the bishop on d3.","Try the bishop on g6."]],
  ["7r/k2N4/1p6/P4Pp1/P2Q4/3Br1p1/7P/R4KNR w - - 0 39",["Qxb6+","Ka8","Qa6#"],["Try the queen on d4.","Try the queen on b6."]],
  ["r3kb1r/pp2p2p/8/1Np1N2p/3P3P/6nR/1Pb5/3q1BK1 b kq - 1 24",["Qxf1+","Kh2","Qf2#"],["Try the queen on d1.","Try the queen on f1."]],
  ["5rk1/4R1p1/P5p1/2P2p2/8/2p4P/3b1q2/7K b - - 2 50",["Qf1+","Kh2","Bf4#"],["Try the queen on f2.","Try the bishop on d2."]],
  ["2k4r/r7/pP6/3qn3/P1p2Rp1/2b3K1/7P/8 b - - 4 37",["Be1+","Rf2","Qf3#"],["Try the bishop on c3.","Try the queen on d5."]],
  ["1n1r2k1/6P1/4p3/p3P2p/bbp1B2P/8/1P6/1K6 b - - 0 32",["Rd1+","Ka2","Bb3#"],["Try the rook on d8.","Try the bishop on a4."]],
  ["r2k3r/2p3pp/p1nbP3/7B/4R3/3P4/P4KP1/q4N1q b - - 1 24",["Qhxf1+","Ke3","Qac1#"],["Try the queen on h1.","Try the queen on a1."]],
  ["1k1r4/pp4p1/7r/1B2n2P/1P1p1qpb/3P4/2R1K3/2B5 b - - 1 29",["Qf2+","Kd1","Qe1#"],["Try the queen on f4.","Try the queen on f2."]],
  ["rn2kb1r/p3nppp/2p5/8/4qPP1/3b4/P3N2P/RNB2K1R b kq - 0 18",["Qxe2+","Kg1","Qf1#"],["Try the queen on e4.","Try the queen on e2."]],
  ["r3k2r/p2b3p/3q4/2p5/P3n1pP/6n1/8/R1K2BN1 b kq - 0 31",["Qd2+","Kb1","Nc3#"],["Try the queen on d6.","Try the knight on e4."]],
  ["r1b1kbnr/1pK3pp/8/pNpP1p1P/P1B5/4q1P1/1P6/2n5 b kq - 5 25",["Qe7+","Kb6","Ra6#"],["Try the queen on e3.","Try the rook on a8."]],
  ["3q2r1/1P2k3/2Q1p2b/pN1p1p1p/P2PPP1P/1PK4N/6q1/R1B5 b - - 1 27",["Rg3+","Be3","Rxe3#"],["Try the rook on g8.","Try the rook on g3."]],
  ["2k2b1r/p6p/1pbr2pP/5pP1/4pP2/1N2Kn2/3p4/8 b - - 1 46",["d1=N+","Ke2","Bb5#"],["Try the pawn on d2.","Try the bishop on c6."]],
  ["B1b2b2/p2k1P1p/P4n2/6p1/3p1qpP/8/P4P2/4K1R1 b - - 4 26",["Qc1+","Ke2","Bxa6#"],["Try the queen on f4.","Try the bishop on c8."]],
  ["rnbk1bnr/1p2p1pp/8/p7/B1QP1p2/4P3/PP3q1P/RNBK4 b - - 0 15",["Bg4+","Qe2","Qxe2#"],["Try the bishop on c8.","Try the queen on f2."]],
  ["rn2k2r/ppp2p1p/5Q2/1b2pP2/3qp1PN/1P6/P1PN4/b1B1K2R b Kkq - 0 18",["Qe3+","Kd1","Qe2#"],["Try the queen on d4.","Try the queen on e3."]],
  ["2kr2nr/p3b1pp/1p2q3/1QP1np1P/6b1/2PB4/PB1P2P1/RN2K1NR b KQ - 0 15",["Nxd3+","Kf1","Qe1#"],["Try the knight on e5.","Try the queen on e6."]],
  ["rn2kN1Q/8/p1b5/6qp/P7/1p6/4BR1P/RN3K2 b q - 1 27",["Qc1+","Bd1","Qxd1#"],["Try the queen on g5.","Try the queen on c1."]]
].map(([fen,line,hints])=>({fen,line,hints}));

// All tables share the visitor's deck. A new round never starts with the
// position that just ended the previous one.
export function createPuzzlePicker(deck,last){
  let remaining=Array.isArray(deck)&&deck.every(i=>Number.isInteger(i)&&exercises[i]&&i!==last)
    &&new Set(deck).size===deck.length?deck.slice():[];
  function pick(){
    if(!remaining.length){
      remaining=exercises.map((_,i)=>i);
      for(let i=remaining.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [remaining[i],remaining[j]]=[remaining[j],remaining[i]];
      }
      if(remaining.at(-1)===last){
        const j=Math.floor(Math.random()*(remaining.length-1));
        [remaining[j],remaining[remaining.length-1]]=[last,remaining[j]];
      }
    }
    last=remaining.pop();
    return last;
  }
  pick.remaining=()=>remaining.slice();
  return pick;
}

// This is a personal practice score. It never changes the live table rating.
// Save the deck along with the run so reloading cannot skip a tough position.
export function createPractice(){
  const key='filmroom.chess.practice.v1';
  let saved;
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
  let current=exercises.findIndex(p=>p.fen===saved?.fen);
  const pick=createPuzzlePicker(current>=0?saved.deck:null,current);
  let result=['solved','miss'].includes(saved?.result)?saved.result:'fresh';
  let streak=count(saved?.streak),best=Math.max(streak,count(saved?.best));
  function save(){
    try{localStorage.setItem(key,JSON.stringify({streak,best,fen:exercises[current].fen,result,deck:pick.remaining()}))}catch{}
  }
  return {
    get streak(){return streak},
    get best(){return best},
    start(action){
      if(action==='next'||current<0||result==='solved'&&action!=='retry'){
        if(action==='next'&&result==='fresh')streak=0;
        current=pick();result='fresh';save();
      }
      return current;
    },
    miss(){
      if(result!=='fresh')return;
      streak=0;result='miss';save();
    },
    win(){
      if(result==='fresh')best=Math.max(best,++streak);
      result='solved';save();
    }
  };
}
