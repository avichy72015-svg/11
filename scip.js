const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreValue = document.getElementById("scoreValue");
const speedValue = document.getElementById("speedValue");
const restartBtn = document.getElementById("restartBtn");

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

let gameState = {
    playerY: GAME_HEIGHT - 110,
    playerVY: 0,
    onGround: true,
    obstacles: [],
    score: 0,
    speed: 1,
    frame: 0,
    running: true,
    lastSpawn: 0,
    bestScore: 0,
};

const player = {
    width: 52,
    height: 72,
    x: 120,
    color: "#72e3ff",
    jumpForce: -16,
    gravity: 0.85,
};

function resetGame() {
    gameState.playerY = GAME_HEIGHT - 110;
    gameState.playerVY = 0;
    gameState.onGround = true;
    gameState.obstacles = [];
    gameState.score = 0;
    gameState.speed = 1;
    gameState.frame = 0;
    gameState.running = true;
    gameState.lastSpawn = 0;
    scoreValue.textContent = gameState.score;
    speedValue.textContent = gameState.speed.toFixed(1);
}

function spawnObstacle() {
    const height = 40 + Math.random() * 60;
    const width = 36 + Math.random() * 40;
    const obstacle = {
        x: GAME_WIDTH + 40,
        y: GAME_HEIGHT - 86 - height,
        width,
        height,
        color: "#ff6b6b",
    };
    gameState.obstacles.push(obstacle);
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    gradient.addColorStop(0, "#0a1228");
    gradient.addColorStop(0.55, "#0c1837");
    gradient.addColorStop(1, "#060814");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = "rgba(255,255,255,0.04)";
    for (let i = 0; i < 22; i++) {
        const dash = 6 + (i % 2) * 4;
        ctx.fillRect(80 + i * 40, GAME_HEIGHT - 50, dash, 3);
    }

    ctx.fillStyle = "rgba(106, 148, 255, 0.16)";
    for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(140 + i * 130, 80 + (i % 2) * 30, 38, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawPlayer() {
    const y = gameState.playerY;
    ctx.save();
    ctx.translate(player.x + player.width / 2, y + player.height / 2);
    const tilt = Math.sin(gameState.frame * 0.08) * (gameState.onGround ? 0 : 0.12);
    ctx.rotate(tilt);
    ctx.fillStyle = player.color;
    ctx.fillRect(-player.width / 2, -player.height / 2, player.width, player.height);
    ctx.fillStyle = "#0f1f2c";
    ctx.fillRect(-player.width / 2 + 10, -player.height / 2 + 10, player.width - 20, player.height - 18);
    ctx.restore();
}

function drawObstacles() {
    gameState.obstacles.forEach(obs => {
        const glow = ctx.createLinearGradient(obs.x, obs.y, obs.x + obs.width, obs.y + obs.height);
        glow.addColorStop(0, "#ff7d7d");
        glow.addColorStop(1, "#ff4040");
        ctx.fillStyle = glow;
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(obs.x + 6, obs.y + 6, obs.width - 12, obs.height - 12);
    });
}

function drawGameStatus() {
    if (!gameState.running) {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        ctx.fillStyle = "#f7f7ff";
        ctx.font = "bold 44px Segoe UI";
        ctx.textAlign = "center";
        ctx.fillText("המשחק הסתיים!", GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);
        ctx.font = "22px Segoe UI";
        ctx.fillText(`ניקוד סופי: ${gameState.score}`, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 24);
        ctx.fillText(`לחץ על 'התחל מחדש' או רווח כדי לשחק שוב`, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 60);
    }
}

function update() {
    if (!gameState.running) return;

    gameState.frame += 1;
    gameState.playerVY += player.gravity;
    gameState.playerY += gameState.playerVY;

    if (gameState.playerY >= GAME_HEIGHT - 110) {
        gameState.playerY = GAME_HEIGHT - 110;
        gameState.playerVY = 0;
        gameState.onGround = true;
    } else {
        gameState.onGround = false;
    }

    gameState.obstacles = gameState.obstacles.map(obs => {
        obs.x -= 6 + gameState.speed * 2;
        return obs;
    }).filter(obs => obs.x + obs.width > -40);

    if (gameState.frame - gameState.lastSpawn > 90 - gameState.speed * 10) {
        spawnObstacle();
        gameState.lastSpawn = gameState.frame;
    }

    if (gameState.frame % 8 === 0) {
        gameState.score += 1;
        if (gameState.score % 100 === 0) {
            gameState.speed = Math.min(6, gameState.speed + 0.15);
        }
    }

    scoreValue.textContent = gameState.score;
    speedValue.textContent = gameState.speed.toFixed(1);

    checkCollisions();
}

function checkCollisions() {
    const playerBox = {
        x: player.x,
        y: gameState.playerY,
        width: player.width,
        height: player.height,
    };

    for (const obs of gameState.obstacles) {
        const collide = playerBox.x < obs.x + obs.width &&
            playerBox.x + playerBox.width > obs.x &&
            playerBox.y < obs.y + obs.height &&
            playerBox.y + playerBox.height > obs.y;
        if (collide) {
            gameOver();
            break;
        }
    }
}

function gameOver() {
    gameState.running = false;
    gameState.bestScore = Math.max(gameState.bestScore, gameState.score);
}

function draw() {
    drawBackground();
    drawPlayer();
    drawObstacles();
    drawGameStatus();
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

function jump() {
    if (!gameState.running) {
        resetGame();
        return;
    }
    if (gameState.onGround) {
        gameState.playerVY = player.jumpForce;
        gameState.onGround = false;
    }
}

window.addEventListener("keydown", (event) => {
    if (event.code === "Space") {
        event.preventDefault();
        jump();
    }
});

window.addEventListener("pointerdown", () => {
    jump();
});

restartBtn.addEventListener("click", resetGame);

resetGame();
loop();
