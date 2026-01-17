// ==========================================
// SKY JUMP GAME - Mini Game Clone
// ==========================================

// Game Constants
const GAME_WIDTH = 400;
const GAME_HEIGHT = 700;
const BASE_GRAVITY = 0.15; // Slower gravity for smoother jump feel
const MAX_GRAVITY = 0.25; // Maximum gravity at higher levels
const BASE_JUMP_FORCE = -8.5; // Measured jump at start - just enough for one platform
const MAX_JUMP_FORCE = -12; // Higher jump at advanced levels
const SPRING_JUMP_MULTIPLIER = 1.5; // Spring platform jump boost
const BASE_MOVE_SPEED = 4; // Slower initial movement
const MAX_MOVE_SPEED = 7; // Maximum movement speed at higher levels
const PLATFORM_HEIGHT = 20;
const PLATFORM_MIN_WIDTH = 75;
const PLATFORM_MAX_WIDTH = 110;
const PLATFORM_GAP_MIN = 90; // More challenging gap
const PLATFORM_GAP_MAX = 140; // Requires movement to reach platforms
const COIN_SIZE = 25;
const COIN_SPAWN_CHANCE = 0.4;
const MOVING_PLATFORM_SPEED = 1.2;

// Platform Types
const PLATFORM_TYPES = {
    NORMAL: 'normal',
    CLOUD: 'cloud',
    SPRING: 'spring',
    MOVING: 'moving'
};

// Level backgrounds (every 5000 points)
const LEVELS = [
    { name: 'Laut', minScore: 0, colors: ['#001f3f', '#0074D9', '#7FDBFF'] },
    { name: 'Tanah', minScore: 5000, colors: ['#3D9970', '#2ECC40', '#8B4513'] },
    { name: 'Gunung', minScore: 10000, colors: ['#AAAAAA', '#DDDDDD', '#FFFFFF'] },
    { name: 'Langit', minScore: 15000, colors: ['#87CEEB', '#FFA751', '#E8985E'] },
    { name: 'Antariksa', minScore: 20000, colors: ['#0D0221', '#3D1A78', '#7B2CBF'] },
    { name: 'Neraka', minScore: 25000, colors: ['#1a0000', '#8B0000', '#FF4500'] },
    { name: 'Surga', minScore: 30000, colors: ['#FFD700', '#FFF8DC', '#FFFFFF'] }
];

// Game State
let canvas, ctx;
let gameState = 'start'; // start, playing, gameover
let score = 0;
let coins = 0;
let highScore = parseInt(localStorage.getItem('skyJumpHighScore')) || 0;

// Character
let character = {
    x: GAME_WIDTH / 2,
    y: GAME_HEIGHT - 150,
    width: 60,
    height: 60,
    velocityX: 0,
    velocityY: 0,
    isJumping: false,
    facingRight: true,
    image: null
};

// Platforms
let platforms = [];
let platformsPassedCount = 0;

// Coins
let coinItems = [];

// Particles
let particles = [];

// Input
let keys = {
    left: false,
    right: false
};

// DOM Elements
let startScreen, gameScreen, gameOverScreen;
let scoreDisplay, coinsDisplay;
let finalScoreDisplay, finalCoinsDisplay, finalHighScoreDisplay;
let highScoreDisplayStart;

// Audio System
let audioContext = null;
let isMusicPlaying = false;
let musicInterval = null;
let gainNode = null;

// ==========================================
// INITIALIZATION
// ==========================================

window.onload = function () {
    // Get DOM elements
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');

    startScreen = document.getElementById('startScreen');
    gameScreen = document.getElementById('gameScreen');
    gameOverScreen = document.getElementById('gameOverScreen');

    scoreDisplay = document.getElementById('score');
    coinsDisplay = document.getElementById('coins');

    finalScoreDisplay = document.getElementById('finalScore');
    finalCoinsDisplay = document.getElementById('finalCoins');
    finalHighScoreDisplay = document.getElementById('finalHighScore');
    highScoreDisplayStart = document.getElementById('highScoreDisplay');

    // Set canvas size
    canvas.width = GAME_WIDTH;
    canvas.height = GAME_HEIGHT;

    // Load character image
    character.image = new Image();
    character.image.src = 'assets/character.png';

    // Update high score display
    highScoreDisplayStart.textContent = highScore;

    // Setup event listeners
    setupEventListeners();

    // Start game loop (for background animation on start screen)
    requestAnimationFrame(gameLoop);
};

