const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreValue = document.getElementById("scoreValue");
const speedValue = document.getElementById("speedValue");
const bestScoreValue = document.getElementById("bestScoreValue");
const restartBtn = document.getElementById("restartBtn");

// Auth elements
const userInfo = document.getElementById("userInfo");
const logoutBtn = document.getElementById("logoutBtn");
const authSection = document.getElementById("authSection");
const gameSection = document.getElementById("gameSection");
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const loginUsername = document.getElementById("loginUsername");
const loginPassword = document.getElementById("loginPassword");
const registerUsername = document.getElementById("registerUsername");
const registerPassword = document.getElementById("registerPassword");
const registerConfirmPassword = document.getElementById("registerConfirmPassword");
const loginBtn = document.getElementById("loginBtn");
const registerBtn = document.getElementById("registerBtn");
const loginError = document.getElementById("loginError");
const registerError = document.getElementById("registerError");

let currentUser = null;
let users = JSON.parse(localStorage.getItem("parkourUsers")) || {};
let gameLoopId = null;

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

let gameState = {
    playerY: GAME_HEIGHT - 200,
    playerVY: 0,
    onGround: false,
    platforms: [],
    score: 0,
    speed: 0.8,
    frame: 0,
    running: true,
    lastSpawn: 0,
    bestScore: 0,
    currentPlatform: null,
};

const player = {
    width: 52,
    height: 72,
    x: 120,
    color: "#72e3ff",
    jumpForce: -18,
    gravity: 0.6,
};

// Auth functions
function showAuthSection() {
    authSection.classList.remove("hidden");
    gameSection.classList.add("hidden");
    document.getElementById("userPanel").style.display = "none";
}

function showGameSection() {
    authSection.classList.add("hidden");
    gameSection.classList.remove("hidden");
    document.getElementById("userPanel").style.display = "flex";
    userInfo.textContent = `שלום, ${currentUser}`;
    bestScoreValue.textContent = users[currentUser].bestScore || 0;
}

function saveUsers() {
    localStorage.setItem("parkourUsers", JSON.stringify(users));
}

function registerUser(username, password) {
    if (users[username]) {
        return "שם המשתמש כבר קיים";
    }
    if (password.length < 4) {
        return "הסיסמה חייבת להיות באורך 4 תווים לפחות";
    }
    users[username] = {
        password: password,
        bestScore: 0,
        gamesPlayed: 0
    };
    saveUsers();
    return null;
}

function loginUser(username, password) {
    if (!users[username]) {
        return "שם המשתמש לא קיים";
    }
    if (users[username].password !== password) {
        return "סיסמה שגויה";
    }
    currentUser = username;
    users[currentUser].gamesPlayed++;
    saveUsers();
    return null;
}

function logoutUser() {
    if (gameLoopId) {
        cancelAnimationFrame(gameLoopId);
        gameLoopId = null;
    }
    currentUser = null;
    localStorage.removeItem("currentUser");
    showAuthSection();
}

function initAuth() {
    // Check if user is already logged in
    const savedUser = localStorage.getItem("currentUser");
    if (savedUser && users[savedUser]) {
        currentUser = savedUser;
        showGameSection();
        resetGame();
        loop();
    } else {
        showAuthSection();
    }

    // Tab switching
    loginTab.addEventListener("click", () => {
        loginTab.classList.add("active");
        registerTab.classList.remove("active");
        loginForm.classList.remove("hidden");
        registerForm.classList.add("hidden");
        loginError.textContent = "";
        registerError.textContent = "";
    });

    registerTab.addEventListener("click", () => {
        registerTab.classList.add("active");
        loginTab.classList.remove("active");
        registerForm.classList.remove("hidden");
        loginForm.classList.add("hidden");
        loginError.textContent = "";
        registerError.textContent = "";
    });

    // Login
    loginBtn.addEventListener("click", () => {
        const username = loginUsername.value.trim();
        const password = loginPassword.value;

        if (!username || !password) {
            loginError.textContent = "אנא מלא את כל השדות";
            return;
        }

        const error = loginUser(username, password);
        if (error) {
            loginError.textContent = error;
        } else {
            if (gameLoopId) {
                cancelAnimationFrame(gameLoopId);
            }
            localStorage.setItem("currentUser", currentUser);
            showGameSection();
            resetGame();
            loop();
        }
    });

    // Register
    registerBtn.addEventListener("click", () => {
        const username = registerUsername.value.trim();
        const password = registerPassword.value;
        const confirmPassword = registerConfirmPassword.value;

        if (!username || !password || !confirmPassword) {
            registerError.textContent = "אנא מלא את כל השדות";
            return;
        }

        if (password !== confirmPassword) {
            registerError.textContent = "הסיסמאות לא תואמות";
            return;
        }

        const error = registerUser(username, password);
        if (error) {
            registerError.textContent = error;
        } else {
            registerError.textContent = "";
            registerError.style.color = "#72e3ff";
            registerError.textContent = "ההרשמה הצליחה! כעת התחבר";
            setTimeout(() => {
                loginTab.click();
                loginUsername.value = username;
                loginPassword.value = "";
            }, 1500);
        }
    });

    // Logout
    logoutBtn.addEventListener("click", logoutUser);

    // Enter key support
    [loginUsername, loginPassword].forEach(input => {
        input.addEventListener("keypress", (e) => {
            if (e.key === "Enter") loginBtn.click();
        });
    });

    [registerUsername, registerPassword, registerConfirmPassword].forEach(input => {
        input.addEventListener("keypress", (e) => {
            if (e.key === "Enter") registerBtn.click();
        });
    });
}

