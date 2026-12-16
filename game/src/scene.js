// Procedural night-market scene: gradient sky, glowing lantern strings, a
// small dragon over three food stalls, and a crowd in silhouette. The same
// drawing code renders both panels; the right panel passes a set of
// modification ids (from levels.js) and each one changes exactly one thing.

import { PANEL_WIDTH, PANEL_HEIGHT } from './levels.js';

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function glowDot(ctx, x, y, radius, colour, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawSky(ctx, palette, mods, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 260);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.55, palette.skyMid);
  sky.addColorStop(1, palette.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_WIDTH, PANEL_HEIGHT);

  glowDot(ctx, 280, 250, 300, palette.horizonGlow, 0.35);

  const random = seededRandom(20261216);
  for (let i = 0; i < 130; i += 1) {
    const x = random() * PANEL_WIDTH;
    const y = random() * 190;
    const size = 0.6 + random() * 1.5;
    if (mods.has('starCluster') && x < 110 && y < 95) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(time / 700 + i * 1.7);
    ctx.save();
    ctx.globalAlpha = (0.35 + random() * 0.6) * twinkle;
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (!mods.has('moon')) {
    const flip = mods.has('moonFlip') ? -1 : 1;
    glowDot(ctx, 492, 54, 58, '#ffe9b0', 0.5);
    ctx.save();
    ctx.translate(492, 54);
    ctx.scale(flip, 1);
    ctx.fillStyle = '#f7e3ac';
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.skyTop;
    ctx.beginPath();
    ctx.arc(9, -5, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRooftops(ctx, palette, mods) {
  const random = seededRandom(777);
  ctx.fillStyle = palette.roofFar;
  let x = -10;
  const windows = [];
  while (x < PANEL_WIDTH + 20) {
    const width = 52 + random() * 46;
    const top = 148 + random() * 26;
    ctx.fillRect(x, top, width, 90);
    ctx.beginPath();
    ctx.moveTo(x - 4, top);
    ctx.lineTo(x + width / 2, top - 16 - random() * 10);
    ctx.lineTo(x + width + 4, top);
    ctx.closePath();
    ctx.fill();
    for (let wy = top + 14; wy < top + 62; wy += 17) {
      for (let wx = x + 9; wx < x + width - 10; wx += 16) {
        if (random() > 0.45) windows.push([wx, wy]);
      }
    }
    x += width + 4;
  }
  windows.push([114, 166]);
  for (const [wx, wy] of windows) {
    const dark = mods.has('darkWindow') && wx === 114 && wy === 166;
    ctx.fillStyle = dark ? '#191233' : '#ffd98a';
    ctx.globalAlpha = dark ? 1 : 0.85;
    ctx.fillRect(wx, wy, 7, 9);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = palette.roofNear;
  ctx.fillRect(0, 222, PANEL_WIDTH, 26);
}

const STRING_ONE_X = [36, 104, 148, 212, 284, 356, 428, 500];
const STRING_TWO_X = [70, 168, 252, 330, 404, 478, 538];

function stringY(x, base, sag) {
  return base + sag * Math.sin((Math.PI * x) / PANEL_WIDTH);
}

function drawLantern(ctx, x, y, size, colour, time, phase) {
  const sway = Math.sin(time / 900 + phase) * 1.6;
  ctx.save();
  ctx.translate(x + sway, y);
  glowDot(ctx, 0, size * 0.7, size * 2.6, colour, 0.4);
  ctx.strokeStyle = 'rgba(20,12,40,0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.9);
  ctx.lineTo(0, -size * 0.45);
  ctx.stroke();
  const body = ctx.createRadialGradient(-size * 0.3, size * 0.2, size * 0.2, 0, size * 0.7, size * 1.15);
  body.addColorStop(0, '#fff3cf');
  body.addColorStop(0.45, colour);
  body.addColorStop(1, 'rgba(120,30,40,0.9)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.7, size * 0.82, size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,25,35,0.55)';
  ctx.lineWidth = 1;
  for (const bend of [-0.5, -0.25, 0, 0.25, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(0, size * 0.7, Math.max(1.5, size * Math.abs(bend) * 1.5), size, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#5e2f1d';
  ctx.fillRect(-size * 0.34, -size * 0.48, size * 0.68, size * 0.22);
  ctx.fillRect(-size * 0.34, size * 1.62, size * 0.68, size * 0.22);
  ctx.strokeStyle = '#e8b34a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, size * 1.84);
  ctx.lineTo(0, size * 2.3);
  ctx.stroke();
  ctx.restore();
}

function drawLanternStrings(ctx, palette, mods, time) {
  ctx.strokeStyle = 'rgba(16,10,36,0.85)';
  ctx.lineWidth = 1.6;
  for (const [base, sag] of [[92, 40], [150, 30]]) {
    ctx.beginPath();
    for (let x = 0; x <= PANEL_WIDTH; x += 14) {
      const y = stringY(x, base, sag);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  STRING_ONE_X.forEach((x, index) => {
    if (mods.has('stringLantern') && x === 356) return;
    const shift = mods.has('lanternShift') && x === 356 ? 26 : 0;
    let colour = index % 2 ? palette.lanternRed : palette.lanternWarm;
    if (mods.has('lanternColour') && x === 148) colour = '#4a9eff';
    drawLantern(ctx, x + shift, stringY(x, 92, 40), 13, colour, time, index * 1.3);
  });
  STRING_TWO_X.forEach((x, index) => {
    const colour = index % 2 ? palette.lanternWarm : palette.lanternRed;
    drawLantern(ctx, x, stringY(x, 150, 30), 9.5, colour, time, index * 1.9 + 2);
  });
}

function drawDragon(ctx, palette, mods, time) {
  const bob = Math.sin(time / 650) * 3;
  ctx.save();
  ctx.translate(0, bob);

  if (!mods.has('tailFlame')) {
    glowDot(ctx, 88, 130, 34, '#ff9a3c', 0.65);
    const flicker = 1 + Math.sin(time / 120) * 0.14;
    ctx.save();
    ctx.translate(88, 130);
    ctx.scale(flicker, flicker);
    const flame = ctx.createRadialGradient(0, 0, 1, 0, 0, 17);
    flame.addColorStop(0, '#fff3b0');
    flame.addColorStop(0.5, '#ffb347');
    flame.addColorStop(1, 'rgba(230,80,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.quadraticCurveTo(-4, -15, 6, -4);
    ctx.quadraticCurveTo(13, 4, 4, 10);
    ctx.quadraticCurveTo(-6, 13, -16, 2);
    ctx.fill();
    ctx.restore();
  }

  // Tail and body: one tapered ribbon from tail tip to neck.
  const bodyGradient = ctx.createLinearGradient(100, 60, 270, 140);
  bodyGradient.addColorStop(0, palette.dragonBody);
  bodyGradient.addColorStop(1, '#2c7a5c');
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.moveTo(102, 126);
  ctx.quadraticCurveTo(150, 92, 205, 84);
  ctx.quadraticCurveTo(245, 78, 262, 66);
  ctx.quadraticCurveTo(272, 84, 258, 96);
  ctx.quadraticCurveTo(215, 116, 168, 122);
  ctx.quadraticCurveTo(130, 128, 102, 126);
  ctx.fill();

  // Belly stripes.
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = palette.dragonBelly;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.85;
  for (let i = 0; i < 6; i += 1) {
    const bx = 150 + i * 18;
    ctx.beginPath();
    ctx.moveTo(bx, 96 + i * -2);
    ctx.quadraticCurveTo(bx + 7, 112, bx + 2, 126);
    ctx.stroke();
  }
  ctx.restore();

  // Wing with membrane ribs and spots.
  const flap = Math.sin(time / 380) * 5;
  ctx.save();
  ctx.translate(196, 84);
  ctx.rotate(-0.12 + flap * 0.006);
  const wingGradient = ctx.createLinearGradient(0, -70, 30, 10);
  wingGradient.addColorStop(0, palette.dragonWing);
  wingGradient.addColorStop(1, 'rgba(160,60,70,0.85)');
  ctx.fillStyle = wingGradient;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-6, -52, 14, -72);
  ctx.quadraticCurveTo(26, -46, 44, -52);
  ctx.quadraticCurveTo(40, -28, 56, -26);
  ctx.quadraticCurveTo(38, -8, 24, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,35,45,0.6)';
  ctx.lineWidth = 2;
  for (const [tx, ty] of [[14, -72], [44, -52], [56, -26]]) {
    ctx.beginPath();
    ctx.moveTo(2, -2);
    ctx.quadraticCurveTo(tx * 0.5, ty * 0.6, tx, ty);
    ctx.stroke();
  }
  const spotColour = mods.has('wingSpots') ? '#4a9eff' : '#ffe9b0';
  ctx.fillStyle = spotColour;
  const spots = [[16, -46, 6], [34, -34, 4.6], [10, -24, 4]];
  spots.forEach(([sx, sy, sr], index) => {
    if (mods.has('wingSpotGone') && index === 0) return;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // Dangling legs.
  ctx.strokeStyle = '#2c7a5c';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (const [lx, ly] of [[188, 116], [232, 108]]) {
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.quadraticCurveTo(lx + 3, ly + 14, lx + 10, ly + 17);
    ctx.stroke();
  }

  // Head, horns, eye, snout.
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.ellipse(266, 76, 25, 19, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(288, 84, 14, 10, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d8a7';
  const hornTall = mods.has('shortHorn') ? 9 : 20;
  for (const [hx, hy, tall] of [[256, 60, 17], [272, 56, hornTall]]) {
    ctx.beginPath();
    ctx.moveTo(hx - 5, hy + 6);
    ctx.quadraticCurveTo(hx, hy - tall, hx + 7, hy - tall - 3);
    ctx.quadraticCurveTo(hx + 6, hy + 2, hx + 5, hy + 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#274b3a';
  ctx.beginPath();
  ctx.arc(296, 80, 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (mods.has('closedEye')) {
    ctx.strokeStyle = '#173d2c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(264, 76, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(264, 74, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#173d2c';
    ctx.beginPath();
    ctx.arc(266, 75, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(267.4, 73.4, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,150,150,0.55)';
  ctx.beginPath();
  ctx.ellipse(252, 86, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(23,61,44,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(284, 88, 8, 0.1 * Math.PI, 0.55 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawAwning(ctx, cx, palette, stripeA) {
  const top = 216;
  const bottom = 250;
  const halfTop = 58;
  const halfBottom = 78;
  for (let i = 0; i < 8; i += 1) {
    const t0 = i / 8;
    const t1 = (i + 1) / 8;
    ctx.fillStyle = i % 2 ? palette.awningB : stripeA;
    ctx.beginPath();
    ctx.moveTo(cx - halfTop + t0 * halfTop * 2, top);
    ctx.lineTo(cx - halfTop + t1 * halfTop * 2, top);
    ctx.lineTo(cx - halfBottom + t1 * halfBottom * 2, bottom);
    ctx.lineTo(cx - halfBottom + t0 * halfBottom * 2, bottom);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(cx - halfBottom, bottom - 7, halfBottom * 2, 7);
  ctx.fillStyle = stripeA;
  for (let i = 0; i < 8; i += 1) {
    const sx = cx - halfBottom + (i + 0.5) * (halfBottom * 2 / 8);
    ctx.beginPath();
    ctx.arc(sx, bottom, halfBottom / 8, 0, Math.PI);
    ctx.fill();
  }
}

function drawStallFrame(ctx, cx, palette) {
  ctx.fillStyle = palette.woodDark;
  ctx.fillRect(cx - 70, 248, 7, 92);
  ctx.fillRect(cx + 63, 248, 7, 92);
  const counter = ctx.createLinearGradient(0, 296, 0, 344);
  counter.addColorStop(0, palette.wood);
  counter.addColorStop(1, palette.woodDark);
  ctx.fillStyle = counter;
  ctx.fillRect(cx - 74, 296, 148, 48);
  ctx.fillStyle = 'rgba(255,220,160,0.25)';
  ctx.fillRect(cx - 74, 296, 148, 5);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx - 74, 296 + i * 10);
    ctx.lineTo(cx + 74, 296 + i * 10);
    ctx.stroke();
  }
  glowDot(ctx, cx, 282, 86, '#ffb347', 0.22);
}

function drawAwningLanterns(ctx, cx, palette, time, phase) {
  for (const ox of [-52, 0, 52]) {
    const colour = ox === 0 ? palette.lanternRed : palette.lanternWarm;
    drawLantern(ctx, cx + ox, 252, 7.5, colour, time, phase + ox);
  }
}

function drawFruitStall(ctx, palette, mods, time) {
  const cx = 92;
  drawStallFrame(ctx, cx, palette);
  if (!mods.has('fruitPile')) {
    const random = seededRandom(4242);
    const rows = [[0, 5], [-13, 4], [13, 4], [-6, 3], [7, 3], [0, 2]];
    for (const [ox, count] of rows) {
      for (let i = 0; i < count; i += 1) {
        const fx = cx + ox + (i - (count - 1) / 2) * 13 + (random() - 0.5) * 3;
        const fy = 292 - Math.abs(ox) * 0.12 - (5 - count) * 6;
        const orange = mods.has('fruitColour') && ox === 13 && i === 3;
        const fruit = ctx.createRadialGradient(fx - 2, fy - 3, 1, fx, fy, 8);
        fruit.addColorStop(0, orange ? '#ffd166' : '#ff9a8a');
        fruit.addColorStop(1, orange ? '#e2703a' : '#c73e4e');
        ctx.fillStyle = fruit;
        ctx.beginPath();
        ctx.arc(fx, fy, 7.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3f7a3a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 7);
        ctx.quadraticCurveTo(fx + 3, fy - 11, fx + 6, fy - 10);
        ctx.stroke();
      }
    }
  }
  ctx.fillStyle = '#8c5a34';
  ctx.beginPath();
  ctx.moveTo(cx - 44, 296);
  ctx.lineTo(cx + 44, 296);
  ctx.lineTo(cx + 36, 282);
  ctx.lineTo(cx - 36, 282);
  ctx.closePath();
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;
  drawAwning(ctx, cx, palette, palette.awningA);

  // Vertical banner on the left post.
  ctx.fillStyle = mods.has('bannerColour') ? '#8c4ae2' : '#c73e4e';
  roundedRect(ctx, cx - 12, 176, 24, 52, 4);
  ctx.fill();
  ctx.fillStyle = '#f6e3b4';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('福', cx, 198);
  ctx.fillText('市', cx, 220);
}

function drawGrillStall(ctx, palette, mods, time) {
  const cx = 280;
  drawStallFrame(ctx, cx, palette);

  // Grill with skewers and rising steam.
  ctx.fillStyle = '#3a3f4a';
  roundedRect(ctx, cx - 46, 284, 92, 14, 4);
  ctx.fill();
  glowDot(ctx, cx, 290, 52, '#ff7a3c', 0.4);
  const skewers = [-34, -17, 0, 17, 34];
  skewers.forEach((ox, index) => {
    if (mods.has('skewerGone') && index === 2) return;
    ctx.strokeStyle = '#d8c8a8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + ox - 8, 296);
    ctx.lineTo(cx + ox + 9, 272);
    ctx.stroke();
    for (let bite = 0; bite < 3; bite += 1) {
      const bx = cx + ox + 2 + bite * 3.4;
      const by = 282 - bite * 4.6;
      ctx.fillStyle = bite % 2 ? '#a85a34' : '#c73e4e';
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const sx = cx - 26 + i * 26;
    const rise = (time / 26 + i * 13) % 30;
    ctx.globalAlpha = 0.55 - rise / 70;
    ctx.beginPath();
    ctx.moveTo(sx, 272 - rise);
    ctx.bezierCurveTo(sx - 6, 262 - rise, sx + 6, 254 - rise, sx, 244 - rise);
    ctx.stroke();
  }
  ctx.restore();

  const stripe = mods.has('awningColour') ? '#8c4ae2' : palette.awningA;
  drawAwning(ctx, cx, palette, stripe);

  if (!mods.has('hangingSign')) {
    ctx.strokeStyle = palette.woodDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, 168);
    ctx.lineTo(cx, 184);
    ctx.stroke();
    const sign = ctx.createLinearGradient(0, 184, 0, 216);
    sign.addColorStop(0, '#8c5a34');
    sign.addColorStop(1, '#6e4630');
    ctx.fillStyle = sign;
    roundedRect(ctx, cx - 34, 184, 68, 30, 6);
    ctx.fill();
    ctx.strokeStyle = '#e8b34a';
    ctx.lineWidth = 2;
    roundedRect(ctx, cx - 34, 184, 68, 30, 6);
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('夜市', cx, 205);
    if (!mods.has('signTassel')) {
      ctx.strokeStyle = '#ff5a4e';
      ctx.lineWidth = 2.4;
      for (const ox of [-16, 0, 16]) {
        ctx.beginPath();
        ctx.moveTo(cx + ox, 214);
        ctx.lineTo(cx + ox, 226);
        ctx.stroke();
      }
    }
  }
}

function drawJarStall(ctx, palette, mods, time) {
  const cx = 468;
  drawStallFrame(ctx, cx, palette);

  // Steaming pot.
  ctx.fillStyle = '#4a4f5a';
  ctx.beginPath();
  ctx.ellipse(cx - 38, 290, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 62, 290, 48, 8);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i += 1) {
    const sx = cx - 48 + i * 20;
    const rise = (time / 30 + i * 17) % 32;
    ctx.globalAlpha = 0.6 - rise / 70;
    ctx.beginPath();
    ctx.moveTo(sx, 282 - rise);
    ctx.bezierCurveTo(sx - 7, 272 - rise, sx + 7, 264 - rise, sx, 252 - rise);
    ctx.stroke();
  }
  ctx.restore();

  // Row of glowing jars.
  const jarColours = ['#ffb347', '#ff5a4e', '#4ad2a2', '#ffd166', '#ff8ac2'];
  jarColours.forEach((colour, index) => {
    if (mods.has('jarCount') && index === 3) return;
    const jx = cx - 2 + index * 17;
    glowDot(ctx, jx, 290, 17, colour, 0.45);
    ctx.fillStyle = colour;
    roundedRect(ctx, jx - 6.5, 280, 13, 17, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(jx - 4, 283, 3, 10);
    ctx.fillStyle = '#5e2f1d';
    ctx.fillRect(jx - 5, 276, 10, 5);
  });

  drawAwning(ctx, cx, palette, palette.awningA);

  if (!mods.has('roofCat')) {
    ctx.save();
    ctx.translate(462, 206);
    ctx.fillStyle = '#241a33';
    ctx.beginPath();
    ctx.ellipse(0, 4, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(13, -3, 8, 0, Math.PI * 2);
    ctx.fill();
    for (const ear of [8, 17]) {
      ctx.beginPath();
      ctx.moveTo(ear - 3, -8);
      ctx.lineTo(ear, -16);
      ctx.lineTo(ear + 4, -8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#241a33';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-15, 6);
    ctx.quadraticCurveTo(-28, 2, -26, -12);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(15, -4, 1.6, 0, Math.PI * 2);
    ctx.arc(19, -4, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawGroundAndCrowd(ctx, palette, mods) {
  const ground = ctx.createLinearGradient(0, 336, 0, PANEL_HEIGHT);
  ground.addColorStop(0, palette.groundLight);
  ground.addColorStop(1, palette.ground);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 336, PANEL_WIDTH, PANEL_HEIGHT - 336);
  const random = seededRandom(9911);
  ctx.fillStyle = 'rgba(255,210,150,0.14)';
  for (let i = 0; i < 46; i += 1) {
    ctx.beginPath();
    ctx.ellipse(random() * PANEL_WIDTH, 344 + random() * 68, 9 + random() * 20, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crates at the left edge.
  const crateRows = mods.has('crateStack') ? [352] : [352, 326];
  for (const cy of crateRows) {
    ctx.fillStyle = palette.wood;
    ctx.fillRect(16, cy, 46, 26);
    ctx.strokeStyle = palette.woodDark;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(16, cy, 46, 26);
    ctx.beginPath();
    ctx.moveTo(16, cy);
    ctx.lineTo(62, cy + 26);
    ctx.moveTo(62, cy);
    ctx.lineTo(16, cy + 26);
    ctx.stroke();
  }

  if (!mods.has('barrel')) {
    const barrel = ctx.createLinearGradient(500, 0, 544, 0);
    barrel.addColorStop(0, palette.woodDark);
    barrel.addColorStop(0.5, palette.wood);
    barrel.addColorStop(1, palette.woodDark);
    ctx.fillStyle = barrel;
    ctx.beginPath();
    ctx.ellipse(522, 366, 21, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,18,40,0.7)';
    ctx.lineWidth = 3;
    for (const by of [350, 366, 382]) {
      ctx.beginPath();
      ctx.ellipse(522, by, 20, 5, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  // Crowd silhouettes with rim light.
  const crowd = [52, 104, 176, 238, 306, 384, 448, 512];
  crowd.forEach((cx, index) => {
    if (mods.has('crowdGap') && cx === 384) return;
    const headY = 386 + (index % 3) * 5;
    ctx.fillStyle = '#170f2c';
    ctx.beginPath();
    ctx.arc(cx, headY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, headY + 30, 21, 19, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,120,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, headY, 13, -0.4 * Math.PI, 0.35 * Math.PI);
    ctx.stroke();
    if (cx === 176) {
      ctx.fillStyle = mods.has('hatColour') ? '#4a9eff' : '#e2703a';
      ctx.beginPath();
      ctx.ellipse(cx, headY - 10, 17, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, headY - 15, 10, 7, 0, Math.PI, 0);
      ctx.fill();
    }
  });
}

function drawVignette(ctx) {
  const vignette = ctx.createRadialGradient(280, 205, 190, 280, 210, 400);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(8,4,24,0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, PANEL_WIDTH, PANEL_HEIGHT);
}

export function drawScene(ctx, level, mods, time) {
  const { palette } = level;
  drawSky(ctx, palette, mods, time);
  drawRooftops(ctx, palette, mods);
  drawLanternStrings(ctx, palette, mods, time);
  drawDragon(ctx, palette, mods, time);
  drawFruitStall(ctx, palette, mods, time);
  drawGrillStall(ctx, palette, mods, time);
  drawJarStall(ctx, palette, mods, time);
  drawAwningLanterns(ctx, 92, palette, time, 0.4);
  drawAwningLanterns(ctx, 280, palette, time, 2.1);
  drawAwningLanterns(ctx, 468, palette, time, 3.8);
  drawGroundAndCrowd(ctx, palette, mods);
  drawVignette(ctx);
}
