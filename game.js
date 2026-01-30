const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");

let CELL = 12; // tamaño en píxeles (se recalcula en resize)
let cols = 30,
  rows = 30;
let snake = [];
let food = {};
let dir = { x: 1, y: 0 }; // dirección en unidades de celda
let score = 0;
let tickInterval = 100; // ms
let loopId = null;
let lastTouch = null;

function resizeCanvas() {
  const pad = 24; // margen
  // calcular tamaño base según ancho disponible y altura
  let sizeBase = Math.min(window.innerWidth - pad, 480);
  // reducir un 10% para que el cuadro sea algo más pequeño
  let size = Math.floor(sizeBase * 0.9);
  size = Math.max(140, size); // mínimo razonable
  canvas.width = size;
  canvas.height = size;
  // grid de 30x30 adaptativo
  cols = 30;
  rows = 30;
  CELL = Math.floor(size / cols);
}

function randPos() {
  return {
    x: Math.floor(Math.random() * cols),
    y: Math.floor(Math.random() * rows),
  };
}

function placeFood() {
  let p;
  do {
    p = randPos();
  } while (snake.some((s) => s.x === p.x && s.y === p.y));
  food = p;
}

function initGame() {
  resizeCanvas();
  snake = [{ x: Math.floor(cols / 2), y: Math.floor(rows / 2) }];
  dir = { x: 1, y: 0 };
  score = 0;
  scoreEl.textContent = score;
  placeFood();
  if (loopId) clearInterval(loopId);
  loopId = setInterval(tick, tickInterval);
}

function drawRoundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

function tick() {
  // mover
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
  snake.unshift(head);

  // comer
  if (head.x === food.x && head.y === food.y) {
    score++;
    scoreEl.textContent = score;
    placeFood();
  } else {
    snake.pop();
  }

  // colisiones
  if (
    head.x < 0 ||
    head.y < 0 ||
    head.x >= cols ||
    head.y >= rows ||
    snake.slice(1).some((p) => p.x === head.x && p.y === head.y)
  ) {
    // game over visual
    flashGameOver();
    initGame();
  }
  draw();
}

function draw() {
  // fondo
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // grid (sutil)
  ctx.fillStyle = "#04040a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // comida
  ctx.save();
  ctx.fillStyle = "rgba(255,77,255,0.95)";
  ctx.shadowColor = "rgba(255,77,255,0.8)";
  ctx.shadowBlur = 12;
  const fx = food.x * CELL,
    fy = food.y * CELL;
  ctx.beginPath();
  ctx.arc(fx + CELL / 2, fy + CELL / 2, CELL * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // serpiente
  for (let i = 0; i < snake.length; i++) {
    const part = snake[i];
    const x = part.x * CELL,
      y = part.y * CELL;
    const grad = ctx.createLinearGradient(x, y, x + CELL, y + CELL);
    grad.addColorStop(0, "rgba(0,245,255,0.95)");
    grad.addColorStop(1, "rgba(124,255,95,0.95)");
    ctx.fillStyle = grad;
    ctx.shadowColor = "rgba(0,245,255,0.2)";
    ctx.shadowBlur = 8;
    drawRoundedRect(x + 2, y + 2, CELL - 4, CELL - 4, 6);
  }
}

function flashGameOver() {
  // simple flash
  const prev = canvas.style.boxShadow;
  canvas.style.boxShadow = "0 0 40px rgba(255,77,255,0.8)";
  setTimeout(() => (canvas.style.boxShadow = prev), 300);
}

// controles por teclado
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp") setDir(0, -1);
  if (e.key === "ArrowDown") setDir(0, 1);
  if (e.key === "ArrowLeft") setDir(-1, 0);
  if (e.key === "ArrowRight") setDir(1, 0);
});

function setDir(x, y) {
  // evitar invertir 180°
  if (
    snake.length > 1 &&
    snake[1].x === snake[0].x + x &&
    snake[1].y === snake[0].y + y
  )
    return;
  dir = { x, y };
}

// botones táctiles
document
  .getElementById("btn-up")
  .addEventListener("pointerdown", () => setDir(0, -1));
document
  .getElementById("btn-down")
  .addEventListener("pointerdown", () => setDir(0, 1));
document
  .getElementById("btn-left")
  .addEventListener("pointerdown", () => setDir(-1, 0));
document
  .getElementById("btn-right")
  .addEventListener("pointerdown", () => setDir(1, 0));

// swipe en el canvas
canvas.addEventListener("touchstart", (e) => {
  const t = e.touches[0];
  lastTouch = { x: t.clientX, y: t.clientY };
});
canvas.addEventListener("touchend", (e) => {
  if (!lastTouch) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - lastTouch.x,
    dy = t.clientY - lastTouch.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    if (dx > 20) setDir(1, 0);
    else if (dx < -20) setDir(-1, 0);
  } else {
    if (dy > 20) setDir(0, 1);
    else if (dy < -20) setDir(0, -1);
  }
  lastTouch = null;
});

// acciones start/pause/restart
document.getElementById("start").addEventListener("click", () => {
  if (!loopId) loopId = setInterval(tick, tickInterval);
});
document.getElementById("pause").addEventListener("click", () => {
  if (loopId) {
    clearInterval(loopId);
    loopId = null;
  }
});
document.getElementById("restart").addEventListener("click", initGame);

// ensure canvas resizes when window changes
window.addEventListener("resize", () => {
  resizeCanvas();
  draw();
});

// iniciar cuando cargue la página
initGame();
