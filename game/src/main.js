import { CONFIG } from './config.js';
import { getAllSites, getBeacon, getHiddenSite, findSiteAtPoint, distance, fuelCost } from './map.js';
import { Ship } from './ship.js';
import { inRange, canScan, scan, resetScanState, isSiteScanned, isHiddenRevealed, isFuelEfficiencyActive } from './scan.js';
import { initAudio, startThrust, stopThrust, playScan, playDiscovery, playWin, playLose, playClick, playLowFuelWarning } from './audio.js';
import { draw } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let screen = 'title';
let ship = null;
let sites = [];
let beacon = null;
let hiddenSite = null;
let selectedSite = null;
let logEntries = [];
let timeElapsed = 0;
let startTime = 0;
let lastTime = 0;
let discoveryBanner = null;
let gameOver = false;
let win = false;
let scanningSite = null;
let scanProgress = 0;
let scanAnimationTime = 0;
let retryButton = null;
let howToPlayButton = null;
let startButton = null;
let backButton = null;
let keysPressed = {};

function initGame() {
  ship = new Ship();
  sites = getAllSites();
  beacon = getBeacon();
  hiddenSite = getHiddenSite();
  selectedSite = null;
  logEntries = [];
  timeElapsed = 0;
  startTime = performance.now();
  lastTime = startTime;
  discoveryBanner = null;
  gameOver = false;
  win = false;
  scanningSite = null;
  scanProgress = 0;
  scanAnimationTime = 0;
  resetScanState();
}

function addLogEntry(entry) {
  logEntries.push(entry);
  if (logEntries.length > 50) logEntries.shift();
}

function showDiscoveryBanner(text) {
  discoveryBanner = { text, progress: 0, startTime: performance.now() };
}

function updateDiscoveryBanner(now) {
  if (!discoveryBanner) return;
  const elapsed = now - discoveryBanner.startTime;
  if (elapsed < 300) {
    discoveryBanner.progress = elapsed / 300;
  } else if (elapsed < 3000) {
    discoveryBanner.progress = 1;
  } else if (elapsed < 3500) {
    discoveryBanner.progress = 1 - (elapsed - 3000) / 500;
  } else {
    discoveryBanner = null;
  }
}

function checkWinLose() {
  if (ship.fuel <= 0 && !gameOver) {
    if (selectedSite && selectedSite.id === 'beacon' && inRange(ship, selectedSite)) {
      win = true;
      gameOver = true;
      playWin();
    } else {
      win = false;
      gameOver = true;
      playLose();
    }
  }
  
  if (!gameOver && selectedSite && selectedSite.id === 'beacon' && inRange(ship, beacon)) {
    win = true;
    gameOver = true;
    playWin();
  }
}

function handleScan() {
  if (!selectedSite || gameOver) return;
  if (!canScan(ship, selectedSite)) return;
  
  playScan();
  scanningSite = selectedSite.id;
  scanProgress = 0;
  scanAnimationTime = performance.now();
  
  const result = scan(ship, selectedSite);
  
  if (result.success) {
    addLogEntry(result.logEntry);
    
    if (result.discoveryEffect) {
      playDiscovery();
      showDiscoveryBanner(result.bannerText);
    }
  }
}

function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 16.67, 3);
  lastTime = now;
  
  if (screen === 'play') {
    timeElapsed = now - startTime;
    
    if (keysPressed['ArrowUp'] || keysPressed['KeyW']) {
      ship.thrust();
      startThrust();
    } else {
      ship.stopThrust();
      stopThrust();
    }
    
    if (keysPressed['ArrowLeft'] || keysPressed['KeyA']) {
      ship.rotateLeft();
    } else {
      ship.rotatingLeft = false;
    }
    
    if (keysPressed['ArrowRight'] || keysPressed['KeyD']) {
      ship.rotateRight();
    } else {
      ship.rotatingRight = false;
    }
    
    ship.move(dt);
    
    if (scanningSite) {
      const elapsed = now - scanAnimationTime;
      scanProgress = Math.min(elapsed / 500, 1);
      if (scanProgress >= 1) {
        scanningSite = null;
        scanProgress = 0;
      }
    }
    
    updateDiscoveryBanner(now);
    checkWinLose();
    
    if (ship.fuel > 0 && ship.fuel <= 15 && Math.floor(now / 5000) !== Math.floor((now - dt * 16.67) / 5000)) {
      playLowFuelWarning();
    }
  }
  
  draw(ctx, {
    screen,
    ship,
    selectedSite,
    sites,
    beacon,
    hiddenSite,
    logEntries,
    timeElapsed,
    discoveryBanner,
    gameOver,
    win,
    scanningSite,
    scanProgress,
    retryButton,
  });
  
  requestAnimationFrame(gameLoop);
}

function handleClick(e) {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  initAudio();
  
  if (screen === 'title') {
    if (startButton && pointInRect(x, y, startButton)) {
      playClick();
      screen = 'play';
      initGame();
    } else if (howToPlayButton && pointInRect(x, y, howToPlayButton)) {
      playClick();
      screen = 'howto';
    }
    return;
  }
  
  if (screen === 'howto') {
    if (backButton && pointInRect(x, y, backButton)) {
      playClick();
      screen = 'title';
    }
    return;
  }
  
  if (screen === 'play') {
    if (gameOver && retryButton && pointInRect(x, y, retryButton)) {
      playClick();
      screen = 'play';
      initGame();
      return;
    }
    
    const scanBtnX = (CONFIG.canvas.width - 320) / 2;
    const scanBtnY = CONFIG.canvas.height - 100;
    const scanBtnW = 320;
    const scanBtnH = 60;
    if (x >= scanBtnX && x <= scanBtnX + scanBtnW && y >= scanBtnY && y <= scanBtnY + scanBtnH) {
      if (selectedSite && inRange(ship, selectedSite)) {
        playClick();
        handleScan();
      }
      return;
    }
    
    const clickedSite = findSiteAtPoint(x, y);
    if (clickedSite) {
      playClick();
      selectedSite = clickedSite;
    } else {
      selectedSite = null;
    }
  }
}

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function handleKeyDown(e) {
  keysPressed[e.code] = true;
  
  if (screen === 'play' && e.code === 'Space' && !gameOver) {
    e.preventDefault();
    handleScan();
  }
}

function handleKeyUp(e) {
  keysPressed[e.code] = false;
}

function handleMouseMove(e) {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  if (screen === 'title') {
    startButton = { x: canvas.width/2 - 110, y: canvas.height/2 + 50, w: 220, h: 56 };
    howToPlayButton = { x: canvas.width/2 - 110, y: canvas.height/2 + 120, w: 220, h: 56 };
  } else if (screen === 'howto') {
    backButton = { x: canvas.width/2 - 90, y: canvas.height - 80, w: 180, h: 48 };
  }
}

canvas.addEventListener('click', handleClick);
canvas.addEventListener('mousemove', handleMouseMove);
window.addEventListener('keydown', handleKeyDown);
window.addEventListener('keyup', handleKeyUp);

initAudio();
requestAnimationFrame(gameLoop);
