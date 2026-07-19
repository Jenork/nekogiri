const robinhoodChain = {
  chainId: "0x1237",
  chainName: "Robinhood Chain",
  nativeCurrency: {
    name: "Ether",
    symbol: "ETH",
    decimals: 18,
  },
  rpcUrls: ["https://rpc.mainnet.chain.robinhood.com"],
  blockExplorerUrls: ["https://robinhoodchain.blockscout.com"],
};

const addChainButton = document.querySelector("#add-chain");
const contractAddress = "0x48B4D907a23761301Aa8d26dC5DdaB29768e6ce1";
const copyContractButtons = document.querySelectorAll("[data-copy-contract]");

async function addRobinhoodChain() {
  if (!window.ethereum) {
    window.open("https://docs.robinhood.com/chain/connecting/", "_blank", "noopener,noreferrer");
    return;
  }

  addChainButton.disabled = true;
  addChainButton.querySelector("span").textContent = "Opening wallet";

  try {
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [robinhoodChain],
    });
    addChainButton.querySelector("span").textContent = "Network added";
  } catch (error) {
    addChainButton.querySelector("span").textContent = "Add Robinhood Chain";
    console.error(error);
  } finally {
    addChainButton.disabled = false;
  }
}

addChainButton?.addEventListener("click", addRobinhoodChain);

async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.setAttribute("readonly", "");
    textArea.style.position = "fixed";
    textArea.style.top = "-9999px";
    textArea.style.left = "-9999px";
    document.body.appendChild(textArea);
    textArea.select();
    textArea.setSelectionRange(0, text.length);

    const copied = document.execCommand("copy");
    textArea.remove();
    return copied;
  }
}

