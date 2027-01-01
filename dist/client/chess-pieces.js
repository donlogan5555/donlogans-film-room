// Original two-tone Staunton marks, drawn on a 48-unit grid.
const crowns={
  p:'<path d="M15 36q5-4 6-12a8 8 0 1 1 6 0q1 8 6 12Z"/>',
  r:'<path d="M12 36l5-5V19l-5-4V6h6v5h4V6h4v5h4V6h6v9l-5 4v12l5 5Z"/><path d="M17 19h14M17 30h14" class="etch"/>',
  b:'<circle cx="24" cy="6" r="3"/><path d="M12 36l8-8C4 20 21 11 24 7c3 4 20 13 4 21l8 8Z"/><path class="etch" d="M30 13l-7 8m-5 6h12"/>',
  n:'<path d="M12 36c1-7 11-9 11-17l-10 9-6-5 7-12 5-1-1-7 8 5q12 3 13 28Z"/><path class="etch" d="M26 12q8 6 7 19M17 16l2-1M11 23l2-1"/>',
  k:'<path d="M22 3h4v4h4v4h-4v5q17-7 12 8l-6 9 4 4H12l4-4-6-9Q5 9 22 16v-5h-4V7h4Z"/><path class="etch" d="M24 18v8m-9 5q9-3 18 0"/>',
  q:'<path d="M14 36l2-6-9-17 11 8-2-13 8 12 8-12-2 13 11-8-9 17 2 6Z"/><path class="etch" d="M16 30q8-3 16 0"/>'+[[7,13],[16,8],[32,8],[41,13]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.5"/>').join('')
};
export const pieces={p:'pawn',r:'rook',b:'bishop',n:'knight',k:'king',q:'queen'};
export function icon(type,color){
  return '<svg class="man '+color+'" viewBox="0 0 48 48" aria-hidden="true">'+crowns[type]+
    '<path d="M13 35h22l4 5v3H9v-3Z"/><path class="etch" d="M14 39h20"/></svg>';
}
