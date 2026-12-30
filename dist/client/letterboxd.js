// Idle artwork for the TV's 1280 × 584 texture. The TV mesh is the link.
export function drawProfile(ctx) {
  const cream = '#fff3d9', bronze = '#e6ba80';
  const face = 'Georgia, "Times New Roman", serif';
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowColor = 'transparent';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // A soft pool of projector light behind the lettering.
  ctx.save();
  ctx.scale(1, .62);
  const light = ctx.createRadialGradient(640, 366, 10, 640, 366, 794);
  light.addColorStop(0, '#204042');
  light.addColorStop(.55, '#142b2f');
  light.addColorStop(1, '#090f14');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 1280, 944);
  ctx.restore();

  // Paired brass rules, with the inner ends cut like a cinema ticket.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(640, 104);
    ctx.scale(side, 1);
    const brass = ctx.createLinearGradient(136, 0, 560, 0);
    brass.addColorStop(0, '#e8c28b');
    brass.addColorStop(1, '#9a703600');
    ctx.fillStyle = brass;
    ctx.fillRect(170, -2, 390, 4);
    ctx.beginPath();
    ctx.moveTo(139, 0);
    ctx.lineTo(153, -7);
    ctx.lineTo(167, 0);
    ctx.lineTo(153, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // The intersections of the three Letterboxd discs are white.
  function disc(x, color) {
    ctx.beginPath();
    ctx.arc(x, 104, 43, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  disc(564, '#ff8000');
  disc(716, '#40bcf4');
  disc(640, '#00e054');
  ctx.save();
  ctx.clip();
  disc(564, '#ffffff');
  disc(716, '#ffffff');
  ctx.restore();

  ctx.fillStyle = cream;
  ctx.font = '119px ' + face;
  ctx.fillText('Follow DonLogan', 640, 275, 1110);
  ctx.font = '101px ' + face;
  const line = 'on Letterboxd';
  const span = Math.min(960, ctx.measureText(line).width);
  ctx.fillText(line, 606, 395, span);

  // Keep the arrow attached to the word even on a fallback serif face.
  ctx.save();
  ctx.translate(606 + span / 2 + 27, 330);
  ctx.strokeStyle = bronze;
  ctx.lineWidth = 7;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.lineTo(40, 0);
  ctx.moveTo(6, 0);
  ctx.lineTo(40, 0);
  ctx.lineTo(40, 34);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = bronze;
  ctx.font = 'italic 48px ' + face;
  ctx.fillText('Pick a film from the shelf', 640, 513, 1100);
  ctx.restore();
}