function setupEventListeners() {
    // Start button
    document.getElementById('startBtn').addEventListener('click', startGame);

    // Restart button
    document.getElementById('restartBtn').addEventListener('click', startGame);

    // Menu button
    document.getElementById('menuBtn').addEventListener('click', showStartScreen);

    // Keyboard controls
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    // Touch controls for mobile
    canvas.addEventListener('touchstart', handleTouch);
    canvas.addEventListener('touchmove', handleTouch);
    canvas.addEventListener('touchend', handleTouchEnd);
}

function handleKeyDown(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keys.left = true;
        character.facingRight = false;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keys.right = true;
        character.facingRight = true;
    }
    // Prevent scrolling
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
    }
}

function handleKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keys.left = false;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keys.right = false;
    }
}

function handleTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const touchX = touch.clientX - rect.left;

    if (touchX < GAME_WIDTH / 2) {
        keys.left = true;
        keys.right = false;
        character.facingRight = false;
    } else {
        keys.right = true;
        keys.left = false;
        character.facingRight = true;
    }
}

function handleTouchEnd(e) {
    keys.left = false;
    keys.right = false;
}

// ==========================================
// GAME STATES
// ==========================================

function showStartScreen() {
    gameState = 'start';
    startScreen.classList.remove('hidden');
    gameScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    highScoreDisplayStart.textContent = highScore;
}

function startGame() {
    gameState = 'playing';

    // Reset game
    score = 0;
    coins = 0;
    platformsPassedCount = 0;
    particles = [];

    // Reset character
    character.x = GAME_WIDTH / 2;
    character.y = GAME_HEIGHT - 150;
    character.velocityX = 0;
    character.velocityY = 0;

    // Generate initial platforms
    generateInitialPlatforms();

    // Generate initial coins
    generateCoins();

    // Update displays
    scoreDisplay.textContent = score;
    coinsDisplay.textContent = coins;

    // Show game screen
    startScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    gameOverScreen.classList.add('hidden');

    // Start audio
    initAudio();
    startBackgroundMusic();
}

function gameOver() {
    gameState = 'gameover';

    // Update high score
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('skyJumpHighScore', highScore);
    }

    // Update final displays
    finalScoreDisplay.textContent = score;
    finalCoinsDisplay.textContent = coins;
    finalHighScoreDisplay.textContent = highScore;

    // Show game over screen
    gameOverScreen.classList.remove('hidden');

    // Stop music and play game over sound
    stopBackgroundMusic();
    playGameOverSound();
}

// ==========================================
// PLATFORM GENERATION
// ==========================================

function generateInitialPlatforms() {
    platforms = [];

    // Starting platform (wide and centered, always normal)
    platforms.push({
        x: GAME_WIDTH / 2 - 75,
        y: GAME_HEIGHT - 100,
        width: 150,
        height: PLATFORM_HEIGHT,
        type: PLATFORM_TYPES.NORMAL,
        direction: 0,
        speed: 0
    });

    // Generate platforms going up
    let lastY = GAME_HEIGHT - 100;

    while (lastY > -GAME_HEIGHT) {
        lastY -= randomRange(PLATFORM_GAP_MIN, PLATFORM_GAP_MAX);
        const width = randomRange(PLATFORM_MIN_WIDTH, PLATFORM_MAX_WIDTH);
        const x = randomRange(20, GAME_WIDTH - width - 20);
        const platformData = getRandomPlatformType();

        platforms.push({
            x: x,
            y: lastY,
            width: width,
            height: PLATFORM_HEIGHT,
            type: platformData.type,
            direction: platformData.direction,
            speed: platformData.speed
        });
    }
}

function generateNewPlatform(minY) {
    const width = randomRange(PLATFORM_MIN_WIDTH, PLATFORM_MAX_WIDTH);
    const x = randomRange(20, GAME_WIDTH - width - 20);
    const y = minY - randomRange(PLATFORM_GAP_MIN, PLATFORM_GAP_MAX);
    const platformData = getRandomPlatformType();

    platforms.push({
        x: x,
        y: y,
        width: width,
        height: PLATFORM_HEIGHT,
        type: platformData.type,
        direction: platformData.direction,
        speed: platformData.speed
    });

    // Chance to spawn coin
    if (Math.random() < COIN_SPAWN_CHANCE) {
        coinItems.push({
            x: x + width / 2 - COIN_SIZE / 2,
            y: y - 40,
            width: COIN_SIZE,
            height: COIN_SIZE,
            collected: false,
            rotation: 0
        });
    }
}