copyContractButtons.forEach((button) => {
  button.addEventListener("click", async () => {
    const label = button.querySelector("span");
    const initialText = label?.textContent ?? "Copy";

    const copied = await copyTextToClipboard(contractAddress);
    if (!copied) {
      const addressNode = button.closest(".contract-card")?.querySelector("code");

      if (addressNode) {
        const range = document.createRange();
        const selection = window.getSelection();

        range.selectNodeContents(addressNode);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    }

    if (label) label.textContent = copied ? "Copied" : "Selected";

    window.setTimeout(() => {
      if (label) label.textContent = initialText;
    }, 1400);
  });
});

const canvas = document.querySelector("#nekogiri-game");
const scoreNode = document.querySelector("#game-score");
const timeNode = document.querySelector("#game-time");
const startButton = document.querySelector("#game-start");

const game = {
  ctx: canvas?.getContext("2d"),
  width: 900,
  height: 420,
  running: false,
  score: 0,
  timeLeft: 30,
  lastFrame: 0,
  spawnTimer: 0,
  player: { x: 450, y: 346, width: 96, height: 74, speed: 520, direction: 0 },
  items: [],
};

const nekogiriSprite = new Image();
nekogiriSprite.src = "./assets/nekogiri-reference.png";
nekogiriSprite.addEventListener("load", () => drawGame());

const itemTypes = [
  { type: "onigiri", points: 10, radius: 24, speed: 145 },
  { type: "ikura", points: 15, radius: 18, speed: 175 },
  { type: "nori", points: -10, radius: 22, speed: 205 },
];

function setGameScore(value) {
  game.score = Math.max(0, value);
  if (scoreNode) scoreNode.textContent = String(game.score);
}

function setGameTime(value) {
  game.timeLeft = Math.max(0, value);
  if (timeNode) timeNode.textContent = String(Math.ceil(game.timeLeft));
}

function resetGame() {
  game.items = [];
  game.spawnTimer = 0;
  game.player.x = game.width / 2;
  setGameScore(0);
  setGameTime(30);
}

function startGame() {
  if (!canvas || !game.ctx) return;
  resetGame();
  game.running = true;
  game.lastFrame = performance.now();
  if (startButton) startButton.querySelector("span").textContent = "Restart";
  requestAnimationFrame(tick);
}

function spawnItem() {
  const template = itemTypes[Math.floor(Math.random() * itemTypes.length)];
  game.items.push({
    ...template,
    x: 34 + Math.random() * (game.width - 68),
    y: -34,
    spin: Math.random() * Math.PI,
    drift: -35 + Math.random() * 70,
  });
}

function updateGame(delta) {
  setGameTime(game.timeLeft - delta);
  game.spawnTimer -= delta;

  if (game.spawnTimer <= 0) {
    spawnItem();
    game.spawnTimer = Math.max(0.34, 0.82 - game.score / 420);
  }

  game.player.x += game.player.direction * game.player.speed * delta;
  game.player.x = Math.min(game.width - 54, Math.max(54, game.player.x));

  for (const item of game.items) {
    item.y += item.speed * delta;
    item.x += item.drift * delta;
    item.spin += delta * 2.4;
  }

  game.items = game.items.filter((item) => {
    const dx = item.x - game.player.x;
    const dy = item.y - game.player.y;
    const caught = Math.hypot(dx, dy) < item.radius + 24;

    if (caught) {
      setGameScore(game.score + item.points);
      return false;
    }

    return item.y < game.height + 42;
  });

  if (game.timeLeft <= 0) {
    game.running = false;
  }
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const nextX = x + width;
  const nextY = y + height;

  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(nextX - radius, y);
  ctx.quadraticCurveTo(nextX, y, nextX, y + radius);
  ctx.lineTo(nextX, nextY - radius);
  ctx.quadraticCurveTo(nextX, nextY, nextX - radius, nextY);
  ctx.lineTo(x + radius, nextY);
  ctx.quadraticCurveTo(x, nextY, x, nextY - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawOnigiri(x, y, scale = 1) {
  const ctx = game.ctx;
  if (!ctx) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = "#fffdf8";
  ctx.strokeStyle = "rgba(35, 36, 23, 0.18)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.quadraticCurveTo(62, -20, 48, 42);
  ctx.quadraticCurveTo(0, 62, -48, 42);
  ctx.quadraticCurveTo(-62, -20, 0, -54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#232417";
  ctx.fillRect(-28, 12, 56, 42);

  ctx.fillStyle = "#f2b9a4";
  ctx.beginPath();
  ctx.moveTo(-34, -20);
  ctx.lineTo(-54, -54);
  ctx.lineTo(-12, -36);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(34, -20);
  ctx.lineTo(54, -54);
  ctx.lineTo(12, -36);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#15120d";
  ctx.beginPath();
  ctx.arc(-18, -16, 5, 0, Math.PI * 2);
  ctx.arc(18, -16, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#15120d";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -4, 3, 0, Math.PI);
  ctx.moveTo(-8, 2);
  ctx.lineTo(-24, -1);
  ctx.moveTo(8, 2);
  ctx.lineTo(24, -1);
  ctx.stroke();

  ctx.fillStyle = "#ff6d2e";
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4 - row; col += 1) {
      ctx.beginPath();
      ctx.arc(-18 + col * 12 + row * 6, -40 + row * 10, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawNekogiriPlayer(x, y) {
  const ctx = game.ctx;
  if (!ctx) return;

  if (!nekogiriSprite.complete || !nekogiriSprite.naturalWidth) {
    drawOnigiri(x, y, 0.76);
    return;
  }

  const size = 46;
  const frame = 50;
  const frameX = x - frame / 2;
  const frameY = y - frame / 2;
  const sourceSize = Math.min(nekogiriSprite.naturalWidth, nekogiriSprite.naturalHeight);
  const sourceX = (nekogiriSprite.naturalWidth - sourceSize) / 2;
  const sourceY = (nekogiriSprite.naturalHeight - sourceSize) / 2;

  ctx.save();
  ctx.shadowColor = "rgba(21, 18, 13, 0.24)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#fffdf8";
  drawRoundedRect(ctx, frameX, frameY, frame, frame, 14);
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, x - size / 2, y - size / 2, size, size, 12);
  ctx.clip();
  ctx.drawImage(
    nekogiriSprite,
    sourceX,
    sourceY,
    sourceSize,
    sourceSize,
    x - size / 2,
    y - size / 2,
    size,
    size,
  );
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(21, 18, 13, 0.22)";
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, x - size / 2, y - size / 2, size, size, 12);
  ctx.stroke();
  ctx.restore();
}

function drawItem(item) {
  const ctx = game.ctx;
  if (!ctx) return;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.spin);

  if (item.type === "nori") {
    ctx.fillStyle = "#232417";
    ctx.fillRect(-22, -18, 44, 36);
    ctx.strokeStyle = "rgba(255,255,255,0.24)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.lineTo(12, 8);
    ctx.moveTo(2, -14);
    ctx.lineTo(18, 12);
    ctx.stroke();
  } else if (item.type === "ikura") {
    ctx.fillStyle = "#ff6d2e";
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI * 2 * i) / 6;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * 9, Math.sin(angle) * 8, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.arc(-3, -7, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "#fffdf8";
    ctx.strokeStyle = "rgba(35, 36, 23, 0.2)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(26, 22);
    ctx.lineTo(-26, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#232417";
    ctx.fillRect(-11, 4, 22, 22);
  }

  ctx.restore();
}

function drawGame() {
  const ctx = game.ctx;
  if (!ctx) return;

  ctx.clearRect(0, 0, game.width, game.height);

  ctx.fillStyle = "rgba(255, 249, 236, 0.55)";
  ctx.fillRect(0, game.height - 46, game.width, 46);

  for (const item of game.items) {
    drawItem(item);
  }

  drawNekogiriPlayer(game.player.x, game.player.y);

  if (!game.running) {
    ctx.fillStyle = "rgba(21, 18, 13, 0.62)";
    ctx.fillRect(0, 0, game.width, game.height);
    ctx.fillStyle = "#fffdf8";
    ctx.font = "900 42px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(game.timeLeft <= 0 ? "Round complete" : "Ready to play", game.width / 2, 180);
    ctx.font = "800 20px Arial, sans-serif";
    ctx.fillText("Catch rice. Dodge nori. Feed nekogiri.", game.width / 2, 220);
  }
}

function tick(now) {
  if (!game.running) {
    drawGame();
    return;
  }

  const delta = Math.min(0.033, (now - game.lastFrame) / 1000);
  game.lastFrame = now;
  updateGame(delta);
  drawGame();
  requestAnimationFrame(tick);
}

function movePlayerFromEvent(event) {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const clientX = event.touches?.[0]?.clientX ?? event.clientX;
  if (typeof clientX !== "number") return;
  const ratio = (clientX - rect.left) / rect.width;
  game.player.x = Math.min(game.width - 54, Math.max(54, ratio * game.width));
}

canvas?.addEventListener("pointermove", movePlayerFromEvent);
canvas?.addEventListener("pointerdown", movePlayerFromEvent);
canvas?.addEventListener("touchmove", (event) => {
  event.preventDefault();
  movePlayerFromEvent(event);
}, { passive: false });

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    game.player.direction = -1;
  }
  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    game.player.direction = 1;
  }
});

window.addEventListener("keyup", (event) => {
  if (["ArrowLeft", "ArrowRight", "a", "d"].includes(event.key.toLowerCase())) {
    game.player.direction = 0;
  }
});

startButton?.addEventListener("click", startGame);
drawGame();
