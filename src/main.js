import "./style.css";

let CELL_SIZE = 8;
let CELL_GAP = 2;
let CELL_STEP = CELL_SIZE + CELL_GAP;

const PUSH_RADIUS = 8;
const PUSH_FORCE = 1.8;
const SPRING = 0.08;
const DAMPING = 0.82;

const GRID_COLOR = "#000";
const CHAR_COLOR = "#f4f4f5";
const ASCII_CHARS = ".:+*#@%1207";
const ALPHA_THRESHOLD = 0.1;

const canvas = document.querySelector("#grid");
const ctx = canvas.getContext("2d", { alpha: true });
const logoImg = document.querySelector("#source");
const glow = document.querySelector(".cursor-glow");

let dpr = window.devicePixelRatio || 1;
let cols = 0;
let rows = 0;
let cells = [];

let mouse = {
  col: -999,
  row: -999,
  x: -999,
  y: -999,
  active: false,
};

function setupCanvas() {
  CELL_SIZE = window.innerWidth < 768 ? 4 : 8;
  CELL_GAP = window.innerWidth < 768 ? 1 : 2;
  CELL_STEP = CELL_SIZE + CELL_GAP;

  dpr = window.devicePixelRatio || 1;

  cols = Math.floor(window.innerWidth / CELL_STEP);
  rows = Math.floor(window.innerHeight / CELL_STEP);

  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;

  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function sampleLogoIntoCells() {
  const rect = logoImg.getBoundingClientRect();

  const logoCols = Math.ceil(rect.width / CELL_STEP);
  const logoRows = Math.ceil(rect.height / CELL_STEP);

  const startCol = Math.floor(rect.left / CELL_STEP);
  const startRow = Math.floor(rect.top / CELL_STEP);

  const sampleCanvas = document.createElement("canvas");
  const sampleCtx = sampleCanvas.getContext("2d", {
    willReadFrequently: true,
  });

  sampleCanvas.width = logoCols;
  sampleCanvas.height = logoRows;

  sampleCtx.clearRect(0, 0, logoCols, logoRows);
  sampleCtx.drawImage(logoImg, 0, 0, logoCols, logoRows);

  const { data } = sampleCtx.getImageData(0, 0, logoCols, logoRows);

  cells = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const inLogo =
        col >= startCol &&
        col < startCol + logoCols &&
        row >= startRow &&
        row < startRow + logoRows;

      let isFit = false;
      let char = " ";

      if (inLogo) {
        const localCol = col - startCol;
        const localRow = row - startRow;
        const idx = (localRow * logoCols + localCol) * 4;

        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3] / 255;

        const brightness = (r * 0.299 + g * 0.587 + b * 0.114) / 255;

        isFit = a > ALPHA_THRESHOLD;

        if (isFit) {
          const charIndex = Math.min(
            ASCII_CHARS.length - 1,
            Math.floor((1 - brightness) * ASCII_CHARS.length),
          );

          char = ASCII_CHARS[charIndex];
        }
      }

      cells.push({
        col,
        row,
        char,
        isFit,
        offsetX: 0,
        offsetY: 0,
        velX: 0,
        velY: 0,
      });
    }
  }
}

function updatePhysics() {
  for (const cell of cells) {
    if (!cell.isFit) continue;

    if (mouse.active) {
      const dx = cell.col + cell.offsetX - mouse.col;
      const dy = cell.row + cell.offsetY - mouse.row;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < PUSH_RADIUS && dist > 0.001) {
        const force = (1 - dist / PUSH_RADIUS) * PUSH_FORCE;

        cell.velX += (dx / dist) * force;
        cell.velY += (dy / dist) * force;
      }
    }

    cell.velX += -cell.offsetX * SPRING;
    cell.velY += -cell.offsetY * SPRING;

    cell.velX *= DAMPING;
    cell.velY *= DAMPING;

    cell.offsetX += cell.velX;
    cell.offsetY += cell.velY;
  }
}

function scrambleChars() {
  for (const cell of cells) {
    if (cell.isFit && Math.random() > 0.88) {
      cell.char = ASCII_CHARS[Math.floor(Math.random() * ASCII_CHARS.length)];
    }
  }
}

function renderFrame() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  ctx.fillStyle = GRID_COLOR;

  for (const cell of cells) {
    ctx.fillRect(
      cell.col * CELL_STEP,
      cell.row * CELL_STEP,
      CELL_SIZE,
      CELL_SIZE,
    );
  }

  ctx.fillStyle = CHAR_COLOR;
  ctx.font = `bold ${CELL_SIZE + 2}px monospace`;
  ctx.textBaseline = "top";
  ctx.textAlign = "center";

  for (const cell of cells) {
    if (!cell.isFit) continue;

    const x = (cell.col + cell.offsetX) * CELL_STEP;
    const y = (cell.row + cell.offsetY) * CELL_STEP;

    ctx.fillText(cell.char, x + CELL_SIZE / 2, y);
  }
}

function animate() {
  updatePhysics();
  scrambleChars();
  renderFrame();
  requestAnimationFrame(animate);
}

function init() {
  setupCanvas();
  sampleLogoIntoCells();
  renderFrame();
}

window.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.col = e.clientX / CELL_STEP;
  mouse.row = e.clientY / CELL_STEP;
  mouse.active = true;

  glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
});

window.addEventListener("mouseleave", () => {
  mouse.col = -999;
  mouse.row = -999;
  mouse.active = false;
});

window.addEventListener("resize", init);

if (logoImg.complete) {
  init();
} else {
  logoImg.addEventListener("load", init);
}

animate();
