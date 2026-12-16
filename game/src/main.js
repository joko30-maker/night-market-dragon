// Boot and screen flow: wires the HUD to the hunt, shows the start card,
// pause, level-complete stars and the final win screen, and handles the
// keyboard shortcuts.

import { LEVELS } from './levels.js';
import { createGame } from './game.js';
import { playClick, playLevelComplete, playWin } from './audio.js';

const $ = (id) => document.getElementById(id);

const overlay = $('overlay');
const overlayTitle = $('overlay-title');
const overlayText = $('overlay-text');
const overlayStars = $('overlay-stars');
const overlayButtons = $('overlay-buttons');
const message = $('message');

let totalSecondsAllLevels = 0;
let totalMistakesAllLevels = 0;
let playing = false;

function formatClock(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function renderDots(found, total) {
  const dots = $('progress-dots');
  if (dots.childElementCount !== total) {
    dots.replaceChildren();
    for (let i = 0; i < total; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'dot';
      dots.append(dot);
    }
  }
  [...dots.children].forEach((dot, index) => {
    dot.classList.toggle('found', index < found);
  });
}

function onHud(state) {
  $('level-name').textContent = state.levelName;
  $('found-count').textContent = state.found;
  $('total-count').textContent = state.total;
  $('left-count').textContent = state.left;
  $('timer').textContent = formatClock(state.seconds);
  $('par-time').textContent = formatClock(state.parSeconds);
  $('mistakes').textContent = state.mistakes;
  $('hints-left').textContent = `(${state.hintsLeft})`;
  $('hint-btn').disabled = state.hintsLeft <= 0 || !playing;
  const parShare = Math.min(100, (state.seconds / state.parSeconds) * 100);
  $('par-fill').style.width = `${parShare}%`;
  renderDots(state.found, state.total);
}

function showOverlay({ title, text, stars = 0, buttons }) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlayStars.replaceChildren();
  if (stars > 0) {
    for (let i = 0; i < 3; i += 1) {
      const star = document.createElement('span');
      star.textContent = '★';
      if (i >= stars) star.className = 'dim';
      overlayStars.append(star);
    }
  }
  overlayButtons.replaceChildren();
  for (const button of buttons) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = button.label;
    if (button.secondary) element.className = 'secondary';
    element.addEventListener('click', () => {
      playClick();
      button.action();
    });
    overlayButtons.append(element);
  }
  overlay.classList.remove('hidden');
}

function hideOverlay() {
  overlay.classList.add('hidden');
}

const game = createGame({
  leftCanvas: $('panel-left'),
  rightCanvas: $('panel-right'),
  onHud,
  onLevelComplete: handleLevelComplete,
});

function beginLevel(index) {
  hideOverlay();
  message.textContent = '';
  game.startLevel(index);
  playing = true;
  game.setRunning(true);
  $('pause-btn').textContent = 'Pause';
  onHudRefresh();
}

function onHudRefresh() {
  $('hint-btn').disabled = false;
}

function handleLevelComplete(result) {
  playing = false;
  game.setRunning(false);
  totalSecondsAllLevels += result.seconds;
  totalMistakesAllLevels += result.mistakes;
  const level = LEVELS[result.levelIndex];
  if (result.isLast) {
    playWin();
    showOverlay({
      title: 'Festival Champion!',
      text: `You found every difference in all three markets.\nTotal time ${formatClock(totalSecondsAllLevels)} · ${totalMistakesAllLevels} mistakes\nThe little dragon bows to your sharp eyes.`,
      stars: result.stars,
      buttons: [
        { label: '▶  Play Again', action: () => { totalSecondsAllLevels = 0; totalMistakesAllLevels = 0; beginLevel(0); } },
        { label: 'Replay Level 3', secondary: true, action: () => beginLevel(2) },
      ],
    });
    return;
  }
  playLevelComplete();
  const next = LEVELS[result.levelIndex + 1];
  showOverlay({
    title: `${level.name} Complete!`,
    text: `All ${level.differences.length} differences found in ${formatClock(result.seconds)} (par ${formatClock(result.parSeconds)}), ${result.mistakes} mistakes.\nNext: ${next.subtitle} · ${next.name} — ${next.differences.length} differences, trickier ones.`,
    stars: result.stars,
    buttons: [
      { label: `Next: ${next.name}  ▶`, action: () => beginLevel(result.levelIndex + 1) },
      { label: 'Replay Level', secondary: true, action: () => beginLevel(result.levelIndex) },
    ],
  });
}

function showStart() {
  playing = false;
  game.setRunning(false);
  game.startLevel(0);
  showOverlay({
    title: 'Night Market Dragon',
    text: 'A little dragon is circling the lantern-lit market, and the picture on the right has quietly changed.\nFind every difference — click either picture to mark one. Wrong clicks cost +5 seconds. You have 3 hints per level.',
    buttons: [
      { label: '▶  Start Level 1', action: () => { totalSecondsAllLevels = 0; totalMistakesAllLevels = 0; beginLevel(0); } },
      { label: 'Level 2', secondary: true, action: () => beginLevel(1) },
      { label: 'Level 3', secondary: true, action: () => beginLevel(2) },
    ],
  });
}

function togglePause() {
  if (!playing) return;
  if (game.isPaused) {
    game.setPaused(false);
    hideOverlay();
    $('pause-btn').textContent = 'Pause';
  } else {
    game.setPaused(true);
    $('pause-btn').textContent = 'Resume';
    showOverlay({
      title: 'Paused',
      text: 'The lanterns wait for you. The timer is stopped.',
      buttons: [
        { label: '▶  Resume', action: togglePause },
        { label: 'Restart Level', secondary: true, action: () => beginLevel(game.levelIndex) },
      ],
    });
  }
}

let messageTimer = null;
function flashMessage(text) {
  message.textContent = text;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { message.textContent = ''; }, 2800);
}

$('hint-btn').addEventListener('click', () => {
  if (game.useHint()) flashMessage('Follow the golden rings…');
});
$('pause-btn').addEventListener('click', togglePause);
$('restart-btn').addEventListener('click', () => {
  if (playing || game.isPaused) beginLevel(game.levelIndex);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') {
    if (game.useHint()) flashMessage('Follow the golden rings…');
  } else if (key === 'r') {
    if (playing || game.isPaused) beginLevel(game.levelIndex);
  } else if (key === 'escape') {
    togglePause();
  }
});

showStart();
