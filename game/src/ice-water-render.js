// ice-water-render.js — one job: paint the lake in cross-section.
// Aurora sky and snow shore up top, a clear ice shelf, then blue water below
// where every fish is drawn from its species' shape and colours. No images:
// gradients, paths and a seeded scatter of pines, cracks and bubbles.

export const VIEW = {
  W: 1280, H: 800,
  HUD_H: 104,          // two chip rows live above the sky
  ICE_Y: 254,          // snow surface the angler sits on
  ICE_BOT: 296,        // underside of the ice shelf
  WATER_TOP: 296,
  FLOOR_Y: 768,        // lake bed line
  HOLE_X: 612,         // the working hole
  TIPUP_X: 1036,       // spare hole with a tip-up flag
};

export function depthToY(frac) {
  return VIEW.WATER_TOP + 34 + frac * (VIEW.FLOOR_Y - VIEW.WATER_TOP - 70);
}
export function yToDepthFrac(y) {
  return (y - VIEW.WATER_TOP - 34) / (VIEW.FLOOR_Y - VIEW.WATER_TOP - 70);
}

// Deterministic scatter so the shore looks the same every visit.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Performance: static scatter (stars, ice bubbles, water motes) is generated
// once and reused every frame instead of re-rolling thousands of values.
const SCATTER = (() => {
  const stars = [];
  const srnd = seeded(4242);
  for (let i = 0; i < 130; i++) stars.push([srnd() * VIEW.W, VIEW.HUD_H + srnd() * 120]);
  const bubbles = [];
  const brnd = seeded(1911);
  for (let i = 0; i < 26; i++) { brnd(); brnd(); for (let seg = 0; seg < 4; seg++) { brnd(); brnd(); } }
  for (let i = 0; i < 90; i++) bubbles.push([brnd() * VIEW.W, VIEW.ICE_Y + 4 + brnd() * (VIEW.ICE_BOT - VIEW.ICE_Y - 8), 1 + brnd() * 2.2]);
  const motes = [];
  const mrnd = seeded(31337);
  for (let i = 0; i < 70; i++) motes.push([mrnd(), mrnd(), mrnd(), mrnd()]);
  return { stars, bubbles, motes };
})();

const PALETTES = {
  dawn:   { skyTop: '#1d3a5f', skyMid: '#5d7fa6', skyLow: '#f2b183', sun: '#ffd9a0', sunY: 198,
            waterTop: '#2e6d96', waterMid: '#17557f', waterDeep: '#0a3557', ice: '#cfe8f4', snow: '#eef6fb',
            aurora: 0.55, stars: 0.25, ray: 'rgba(255,214,160,0.10)' },
  midday: { skyTop: '#7db8dd', skyMid: '#b7dcf2', skyLow: '#eaf6fc', sun: '#fff3c4', sunY: 140,
            waterTop: '#3d8ab5', waterMid: '#1f6b99', waterDeep: '#0e4266', ice: '#dff2fa', snow: '#ffffff',
            aurora: 0, stars: 0, ray: 'rgba(220,245,255,0.13)' },
  dusk:   { skyTop: '#2c2a55', skyMid: '#7a4a72', skyLow: '#f08a4b', sun: '#ffb37a', sunY: 238,
            waterTop: '#2a5d84', waterMid: '#17486e', waterDeep: '#082c4a', ice: '#c4dcee', snow: '#e8eef7',
            aurora: 0.22, stars: 0.4, ray: 'rgba(255,170,110,0.09)' },
  night:  { skyTop: '#050d24', skyMid: '#0d2148', skyLow: '#1d3a63', sun: '#e8f1ff', sunY: 150,
            waterTop: '#1d4e73', waterMid: '#123d63', waterDeep: '#06233f', ice: '#b9d6ea', snow: '#dbe9f5',
            aurora: 1, stars: 1, ray: 'rgba(140,255,205,0.07)' },
};

export function paletteFor(skyId) { return PALETTES[skyId] || PALETTES.dawn; }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { rr as roundRectPath };