// Get random platform type based on current level/score
function getRandomPlatformType() {
    const level = getCurrentLevel();
    const rand = Math.random();

    // Higher levels have more special platforms
    const specialChance = Math.min(0.6, 0.2 + level * 0.05);

    if (rand > specialChance) {
        return { type: PLATFORM_TYPES.NORMAL, direction: 0, speed: 0 };
    }

    const typeRand = Math.random();
    if (typeRand < 0.3) {
        // Cloud platform - disappears after one use
        return { type: PLATFORM_TYPES.CLOUD, direction: 0, speed: 0 };
    } else if (typeRand < 0.5) {
        // Spring platform - bounces higher
        return { type: PLATFORM_TYPES.SPRING, direction: 0, speed: 0 };
    } else {
        // Moving platform
        const direction = Math.random() < 0.5 ? -1 : 1;
        const speed = MOVING_PLATFORM_SPEED + level * 0.2;
        return { type: PLATFORM_TYPES.MOVING, direction: direction, speed: speed };
    }
}

// Get current level based on score
function getCurrentLevel() {
    for (let i = LEVELS.length - 1; i >= 0; i--) {
        if (score >= LEVELS[i].minScore) {
            return i;
        }
    }
    return 0;
}

// Get dynamic jump force based on score
function getJumpForce() {
    const progress = Math.min(score / 30000, 1); // Max at 30000 score
    return BASE_JUMP_FORCE + (MAX_JUMP_FORCE - BASE_JUMP_FORCE) * progress;
}

// Get dynamic gravity based on score (slower at start, faster at higher levels)
function getGravity() {
    const progress = Math.min(score / 30000, 1); // Max at 30000 score
    return BASE_GRAVITY + (MAX_GRAVITY - BASE_GRAVITY) * progress;
}

// Get dynamic movement speed based on score
function getMoveSpeed() {
    const progress = Math.min(score / 30000, 1); // Max at 30000 score
    return BASE_MOVE_SPEED + (MAX_MOVE_SPEED - BASE_MOVE_SPEED) * progress;
}

function generateCoins() {
    coinItems = [];

    // Add coins above some platforms
    platforms.forEach((platform, index) => {
        if (index > 0 && Math.random() < COIN_SPAWN_CHANCE) {
            coinItems.push({
                x: platform.x + platform.width / 2 - COIN_SIZE / 2,
                y: platform.y - 40,
                width: COIN_SIZE,
                height: COIN_SIZE,
                collected: false,
                rotation: 0
            });
        }
    });
}

// ==========================================
// GAME LOGIC
// ==========================================

