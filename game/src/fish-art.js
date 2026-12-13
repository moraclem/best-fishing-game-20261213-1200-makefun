// Species-distinct fish painting: silhouette by shape class, markings by
// pattern, palette from the species row. A tuna, a puffer and an eel must read
// as different animals at screenshot size, named or not. Drawn facing left
// (toward the pier) with the tail beating by `swim` phase.

const SHAPE_PROFILES = {
  long: { length: 1.0, height: 0.30, nose: 0.5, tail: 0.34 },
  round: { length: 0.82, height: 0.46, nose: 0.42, tail: 0.3 },
  deep: { length: 0.84, height: 0.5, nose: 0.4, tail: 0.28 },
  flat: { length: 0.95, height: 0.2, nose: 0.55, tail: 0.22 },
  eel: { length: 1.25, height: 0.17, nose: 0.5, tail: 0.16 },
  spike: { length: 0.7, height: 0.55, nose: 0.38, tail: 0.3 },
};

/** Pixel length of a fish from its weight, so trophies look like trophies. */
export function fishPixelLength(species, kg) {
  const frac = Math.min(1, kg / species.kg[1]);
  return 64 + frac * 150 + Math.min(40, species.kg[1] * 1.6);
}

function bodyPath(ctx, len, h, profile, bend) {
  const noseX = -len / 2;
  const tailX = len / 2;
  ctx.beginPath();
  ctx.moveTo(noseX, bend * 0.2);
  ctx.bezierCurveTo(noseX + len * 0.25, -h * 0.62 + bend, tailX - len * 0.3, -h * 0.5 + bend * 1.6, tailX, bend * 2.2);
  ctx.bezierCurveTo(tailX - len * 0.3, h * 0.52 + bend * 1.6, noseX + len * 0.25, h * 0.6 + bend, noseX, bend * 0.2);
  ctx.closePath();
}