function drawSky(ctx, pal, t) {
  const g = ctx.createLinearGradient(0, VIEW.HUD_H, 0, VIEW.ICE_Y);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.55, pal.skyMid);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.HUD_H, VIEW.W, VIEW.ICE_Y - VIEW.HUD_H);

  if (pal.stars > 0) {
    ctx.fillStyle = '#ffffff';
    SCATTER.stars.forEach(([x, y], i) => {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i * 1.7));
      ctx.globalAlpha = pal.stars * tw * 0.9;
      ctx.fillRect(x, y, 2, 2);
    });
    ctx.globalAlpha = 1;
  }

  if (pal.aurora > 0) {
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      const baseY = VIEW.HUD_H + 26 + band * 22;
      for (let x = 0; x <= VIEW.W; x += 32) {
        const y = baseY + Math.sin(x * 0.004 + t * 0.35 + band * 1.9) * 16
          + Math.sin(x * 0.011 - t * 0.22) * 7;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let x = VIEW.W; x >= 0; x -= 32) {
        const y = baseY + 44 + band * 10 + Math.sin(x * 0.004 + t * 0.35 + band * 1.9) * 16;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      const ag = ctx.createLinearGradient(0, baseY - 10, 0, baseY + 70);
      const hue = band === 1 ? '120,255,190' : '80,230,200';
      ag.addColorStop(0, `rgba(${hue},${0.30 * pal.aurora})`);
      ag.addColorStop(1, `rgba(${hue},0)`);
      ctx.fillStyle = ag;
      ctx.fill();
    }
  }

  // Sun (or moon at night) low over the far shore.
  const sunX = 1095;
  const glow = ctx.createRadialGradient(sunX, pal.sunY, 4, sunX, pal.sunY, 120);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,220,170,0.35)');
  glow.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 130, pal.sunY - 130, 260, 260);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, pal.sunY, pal.aurora >= 1 ? 17 : 24, 0, Math.PI * 2);
  ctx.fill();
}