function update() {
    if (gameState !== 'playing') return;

    // Update moving platforms
    platforms.forEach(platform => {
        if (platform.type === PLATFORM_TYPES.MOVING) {
            platform.x += platform.direction * platform.speed;

            // Bounce off edges
            if (platform.x <= 10) {
                platform.x = 10;
                platform.direction = 1;
            } else if (platform.x + platform.width >= GAME_WIDTH - 10) {
                platform.x = GAME_WIDTH - platform.width - 10;
                platform.direction = -1;
            }
        }
    });

    // Horizontal movement with dynamic speed
    const currentMoveSpeed = getMoveSpeed();
    if (keys.left) {
        character.velocityX = -currentMoveSpeed;
    } else if (keys.right) {
        character.velocityX = currentMoveSpeed;
    } else {
        character.velocityX *= 0.85; // Slightly more friction for smoother stop
    }

    // Apply dynamic gravity (slower at start, faster at higher levels)
    character.velocityY += getGravity();

    // Update position
    character.x += character.velocityX;
    character.y += character.velocityY;

    // Screen wrap (left/right)
    if (character.x + character.width < 0) {
        character.x = GAME_WIDTH;
    } else if (character.x > GAME_WIDTH) {
        character.x = -character.width;
    }

    // Platform collision (only when falling)
    if (character.velocityY > 0) {
        platforms.forEach(platform => {
            if (platform.removed) return; // Skip removed platforms

            if (checkCollision(
                character.x + 10,
                character.y + character.height - 10,
                character.width - 20,
                10,
                platform.x,
                platform.y,
                platform.width,
                platform.height
            )) {
                // Calculate jump force based on platform type
                let jumpForce = getJumpForce();

                if (platform.type === PLATFORM_TYPES.SPRING) {
                    jumpForce *= SPRING_JUMP_MULTIPLIER;
                    createSpringParticles(character.x + character.width / 2, platform.y);
                    playSpringSound();
                } else if (platform.type === PLATFORM_TYPES.CLOUD) {
                    platform.removed = true; // Mark cloud for removal
                    createCloudParticles(character.x + character.width / 2, platform.y);
                    playJumpSound();
                } else {
                    createJumpParticles(character.x + character.width / 2, platform.y);
                    playJumpSound();
                }

                character.velocityY = jumpForce;
                character.isJumping = true;

                // If on moving platform, inherit platform's horizontal movement
                if (platform.type === PLATFORM_TYPES.MOVING) {
                    character.x += platform.direction * platform.speed * 0.5;
                }
            }
        });
    }

    // Remove cloud platforms that were stepped on
    platforms = platforms.filter(p => !p.removed);

    // Coin collection
    coinItems.forEach(coin => {
        if (!coin.collected && checkCollision(
            character.x, character.y, character.width, character.height,
            coin.x, coin.y, coin.width, coin.height
        )) {
            coin.collected = true;
            coins++;
            coinsDisplay.textContent = coins;

            // Create coin particles
            createCoinParticles(coin.x + COIN_SIZE / 2, coin.y + COIN_SIZE / 2);
            playCoinSound();
        }

        // Rotate coins
        coin.rotation += 0.1;
    });

    // Camera follow (scroll world down when character goes up)
    if (character.y < GAME_HEIGHT / 3) {
        const scrollAmount = GAME_HEIGHT / 3 - character.y;
        character.y = GAME_HEIGHT / 3;

        // Move platforms down
        platforms.forEach(platform => {
            platform.y += scrollAmount;
        });

        // Move coins down
        coinItems.forEach(coin => {
            coin.y += scrollAmount;
        });

        // Move particles down
        particles.forEach(particle => {
            particle.y += scrollAmount;
        });

        // Update score based on scroll
        score += Math.floor(scrollAmount);
        scoreDisplay.textContent = score;
    }

    // Remove platforms that are off screen (bottom)
    platforms = platforms.filter(platform => platform.y < GAME_HEIGHT + 50);

    // Remove collected coins and off-screen coins
    coinItems = coinItems.filter(coin => !coin.collected && coin.y < GAME_HEIGHT + 50);

    // Generate new platforms
    const highestPlatform = Math.min(...platforms.map(p => p.y));
    if (highestPlatform > -100) {
        generateNewPlatform(highestPlatform);
    }

    // Update particles
    updateParticles();

    // Game over check (fall off screen)
    if (character.y > GAME_HEIGHT + 50) {
        gameOver();
    }
}

function checkCollision(x1, y1, w1, h1, x2, y2, w2, h2) {
    return x1 < x2 + w2 &&
        x1 + w1 > x2 &&
        y1 < y2 + h2 &&
        y1 + h1 > y2;
}

// ==========================================
// PARTICLES
// ==========================================

function createJumpParticles(x, y) {
    for (let i = 0; i < 8; i++) {
        particles.push({
            x: x,
            y: y,
            velocityX: (Math.random() - 0.5) * 6,
            velocityY: Math.random() * -3,
            size: Math.random() * 6 + 2,
            color: '#8B4513',
            life: 1
        });
    }
}

function createCoinParticles(x, y) {
    for (let i = 0; i < 10; i++) {
        particles.push({
            x: x,
            y: y,
            velocityX: (Math.random() - 0.5) * 8,
            velocityY: (Math.random() - 0.5) * 8,
            size: Math.random() * 4 + 2,
            color: '#FFD700',
            life: 1
        });
    }
}

function createSpringParticles(x, y) {
    for (let i = 0; i < 12; i++) {
        particles.push({
            x: x,
            y: y,
            velocityX: (Math.random() - 0.5) * 10,
            velocityY: Math.random() * -8 - 2,
            size: Math.random() * 5 + 3,
            color: '#00FF00',
            life: 1
        });
    }
}

