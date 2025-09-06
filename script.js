// ==== Game Elements ====
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score');
const phaseNameDisplay = document.getElementById('phase-name');
const gameMessages = document.getElementById('game-messages');
const startButton = document.getElementById('start-button');
const cursor = document.getElementById('cursor');

let isGameRunning = false;
let score = 0;
let mouseX = 0;
let mouseY = 0;
let lastMouseX = 0;
let lastMouseY = 0;
let gameStartTime;
let phaseStartTime;
let currentPhase;
let animationFrameId;

// ==== Canvas Resize ====
function resizeCanvas() {
    canvas.width = window.innerWidth * 0.9;
    canvas.height = window.innerHeight * 0.75;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ==== Mouse Control ====
document.body.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.style.left = `${mouseX}px`;
    cursor.style.top = `${mouseY}px`;
});
document.body.addEventListener('mouseenter', () => cursor.style.display = 'block');
document.body.addEventListener('mouseleave', () => cursor.style.display = 'none');
canvas.addEventListener('mousedown', () => cursor.style.backgroundColor = '#FFD700');
canvas.addEventListener('mouseup', () => cursor.style.backgroundColor = '#4CAF50');

// ==== Game Loop ====
function gameLoop(timestamp) {
    if (!isGameRunning) return;

    const phaseTimeElapsed = timestamp - phaseStartTime;
    const transitionDuration = 7000;

    if (phaseTimeElapsed > transitionDuration) {
        changePhase();
    }

    if (currentPhase.checkGameOver && currentPhase.checkGameOver()) {
        endGame();
        return;
    }

    currentPhase.update();
    currentPhase.draw();

    scoreDisplay.textContent = `Score: ${Math.floor(score)}`;
    animationFrameId = requestAnimationFrame(gameLoop);
}

// ==== Game State ====
function startGame() {
    gameMessages.style.display = 'none';
    isGameRunning = true;
    score = 0;
    lastMouseX = mouseX;
    lastMouseY = mouseY;
    gameStartTime = performance.now();
    changePhase();
    animationFrameId = requestAnimationFrame(gameLoop);
}

function endGame() {
    isGameRunning = false;
    cancelAnimationFrame(animationFrameId);
    gameMessages.style.display = 'flex';
    gameMessages.innerHTML = `
        <h2>Game Over!</h2>
        <p>Final Score: ${Math.floor(score)}</p>
        <button id="restart-button">Restart</button>
    `;
    document.getElementById('restart-button').addEventListener('click', startGame);
}

function changePhase() {
    const phases = [dodgePhase, paintPhase, spaceshipPhase, towerPhase, mazePhase];
    const previousPhase = currentPhase;
    let newPhase;
    do {
        newPhase = phases[Math.floor(Math.random() * phases.length)];
    } while (newPhase === previousPhase);

    currentPhase = newPhase;
    phaseNameDisplay.textContent = newPhase.name;
    phaseStartTime = performance.now();
    newPhase.setup();

    const velocity = Math.sqrt(Math.pow(mouseX - lastMouseX, 2) + Math.pow(mouseY - lastMouseY, 2));
    if (velocity > 150) {
        score += 100;
        showTemporaryMessage("🚀 Hyperspeed Bonus!", 1500, '#00ffcc');
    }
    lastMouseX = mouseX;
    lastMouseY = mouseY;
}

function showTemporaryMessage(message, duration, color = '#e94560') {
    const msgEl = document.createElement('div');
    msgEl.textContent = message;
    msgEl.style.cssText = `
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        color: ${color};
        font-size: 2rem;
        z-index: 1000;
        text-shadow: 2px 2px 5px #000;
        opacity: 0;
        transition: opacity 0.5s, transform 0.5s;
    `;
    document.body.appendChild(msgEl);
    setTimeout(() => {
        msgEl.style.opacity = '1';
        msgEl.style.transform = 'translate(-50%, -50%) scale(1.1)';
    }, 10);
    setTimeout(() => {
        msgEl.style.opacity = '0';
        msgEl.style.transform = 'translate(-50%, -50%) scale(0.9)';
    }, duration - 500);
    setTimeout(() => msgEl.remove(), duration);
}

// ==== Phases ====

// 1. Dodge the Debris
const dodgePhase = {
    name: "Dodge the Debris",
    objects: [],
    playerRadius: 10,
    setup() {
        this.objects = [];
    },
    update() {
        if (Math.random() < 0.05) {
            this.objects.push({
                x: Math.random() * canvas.width,
                y: -20,
                radius: 10 + Math.random() * 20,
                speed: 2 + Math.random() * 4
            });
        }
        this.objects.forEach(o => o.y += o.speed);
        this.objects = this.objects.filter(o => o.y < canvas.height + o.radius);
        score += 0.2;
    },
    draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(mouseX - canvas.offsetLeft, mouseY - canvas.offsetTop, this.playerRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FF4500';
        this.objects.forEach(o => {
            ctx.beginPath();
            ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
            ctx.fill();
        });
    },
    checkGameOver() {
        return this.objects.some(o => {
            const dx = (mouseX - canvas.offsetLeft) - o.x;
            const dy = (mouseY - canvas.offsetTop) - o.y;
            return Math.sqrt(dx * dx + dy * dy) < this.playerRadius + o.radius;
        });
    }
};

