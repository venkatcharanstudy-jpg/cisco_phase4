const canvas = document.querySelector('#board');
const context = canvas.getContext('2d');
const scoreDisplay = document.querySelector('#score');
const bestDisplay = document.querySelector('#best');
const playButton = document.querySelector('#play-button');
const restartButton = document.querySelector('#restart-button');
const overlay = document.querySelector('#overlay');
const overlayKicker = document.querySelector('#overlay-kicker');
const overlayTitle = document.querySelector('#overlay-title');
const overlayButton = document.querySelector('#overlay-button');
const boardWrap = document.querySelector('#board-wrap');

const gridSize = 20;
const cellSize = canvas.width / gridSize;
const directions = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

let snake;
let direction;
let nextDirection;
let food;
let score;
let best = 0;
let state = 'ready';
let timer = null;
let touchStart = null;

try { best = Number(localStorage.getItem('snake-club-best')) || 0; } catch (error) { best = 0; }

function updateScores() {
  scoreDisplay.textContent = String(score).padStart(2, '0');
  bestDisplay.textContent = String(best).padStart(2, '0');
}

function placeFood() {
  const empty = [];
  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      if (!snake.some(segment => segment.x === x && segment.y === y)) empty.push({ x, y });
    }
  }
  return empty.length ? empty[Math.floor(Math.random() * empty.length)] : null;
}

function reset() {
  clearInterval(timer);
  timer = null;
  snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
  direction = directions.right;
  nextDirection = directions.right;
  score = 0;
  food = placeFood();
  state = 'ready';
  updateScores();
  draw();
}

function draw() {
  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      context.fillStyle = (x + y) % 2 === 0 ? '#345744' : '#31523f';
      context.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
    }
  }
  if (food) {
    const centerX = (food.x + 0.5) * cellSize;
    const centerY = (food.y + 0.55) * cellSize;
    context.fillStyle = '#ee8763';
    context.beginPath();
    context.arc(centerX, centerY, cellSize * 0.33, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d3ec8b';
    context.beginPath();
    context.ellipse(centerX + 4, centerY - 11, 5, 2.5, -0.6, 0, Math.PI * 2);
    context.fill();
  }
  snake.forEach((segment, index) => {
    context.fillStyle = index === 0 ? '#e1f4a3' : '#bbdc7c';
    context.beginPath();
    context.roundRect(segment.x * cellSize + 2, segment.y * cellSize + 2, cellSize - 4, cellSize - 4, 8);
    context.fill();
  });
  const head = snake[0];
  const centerX = (head.x + 0.5) * cellSize;
  const centerY = (head.y + 0.5) * cellSize;
  const forwardX = direction.x * 5;
  const forwardY = direction.y * 5;
  context.fillStyle = '#203b32';
  for (const side of [-1, 1]) {
    context.beginPath();
    context.arc(centerX + forwardX + direction.y * side * 5, centerY + forwardY + direction.x * side * 5, 2, 0, Math.PI * 2);
    context.fill();
  }
}

function showOverlay(kicker, title, button) {
  overlayKicker.textContent = kicker;
  overlayTitle.textContent = title;
  overlayButton.firstChild.textContent = `${button} `;
  overlay.hidden = false;
}

function start() {
  if (state === 'over') reset();
  if (state === 'playing') return;
  state = 'playing';
  overlay.hidden = true;
  playButton.firstChild.textContent = 'Pause game ';
  timer = setInterval(tick, 140);
}

function pause() {
  if (state !== 'playing') return;
  clearInterval(timer);
  timer = null;
  state = 'paused';
  playButton.firstChild.textContent = 'Resume game ';
  showOverlay('TAKE YOUR TIME', 'Paused.', 'Resume');
}

function finish(won) {
  clearInterval(timer);
  timer = null;
  state = 'over';
  playButton.firstChild.textContent = 'Play again ';
  showOverlay(won ? 'INCREDIBLE WORK' : 'NICE RUN', won ? 'You did it!' : 'Game over.', 'Play again');
}

function tick() {
  direction = nextDirection;
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  const eating = food && head.x === food.x && head.y === food.y;
  const body = eating ? snake : snake.slice(0, -1);
  if (head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize || body.some(segment => segment.x === head.x && segment.y === head.y)) {
    finish(false);
    return;
  }
  snake.unshift(head);
  if (eating) {
    score += 1;
    if (score > best) {
      best = score;
      try { localStorage.setItem('snake-club-best', String(best)); } catch (error) {}
    }
    updateScores();
    food = placeFood();
    if (!food) {
      draw();
      finish(true);
      return;
    }
  } else {
    snake.pop();
  }
  draw();
}

function turn(name) {
  const next = directions[name];
  if (state !== 'playing' || !next || nextDirection !== direction) return;
  if (next.x === -direction.x && next.y === -direction.y) return;
  nextDirection = next;
}

playButton.addEventListener('click', () => state === 'playing' ? pause() : start());
overlayButton.addEventListener('click', start);
restartButton.addEventListener('click', () => { reset(); start(); });
document.querySelectorAll('[data-direction]').forEach(button => {
  button.addEventListener('click', () => turn(button.dataset.direction));
});
document.addEventListener('keydown', event => {
  const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (keys[key]) {
    event.preventDefault();
    turn(keys[key]);
  } else if (event.code === 'Space' && !event.repeat && event.target.tagName !== 'BUTTON') {
    event.preventDefault();
    if (state === 'playing') pause(); else start();
  }
});
boardWrap.addEventListener('touchstart', event => {
  const touch = event.changedTouches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });
boardWrap.addEventListener('touchend', event => {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  const deltaX = touch.clientX - touchStart.x;
  const deltaY = touch.clientY - touchStart.y;
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) >= 20) {
    turn(Math.abs(deltaX) > Math.abs(deltaY) ? (deltaX > 0 ? 'right' : 'left') : (deltaY > 0 ? 'down' : 'up'));
  }
  touchStart = null;
}, { passive: true });

reset();