function drawPattern(ctx, species, len, h, bend) {
  ctx.save();
  bodyPath(ctx, len, h, SHAPE_PROFILES[species.shape], bend);
  ctx.clip();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = species.fin;
  if (species.pattern === 'stripes') {
    for (let i = 0; i < 6; i++) {
      const x = -len * 0.32 + i * len * 0.13;
      ctx.beginPath();
      ctx.ellipse(x, bend, len * 0.028, h * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'bands') {
    for (let i = 0; i < 3; i++) {
      const x = -len * 0.22 + i * len * 0.24;
      ctx.fillRect(x, -h, len * 0.09, h * 2);
    }
  } else if (species.pattern === 'spots' || species.pattern === 'speckle') {
    const n = species.pattern === 'spots' ? 14 : 30;
    for (let i = 0; i < n; i++) {
      // Deterministic pseudo-scatter from the index, no rng needed.
      const fx = ((i * 37) % 100) / 100 - 0.5;
      const fy = ((i * 53) % 100) / 100 - 0.5;
      const r = species.pattern === 'spots' ? h * 0.09 : h * 0.045;
      ctx.beginPath();
      ctx.arc(fx * len * 0.85, fy * h * 1.1 + bend, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#aef2ff';
    for (let i = 0; i < 7; i++) {
      const x = -len * 0.36 + i * len * 0.12;
      ctx.beginPath();
      ctx.arc(x, h * 0.22 + bend, h * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Paint one fish centered at (x, y), rotated by `angle`, tail beating with
 * `swim` (radians). `silhouette` paints a flat dark shape for the spot panel.
 */
export function drawFish(ctx, species, x, y, pixelLength, angle, swim, silhouette = false) {
  const profile = SHAPE_PROFILES[species.shape] || SHAPE_PROFILES.round;
  const len = pixelLength * profile.length;
  const h = pixelLength * profile.height;
  const bend = Math.sin(swim) * h * 0.09;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const body = silhouette ? '#10222e' : species.body;
  const belly = silhouette ? '#10222e' : species.belly;
  const fin = silhouette ? '#10222e' : species.fin;

  // Tail fin, forked, beating against the body bend.
  ctx.fillStyle = fin;
  ctx.beginPath();
  const tailX = len / 2;
  const tailSpread = h * (0.34 + profile.tail * 0.7);
  ctx.moveTo(tailX - 2, bend * 2.2);
  ctx.lineTo(tailX + len * profile.tail * 0.55, bend * 2.2 - tailSpread);
  ctx.lineTo(tailX + len * profile.tail * 0.38, bend * 2.2);
  ctx.lineTo(tailX + len * profile.tail * 0.55, bend * 2.2 + tailSpread);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin (spiky for lionfish / seahorse shapes).
  ctx.beginPath();
  if (species.shape === 'spike' || species.spikes) {
    for (let i = 0; i < 7; i++) {
      const fx = -len * 0.3 + i * len * 0.1;
      ctx.moveTo(fx, -h * 0.42 + bend);
      ctx.lineTo(fx + len * 0.035, -h * 0.95 + bend);
      ctx.lineTo(fx + len * 0.07, -h * 0.42 + bend);
    }
  } else {
    ctx.moveTo(-len * 0.18, -h * 0.48 + bend);
    ctx.quadraticCurveTo(len * 0.05, -h * 0.95 + bend * 1.4, len * 0.3, -h * 0.42 + bend * 1.8);
    ctx.quadraticCurveTo(len * 0.05, -h * 0.55 + bend, -len * 0.18, -h * 0.48 + bend);
  }
  ctx.fill();

  // Body with a belly gradient.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  bodyPath(ctx, len, h, profile, bend);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!silhouette) drawPattern(ctx, species, len, h, bend);

  // Shell dome for the old turtle; bill for the swordfish; whiskers for the catfish.
  if (species.shell) {
    ctx.fillStyle = silhouette ? body : '#3c6642';
    ctx.beginPath();
    ctx.ellipse(len * 0.02, -h * 0.18 + bend, len * 0.34, h * 0.52, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = silhouette ? body : '#2c4e32';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * len * 0.13, -h * 0.66 + bend);
      ctx.lineTo(i * len * 0.16, -h * 0.16 + bend);
      ctx.stroke();
    }
  }
  if (species.bill) {
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-len / 2, bend * 0.2 - 2);
    ctx.lineTo(-len / 2 - len * 0.42, bend * 0.2 - h * 0.06);
    ctx.lineTo(-len / 2, bend * 0.2 + 3);
    ctx.closePath();
    ctx.fill();
  }
  if (species.whiskers) {
    ctx.strokeStyle = fin;
    ctx.lineWidth = 2.5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-len / 2 + 4, bend * 0.2 + s * 3);
      ctx.quadraticCurveTo(-len / 2 - len * 0.16, bend * 0.2 + s * h * 0.3, -len / 2 - len * 0.3, bend * 0.2 + s * h * 0.42);
      ctx.stroke();
    }
  }
  if (species.spikes) {
    ctx.strokeStyle = fin;
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rx = Math.cos(a) * len * 0.46;
      const ry = Math.sin(a) * h * 0.52 + bend;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + Math.cos(a) * h * 0.22, ry + Math.sin(a) * h * 0.22);
      ctx.stroke();
    }
  }

  // Pectoral fin + gill curve + eye.
  ctx.fillStyle = fin;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(-len * 0.14, h * 0.3 + bend, len * 0.11, h * 0.16, 0.7 + Math.sin(swim) * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (!silhouette) {
    ctx.strokeStyle = 'rgba(10,24,32,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-len * 0.28, bend * 0.6, h * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-len * 0.38, -h * 0.14 + bend * 0.4, Math.min(9, Math.max(3, h * 0.09)), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c1a24';
    ctx.beginPath();
    ctx.arc(-len * 0.39, -h * 0.14 + bend * 0.4, Math.max(1.8, h * 0.06), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