// 2. Paint Phase
const paintPhase = {
    name: "Uncover the Image",
    revealedPixels: [],
    setup() {
        this.revealedPixels = [];
    },
    update() {
        this.revealedPixels.push({ x: mouseX - canvas.offsetLeft, y: mouseY - canvas.offsetTop });
        score += 0.1;
    },
    draw() {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#00FF7F';
        this.revealedPixels.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
            ctx.fill();
        });
    }
};

// 3. Spaceship Phase
const spaceshipPhase = {
    name: "Navigate the Asteroids",
    asteroids: [],
    playerSize: 15,
    setup() {
        this.asteroids = [];
    },
    update() {
        if (Math.random() < 0.04) {
            this.asteroids.push({
                x: Math.random() * canvas.width,
                y: -20,
                size: 15 + Math.random() * 20,
                speed: 2 + Math.random() * 3
            });
        }
        this.asteroids.forEach(a => a.y += a.speed);
        this.asteroids = this.asteroids.filter(a => a.y < canvas.height + a.size);
        score += 0.3;
    },
    draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#87CEEB';
        ctx.beginPath();
        ctx.moveTo(mouseX - canvas.offsetLeft, mouseY - canvas.offsetTop - this.playerSize);
        ctx.lineTo(mouseX - canvas.offsetLeft - this.playerSize, mouseY - canvas.offsetTop + this.playerSize);
        ctx.lineTo(mouseX - canvas.offsetLeft + this.playerSize, mouseY - canvas.offsetTop + this.playerSize);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#A52A2A';
        this.asteroids.forEach(a => {
            ctx.beginPath();
            ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
            ctx.fill();
        });
    },
    checkGameOver() {
        return this.asteroids.some(a => {
            const dx = (mouseX - canvas.offsetLeft) - a.x;
            const dy = (mouseY - canvas.offsetTop) - a.y;
            return Math.sqrt(dx * dx + dy * dy) < this.playerSize + a.size;
        });
    }
};

// 4. Tower Balance Phase
const towerPhase = {
    name: "Balance the Tower",
    blockX: 0,
    blockY: 0,
    blockWidth: 50,
    blockHeight: 20,
    platformY: 0,
    setup() {
        this.blockX = canvas.width / 2;
        this.blockY = canvas.height / 2;
        this.platformY = canvas.height - 30;
    },
    update() {
        this.blockY += 2;
        if (this.blockY + this.blockHeight > this.platformY &&
            this.blockX > mouseX - canvas.offsetLeft - 50 &&
            this.blockX < mouseX - canvas.offsetLeft + 50) {
            this.blockY = this.platformY - this.blockHeight;
            score += 0.5;
        }
    },
    draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#FF69B4';
        ctx.fillRect(this.blockX - this.blockWidth / 2, this.blockY, this.blockWidth, this.blockHeight);
        ctx.fillStyle = '#32CD32';
        ctx.fillRect(mouseX - canvas.offsetLeft - 50, this.platformY, 100, 20);
    },
    checkGameOver() {
        return this.blockY > canvas.height;
    }
};

// 5. Maze Phase
const mazePhase = {
    name: "The Endless Maze",
    walls: [],
    playerRadius: 8,
    setup() {
        this.walls = [];
        for (let i = 0; i < 5; i++) {
            this.walls.push({
                x: Math.random() * canvas.width,
                y: i * 100,
                width: 200,
                height: 20
            });
        }
    },
    update() {
        this.walls.forEach(w => w.y += 2);
        this.walls = this.walls.filter(w => w.y < canvas.height);
        if (Math.random() < 0.02) {
            this.walls.push({
                x: Math.random() * (canvas.width - 200),
                y: -20,
                width: 200,
                height: 20
            });
        }
        score += 0.4;
    },
    draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#1E90FF';
        ctx.beginPath();
        ctx.arc(mouseX - canvas.offsetLeft, mouseY - canvas.offsetTop, this.playerRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8B0000';
        this.walls.forEach(w => {
            ctx.fillRect(w.x, w.y, w.width, w.height);
        });
    },
    checkGameOver() {
        return this.walls.some(w => {
            return (mouseX - canvas.offsetLeft > w.x &&
                mouseX - canvas.offsetLeft < w.x + w.width &&
                mouseY - canvas.offsetTop > w.y &&
                mouseY - canvas.offsetTop < w.y + w.height);
        });
    }
};

// ==== Start ====
startButton.addEventListener('click', startGame);
