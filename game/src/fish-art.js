// Ember Cove — drawing the fish themselves.
// One parametric body, dressed per species: pattern, fins, whiskers, glow.
// `len` is nose-to-tail in pixels, `dir` is +1 (facing right) or -1,
// `wiggle` bends the tail for swimming, `flat` renders a silhouette.

function bodyPath(ctx, len, h) {
  // A plump teardrop: round shoulder, tapering tail stock.
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.34, -h * 0.52, len * 0.02, -h * 0.58, -len * 0.26, -h * 0.3);
  ctx.bezierCurveTo(-len * 0.4, -h * 0.16, -len * 0.44, -h * 0.05, -len * 0.44, 0);
  ctx.bezierCurveTo(-len * 0.44, h * 0.05, -len * 0.4, h * 0.16, -len * 0.26, h * 0.3);
  ctx.bezierCurveTo(len * 0.02, h * 0.58, len * 0.34, h * 0.52, len * 0.5, 0);
  ctx.closePath();
}

function drawPattern(ctx, sp, len, h) {
  ctx.save();
  bodyPath(ctx, len, h);
  ctx.clip();
  if (sp.pattern === 'bars') {
    ctx.fillStyle = 'rgba(90,40,10,0.55)';
    for (let i = 0; i < 4; i++) {
      const x = len * (0.22 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.045, h * 0.62, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'stripes') {
    ctx.strokeStyle = 'rgba(10,60,44,0.6)';
    ctx.lineWidth = Math.max(2, len * 0.035);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.34, -h * (0.05 + i * 0.16));
      ctx.quadraticCurveTo(0, -h * (0.22 + i * 0.16), len * 0.42, -h * (0.02 + i * 0.13));
      ctx.stroke();
    }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = 'rgba(30,40,60,0.5)';
    const spots = [[0.3, -0.2], [0.12, -0.32], [-0.08, -0.18], [0.2, 0.02], [-0.2, -0.3], [0.02, 0.14], [-0.28, -0.05]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(len * sx, h * sy, len * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(70,50,24,0.45)';
    ctx.lineWidth = Math.max(1.4, len * 0.018);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6; i++) {
        const x = len * (0.3 - i * 0.13) + (row % 2) * len * 0.06;
        const y = h * (-0.28 + row * 0.26);
        ctx.beginPath();
        ctx.arc(x, y, len * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = '#d96a2b';
    const blobs = [[0.26, -0.24, 0.16], [-0.12, 0.1, 0.2], [-0.3, -0.26, 0.12], [0.08, -0.38, 0.1]];
    for (const [sx, sy, sr] of blobs) {
      ctx.beginPath();
      ctx.ellipse(len * sx, h * sy, len * sr * 0.62, h * sr * 0.9, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    // A dotted lantern line along the flank.
    for (let i = 0; i < 7; i++) {
      const x = len * (0.36 - i * 0.12);
      const g = ctx.createRadialGradient(x, h * 0.08, 0, x, h * 0.08, len * 0.07);
      g.addColorStop(0, 'rgba(255,233,168,0.95)');
      g.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, h * 0.08, len * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBoot(ctx, len) {
  const h = len * 0.62;
  ctx.fillStyle = '#6e5136';
  ctx.strokeStyle = '#3c2b19';
  ctx.lineWidth = Math.max(2, len * 0.03);
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.55);
  ctx.lineTo(len * 0.08, -h * 0.55);
  ctx.lineTo(len * 0.1, h * 0.12);
  ctx.quadraticCurveTo(len * 0.42, h * 0.22, len * 0.46, h * 0.42);
  ctx.lineTo(len * 0.46, h * 0.55);
  ctx.lineTo(-len * 0.2, h * 0.55);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3c2b19';
  ctx.fillRect(-len * 0.2, h * 0.42, len * 0.66, h * 0.13);
  ctx.strokeStyle = '#d9c096';
  ctx.lineWidth = Math.max(1.6, len * 0.022);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-len * 0.1, -h * (0.4 - i * 0.16));
    ctx.lineTo(len * 0.02, -h * (0.3 - i * 0.16));
    ctx.stroke();
  }
}

export function drawFish(ctx, sp, x, y, len, dir = 1, wiggle = 0, flat = null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(wiggle * 3) * 0.055);

  if (sp.pattern === 'boot' && !flat) {
    ctx.rotate(-0.35 + wiggle * 0.1);
    drawBoot(ctx, len);
    ctx.restore();
    return;
  }

  const h = len * sp.shape * (sp.wide ? 1.25 : 1);
  const tailSwing = Math.sin(wiggle * 6) * len * 0.07;
  const bodyCol = flat || sp.body;
  const finCol = flat || sp.fin;

  // Tail fin, forked, swinging with the swim cycle.
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-len * 0.4, 0);
  ctx.quadraticCurveTo(-len * 0.58, -h * 0.42 + tailSwing, -len * 0.66, -h * 0.55 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.56, tailSwing * 0.6, -len * 0.66, h * 0.55 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.58, h * 0.42 + tailSwing, -len * 0.4, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -h * 0.44);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.86, -len * 0.28, -h * 0.34);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.4, len * 0.16, -h * 0.44);
  ctx.fill();

  // Body with a lit back and pale belly.
  if (flat) {
    ctx.fillStyle = flat;
    bodyPath(ctx, len, h);
    ctx.fill();
  } else {
    const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
    grad.addColorStop(0, sp.body);
    grad.addColorStop(0.62, sp.body);
    grad.addColorStop(1, sp.belly);
    ctx.fillStyle = grad;
    bodyPath(ctx, len, h);
    ctx.fill();
    drawPattern(ctx, sp, len, h);
    ctx.strokeStyle = 'rgba(18,42,54,0.5)';
    ctx.lineWidth = Math.max(1.6, len * 0.02);
    bodyPath(ctx, len, h);
    ctx.stroke();
  }

  // Pectoral fin, rowing.
  ctx.fillStyle = finCol;
  ctx.save();
  ctx.translate(len * 0.14, h * 0.22);
  ctx.rotate(0.7 + Math.sin(wiggle * 6 + 1) * 0.35);
  ctx.beginPath();
  ctx.ellipse(len * 0.09, 0, len * 0.11, h * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!flat) {
    // Gill curve and eye.
    ctx.strokeStyle = 'rgba(18,42,54,0.45)';
    ctx.lineWidth = Math.max(1.6, len * 0.02);
    ctx.beginPath();
    ctx.arc(len * 0.22, 0, h * 0.4, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10222c';
    ctx.beginPath();
    ctx.arc(len * 0.36, -h * 0.14, Math.max(2.2, len * 0.038), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(len * 0.375, -h * 0.19, Math.max(1, len * 0.014), 0, Math.PI * 2);
    ctx.fill();
    // Mouth.
    ctx.strokeStyle = 'rgba(18,42,54,0.6)';
    ctx.beginPath();
    ctx.arc(len * 0.47, h * 0.05, len * 0.045, 0.4, 2.2);
    ctx.stroke();
    if (sp.whiskers) {
      ctx.strokeStyle = 'rgba(240,240,230,0.85)';
      ctx.lineWidth = Math.max(1.4, len * 0.016);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, h * 0.1);
        ctx.quadraticCurveTo(len * 0.62, h * (0.1 + 0.16 * s), len * 0.72, h * (0.05 + 0.3 * s));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
