const board = document.getElementById('game-board');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const gameOverModal = document.getElementById('game-over-modal');
const finalScoreElement = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');
const pauseOverlay = document.getElementById('pause-overlay');

const GRID_SIZE = 20;
const GAME_SPEED = 150; // ms

let snake = [{ x: 10, y: 10 }];
let apple = null;
let superGift = null;
let direction = { x: 0, y: 0 };
let nextDirection = { x: 0, y: 0 };
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let applesEaten = 0;
let gameInterval = null;
let giftTimeout = null;
let isGameRunning = false;
let isPaused = false;

highScoreElement.textContent = highScore;

function initGame() {
    snake = [{ x: 10, y: 10 }];
    direction = { x: 0, y: 0 };
    nextDirection = { x: 0, y: 0 };
    score = 0;
    applesEaten = 0;
    scoreElement.textContent = score;
    isGameRunning = true;
    isPaused = false;
    pauseOverlay.classList.add('hidden');

    if (superGift) {
        clearTimeout(giftTimeout);
        superGift = null;
    }

    gameOverModal.classList.add('hidden');
    spawnApple();
    draw();

    if (gameInterval) clearInterval(gameInterval);
    gameInterval = setInterval(gameLoop, GAME_SPEED);
}

function gameLoop() {
    if (!isGameRunning || isPaused) return;

    update();
    draw();
}

function togglePause() {
    if (!isGameRunning) return;
    isPaused = !isPaused;
    if (isPaused) {
        pauseOverlay.classList.remove('hidden');
    } else {
        pauseOverlay.classList.add('hidden');
    }
}

function update() {
    // Prevent reversing directly
    if (
        (nextDirection.x !== 0 && nextDirection.x !== -direction.x) ||
        (nextDirection.y !== 0 && nextDirection.y !== -direction.y) ||
        (direction.x === 0 && direction.y === 0) // Allow start
    ) {
        direction = nextDirection;
    }

    if (direction.x === 0 && direction.y === 0) return;

    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

    // Wall Collision
    if (head.x < 1 || head.x > GRID_SIZE || head.y < 1 || head.y > GRID_SIZE) {
        gameOver();
        return;
    }

    // Self Collision
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        gameOver();
        return;
    }

    snake.unshift(head);

    // Apple Collision
    if (apple && head.x === apple.x && head.y === apple.y) {
        score += 10;
        applesEaten++;
        scoreElement.textContent = score;
        spawnApple();

        // Check for Super Gift
        if (applesEaten % 3 === 0) {
            spawnSuperGift();
        }
    } else if (superGift && head.x === superGift.x && head.y === superGift.y) {
        // Super Gift Collision
        score += 100;
        scoreElement.textContent = score;
        clearTimeout(giftTimeout);
        superGift = null;
    } else {
        snake.pop();
    }
}

function draw() {
    // Keep the pause overlay if it exists, clear everything else
    const overlay = board.querySelector('.pause-overlay');
    board.innerHTML = '';
    if (overlay) board.appendChild(overlay);

    // Draw Snake
    snake.forEach((segment, index) => {
        const snakeElement = document.createElement('div');
        snakeElement.style.gridRowStart = segment.y;
        snakeElement.style.gridColumnStart = segment.x;
        snakeElement.classList.add('snake-segment');
        if (index === 0) snakeElement.classList.add('head');
        board.appendChild(snakeElement);
    });

    // Draw Apple
    if (apple) {
        const appleElement = document.createElement('div');
        appleElement.style.gridRowStart = apple.y;
        appleElement.style.gridColumnStart = apple.x;
        appleElement.classList.add('apple');
        board.appendChild(appleElement);
    }

    // Draw Super Gift
    if (superGift) {
        const giftElement = document.createElement('div');
        giftElement.style.gridRowStart = superGift.y;
        giftElement.style.gridColumnStart = superGift.x;
        giftElement.classList.add('super-gift');
        board.appendChild(giftElement);
    }
}

function spawnApple() {
    apple = getRandomPosition();
    // Ensure apple doesn't spawn on snake or super gift
    while (onSnake(apple) || (superGift && apple.x === superGift.x && apple.y === superGift.y)) {
        apple = getRandomPosition();
    }
}

function spawnSuperGift() {
    if (superGift) clearTimeout(giftTimeout);

    superGift = getRandomPosition();
    // Ensure gift doesn't spawn on snake or apple
    while (onSnake(superGift) || (apple && superGift.x === apple.x && superGift.y === apple.y)) {
        superGift = getRandomPosition();
    }

    giftTimeout = setTimeout(() => {
        if (!isPaused) { // Only clear if not paused? Or should timer pause too? 
            // For simplicity, let's let the timer run out even if paused, or we need more complex timer logic.
            // User didn't specify pause behavior for timer. Standard behavior is timer pauses.
            // Let's keep it simple for now: timer runs in background. 
            // Actually, to be nice, let's just clear it.
            superGift = null;
            draw();
        } else {
            // If paused, we might want to extend the timeout, but that's complex.
            // Let's just let it expire for now to avoid bugs, or maybe check in game loop.
            superGift = null;
            draw();
        }
    }, 5000);
}

function getRandomPosition() {
    return {
        x: Math.floor(Math.random() * GRID_SIZE) + 1,
        y: Math.floor(Math.random() * GRID_SIZE) + 1
    };
}

function onSnake(pos) {
    return snake.some(segment => segment.x === pos.x && segment.y === pos.y);
}

function gameOver() {
    isGameRunning = false;
    clearInterval(gameInterval);
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        highScoreElement.textContent = highScore;
    }
    finalScoreElement.textContent = score;
    gameOverModal.classList.remove('hidden');
}

window.addEventListener('keydown', e => {
    if (e.code === 'Space') {
        togglePause();
        return;
    }

    if (isPaused) return; // Don't allow movement while paused

    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            if (direction.y === 0) nextDirection = { x: 0, y: -1 };
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (direction.y === 0) nextDirection = { x: 0, y: 1 };
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (direction.x === 0) nextDirection = { x: -1, y: 0 };
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (direction.x === 0) nextDirection = { x: 1, y: 0 };
            break;
    }
});

restartBtn.addEventListener('click', initGame);

initGame();
