// Hunt state and rendering: two panels, click detection on either picture,
// animated ring markers on both, particle bursts, hint pulses, wrong-click
// feedback, the timer, and the requestAnimationFrame loop that ties the
// scene, markers and effects together.

import { LEVELS, PANEL_WIDTH, PANEL_HEIGHT } from './levels.js';
import { drawScene } from './scene.js';
import { playFind, playMistake, playHint } from './audio.js';

const EMPTY_MODS = new Set();

export function createGame({ leftCanvas, rightCanvas, onHud, onLevelComplete }) {
  const leftCtx = leftCanvas.getContext('2d');
  const rightCtx = rightCanvas.getContext('2d');

  let levelIndex = 0;
  let level = LEVELS[0];
  let found = new Set();
  let foundAt = new Map();
  let mistakes = 0;
  let hintsLeft = 3;
  let elapsedMs = 0;
  let penaltyMs = 0;
  let running = false;
  let paused = false;
  let finished = false;
  let lastFrameAt = 0;
  let particles = [];
  let floatingLabels = [];
  let wrongMarks = [];
  let hintPulse = null;
  let hover = null;
  let shakeUntil = 0;

  function modsForRightPanel() {
    return new Set(level.differences.map((difference) => difference.id));
  }

  function totalSeconds() {
    return Math.floor((elapsedMs + penaltyMs) / 1000);
  }

  function emitHud() {
    onHud({
      levelIndex,
      levelName: `${level.subtitle} · ${level.name}`,
      found: found.size,
      total: level.differences.length,
      left: level.differences.length - found.size,
      seconds: totalSeconds(),
      parSeconds: level.parSeconds,
      mistakes,
      hintsLeft,
    });
  }

  function startLevel(index) {
    levelIndex = index;
    level = LEVELS[index];
    found = new Set();
    foundAt = new Map();
    mistakes = 0;
    hintsLeft = 3;
    elapsedMs = 0;
    penaltyMs = 0;
    finished = false;
    paused = false;
    particles = [];
    floatingLabels = [];
    wrongMarks = [];
    hintPulse = null;
    emitHud();
  }

  function setRunning(value) {
    running = value;
    lastFrameAt = performance.now();
  }

  function setPaused(value) {
    paused = value;
    lastFrameAt = performance.now();
  }

  function burst(x, y) {
    const colours = ['#ffd166', '#ff8ac2', '#4ad2a2', '#fff3cf', '#ff9a3c'];
    for (let i = 0; i < 26; i += 1) {
      const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 0.05 + Math.random() * 0.16;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.05,
        born: performance.now(),
        life: 620 + Math.random() * 380,
        size: 2 + Math.random() * 3.4,
        colour: colours[i % colours.length],
      });
    }
  }

  function handleClick(panelX, panelY) {
    if (!running || paused || finished) return;
    const now = performance.now();
    const hit = level.differences.find((difference) => {
      if (found.has(difference.id)) return false;
      const dx = panelX - difference.x;
      const dy = panelY - difference.y;
      return dx * dx + dy * dy <= difference.r * difference.r;
    });
    if (hit) {
      found.add(hit.id);
      foundAt.set(hit.id, now);
      burst(hit.x, hit.y);
      floatingLabels.push({ text: hit.label, x: hit.x, y: hit.y, born: now });
      playFind(found.size - 1);
      if (hintPulse && hintPulse.id === hit.id) hintPulse = null;
      emitHud();
      if (found.size === level.differences.length) {
        finished = true;
        const stars = mistakes === 0 && totalSeconds() <= level.parSeconds
          ? 3
          : totalSeconds() <= level.parSeconds * 1.6 && mistakes <= 3 ? 2 : 1;
        setTimeout(() => onLevelComplete({
          levelIndex,
          seconds: totalSeconds(),
          parSeconds: level.parSeconds,
          mistakes,
          stars,
          isLast: levelIndex === LEVELS.length - 1,
        }), 650);
      }
      return;
    }
    const alreadyFound = level.differences.some((difference) => {
      if (!found.has(difference.id)) return false;
      const dx = panelX - difference.x;
      const dy = panelY - difference.y;
      return dx * dx + dy * dy <= difference.r * difference.r;
    });
    if (alreadyFound) return;
    mistakes += 1;
    penaltyMs += 5000;
    wrongMarks.push({ x: panelX, y: panelY, born: now });
    shakeUntil = now + 320;
    playMistake();
    emitHud();
  }

  function useHint() {
    if (!running || paused || finished || hintsLeft <= 0) return false;
    const remaining = level.differences.filter((difference) => !found.has(difference.id));
    if (!remaining.length) return false;
    const pick = remaining[Math.floor(Math.random() * remaining.length)];
    hintsLeft -= 1;
    hintPulse = { id: pick.id, x: pick.x, y: pick.y, born: performance.now() };
    playHint();
    emitHud();
    return true;
  }

  function drawMarkers(ctx, now) {
    for (const difference of level.differences) {
      if (!found.has(difference.id)) continue;
      const age = now - (foundAt.get(difference.id) || now);
      const pop = age < 380 ? 1 + Math.sin((age / 380) * Math.PI) * 0.45 : 1;
      const radius = Math.max(17, difference.r * 0.72) * pop;
      ctx.save();
      ctx.strokeStyle = '#37e08b';
      ctx.lineWidth = 4;
      ctx.shadowColor = 'rgba(55,224,139,0.85)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(difference.x, difference.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#37e08b';
      ctx.beginPath();
      ctx.arc(difference.x + radius * 0.72, difference.y - radius * 0.72, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0c2e1e';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const bx = difference.x + radius * 0.72;
      const by = difference.y - radius * 0.72;
      ctx.moveTo(bx - 4.4, by + 0.4);
      ctx.lineTo(bx - 1.2, by + 3.8);
      ctx.lineTo(bx + 4.8, by - 3.6);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawEffects(ctx, now) {
    particles = particles.filter((particle) => now - particle.born < particle.life);
    for (const particle of particles) {
      const age = now - particle.born;
      const t = age / particle.life;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = particle.colour;
      ctx.beginPath();
      ctx.arc(
        particle.x + particle.vx * age,
        particle.y + particle.vy * age + 0.00012 * age * age,
        particle.size * (1 - t * 0.6),
        0, Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();
    }

    wrongMarks = wrongMarks.filter((mark) => now - mark.born < 650);
    for (const mark of wrongMarks) {
      const t = (now - mark.born) / 650;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = '#ff5470';
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      const arm = 11 + t * 5;
      ctx.beginPath();
      ctx.moveTo(mark.x - arm, mark.y - arm);
      ctx.lineTo(mark.x + arm, mark.y + arm);
      ctx.moveTo(mark.x + arm, mark.y - arm);
      ctx.lineTo(mark.x - arm, mark.y + arm);
      ctx.stroke();
      ctx.restore();
    }

    if (hintPulse) {
      const age = now - hintPulse.born;
      if (age > 2600) {
        hintPulse = null;
      } else {
        for (let ring = 0; ring < 3; ring += 1) {
          const phase = ((age / 850) + ring / 3) % 1;
          ctx.save();
          ctx.globalAlpha = (1 - phase) * 0.9;
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 3.6;
          ctx.shadowColor = 'rgba(255,209,102,0.9)';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(hintPulse.x, hintPulse.y, 14 + phase * 40, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  function drawFloatingLabels(ctx, now) {
    floatingLabels = floatingLabels.filter((label) => now - label.born < 2100);
    for (const label of floatingLabels) {
      const age = now - label.born;
      const rise = Math.min(26, age / 34);
      const alpha = age < 240 ? age / 240 : age > 1600 ? 1 - (age - 1600) / 500 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = '600 15px system-ui, sans-serif';
      const width = ctx.measureText(label.text).width + 22;
      const x = Math.min(Math.max(label.x - width / 2, 6), PANEL_WIDTH - width - 6);
      const y = Math.max(10, label.y - 58 - rise);
      ctx.fillStyle = 'rgba(18,10,38,0.88)';
      ctx.beginPath();
      ctx.roundRect(x, y, width, 27, 13);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,0.75)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ffe9b0';
      ctx.textAlign = 'center';
      ctx.fillText(label.text, x + width / 2, y + 18.5);
      ctx.restore();
    }
  }

  function drawHoverRing(ctx) {
    if (!hover || !running || paused || finished) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,233,176,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(hover.x, hover.y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function renderPanel(ctx, mods, now, isHoverPanel) {
    ctx.save();
    if (now < shakeUntil) {
      const shake = Math.sin(now / 16) * 3.2;
      ctx.translate(shake, 0);
    }
    drawScene(ctx, level, mods, now);
    drawMarkers(ctx, now);
    drawEffects(ctx, now);
    if (isHoverPanel) drawHoverRing(ctx);
    drawFloatingLabels(ctx, now);
    ctx.restore();
  }

  function frame(now) {
    if (running && !paused && !finished) {
      elapsedMs += now - lastFrameAt;
      if (Math.floor(elapsedMs / 250) !== Math.floor((elapsedMs - (now - lastFrameAt)) / 250)) emitHud();
    }
    lastFrameAt = now;
    renderPanel(leftCtx, EMPTY_MODS, now, hover && hover.panel === 'left');
    renderPanel(rightCtx, modsForRightPanel(), now, hover && hover.panel === 'right');
    requestAnimationFrame(frame);
  }

  function panelPoint(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * PANEL_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * PANEL_HEIGHT,
    };
  }

  for (const [canvas, panel] of [[leftCanvas, 'left'], [rightCanvas, 'right']]) {
    canvas.addEventListener('pointerdown', (event) => {
      const point = panelPoint(canvas, event);
      handleClick(point.x, point.y);
    });
    canvas.addEventListener('pointermove', (event) => {
      const point = panelPoint(canvas, event);
      hover = { ...point, panel };
    });
    canvas.addEventListener('pointerleave', () => {
      if (hover && hover.panel === panel) hover = null;
    });
  }

  startLevel(0);
  requestAnimationFrame(frame);

  return {
    startLevel,
    setRunning,
    setPaused,
    useHint,
    get levelIndex() { return levelIndex; },
    get isPaused() { return paused; },
    get isRunning() { return running; },
  };
}