function drawShore(ctx, pal) {
  // Far mountain ridge, snow-capped, behind the pine line.
  ctx.fillStyle = 'rgba(70,100,140,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.ICE_Y);
  const peaks = [[0, 218], [150, 168], [300, 205], [470, 152], [640, 198], [820, 160], [990, 202], [1140, 170], [1280, 210]];
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.lineTo(VIEW.W, VIEW.ICE_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(240,248,255,0.85)';
  for (const [x, y] of peaks.slice(1, -1)) {
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 22);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 26, y + 22);
    ctx.lineTo(x + 8, y + 15);
    ctx.lineTo(x - 4, y + 24);
    ctx.lineTo(x - 14, y + 14);
    ctx.closePath();
    ctx.fill();
  }

  // Pine shore: two depth rows of simple spruces.
  const rnd = seeded(777);
  for (let row = 0; row < 2; row++) {
    const baseY = VIEW.ICE_Y - 4 + row * 7;
    const hBase = row === 0 ? 34 : 48;
    ctx.fillStyle = row === 0 ? 'rgba(38,66,74,0.75)' : '#1e4038';
    for (let x = -10; x < VIEW.W + 20; x += 26 + rnd() * 30) {
      if (x > 60 && x < 400 && row === 1) continue; // keep the tent clearing open
      const h = hBase * (0.75 + rnd() * 0.6);
      const w = h * 0.42;
      ctx.beginPath();
      ctx.moveTo(x, baseY - h);
      ctx.lineTo(x + w / 2, baseY - h * 0.35);
      ctx.lineTo(x + w * 0.28, baseY - h * 0.35);
      ctx.lineTo(x + w / 2, baseY);
      ctx.lineTo(x - w / 2, baseY);
      ctx.lineTo(x - w * 0.28, baseY - h * 0.35);
      ctx.lineTo(x - w / 2, baseY - h * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawIceShelf(ctx, pal, spot) {
  // Snow field the camp sits on.
  const sg = ctx.createLinearGradient(0, VIEW.ICE_Y - 6, 0, VIEW.ICE_BOT);
  sg.addColorStop(0, pal.snow);
  sg.addColorStop(0.35, pal.ice);
  sg.addColorStop(1, '#8fc3dd');
  ctx.fillStyle = sg;
  ctx.fillRect(0, VIEW.ICE_Y - 4, VIEW.W, VIEW.ICE_BOT - VIEW.ICE_Y + 4);

  // Pressure-ridge slabs jut where the spot calls for them.
  if (spot && spot.structure === 'ridge') {
    ctx.fillStyle = '#dceef8';
    const slabs = [[820, 0], [905, 14], [990, -6], [240, 8]];
    for (const [x, lift] of slabs) {
      ctx.beginPath();
      ctx.moveTo(x, VIEW.ICE_Y + 2);
      ctx.lineTo(x + 34, VIEW.ICE_Y - 26 - lift);
      ctx.lineTo(x + 74, VIEW.ICE_Y - 8 - lift);
      ctx.lineTo(x + 96, VIEW.ICE_Y + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,170,205,0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Cracks and trapped bubbles inside the clear ice.
  const rnd = seeded(1911);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    let x = rnd() * VIEW.W;
    let y = VIEW.ICE_Y + 6 + rnd() * 12;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let seg = 0; seg < 4; seg++) {
      x += (rnd() - 0.5) * 90;
      y += rnd() * 9;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const [bx, by, br] of SCATTER.bubbles) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // The two drilled holes: dark water discs with a bright rim.
  for (const hx of [VIEW.HOLE_X, VIEW.TIPUP_X]) {
    ctx.fillStyle = '#0d3d5e';
    ctx.beginPath();
    ctx.ellipse(hx, VIEW.ICE_Y + 3, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(hx, VIEW.ICE_Y + 3, 30, 8, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();
    // slush ring
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(hx + Math.cos(a) * 38, VIEW.ICE_Y + 4 + Math.sin(a) * 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCamp(ctx, pal, t, rodBend, bobberDip) {
  const iceY = VIEW.ICE_Y;
  // Shelter tent, left of the hole, warm window.
  const tx = 96, tw = 238, th = 118;
  ctx.fillStyle = 'rgba(20,40,60,0.18)';
  ctx.beginPath();
  ctx.ellipse(tx + tw / 2, iceY + 6, tw * 0.58, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  const tentGrad = ctx.createLinearGradient(tx, iceY - th, tx, iceY);
  tentGrad.addColorStop(0, '#c8552e');
  tentGrad.addColorStop(1, '#9c3d20');
  ctx.fillStyle = tentGrad;
  ctx.beginPath();
  ctx.moveTo(tx, iceY);
  ctx.lineTo(tx + 34, iceY - th + 26);
  ctx.quadraticCurveTo(tx + tw / 2, iceY - th - 12, tx + tw - 34, iceY - th + 26);
  ctx.lineTo(tx + tw, iceY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,12,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // snow cap + door + glowing window
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.moveTo(tx + 40, iceY - th + 30);
  ctx.quadraticCurveTo(tx + tw / 2, iceY - th - 14, tx + tw - 40, iceY - th + 30);
  ctx.quadraticCurveTo(tx + tw / 2, iceY - th + 8, tx + 40, iceY - th + 30);
  ctx.fill();
  ctx.fillStyle = '#5e2413';
  rr(ctx, tx + tw - 78, iceY - 74, 46, 74, 16);
  ctx.fill();
  const winGlow = 0.75 + Math.sin(t * 2.3) * 0.12;
  ctx.fillStyle = `rgba(255,196,96,${winGlow})`;
  rr(ctx, tx + 44, iceY - 82, 52, 40, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,12,0.8)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tx + 70, iceY - 82);
  ctx.lineTo(tx + 70, iceY - 42);
  ctx.stroke();
  // fabric seams + stove chimney with a curl of woodsmoke
  ctx.strokeStyle = 'rgba(90,30,12,0.4)';
  ctx.lineWidth = 2.5;
  for (const fx of [0.3, 0.55, 0.8]) {
    ctx.beginPath();
    ctx.moveTo(tx + tw * fx, iceY - th + 18);
    ctx.quadraticCurveTo(tx + tw * fx - 6, iceY - 56, tx + tw * fx - 10, iceY - 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#3c4a56';
  ctx.fillRect(tx + tw - 52, iceY - th - 16, 12, 30);
  ctx.fillStyle = 'rgba(240,248,255,0.55)';
  for (let i = 0; i < 3; i++) {
    const rise = ((t * 0.22 + i / 3) % 1);
    ctx.globalAlpha = 0.5 * (1 - rise);
    ctx.beginPath();
    ctx.arc(tx + tw - 46 + rise * 22, iceY - th - 20 - rise * 20, 5 + rise * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Sled with cooler and tackle box, right side.
  const sx = 1096;
  ctx.fillStyle = '#7a4a26';
  rr(ctx, sx, iceY - 16, 128, 12, 5);
  ctx.fill();
  ctx.strokeStyle = '#5a3418';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sx + 6, iceY - 2);
  ctx.lineTo(sx + 122, iceY - 2);
  ctx.stroke();
  ctx.fillStyle = '#2e7d9c';
  rr(ctx, sx + 8, iceY - 52, 58, 38, 6);
  ctx.fill();
  ctx.fillStyle = '#eef6fb';
  rr(ctx, sx + 8, iceY - 58, 58, 12, 5);
  ctx.fill();
  ctx.fillStyle = '#c23b2e';
  rr(ctx, sx + 74, iceY - 44, 46, 30, 5);
  ctx.fill();
  ctx.fillStyle = '#8c2a20';
  rr(ctx, sx + 74, iceY - 50, 46, 10, 4);
  ctx.fill();

  // Auger leaning by the spare hole, tip-up flag beside it.
  ctx.save();
  ctx.translate(972, iceY);
  ctx.rotate(0.5);
  ctx.strokeStyle = '#3c4a56';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -86);
  ctx.stroke();
  ctx.strokeStyle = '#7d94a6';
  ctx.lineWidth = 4;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(0, -14 - i * 13, 13 - i, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c23b2e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-16, -92);
  ctx.lineTo(16, -92);
  ctx.stroke();
  ctx.restore();

  // Tip-up: crossed sticks, spool, orange flag.
  const ux = VIEW.TIPUP_X;
  ctx.strokeStyle = '#6e4520';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ux - 34, iceY + 2);
  ctx.lineTo(ux + 34, iceY + 2);
  ctx.moveTo(ux, iceY + 2);
  ctx.lineTo(ux, iceY - 34);
  ctx.stroke();
  ctx.fillStyle = '#2c3e4c';
  ctx.beginPath();
  ctx.arc(ux, iceY - 20, 9, 0, Math.PI * 2);
  ctx.fill();
  const flagWave = Math.sin(t * 3.1) * 3;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(ux, iceY - 34);
  ctx.lineTo(ux + 30, iceY - 28 + flagWave);
  ctx.lineTo(ux, iceY - 18);
  ctx.closePath();
  ctx.fill();

  // The angler: seated on a bucket, parka, fur hood, rod over the hole.
  const ax = 492;
  ctx.fillStyle = 'rgba(20,40,60,0.20)';
  ctx.beginPath();
  ctx.ellipse(ax + 26, iceY + 6, 74, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // bucket seat
  ctx.fillStyle = '#e8eef2';
  ctx.beginPath();
  ctx.moveTo(ax - 6, iceY);
  ctx.lineTo(ax + 2, iceY - 40);
  ctx.lineTo(ax + 42, iceY - 40);
  ctx.lineTo(ax + 50, iceY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e7d9c';
  ctx.fillRect(ax - 1, iceY - 30, 46, 9);
  // legs + boots
  ctx.strokeStyle = '#31435c';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 30, iceY - 38);
  ctx.lineTo(ax + 66, iceY - 30);
  ctx.lineTo(ax + 72, iceY - 6);
  ctx.stroke();
  ctx.fillStyle = '#22282e';
  rr(ctx, ax + 60, iceY - 12, 30, 12, 5);
  ctx.fill();
  // parka body leaning toward the hole, shoulders wide enough to carry the head
  const lean = 6 + rodBend * 7;
  ctx.fillStyle = '#b03a2e';
  ctx.beginPath();
  ctx.moveTo(ax - 8, iceY - 36);
  ctx.quadraticCurveTo(ax - 16, iceY - 92, ax + 8 + lean, iceY - 106);
  ctx.quadraticCurveTo(ax + 30 + lean, iceY - 112, ax + 46 + lean, iceY - 96);
  ctx.quadraticCurveTo(ax + 48, iceY - 58, ax + 42, iceY - 38);
  ctx.quadraticCurveTo(ax + 20, iceY - 30, ax - 8, iceY - 36);
  ctx.closePath();
  ctx.fill();
  // parka zip + reflective stripe so the torso reads as clothing, not a blob
  ctx.strokeStyle = 'rgba(70,18,10,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ax + 26 + lean, iceY - 104);
  ctx.lineTo(ax + 30, iceY - 40);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,214,110,0.85)';
  ctx.fillRect(ax - 6, iceY - 58, 50, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(ax + 12 + lean, iceY - 82, 12, 26, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // head inside a fur ruff, seated into the parka collar
  const hx = ax + 28 + lean, hy = iceY - 106;
  ctx.fillStyle = '#e9dcc4';
  ctx.beginPath();
  ctx.arc(hx, hy, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(hx + 4, hy + 1, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.arc(hx + 3, hy - 8, 13, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  ctx.fillStyle = '#26313c';
  ctx.beginPath();
  ctx.arc(hx + 11, hy, 2.1, 0, Math.PI * 2);
  ctx.fill();
  // breath puffs in the cold
  const puff = (t * 0.45) % 1;
  ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - puff)})`;
  ctx.beginPath();
  ctx.arc(hx + 22 + puff * 26, hy + 4 - puff * 10, 4 + puff * 8, 0, Math.PI * 2);
  ctx.fill();
  // arm to the rod grip
  const gripX = ax + 74 + lean, gripY = iceY - 66;
  ctx.strokeStyle = '#9c3327';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(ax + 34 + lean, iceY - 88);
  ctx.quadraticCurveTo(ax + 58 + lean, iceY - 80, gripX, gripY);
  ctx.stroke();
  ctx.fillStyle = '#31435c';
  ctx.beginPath();
  ctx.arc(gripX, gripY, 8, 0, Math.PI * 2);
  ctx.fill();

  // Rod: butt at the grip, tip bowed toward the hole by rodBend (0..1).
  const tipX = VIEW.HOLE_X - 6 - rodBend * 10;
  const tipY = iceY - 96 + rodBend * 58 + (bobberDip || 0) * 10;
  ctx.strokeStyle = '#141e28';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 12);
  ctx.quadraticCurveTo(gripX + 44, gripY - 34 + rodBend * 30, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,230,250,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 10);
  ctx.quadraticCurveTo(gripX + 44, gripY - 36 + rodBend * 30, tipX, tipY - 2);
  ctx.stroke();
  // guide rings along the blank
  ctx.fillStyle = '#dfe9f2';
  for (const f of [0.35, 0.62, 0.86]) {
    const gx = gripX + (tipX - gripX) * f;
    const gy = gripY + (tipY - gripY) * f - Math.sin(f * Math.PI) * 12;
    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c8a83c';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 10, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8c7422';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Lantern on the ice between tent and angler.
  const lx = 402;
  const flicker = 0.8 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05;
  const lg = ctx.createRadialGradient(lx, iceY - 18, 2, lx, iceY - 18, 74);
  lg.addColorStop(0, `rgba(255,196,96,${0.5 * flicker})`);
  lg.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(lx - 80, iceY - 96, 160, 110);
  ctx.fillStyle = '#26313c';
  rr(ctx, lx - 10, iceY - 34, 20, 34, 4);
  ctx.fill();
  ctx.fillStyle = `rgba(255,214,130,${flicker})`;
  rr(ctx, lx - 6, iceY - 29, 12, 20, 3);
  ctx.fill();

  return { tipX, tipY, gripX, gripY };
}

function drawWater(ctx, pal, t, spot) {
  const g = ctx.createLinearGradient(0, VIEW.WATER_TOP, 0, VIEW.H);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(0.45, pal.waterMid);
  g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.WATER_TOP, VIEW.W, VIEW.H - VIEW.WATER_TOP);

  // Light shafts slanting through the clear ice.
  ctx.fillStyle = pal.ray;
  for (let i = 0; i < 6; i++) {
    const x = 90 + i * 205 + Math.sin(t * 0.25 + i * 2.1) * 14;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.WATER_TOP);
    ctx.lineTo(x + 58, VIEW.WATER_TOP);
    ctx.lineTo(x + 190, VIEW.H);
    ctx.lineTo(x + 40, VIEW.H);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting motes / plankton sparkle (pre-scattered, see SCATTER).
  ctx.fillStyle = 'rgba(220,245,255,0.5)';
  SCATTER.motes.forEach(([mx, my, ms, ma], i) => {
    const x = (mx * VIEW.W + t * (4 + ms * 7)) % VIEW.W;
    const y = VIEW.WATER_TOP + 16 + my * (VIEW.H - VIEW.WATER_TOP - 40)
      + Math.sin(t * 0.6 + i) * 5;
    ctx.globalAlpha = 0.16 + ma * 0.3;
    ctx.beginPath();
    ctx.arc(x, y, 1 + ms * 1.8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  drawBottom(ctx, spot, t);
}

function drawBottom(ctx, spot, t) {
  const floor = VIEW.FLOOR_Y;
  // Lake bed silhouette.
  ctx.fillStyle = 'rgba(8,34,52,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.H);
  ctx.lineTo(0, floor + 12);
  const rnd = seeded(606);
  for (let x = 0; x <= VIEW.W; x += 80) ctx.lineTo(x, floor + Math.sin(x * 0.01) * 8 + rnd() * 6);
  ctx.lineTo(VIEW.W, VIEW.H);
  ctx.closePath();
  ctx.fill();

  const kind = spot ? spot.structure : 'rocks';
  if (kind === 'reeds') {
    for (let i = 0; i < 46; i++) {
      const x = 30 + rnd() * (VIEW.W - 60);
      const h = 90 + rnd() * 190;
      const sway = Math.sin(t * 0.8 + x * 0.05) * 9;
      ctx.strokeStyle = i % 3 ? 'rgba(52,110,74,0.8)' : 'rgba(96,138,66,0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, floor + 14);
      ctx.quadraticCurveTo(x + sway * 0.4, floor - h * 0.6, x + sway, floor - h);
      ctx.stroke();
      if (i % 5 === 0) {
        ctx.fillStyle = 'rgba(122,84,44,0.9)';
        rr(ctx, x + sway - 4, floor - h - 16, 8, 26, 4);
        ctx.fill();
      }
    }
  } else if (kind === 'timber') {
    ctx.strokeStyle = 'rgba(46,36,28,0.95)';
    ctx.lineCap = 'round';
    const trunks = [[210, 300, 0.35], [470, 380, -0.22], [880, 340, 0.28], [1120, 260, -0.4]];
    for (const [x, h, lean] of trunks) {
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(x, floor + 16);
      ctx.lineTo(x + lean * h, floor - h);
      ctx.stroke();
      ctx.lineWidth = 7;
      for (let b = 0; b < 4; b++) {
        const by = floor - h * (0.35 + b * 0.17);
        const bx = x + lean * h * (0.35 + b * 0.17);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + (b % 2 ? 66 : -58), by - 34 - b * 6);
        ctx.stroke();
      }
    }
  } else if (kind === 'ledge') {
    ctx.fillStyle = 'rgba(34,72,94,0.92)';
    ctx.beginPath();
    ctx.moveTo(0, VIEW.H);
    ctx.lineTo(0, 560);
    ctx.lineTo(430, 560);
    ctx.lineTo(560, 700);
    ctx.lineTo(760, floor + 10);
    ctx.lineTo(VIEW.W, floor + 10);
    ctx.lineTo(VIEW.W, VIEW.H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,205,235,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(430, 560);
    ctx.lineTo(560, 700);
    ctx.stroke();
  } else if (kind === 'current') {
    // Streamer weeds bending with the inlet flow + rising bubble threads.
    for (let i = 0; i < 34; i++) {
      const x = 40 + rnd() * (VIEW.W - 80);
      const h = 60 + rnd() * 120;
      ctx.strokeStyle = 'rgba(64,140,110,0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, floor + 14);
      ctx.quadraticCurveTo(x + 26, floor - h * 0.6, x + 58 + Math.sin(t * 1.4 + x) * 8, floor - h);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(230,250,255,0.65)';
    for (let i = 0; i < 26; i++) {
      const x = 120 + rnd() * 300;
      const y = VIEW.WATER_TOP + ((rnd() * 460 + t * 46) % 460);
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 2 + i) * 6, y, 1.6 + rnd() * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // rocks / ridge: boulder field with a couple of big slabs.
    for (let i = 0; i < 30; i++) {
      const x = rnd() * VIEW.W;
      const w = 36 + rnd() * 130;
      const h = 22 + rnd() * 74;
      ctx.fillStyle = i % 2 ? 'rgba(30,58,78,0.95)' : 'rgba(22,46,64,0.95)';
      ctx.beginPath();
      ctx.moveTo(x - w / 2, floor + 16);
      ctx.quadraticCurveTo(x - w * 0.3, floor - h, x, floor - h);
      ctx.quadraticCurveTo(x + w * 0.34, floor - h * 0.92, x + w / 2, floor + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(160,215,240,0.14)';
      ctx.beginPath();
      ctx.ellipse(x - w * 0.12, floor - h * 0.82, w * 0.26, h * 0.2, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (kind === 'ridge') {
      ctx.fillStyle = 'rgba(190,228,248,0.20)';
      const slabs = [[300, 150], [760, 190], [1080, 130]];
      for (const [x, h] of slabs) {
        ctx.beginPath();
        ctx.moveTo(x, VIEW.WATER_TOP);
        ctx.lineTo(x + 46, VIEW.WATER_TOP + h);
        ctx.lineTo(x + 96, VIEW.WATER_TOP + 6);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

// ---------------------------------------------------------------- fish painter
// Draws one fish centred at (x, y), nose toward dir (+1 right, -1 left).
// len is body length in px; wag is tail phase. Species shape/paint do the rest.
export function drawFish(ctx, species, x, y, len, dir, wag, opts) {
  const o = opts || {};
  const shape = species.shape;
  const paint = species.paint;
  const deep = len * 0.245 * (shape.deep / 0.5) * (shape.len > 1.3 ? 0.82 : 1);
  const half = len / 2;
  const tailSwing = Math.sin(wag) * len * 0.055;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (o.tilt) ctx.rotate(o.tilt);
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;

  // Tail first, behind the body.
  ctx.fillStyle = paint.back;
  ctx.beginPath();
  const tx = -half * 0.92;
  if (shape.tail === 'eel') {
    ctx.moveTo(tx, -deep * 0.32);
    ctx.quadraticCurveTo(tx - len * 0.30, tailSwing - deep * 0.1, tx - len * 0.38, tailSwing);
    ctx.quadraticCurveTo(tx - len * 0.30, tailSwing + deep * 0.1, tx, deep * 0.32);
  } else if (shape.tail === 'round' || shape.tail === 'square') {
    ctx.moveTo(tx, -deep * 0.3);
    ctx.quadraticCurveTo(tx - len * 0.20, tailSwing - deep * 0.62, tx - len * 0.22, tailSwing);
    ctx.quadraticCurveTo(tx - len * 0.20, tailSwing + deep * 0.62, tx, deep * 0.3);
  } else if (shape.tail === 'shark') {
    ctx.moveTo(tx, -deep * 0.28);
    ctx.quadraticCurveTo(tx - len * 0.16, tailSwing - deep * 0.95, tx - len * 0.24, tailSwing - deep * 1.05);
    ctx.quadraticCurveTo(tx - len * 0.10, tailSwing - deep * 0.2, tx - len * 0.16, tailSwing + deep * 0.55);
    ctx.quadraticCurveTo(tx - len * 0.05, tailSwing + deep * 0.3, tx, deep * 0.28);
  } else { // fork
    ctx.moveTo(tx, -deep * 0.26);
    ctx.quadraticCurveTo(tx - len * 0.18, tailSwing - deep * 0.78, tx - len * 0.24, tailSwing - deep * 0.86);
    ctx.quadraticCurveTo(tx - len * 0.12, tailSwing, tx - len * 0.24, tailSwing + deep * 0.86);
    ctx.quadraticCurveTo(tx - len * 0.18, tailSwing + deep * 0.78, tx, deep * 0.26);
  }
  ctx.closePath();
  ctx.globalAlpha *= 0.92;
  ctx.fill();
  ctx.globalAlpha = o.alpha !== undefined ? o.alpha : 1;

  // Body silhouette: snout shape depends on jaw (pike/muskie get a duck bill).
  const snout = shape.jaw ? half * 1.06 : half * 0.98;
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(snout, shape.jaw ? -deep * 0.10 : 0);
    ctx.quadraticCurveTo(half * 0.55, -deep * 0.98, -half * 0.1, -deep * 0.92);
    ctx.quadraticCurveTo(-half * 0.75, -deep * 0.8, tx, -deep * 0.3);
    ctx.lineTo(tx, deep * 0.3);
    ctx.quadraticCurveTo(-half * 0.7, deep * 0.85, -half * 0.05, deep * 0.95);
    ctx.quadraticCurveTo(half * 0.55, deep * 0.95, snout, shape.jaw ? deep * 0.16 : deep * 0.12);
    if (shape.jaw) ctx.lineTo(snout * 0.94, -deep * 0.02);
    ctx.closePath();
  };
  const grad = ctx.createLinearGradient(0, -deep, 0, deep);
  grad.addColorStop(0, paint.back);
  grad.addColorStop(0.52, paint.back);
  grad.addColorStop(0.78, paint.belly);
  grad.addColorStop(1, paint.belly);
  bodyPath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Pattern, clipped to the body.
  ctx.save();
  bodyPath();
  ctx.clip();
  const prnd = seeded(species.id.length * 131 + species.id.charCodeAt(0) * 17);
  ctx.fillStyle = paint.mark;
  ctx.strokeStyle = paint.mark;
  if (paint.pattern === 'bars' || paint.pattern === 'saddles') {
    const bars = paint.pattern === 'bars' ? 6 : 4;
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < bars; i++) {
      const bx = half * 0.55 - i * (len * 0.14);
      ctx.beginPath();
      ctx.ellipse(bx, -deep * 0.1, len * 0.035, deep * (paint.pattern === 'bars' ? 0.95 : 0.6), 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (paint.pattern === 'spots' || paint.pattern === 'beans') {
    ctx.globalAlpha *= 0.8;
    const n = paint.pattern === 'beans' ? 26 : 34;
    for (let i = 0; i < n; i++) {
      const px = -half * 0.85 + prnd() * len * 0.95;
      const py = -deep * 0.85 + prnd() * deep * 1.25;
      ctx.beginPath();
      ctx.ellipse(px, py, len * (paint.pattern === 'beans' ? 0.028 : 0.016), deep * 0.11, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (paint.pattern === 'mottle' || paint.pattern === 'worms') {
    ctx.globalAlpha *= 0.45;
    for (let i = 0; i < 22; i++) {
      const px = -half * 0.85 + prnd() * len * 0.95;
      const py = -deep * 0.9 + prnd() * deep * 1.3;
      ctx.beginPath();
      ctx.ellipse(px, py, len * 0.05, deep * 0.16, prnd() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (paint.pattern === 'stripe') {
    ctx.globalAlpha *= 0.85;
    ctx.beginPath();
    ctx.ellipse(0, deep * 0.05, half * 0.92, deep * 0.20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (paint.pattern === 'scales') {
    ctx.globalAlpha *= 0.35;
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 9; col++) {
        ctx.beginPath();
        ctx.arc(-half * 0.8 + col * len * 0.1 + (row % 2) * len * 0.05,
          -deep * 0.6 + row * deep * 0.36, len * 0.045, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (paint.pattern === 'armor') {
    ctx.globalAlpha *= 0.8;
    for (let i = 0; i < 9; i++) {
      const px = half * 0.6 - i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(px, -deep * 0.55);
      ctx.lineTo(px - len * 0.03, -deep * 0.28);
      ctx.lineTo(px + len * 0.03, -deep * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(px, 0, len * 0.022, deep * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;

  // Dorsal fin (set far back on pike/muskie, mid-body otherwise).
  const dorsalX = shape.jaw ? -half * 0.55 : -half * 0.05;
  ctx.fillStyle = paint.back;
  ctx.beginPath();
  ctx.moveTo(dorsalX - len * 0.13, -deep * 0.82);
  ctx.quadraticCurveTo(dorsalX, -deep * 1.45, dorsalX + len * 0.10, -deep * 0.88);
  ctx.closePath();
  ctx.globalAlpha *= 0.9;
  ctx.fill();
  ctx.globalAlpha = o.alpha !== undefined ? o.alpha : 1;
  // Pectoral fin, paddling with the wag.
  ctx.save();
  ctx.translate(half * 0.42, deep * 0.34);
  ctx.rotate(0.7 + Math.sin(wag * 1.4) * 0.35);
  ctx.fillStyle = paint.mark;
  ctx.globalAlpha *= 0.75;
  ctx.beginPath();
  ctx.ellipse(len * 0.07, 0, len * 0.085, deep * 0.20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;

  // Gill curve + mouth line.
  ctx.strokeStyle = 'rgba(20,30,36,0.45)';
  ctx.lineWidth = Math.max(1.6, len * 0.012);
  ctx.beginPath();
  ctx.arc(half * 0.52, 0, deep * 0.72, -0.9, 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(snout, shape.jaw ? deep * 0.05 : deep * 0.10);
  ctx.quadraticCurveTo(half * 0.78, deep * 0.16, half * 0.66, deep * 0.08);
  ctx.stroke();
  if (shape.jaw) { // teeth ticks along the bill
    ctx.strokeStyle = 'rgba(245,250,240,0.9)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const txp = snout - i * len * 0.045;
      ctx.beginPath();
      ctx.moveTo(txp, deep * 0.04);
      ctx.lineTo(txp - 2, deep * 0.14);
      ctx.stroke();
    }
  }
  if (shape.whiskers) {
    ctx.strokeStyle = 'rgba(230,238,240,0.85)';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(snout * 0.96, deep * 0.08);
      ctx.quadraticCurveTo(snout + len * 0.10, deep * 0.08 + s * deep * 0.3,
        snout + len * 0.16, deep * 0.02 + s * deep * 0.55);
      ctx.stroke();
    }
  }

  // Eye: glassy for walleye/sauger, gold for goldeye, dark bead otherwise.
  const eyeX = half * 0.68, eyeY = -deep * 0.28;
  const eyeR = Math.max(2.6, len * 0.026);
  ctx.fillStyle = shape.glassEye ? '#dfe9e4' : shape.goldEye ? '#e8c33c' : '#f4f7f2';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR * 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14202a';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.5, eyeY - eyeR * 0.4, eyeR * 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return { mouthX: x + dir * (len / 2) * (shape.jaw ? 1.06 : 0.98), mouthY: y + deep * 0.08 };
}

// ------------------------------------------------------------------- particles
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = Math.max(0, Math.min(1, p.life / p.maxLife));
    if (p.kind === 'bubble') {
      ctx.strokeStyle = `rgba(220,245,255,${0.75 * a})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'chip') {
      ctx.fillStyle = `rgba(240,250,255,${a})`;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
      ctx.restore();
    } else if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(190,230,250,${a})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r * 0.7, p.r * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,214,110,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ------------------------------------------------------------------ whole scene
// scene: { spot, timeSky, t, ambient: [{species,x,y,len,dir,wag,alpha}],
//          rodBend, bobberDip, particles }
export function drawScene(ctx, scene) {
  const pal = paletteFor(scene.timeSky);
  drawSky(ctx, pal, scene.t);
  drawShore(ctx, pal);
  drawWater(ctx, pal, scene.t, scene.spot);
  // Ambient fish cruise behind the ice shelf edge but over the water.
  for (const f of scene.ambient || []) {
    drawFish(ctx, f.species, f.x, f.y, f.len, f.dir, f.wag, { alpha: f.alpha, tilt: f.tilt || 0 });
  }
  drawIceShelf(ctx, pal, scene.spot);
  const rod = drawCamp(ctx, pal, scene.t, scene.rodBend || 0, scene.bobberDip || 0);
  drawParticles(ctx, scene.particles || []);
  return rod;
}

// Vertical tension gauge with a mood word — the fight's whole story in one bar.
export function drawTensionGauge(ctx, x, y, h, frac, moodLabel, danger) {
  const w = 30;
  ctx.save();
  ctx.fillStyle = 'rgba(6,24,40,0.72)';
  rr(ctx, x - 34, y - 44, w + 68, h + 92, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,215,255,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '800 17px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LINE', x + w / 2, y - 18);
  // track with green/amber/red zones
  const zones = [[0, 0.55, '#3fae6a'], [0.55, 0.8, '#e8b93c'], [0.8, 1, '#e04a38']];
  for (const [a, b, colour] of zones) {
    ctx.fillStyle = colour;
    ctx.globalAlpha = 0.32;
    ctx.fillRect(x, y + h * (1 - b), w, h * (b - a));
  }
  ctx.globalAlpha = 1;
  const fillH = Math.max(0, Math.min(1, frac)) * h;
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#57d98a');
  grad.addColorStop(0.6, '#f2c94c');
  grad.addColorStop(1, '#ff5340');
  ctx.fillStyle = grad;
  rr(ctx, x + 3, y + h - fillH, w - 6, Math.max(6, fillH), 5);
  ctx.fill();
  if (danger) {
    ctx.strokeStyle = `rgba(255,80,60,${0.6 + Math.sin(Date.now() / 90) * 0.4})`;
    ctx.lineWidth = 3.5;
    rr(ctx, x - 5, y - 5, w + 10, h + 10, 10);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '800 19px "Trebuchet MS", sans-serif';
  ctx.fillText(moodLabel, x + w / 2, y + h + 30);
  ctx.restore();
}