function resetGame() {
    if (!currentUser) return;

    gameState.playerY = GAME_HEIGHT - 200;
    gameState.playerVY = 0;
    gameState.onGround = false;
    gameState.platforms = [];
    gameState.score = 0;
    gameState.speed = 0.8;
    gameState.frame = 0;
    gameState.running = true;
    gameState.lastSpawn = 0;
    gameState.bestScore = users[currentUser].bestScore || 0;
    scoreValue.textContent = gameState.score;
    speedValue.textContent = gameState.speed.toFixed(1);
    bestScoreValue.textContent = gameState.bestScore;
    spawnInitialPlatforms();
}

function spawnInitialPlatforms() {
    const initialPlatform = {
        x: 50,
        y: GAME_HEIGHT - 150,
        width: 200,
        height: 40,
        color: "#4a90e2",
    };
    gameState.platforms.push(initialPlatform);
    gameState.currentPlatform = initialPlatform;
}

function spawnPlatform() {
    const lastPlatform = gameState.platforms[gameState.platforms.length - 1];
    const gap = 150 + Math.random() * 100;
    const heightDiff = -30 + Math.random() * 60;
    const newY = Math.max(100, Math.min(GAME_HEIGHT - 200, lastPlatform.y + heightDiff));
    const width = 120 + Math.random() * 80;
    const platform = {
        x: lastPlatform.x + lastPlatform.width + gap,
        y: newY,
        width,
        height: 40,
        color: "#4a90e2",
    };
    gameState.platforms.push(platform);
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    gradient.addColorStop(0, "#1a1a2e");
    gradient.addColorStop(0.55, "#16213e");
    gradient.addColorStop(1, "#0f0f23");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // City skyline
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    for (let i = 0; i < 15; i++) {
        const height = 60 + Math.random() * 100;
        ctx.fillRect(50 + i * 60, GAME_HEIGHT - height, 40, height);
    }

    // Stars
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 20; i++) {
        ctx.beginPath();
        ctx.arc(50 + i * 45, 30 + (i % 3) * 20, 1, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawPlayer() {
    const y = gameState.playerY;
    ctx.save();
    ctx.translate(player.x + player.width / 2, y + player.height / 2);
    const tilt = Math.sin(gameState.frame * 0.08) * (gameState.onGround ? 0 : 0.15);
    ctx.rotate(tilt);
    ctx.fillStyle = player.color;
    ctx.fillRect(-player.width / 2, -player.height / 2, player.width, player.height);
    ctx.fillStyle = "#0f1f2c";
    ctx.fillRect(-player.width / 2 + 10, -player.height / 2 + 10, player.width - 20, player.height - 18);
    ctx.restore();
}

function drawPlatforms() {
    gameState.platforms.forEach(platform => {
        const glow = ctx.createLinearGradient(platform.x, platform.y, platform.x + platform.width, platform.y + platform.height);
        glow.addColorStop(0, "#5ba3f5");
        glow.addColorStop(1, "#2e86de");
        ctx.fillStyle = glow;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.fillRect(platform.x + 4, platform.y + 4, platform.width - 8, platform.height - 8);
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

    // Check platform collision
    gameState.onGround = false;
    for (const platform of gameState.platforms) {
        if (gameState.playerVY >= 0 &&
            gameState.playerY + player.height >= platform.y &&
            gameState.playerY + player.height <= platform.y + platform.height + 10 &&
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.width) {
            gameState.playerY = platform.y - player.height;
            gameState.playerVY = 0;
            gameState.onGround = true;
            gameState.currentPlatform = platform;
            break;
        }
    }

    // Move platforms
    gameState.platforms = gameState.platforms.map(platform => {
        platform.x -= 3 + gameState.speed;
        return platform;
    }).filter(platform => platform.x + platform.width > -50);

    // Spawn new platforms
    const lastPlatform = gameState.platforms[gameState.platforms.length - 1];
    if (lastPlatform && lastPlatform.x + lastPlatform.width < GAME_WIDTH + 200) {
        spawnPlatform();
    }

    // Score and speed increase
    if (gameState.frame % 10 === 0) {
        gameState.score += 1;
        if (gameState.score % 200 === 0) {
            gameState.speed = Math.min(2, gameState.speed + 0.1);
        }
    }

    scoreValue.textContent = gameState.score;
    speedValue.textContent = gameState.speed.toFixed(1);

    // Check if player fell
    if (gameState.playerY > GAME_HEIGHT) {
        gameOver();
    }
}

function gameOver() {
    gameState.running = false;
    if (currentUser && gameState.score > users[currentUser].bestScore) {
        users[currentUser].bestScore = gameState.score;
        saveUsers();
        bestScoreValue.textContent = gameState.score;
    }
}

function draw() {
    drawBackground();
    drawPlatforms();
    drawPlayer();
    drawGameStatus();
}

function loop() {
    update();
    draw();
    gameLoopId = requestAnimationFrame(loop);
}

function jump() {
    if (!currentUser) return;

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

initAuth();