function createCloudParticles(x, y) {
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: x + (Math.random() - 0.5) * 50,
            y: y,
            velocityX: (Math.random() - 0.5) * 4,
            velocityY: Math.random() * 2,
            size: Math.random() * 10 + 5,
            color: 'rgba(255, 255, 255, 0.8)',
            life: 1
        });
    }
}

function updateParticles() {
    particles.forEach(particle => {
        particle.x += particle.velocityX;
        particle.y += particle.velocityY;
        particle.velocityY += 0.1;
        particle.life -= 0.03;
        particle.size *= 0.98;
    });

    particles = particles.filter(p => p.life > 0);
}

// ==========================================
// RENDERING
// ==========================================

function render() {
    // Get current level for background
    const levelIndex = getCurrentLevel();
    const level = LEVELS[levelIndex];

    // Clear canvas with level-based gradient background
    const gradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    gradient.addColorStop(0, level.colors[0]);
    gradient.addColorStop(0.5, level.colors[1]);
    gradient.addColorStop(1, level.colors[2]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    if (gameState === 'start') {
        // Draw some floating clouds on start screen
        drawClouds();
        return;
    }

    // Draw decorative elements based on level
    drawLevelDecorations(levelIndex);

    // Draw platforms
    platforms.forEach(platform => {
        drawPlatform(platform);
    });

    // Draw coins
    coinItems.forEach(coin => {
        if (!coin.collected) {
            drawCoin(coin);
        }
    });

    // Draw particles
    particles.forEach(particle => {
        ctx.save();
        ctx.globalAlpha = particle.life;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });

    // Draw character
    drawCharacter();

    // Draw level indicator
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(GAME_WIDTH - 110, 10, 100, 25);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Level: ' + level.name, GAME_WIDTH - 60, 27);
    ctx.restore();
}

// Draw decorations based on current level
function drawLevelDecorations(levelIndex) {
    switch (levelIndex) {
        case 0: // Laut - bubbles
            drawBubbles();
            break;
        case 1: // Tanah - trees
            drawTrees();
            break;
        case 2: // Gunung - snow
            drawSnowflakes();
            break;
        case 3: // Langit - clouds
            drawClouds();
            break;
        case 4: // Antariksa - stars
            drawStars();
            break;
        case 5: // Neraka - flames
            drawFlames();
            break;
        case 6: // Surga - halos
            drawHalos();
            break;
        default:
            drawClouds();
    }
}

function drawBubbles() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (let i = 0; i < 8; i++) {
        const x = (i * 60 + (Date.now() / 50) % 60) % GAME_WIDTH;
        const y = (i * 100 + (Date.now() / 30) % 100) % GAME_HEIGHT;
        ctx.beginPath();
        ctx.arc(x, y, 10 + (i % 3) * 5, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawTrees() {
    ctx.fillStyle = 'rgba(34, 139, 34, 0.2)';
    for (let i = 0; i < 3; i++) {
        const x = 50 + i * 150;
        ctx.beginPath();
        ctx.moveTo(x, GAME_HEIGHT - 50);
        ctx.lineTo(x + 30, GAME_HEIGHT - 150);
        ctx.lineTo(x + 60, GAME_HEIGHT - 50);
        ctx.fill();
    }
}

function drawSnowflakes() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    for (let i = 0; i < 15; i++) {
        const x = (i * 35 + (Date.now() / 40) % 35) % GAME_WIDTH;
        const y = (i * 60 + (Date.now() / 25) % GAME_HEIGHT) % GAME_HEIGHT;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawStars() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 20; i++) {
        const x = (i * 23) % GAME_WIDTH;
        const y = (i * 41) % GAME_HEIGHT;
        const twinkle = Math.sin(Date.now() / 200 + i) * 0.5 + 0.5;
        ctx.globalAlpha = twinkle;
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function drawFlames() {
    for (let i = 0; i < 5; i++) {
        const x = 40 + i * 80;
        const flicker = Math.sin(Date.now() / 100 + i) * 10;
        const gradient = ctx.createRadialGradient(x, GAME_HEIGHT - 30 + flicker, 5, x, GAME_HEIGHT - 30, 40);
        gradient.addColorStop(0, 'rgba(255, 200, 0, 0.6)');
        gradient.addColorStop(0.5, 'rgba(255, 100, 0, 0.3)');
        gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, GAME_HEIGHT - 30 + flicker, 40, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawHalos() {
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.3)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
        const x = 60 + i * 100;
        const y = 100 + (i % 2) * 150;
        const pulse = Math.sin(Date.now() / 300 + i) * 5;
        ctx.beginPath();
        ctx.arc(x, y, 25 + pulse, 0, Math.PI * 2);
        ctx.stroke();
    }
}

function drawPlatform(platform) {
    const type = platform.type || PLATFORM_TYPES.NORMAL;

    switch (type) {
        case PLATFORM_TYPES.CLOUD:
            drawCloudPlatform(platform);
            break;
        case PLATFORM_TYPES.SPRING:
            drawSpringPlatform(platform);
            break;
        case PLATFORM_TYPES.MOVING:
            drawMovingPlatform(platform);
            break;
        default:
            drawNormalPlatform(platform);
    }
}

function drawNormalPlatform(platform) {
    // Platform shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(platform.x + 3, platform.y + 5, platform.width, platform.height);

    // Platform main body
    const platformGradient = ctx.createLinearGradient(
        platform.x, platform.y,
        platform.x, platform.y + platform.height
    );
    platformGradient.addColorStop(0, '#A0522D');
    platformGradient.addColorStop(0.5, '#8B4513');
    platformGradient.addColorStop(1, '#654321');

    ctx.fillStyle = platformGradient;
    ctx.beginPath();
    ctx.roundRect(platform.x, platform.y, platform.width, platform.height, 8);
    ctx.fill();

    // Platform texture (stones)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    for (let i = 0; i < platform.width; i += 20) {
        ctx.beginPath();
        ctx.arc(platform.x + i + 10, platform.y + platform.height / 2, 6, 0, Math.PI * 2);
        ctx.fill();
    }

    // Platform highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(platform.x + 5, platform.y + 3);
    ctx.lineTo(platform.x + platform.width - 5, platform.y + 3);
    ctx.stroke();
}

function drawCloudPlatform(platform) {
    ctx.save();
    ctx.globalAlpha = 0.85;

    // Cloud shadow
    ctx.fillStyle = 'rgba(200, 200, 200, 0.3)';
    ctx.beginPath();
    const cx = platform.x + platform.width / 2;
    const cy = platform.y + platform.height / 2;
    ctx.ellipse(cx + 3, cy + 5, platform.width / 2, platform.height, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cloud body - multiple overlapping circles for fluffy effect
    ctx.fillStyle = '#FFFFFF';
    const segments = Math.floor(platform.width / 25);
    for (let i = 0; i <= segments; i++) {
        const sx = platform.x + (platform.width / segments) * i;
        const sy = platform.y + platform.height / 2;
        const radius = 15 + Math.sin(i * 2) * 5;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    // Inner highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i <= segments; i++) {
        const sx = platform.x + (platform.width / segments) * i;
        const sy = platform.y + platform.height / 2 - 3;
        ctx.beginPath();
        ctx.arc(sx, sy, 8, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

function drawSpringPlatform(platform) {
    // Platform base
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(platform.x + 3, platform.y + 5, platform.width, platform.height);

    const platformGradient = ctx.createLinearGradient(
        platform.x, platform.y,
        platform.x, platform.y + platform.height
    );
    platformGradient.addColorStop(0, '#32CD32');
    platformGradient.addColorStop(0.5, '#228B22');
    platformGradient.addColorStop(1, '#006400');

    ctx.fillStyle = platformGradient;
    ctx.beginPath();
    ctx.roundRect(platform.x, platform.y, platform.width, platform.height, 8);
    ctx.fill();

    // Draw spring coils
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 3;
    const springWidth = 30;
    const springX = platform.x + platform.width / 2 - springWidth / 2;
    const bounce = Math.sin(Date.now() / 150) * 3;

    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
        const y = platform.y - 5 - i * 5 + bounce;
        ctx.moveTo(springX, y);
        ctx.lineTo(springX + springWidth, y - 3);
        ctx.moveTo(springX + springWidth, y - 3);
        ctx.lineTo(springX, y - 6);
    }
    ctx.stroke();

    // Spring cap
    ctx.fillStyle = '#FF4500';
    ctx.beginPath();
    ctx.ellipse(platform.x + platform.width / 2, platform.y - 22 + bounce, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
}

function drawMovingPlatform(platform) {
    // Platform shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(platform.x + 3, platform.y + 5, platform.width, platform.height);

    // Platform main body - blue color for moving
    const platformGradient = ctx.createLinearGradient(
        platform.x, platform.y,
        platform.x, platform.y + platform.height
    );
    platformGradient.addColorStop(0, '#4169E1');
    platformGradient.addColorStop(0.5, '#0000CD');
    platformGradient.addColorStop(1, '#00008B');

    ctx.fillStyle = platformGradient;
    ctx.beginPath();
    ctx.roundRect(platform.x, platform.y, platform.width, platform.height, 8);
    ctx.fill();

    // Draw movement arrows
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    const arrowY = platform.y + platform.height / 2;

    // Left arrow
    ctx.beginPath();
    ctx.moveTo(platform.x + 15, arrowY);
    ctx.lineTo(platform.x + 25, arrowY - 5);
    ctx.lineTo(platform.x + 25, arrowY + 5);
    ctx.fill();

    // Right arrow
    ctx.beginPath();
    ctx.moveTo(platform.x + platform.width - 15, arrowY);
    ctx.lineTo(platform.x + platform.width - 25, arrowY - 5);
    ctx.lineTo(platform.x + platform.width - 25, arrowY + 5);
    ctx.fill();

    // Highlight current direction
    ctx.fillStyle = 'rgba(255, 255, 0, 0.8)';
    if (platform.direction < 0) {
        ctx.beginPath();
        ctx.moveTo(platform.x + 15, arrowY);
        ctx.lineTo(platform.x + 25, arrowY - 5);
        ctx.lineTo(platform.x + 25, arrowY + 5);
        ctx.fill();
    } else {
        ctx.beginPath();
        ctx.moveTo(platform.x + platform.width - 15, arrowY);
        ctx.lineTo(platform.x + platform.width - 25, arrowY - 5);
        ctx.lineTo(platform.x + platform.width - 25, arrowY + 5);
        ctx.fill();
    }

    // Platform highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(platform.x + 5, platform.y + 3);
    ctx.lineTo(platform.x + platform.width - 5, platform.y + 3);
    ctx.stroke();
}

function drawCoin(coin) {
    ctx.save();
    ctx.translate(coin.x + COIN_SIZE / 2, coin.y + COIN_SIZE / 2);

    // Scale horizontally for 3D spin effect
    const scaleX = Math.cos(coin.rotation);
    ctx.scale(scaleX, 1);

    // Coin glow
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 15;

    // Coin body
    const coinGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, COIN_SIZE / 2);
    coinGradient.addColorStop(0, '#FFEC8B');
    coinGradient.addColorStop(0.5, '#FFD700');
    coinGradient.addColorStop(1, '#DAA520');

    ctx.fillStyle = coinGradient;
    ctx.beginPath();
    ctx.arc(0, 0, COIN_SIZE / 2, 0, Math.PI * 2);
    ctx.fill();

    // Coin inner circle
    ctx.strokeStyle = '#DAA520';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, COIN_SIZE / 3, 0, Math.PI * 2);
    ctx.stroke();

    // Dollar sign or star
    ctx.fillStyle = '#B8860B';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);

    ctx.restore();
}

function drawCharacter() {
    ctx.save();

    // Flip character based on direction
    if (!character.facingRight) {
        ctx.translate(character.x + character.width, character.y);
        ctx.scale(-1, 1);
        ctx.translate(0, 0);
    } else {
        ctx.translate(character.x, character.y);
    }

    // Draw shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(character.width / 2, character.height + 5, 25, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw character image
    if (character.image.complete) {
        ctx.drawImage(character.image, 0, 0, character.width, character.height);
    } else {
        // Fallback: draw a simple circle
        ctx.fillStyle = '#90EE90';
        ctx.beginPath();
        ctx.arc(character.width / 2, character.height / 2, character.width / 2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

function drawClouds() {
    // Simple decorative clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';

    // Cloud 1
    drawCloud(50, 100, 0.8);
    drawCloud(300, 200, 0.6);
    drawCloud(150, 400, 0.5);
    drawCloud(350, 550, 0.7);
}

function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.arc(25, -10, 25, 0, Math.PI * 2);
    ctx.arc(50, 0, 30, 0, Math.PI * 2);
    ctx.arc(25, 10, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// ==========================================
// GAME LOOP
// ==========================================

function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}

// ==========================================
// AUDIO SYSTEM
// ==========================================

function initAudio() {
    if (audioContext) return;

    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        gainNode = audioContext.createGain();
        gainNode.connect(audioContext.destination);
        gainNode.gain.value = 0.3; // Volume control
    } catch (e) {
        console.log('Web Audio API not supported');
    }
}

function startBackgroundMusic() {
    if (!audioContext || isMusicPlaying) return;

    isMusicPlaying = true;

    // Musical notes frequencies (pentatonic scale for pleasant sound)
    const notes = {
        C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.00, A4: 440.00,
        C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.00
    };

    // Different melodies for different levels
    const melodies = [
        // Level 0: Laut - calm, watery
        [notes.C4, notes.E4, notes.G4, notes.E4, notes.A4, notes.G4, notes.E4, notes.D4],
        // Level 1: Tanah - earthy, steady
        [notes.D4, notes.G4, notes.A4, notes.G4, notes.D4, notes.E4, notes.G4, notes.A4],
        // Level 2: Gunung - majestic
        [notes.E4, notes.G4, notes.C5, notes.G4, notes.E4, notes.G4, notes.A4, notes.G4],
        // Level 3: Langit - airy, light
        [notes.G4, notes.A4, notes.C5, notes.D5, notes.C5, notes.A4, notes.G4, notes.E4],
        // Level 4: Antariksa - mysterious
        [notes.A4, notes.E4, notes.A4, notes.C5, notes.E5, notes.C5, notes.A4, notes.E4],
        // Level 5: Neraka - intense
        [notes.D4, notes.E4, notes.D4, notes.C4, notes.D4, notes.E4, notes.G4, notes.E4],
        // Level 6: Surga - heavenly
        [notes.C5, notes.E5, notes.G5, notes.E5, notes.C5, notes.G4, notes.A4, notes.C5]
    ];

    let noteIndex = 0;
    let currentLevel = 0;

    musicInterval = setInterval(() => {
        if (gameState !== 'playing') return;

        currentLevel = getCurrentLevel();
        const melody = melodies[currentLevel] || melodies[0];

        playNote(melody[noteIndex % melody.length], 0.15);
        noteIndex++;

        // Add bass note every 4 beats
        if (noteIndex % 4 === 0) {
            playNote(melody[0] / 2, 0.25); // Bass octave lower
        }
    }, 200); // Tempo: 200ms per note
}

function stopBackgroundMusic() {
    if (musicInterval) {
        clearInterval(musicInterval);
        musicInterval = null;
    }
    isMusicPlaying = false;
}

function playNote(frequency, duration) {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const noteGain = audioContext.createGain();

    oscillator.connect(noteGain);
    noteGain.connect(gainNode);

    oscillator.type = 'triangle'; // Soft, chiptune-like sound
    oscillator.frequency.value = frequency;

    noteGain.gain.setValueAtTime(0.3, audioContext.currentTime);
    noteGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

function playJumpSound() {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const noteGain = audioContext.createGain();

    oscillator.connect(noteGain);
    noteGain.connect(gainNode);

    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.1);

    noteGain.gain.setValueAtTime(0.2, audioContext.currentTime);
    noteGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

function playCoinSound() {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const noteGain = audioContext.createGain();

    oscillator.connect(noteGain);
    noteGain.connect(gainNode);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(1100, audioContext.currentTime + 0.05);
    oscillator.frequency.setValueAtTime(1320, audioContext.currentTime + 0.1);

    noteGain.gain.setValueAtTime(0.3, audioContext.currentTime);
    noteGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.15);
}

function playSpringSound() {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const noteGain = audioContext.createGain();

    oscillator.connect(noteGain);
    noteGain.connect(gainNode);

    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.2);

    noteGain.gain.setValueAtTime(0.25, audioContext.currentTime);
    noteGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.2);
}

function playGameOverSound() {
    if (!audioContext) return;

    const notes = [400, 350, 300, 250];
    notes.forEach((freq, i) => {
        setTimeout(() => {
            const oscillator = audioContext.createOscillator();
            const noteGain = audioContext.createGain();

            oscillator.connect(noteGain);
            noteGain.connect(gainNode);

            oscillator.type = 'triangle';
            oscillator.frequency.value = freq;

            noteGain.gain.setValueAtTime(0.3, audioContext.currentTime);
            noteGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        }, i * 150);
    });
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function randomRange(min, max) {
    return Math.random() * (max - min) + min;
}